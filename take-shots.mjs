// Lantern Tide screenshots: serve game/, drive headless Chromium over CDP,
// capture each ?shot= scene at 1280×800 JPEG into screenshots/.
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = join(here, "game", path === "/" ? "index.html" : path);
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end("not found"); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const chromeBin = process.env.CHROME_BIN;
if (!chromeBin) { console.error("set CHROME_BIN to a Chromium binary"); process.exit(1); }
const chrome = spawn(chromeBin, [
  "--headless=new", "--disable-gpu", "--no-sandbox",
  "--remote-debugging-port=0", "--window-size=1300,900", "about:blank",
], { stdio: ["ignore", "pipe", "pipe"] });

const wsUrl = await new Promise((resolve, reject) => {
  let buf = "";
  chrome.stderr.on("data", (d) => {
    buf += d;
    const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) resolve(m[1]);
  });
  chrome.on("exit", () => reject(new Error("chromium exited early: " + buf.slice(-400))));
  setTimeout(() => reject(new Error("no DevTools line: " + buf.slice(-400))), 20000);
});

// Minimal CDP client over the browser websocket.
let nextId = 1;
const pending = new Map();
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
const send = (method, params = {}, sessionId) => new Promise((resolve) => {
  const id = nextId++;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});

const { result: { targetId } } = await send("Target.createTarget", { url: "about:blank" });
const { result: { sessionId } } = await send("Target.attachToTarget", { targetId, flatten: true });
const page = (method, params) => send(method, params, sessionId);
await page("Page.enable");
await page("Runtime.enable");
await page("Emulation.setDeviceMetricsOverride",
  { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

const shots = [
  ["1-cover.jpg", "?shot=cover&seed=7"], ["2-bite.jpg", "?shot=bite&seed=7"],
  ["3-log.jpg", "?shot=log&seed=7"], ["4-shop.jpg", "?shot=shop&seed=7"],
];
await mkdir(join(here, "screenshots"), { recursive: true });
for (const [name, query] of shots) {
  await page("Page.navigate", { url: `http://127.0.0.1:${port}/${query}` });
  for (let i = 0; i < 100; i++) {
    const { result } = await page("Runtime.evaluate",
      { expression: "window.__shotReady === true", returnByValue: true });
    if (result && result.result && result.result.value) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  await new Promise((r) => setTimeout(r, 450));   // let a few frames paint
  const { result } = await page("Page.captureScreenshot",
    { format: "jpeg", quality: 82, captureBeyondViewport: false });
  const bytes = Buffer.from(result.data, "base64");
  await writeFile(join(here, "screenshots", name), bytes);
  console.log(name, bytes.length, "bytes");
}
ws.close();
chrome.kill();
server.close();
process.exit(0);
