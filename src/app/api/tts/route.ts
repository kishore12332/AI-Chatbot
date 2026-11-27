import { NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { DEFAULT_LANG, isLang, type Lang } from "@/lib/i18n";

/** Clear, natural Indian female neural voice for each supported language. */
const VOICES: Record<Lang, { voice: string; rate: string }> = {
  en: { voice: "en-IN-NeerjaNeural", rate: "+2%" },
  ta: { voice: "ta-IN-PallaviNeural", rate: "-2%" },
  te: { voice: "te-IN-ShrutiNeural", rate: "-2%" },
  hi: { voice: "hi-IN-SwaraNeural", rate: "-1%" },
  ml: { voice: "ml-IN-SobhanaNeural", rate: "-2%" },
  mr: { voice: "mr-IN-AarohiNeural", rate: "-1%" },
  bn: { voice: "bn-IN-TanishaaNeural", rate: "-1%" },
};

const MAX_CHARS = 1800;
const CACHE_LIMIT = 200;
const cache = new Map<string, Uint8Array>();

/**
 * Checkout/checkin pool of warm MsEdgeTTS clients per language.
 * Each concurrent TTS request gets its OWN dedicated WebSocket so chunk 0 and
 * chunk 1 never collide or reset each other's socket.
 */
type PoolEntry = { tts: MsEdgeTTS; lastUsed: number };
const idlePool = new Map<Lang, PoolEntry[]>();
const warmingCount = new Map<Lang, number>();
const MAX_IDLE_PER_LANG = 2;
const IDLE_RESET_MS = 45_000;

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getCached(key: string): Uint8Array | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  cache.delete(key);
  cache.set(key, hit);
  return hit;
}

function setCached(key: string, value: Uint8Array) {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

function closeSafe(tts: MsEdgeTTS) {
  try {
    tts.close();
  } catch {
    /* ignore */
  }
}

async function createConfiguredClient(lang: Lang): Promise<MsEdgeTTS> {
  const spec = VOICES[lang];
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 6000, synthesisTimeoutMs: 15000 });
  await tts.setMetadata(spec.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  return tts;
}

/** Ensure at least one warm idle socket is waiting for the next chunk / question. */
function ensureWarmSpare(lang: Lang) {
  const list = idlePool.get(lang) ?? [];
  const inFlight = warmingCount.get(lang) ?? 0;
  if (list.length + inFlight >= 1) return;
  warmingCount.set(lang, inFlight + 1);
  void createConfiguredClient(lang)
    .then((tts) => {
      const cur = idlePool.get(lang) ?? [];
      if (cur.length < MAX_IDLE_PER_LANG) {
        cur.push({ tts, lastUsed: Date.now() });
        idlePool.set(lang, cur);
      } else {
        closeSafe(tts);
      }
    })
    .catch(() => {
      /* background warm-up failure is harmless */
    })
    .finally(() => {
      warmingCount.set(lang, Math.max(0, (warmingCount.get(lang) ?? 1) - 1));
    });
}

async function acquireClient(lang: Lang): Promise<MsEdgeTTS> {
  const now = Date.now();
  const list = idlePool.get(lang);
  while (list && list.length > 0) {
    const entry = list.pop()!;
    if (now - entry.lastUsed < IDLE_RESET_MS) {
      // Pre-warm a replacement spare in the background for the next chunk/turn
      ensureWarmSpare(lang);
      return entry.tts;
    }
    closeSafe(entry.tts);
  }
  const tts = await createConfiguredClient(lang);
  ensureWarmSpare(lang);
  return tts;
}

function releaseClient(lang: Lang, tts: MsEdgeTTS, healthy: boolean) {
  if (!healthy) {
    closeSafe(tts);
    return;
  }
  const list = idlePool.get(lang) ?? [];
  if (list.length < MAX_IDLE_PER_LANG) {
    list.push({ tts, lastUsed: Date.now() });
    idlePool.set(lang, list);
  } else {
    closeSafe(tts);
  }
}

async function openAudioStream(lang: Lang, text: string) {
  const spec = VOICES[lang];
  const escaped = escapeXml(text);
  let tts = await acquireClient(lang);
  try {
    const { audioStream } = tts.toStream(escaped, { rate: spec.rate });
    return { tts, audioStream };
  } catch {
    closeSafe(tts);
    tts = await createConfiguredClient(lang);
    const { audioStream } = tts.toStream(escaped, { rate: spec.rate });
    return { tts, audioStream };
  }
}

async function synthesizeResponse(rawText: string, rawLang: unknown) {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return NextResponse.json({ error: "Missing text" }, { status: 400 });
  }
  const text = trimmed.slice(0, MAX_CHARS);
  const lang: Lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
  const spec = VOICES[lang];
  const cacheKey = `${lang}:${text}`;

  const cached = getCached(cacheKey);
  if (cached) {
    return new NextResponse(Buffer.from(cached), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(cached.byteLength),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=86400",
        "X-TTS-Voice": spec.voice,
        "X-TTS-Cache": "hit",
      },
    });
  }

  try {
    const { tts, audioStream: nodeStream } = await openAudioStream(lang, text);
    const collected: Buffer[] = [];
    let released = false;
    const release = (healthy: boolean) => {
      if (released) return;
      released = true;
      releaseClient(lang, tts, healthy);
    };

    const webStream = new ReadableStream<Uint8Array>({
      start(controller) {
        let closed = false;
        const finish = () => {
          if (closed) return;
          closed = true;
          const ok = collected.length > 0;
          if (ok) {
            setCached(cacheKey, new Uint8Array(Buffer.concat(collected)));
          }
          release(ok);
          try {
            controller.close();
          } catch {
            /* ignore */
          }
        };
        nodeStream.on("data", (chunk: Buffer | Uint8Array) => {
          if (closed) return;
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          collected.push(buf);
          try {
            controller.enqueue(new Uint8Array(buf));
          } catch {
            closed = true;
            release(false);
          }
        });
        nodeStream.on("end", finish);
        nodeStream.on("close", finish);
        nodeStream.on("error", (err) => {
          release(false);
          if (!closed) {
            closed = true;
            try {
              controller.error(err);
            } catch {
              /* ignore */
            }
          }
        });
      },
      cancel() {
        release(false);
        try {
          nodeStream.destroy();
        } catch {
          /* ignore */
        }
      },
    });

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=86400",
        "X-TTS-Voice": spec.voice,
        "X-TTS-Cache": "stream",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "TTS synthesis failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("warm") === "1") {
    const rawLang = url.searchParams.get("lang");
    const lang: Lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
    try {
      const list = idlePool.get(lang) ?? [];
      const hasFresh = list.some((e) => Date.now() - e.lastUsed < IDLE_RESET_MS);
      if (!hasFresh) {
        const tts = await createConfiguredClient(lang);
        releaseClient(lang, tts, true);
      }
      return NextResponse.json({ ok: true, lang, voice: VOICES[lang].voice });
    } catch {
      return NextResponse.json({ ok: false }, { status: 502 });
    }
  }
  const text = url.searchParams.get("text") ?? "";
  const lang = url.searchParams.get("lang");
  return synthesizeResponse(text, lang);
}

export async function POST(req: Request) {
  let body: { text?: unknown; lang?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  return synthesizeResponse(typeof body.text === "string" ? body.text : "", body.lang);
}
