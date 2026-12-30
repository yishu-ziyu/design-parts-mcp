// serve.js — 本机静态服务：只在 127.0.0.1 监听，优先提供仓库 living/ 组件与网页，按需回退到本机 Design note 历史笔记及只读创作资产。
// 支持 HTTP Range（206 Partial Content），确保音频与视频可顺畅拖动进度。
import { createHash } from "node:crypto";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { resolveRoot } from "./library.js";
import { resolveStudioMounts } from "./studio-assets.js";

export const DEFAULT_PORT = 4180;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
  ".woff2": "font/woff2", ".woff": "font/woff", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg",
  ".wav": "audio/wav", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8", ".pdf": "application/pdf", ".glb": "model/gltf-binary",
};

function safeResolveUnder(root, subPath) {
  const segments = subPath.split("/").filter(Boolean);
  if (segments.some((s) => s === ".." || s.startsWith(".") || s === "node_modules")) {
    return { status: 403 };
  }
  const target = path.resolve(root, subPath);
  if (target !== root && !target.startsWith(root + path.sep)) return { status: 403 };
  return { status: 200, file: target };
}

function resolveFilePath(rel, base, notesRoot, extraLivingDir, mounts) {
  if (rel.startsWith("/studio-assets/")) {
    const rest = rel.slice("/studio-assets/".length);
    const slash = rest.indexOf("/");
    if (slash <= 0) return { status: 404 };
    const mountKey = rest.slice(0, slash);
    const subPath = rest.slice(slash + 1);
    const mountRoot = mounts[mountKey];
    if (!mountRoot) return { status: 404 };
    return safeResolveUnder(mountRoot, subPath);
  }
  const primary = path.resolve(base, `.${rel}`);
  if (primary !== base && !primary.startsWith(base + path.sep)) return { status: 403 };
  if (fs.existsSync(primary)) return { status: 200, file: primary };

  if (extraLivingDir && rel.startsWith("/living/")) {
    const subPath = rel.slice("/living/".length);
    const hit = safeResolveUnder(extraLivingDir, subPath);
    if (hit.status !== 200) return hit;
    if (fs.existsSync(hit.file)) return hit;
  }
  if (notesRoot) {
    const secondary = path.resolve(notesRoot, `.${rel}`);
    if (secondary !== notesRoot && !secondary.startsWith(notesRoot + path.sep)) return { status: 403 };
    if (fs.existsSync(secondary)) return { status: 200, file: secondary };
  }
  return { status: 200, file: primary };
}

export function startServer(resolvedOrRoot, port = DEFAULT_PORT) {
  const resolved =
    typeof resolvedOrRoot === "object" && resolvedOrRoot?.root
      ? resolvedOrRoot
      : resolveRoot(resolvedOrRoot);
  const base = path.resolve(resolved.root);
  const notesRoot = resolved.notesRoot ? path.resolve(resolved.notesRoot) : null;
  const extraLivingDir = resolved.extraLivingDir ? path.resolve(resolved.extraLivingDir) : null;
  const { mounts } = resolveStudioMounts(notesRoot, resolved.livingDir);
  const identity = libraryId(resolved);
  const server = http.createServer((req, res) => {
    if (req.method === "HEAD" && req.url === "/__design_parts_library") {
      res.writeHead(204, { "X-Design-Parts-Library": identity, "Cache-Control": "no-store" }).end();
      return;
    }
    let rel;
    try {
      rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (rel === "/") {
      res.writeHead(302, { Location: "/living/index.html" }).end();
      return;
    }
    if (rel.split('/').some(part => part.toLowerCase() === '.preview')) {
      res.writeHead(403).end();
      return;
    }
    const hit = resolveFilePath(rel, base, notesRoot, extraLivingDir, mounts);
    if (hit.status !== 200) {
      res.writeHead(hit.status).end();
      return;
    }
    let file = hit.file;
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("找不到这个文件");
      return;
    }
    // Local design decisions and preview state are never web assets, including via aliases.
    const real = fs.realpathSync(file);
    if (real.split(path.sep).some(part => part.toLowerCase() === '.preview') ||
        path.basename(real).toLowerCase() === '设计选择.md') {
      res.writeHead(403).end();
      return;
    }
    const stat = fs.statSync(file);
    const ext = path.extname(file).toLowerCase();
    const contentType = TYPES[ext] ?? "application/octet-stream";
    const baseHeaders = {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-cache",
    };

    // 兼容设计工作台里 Vite 构建出的 dist/index.html（仅内存改写，不改动原始文件）：
    // 1) 把默认根路径 /assets/ 改写为相对 ./assets/
    // 2) 注入 <base> 并将 location.pathname 归零到 /，使仅配了 path="/" 的 BrowserRouter 复刻页能正常渲染
    if (
      ext === ".html" &&
      rel.startsWith("/studio-assets/workbench/") &&
      fs.existsSync(path.join(path.dirname(file), "assets"))
    ) {
      let raw = fs.readFileSync(file, "utf8");
      raw = raw.replace(/(src|href)="\/assets\//g, '$1="./assets/');
      const dirHref = rel.endsWith("/") ? rel : rel.slice(0, rel.lastIndexOf("/") + 1);
      const shim = `<base href="${dirHref}"><script>try{const D=${JSON.stringify(dirHref)};const d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");if(d&&d.set)Object.defineProperty(HTMLImageElement.prototype,"src",{configurable:true,get:d.get,set(v){return d.set.call(this,typeof v==="string"&&v.startsWith("/assets/")?D+v.slice(1):v)}});if(location.pathname.startsWith("/studio-assets/workbench/"))history.replaceState(null,"","/"+location.search+location.hash)}catch{}</script>`;
      if (/<head[^>]*>/i.test(raw)) {
        raw = raw.replace(/<head[^>]*>/i, (m) => m + shim);
      }
      const rewritten = Buffer.from(raw, "utf8");
      res.writeHead(200, { ...baseHeaders, "Content-Length": rewritten.length });
      if (req.method === "HEAD") res.end();
      else res.end(rewritten);
      return;
    }

    if (req.method === "HEAD") {
      res.writeHead(200, { ...baseHeaders, "Content-Length": stat.size }).end();
      return;
    }

    const range = req.headers.range;
    if (range) {
      const m = range.match(/^bytes=(\d*)-(\d*)$/);
      if (!m || (!m[1] && !m[2])) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` }).end();
        return;
      }
      let start = m[1] ? Number.parseInt(m[1], 10) : Math.max(0, stat.size - Number.parseInt(m[2], 10));
      let end = m[2] ? Number.parseInt(m[2], 10) : stat.size - 1;
      if (!m[1] && m[2]) {
        start = Math.max(0, stat.size - Number.parseInt(m[2], 10));
        end = stat.size - 1;
      }
      if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= stat.size || start > end) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` }).end();
        return;
      }
      end = Math.min(end, stat.size - 1);
      res.writeHead(206, {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Content-Length": end - start + 1,
      });
      fs.createReadStream(file, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, { ...baseHeaders, "Content-Length": stat.size });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

/** 端口上是不是已经有我们的服务在跑 */
function libraryId({root, notesRoot, extraLivingDir}) {
  return createHash("sha256").update(JSON.stringify([root, notesRoot, extraLivingDir])).digest("hex");
}

export async function isServing(port = DEFAULT_PORT, resolved = resolveRoot()) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/__design_parts_library`, { method: "HEAD", redirect: "error", signal: AbortSignal.timeout(800) });
    return r.status === 204 && r.headers.get("X-Design-Parts-Library") === libraryId(resolved);
  } catch {
    return false;
  }
}
