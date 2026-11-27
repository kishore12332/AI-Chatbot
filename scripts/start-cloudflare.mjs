/**
 * Starts a free Cloudflare Quick Tunnel pointing to http://localhost:3000
 * and writes the live https://...trycloudflare.com link to data/tunnel-url.txt
 * so the Home screen QR code automatically points to the live mobile link.
 */
import fs from "fs";
import path from "path";
import { spawn } from "child_process";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const TUNNEL_FILE = path.join(DATA_DIR, "tunnel-url.txt");
const PORT = process.env.PORT || "3000";

function findCloudflared() {
  const candidates = [
    path.join(ROOT, "node_modules", "cloudflared", "bin", "cloudflared.exe"),
    path.join(ROOT, "node_modules", ".bin", "cloudflared.cmd"),
    path.join(process.env.ProgramFiles || "C:\\Program Files", "cloudflared", "cloudflared.exe"),
    path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "cloudflared", "cloudflared.exe"),
    path.join(process.env.LOCALAPPDATA || "", "Microsoft", "WinGet", "Links", "cloudflared.exe"),
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return "cloudflared";
}

fs.mkdirSync(DATA_DIR, { recursive: true });
const bin = findCloudflared();
console.log(`Starting Cloudflare tunnel to http://localhost:${PORT} using ${bin}...`);

const child = spawn(bin, ["tunnel", "--url", `http://localhost:${PORT}`, "--no-autoupdate"], {
  stdio: ["ignore", "pipe", "pipe"],
  shell: bin.endsWith(".cmd"),
});

let saved = false;
const handle = (chunk) => {
  const text = chunk.toString();
  process.stdout.write(text);
  const m = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
  if (m && !saved) {
    saved = true;
    fs.writeFileSync(TUNNEL_FILE, m[0] + "\n", "utf8");
    console.log(`\n==================================================`);
    console.log(`LIVE CLOUDFLARE URL: ${m[0]}`);
    console.log(`Saved to data/tunnel-url.txt — Home QR code updated!`);
    console.log(`==================================================\n`);
  }
};

child.stdout.on("data", handle);
child.stderr.on("data", handle);
child.on("exit", (code) => {
  console.log(`cloudflared exited with code ${code}`);
  process.exit(code ?? 0);
});
