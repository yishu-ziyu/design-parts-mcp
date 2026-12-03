// serve.js — 本机静态服务：只在 127.0.0.1 监听，只提供库根目录（Design note）里的文件。
// 零件库网站的舞台页用 ES 模块，file:// 下跑不了，所以要经它打开。
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

export const DEFAULT_PORT = 4180;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
  ".woff2": "font/woff2", ".woff": "font/woff", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg",
  ".wav": "audio/wav", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8", ".glb": "model/gltf-binary",
};

export function startServer(root, port = DEFAULT_PORT) {
  const base = path.resolve(root);
  const server = http.createServer((req, res) => {
    let rel;
    try {
      rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    let file = path.resolve(base, "." + rel);
    if (file !== base && !file.startsWith(base + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    if (rel === "/") {
      res.writeHead(302, { Location: "/living/index.html" }).end();
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("找不到这个文件");
      return;
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream", "Cache-Control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

/** 端口上是不是已经有我们的服务在跑 */
export async function isServing(port = DEFAULT_PORT) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/living/index.html`, { method: "HEAD", signal: AbortSignal.timeout(800) });
    return r.ok;
  } catch {
    return false;
  }
}
