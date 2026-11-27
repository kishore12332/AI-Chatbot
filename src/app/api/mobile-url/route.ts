import fs from "fs";
import os from "os";
import path from "path";
import { NextResponse } from "next/server";

const TUNNEL_FILE = path.join(process.cwd(), "data", "tunnel-url.txt");

function readTunnelUrl(): string | null {
  try {
    if (!fs.existsSync(TUNNEL_FILE)) return null;
    const raw = fs.readFileSync(TUNNEL_FILE, "utf8").trim();
    if (/^https:\/\/[^\s]+$/i.test(raw)) return raw.replace(/\/+$/, "");
  } catch {
    /* ignore */
  }
  return null;
}

function findLanIp(): string | null {
  const nets = os.networkInterfaces();
  const candidates: string[] = [];
  for (const [name, addrs] of Object.entries(nets)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family !== "IPv4" || addr.internal) continue;
      if (/wi-?fi|wlan|ethernet/i.test(name)) return addr.address;
      candidates.push(addr.address);
    }
  }
  return candidates[0] ?? null;
}

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return NextResponse.json(
      { url: envUrl.replace(/\/+$/, ""), mode: "configured" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const tunnel = readTunnelUrl();
  if (tunnel) {
    return NextResponse.json(
      { url: tunnel, mode: "cloudflare" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const lanIp = findLanIp();
  const port = reqUrl.port || "3000";
  if (lanIp) {
    return NextResponse.json(
      { url: `http://${lanIp}:${port}`, mode: "lan" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { url: reqUrl.origin, mode: "local" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
