import { getGuideKnowledge, todayContext } from "@/lib/kiosk/chat-knowledge";
import { DEFAULT_LANG, isLang, toEnglishQuery } from "@/lib/i18n";
import { answer } from "@/lib/kiosk/guide-brain";
import { askChatGPT, hasOpenAI, type ChatTurn } from "@/lib/kiosk/openai-guide";

/**
 * POST /api/chat — the "Ask AI Guide" chatbot.
 *
 * Primary: ChatGPT (src/lib/kiosk/openai-guide.ts), grounded in the kiosk
 * database and the recent conversation. Needs OPENAI_API_KEY in .env.local.
 * Fallback: the offline code-built bot (guide-nlu.ts + guide-brain.ts) when no
 * key is set or OpenAI can't be reached, so the kiosk never goes silent.
 *
 * Body:  { question: string, history?: {role, content}[], placeId?: string, lastPlaceId?: string,
 *          lang?: "en" | "ta" | "te" | "hi" | "ml" | "mr" | "bn" }
 * Reply: { reply: string (light Markdown), suggestions: {q, label}[], placeId?: string, topic: string }
 */
export async function POST(request: Request) {
  let body: { question?: unknown; history?: unknown; placeId?: unknown; lastPlaceId?: unknown; lang?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 500) : "";
  if (!question) return Response.json({ error: "Empty question" }, { status: 400 });

  const [knowledge, today] = await Promise.all([getGuideKnowledge(), todayContext()]);
  const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
  const lang = isLang(body.lang) ? body.lang : DEFAULT_LANG;
  const pagePlaceId = str(body.placeId);
  const lastPlaceId = str(body.lastPlaceId);

  const history: ChatTurn[] = Array.isArray(body.history)
    ? body.history
        .filter(
          (m): m is ChatTurn =>
            !!m && typeof m === "object" && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && !!m.content.trim(),
        )
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }))
    : [];

  if (hasOpenAI()) {
    try {
      const result = await askChatGPT(knowledge, today, { question, history, lang, pagePlaceId, lastPlaceId });
      return Response.json(result, { headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      console.error("[chat] ChatGPT failed, using offline guide:", err instanceof Error ? err.message : err);
    }
  }

  const result = answer(knowledge, today, {
    question: toEnglishQuery(question, lang),
    pagePlaceId,
    lastPlaceId,
    lang,
  });
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
