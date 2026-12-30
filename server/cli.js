#!/usr/bin/env node
// design-parts CLI — 与 MCP server 共用 library.js，给只用 shell 的 Agent 调用。
// 用法见 design-parts --help。输出 JSON；get 的关键帧图片输出为文件路径（framePaths）。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { resolveRoot, search, getPart, getSource, searchReferences, DEFAULT_LIMIT } from "./library.js";
import { searchStudio, getStudioAsset, STUDIO_TYPES } from "./studio-assets.js";
import { buildGallery } from "./gallery.js";
import { startServer, isServing, DEFAULT_PORT } from "./serve.js";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HELP = `design-parts — 本地设计零件库 CLI

用法:
  design-parts context --projects    列出本机已登记的设计项目
  design-parts context <任务...> [--project 项目名或目录] [--limit N]
                                     本机查设计选择（含 active/superseded 状态）、已确认预览、实现及组件。只读，不写调用日志。
  design-parts search <检索词...> [--limit N] [--status 已验收,可参考] [--ready]
                                     检索零件（中文优先；不给词 = 全量发明表，加 --ready 只看已封装独立组件的现役件）。默认回前 ${DEFAULT_LIMIT} 条。
                                     结果带 ready、problemGroup、status（已验收 / 可参考 / 复刻）、coverage（覆盖查询几成）、fragmentOnly（只沾片段）
  design-parts get <note#anchor|note>  取零件完整说明（机制、参数、index.html 路径、关键帧图片路径）
  design-parts source <note>         取笔记来源 README 与来源 URL
  design-parts used <note#anchor> [一句话说明]
                                     零件真的用进代码后记一笔（只写本机调用记录）
  design-parts refs <检索词...> [--limit N]
                                     查参考站目录（外部网站：组件库、动效、灵感图库、落地页…）；不给词 = 全部
  design-parts studio [检索词...] [--type essay|token|work|audio|kit|note|prompt] [--limit N]
                                     统一检索 Studio 本地创作资产（默认排除 prompt 风格提示词，需查看时加 --type prompt）；不给词 = 总览
  design-parts asset <id>            取单条 Studio 资产完整内容（CSS 变量、套件使用手册、音色路径、笔记正文或提示词）
  design-parts build                 重新生成 Studio 网站 living/index.html（改了 INDEX、part.json 或参考站后运行）
  design-parts open [--port N]       在浏览器打开零件库网站（需要时自动起本机服务，默认端口 ${DEFAULT_PORT}）
  design-parts serve [--port N]      只起本机服务，不打开浏览器（前台运行，Ctrl+C 停）

数据源: 仓库内置 living/ 为全部可复用组件唯一真源；本机存在 ~/Desktop/AI工作资料/Design note 时自动只读挂载历史研究笔记与媒体素材（设 DESIGN_NOTES_PATH=none 可强制纯独立模式）
调用记录: DESIGN_PARTS_LOG（默认 ~/.local/state/design-parts/calls.jsonl，设为 off 关闭）`;

const warn = (msg) => console.error(`[design-parts] warning: ${msg}`);
const LOG_PATH =
  process.env.DESIGN_PARTS_LOG ?? path.join(os.homedir(), ".local", "state", "design-parts", "calls.jsonl");

function logCall(tool, args, ms, result) {
  if (LOG_PATH === "off") return;
  try {
    fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
    fs.appendFileSync(
      LOG_PATH,
      JSON.stringify({
        ts: new Date().toISOString(),
        session: randomUUID(),
        client: "cli",
        project: path.basename(process.cwd()),
        tool,
        args,
        ms: Math.round(ms),
        ...result,
      }) + "\n"
    );
  } catch (e) {
    warn(`调用记录写入失败: ${e.message}`);
  }
}

function out(data) {
  process.stdout.write(JSON.stringify(data, null, 2) + "\n");
}
function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

const [cmd, ...rest] = process.argv.slice(2);
if (!cmd || cmd === "-h" || cmd === "--help" || cmd === "help") {
  console.log(HELP);
  process.exit(cmd ? 0 : 2);
}

let resolved;
try {
  resolved = resolveRoot();
} catch (e) {
  fail(e.message);
}

const t0 = performance.now();
switch (cmd) {
  case "context": {
    if (rest.length === 1 && rest[0] === "--projects") {
      const { designProjects } = await import("./design-context.js");
      out(designProjects(resolved));
      break;
    }
    const words = [], opts = {};
    for (let i = 0; i < rest.length; i++) {
      const arg = rest[i];
      if (arg === "--") { words.push(...rest.slice(i + 1)); break; }
      if (arg === "--limit") opts.limit = Number(rest[++i]);
      else if (arg === "--project") {
        if (!rest[i + 1] || rest[i + 1].startsWith("--")) fail("缺少项目名或目录", 2);
        opts.project = rest[++i];
      } else if (arg.startsWith("--")) fail("未知选项 " + arg, 2);
      else words.push(arg);
    }
    try {
      const { designContext } = await import("./design-context.js");
      out(await designContext({ ...opts, query: words.join(" ") }, resolved));
    } catch (error) { fail(error.message, 2); }
    break;
  }
  case "search": {
    const words = [];
    const opts = {};
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] === "--limit") opts.limit = Number.parseInt(rest[++i], 10);
      else if (rest[i] === "--status") opts.status = (rest[++i] ?? "").split(/[,，]/).filter(Boolean);
      else if (rest[i] === "--ready") opts.readyOnly = true;
      else words.push(rest[i]);
    }
    const query = words.join(" ");
    const res = search(resolved, query, warn, opts);
    logCall("search_parts", { query, ...opts }, performance.now() - t0, {
      total: res.total,
      unmatched: res.unmatched,
      top: res.results.slice(0, 5).map((e) => (e.anchor ? `${e.note}#${e.anchor}` : e.note)),
    });
    out(res);
    break;
  }
  case "get": {
    const id = rest[0];
    if (!id) fail('缺少参数 id，如 "spine#dot" 或 "bento"', 2);
    const res = getPart(resolved, id, warn);
    if (res.error) {
      logCall("get_part", { id }, performance.now() - t0, { error: true });
      fail(res.error);
    }
    const { framePaths = [], ...fields } = res;
    logCall("get_part", { id }, performance.now() - t0, { frames: framePaths.length, hasCode: Boolean(fields.code) });
    out({ ...fields, framePaths });
    break;
  }
  case "source": {
    const name = rest[0];
    if (!name) fail('缺少参数 name，如 "bento"', 2);
    const res = getSource(resolved, name, warn);
    logCall("get_source", { name }, performance.now() - t0, { error: Boolean(res.error) });
    if (res.error) fail(res.error);
    out(res);
    break;
  }
  case "used": {
    const id = rest[0];
    if (!id) fail('缺少参数 id，如 "spine#dot"', 2);
    const note = rest.slice(1).join(" ") || undefined;
    logCall("report_used", { id, note }, performance.now() - t0, {});
    out({ ok: true, id });
    break;
  }
  case "refs": {
    const words = [];
    const opts = {};
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] === "--limit") opts.limit = Number.parseInt(rest[++i], 10);
      else words.push(rest[i]);
    }
    const res = searchReferences(resolved, words.join(" "), opts);
    logCall("search_references", { query: words.join(" ") }, performance.now() - t0, { total: res.total });
    out(res);
    break;
  }
  case "studio": {
    const words = [];
    const opts = {};
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] === "--limit") opts.limit = Number.parseInt(rest[++i], 10);
      else if (rest[i] === "--type") opts.type = rest[++i];
      else words.push(rest[i]);
    }
    if (opts.type) {
      const bad = String(opts.type)
        .split(/[,，\s]+/)
        .filter(Boolean)
        .filter((t) => !STUDIO_TYPES.includes(t.toLowerCase()));
      if (bad.length) fail(`未知资产类型 "${bad.join(",")}"，可用：${STUDIO_TYPES.join(", ")}`, 2);
    }
    const query = words.join(" ");
    const res = searchStudio(resolved, query, opts);
    logCall("search_studio", { query, ...opts }, performance.now() - t0, {
      total: res.total,
      top: res.results.slice(0, 5).map((r) => r.id),
    });
    out(res);
    break;
  }
  case "asset": {
    const id = rest[0];
    if (!id) fail('缺少参数 id，如 "token:warm-paper-desktop" 或 "kit:web-streaming-markdown-ui"', 2);
    const res = getStudioAsset(resolved, id);
    if (res.error) {
      logCall("get_studio_asset", { id }, performance.now() - t0, { error: true });
      out(res);
      process.exit(1);
    }
    logCall("get_studio_asset", { id, type: res.type }, performance.now() - t0, { type: res.type });
    out(res);
    break;
  }
  case "build": {
    const res = buildGallery(resolved);
    out(res);
    break;
  }
  case "serve": {
    if (!fs.existsSync(path.join(resolved.livingDir, "index.html"))) buildGallery(resolved);
    const port = rest[0] === "--port" ? Number(rest[1]) : DEFAULT_PORT;
    await startServer(resolved, port);
    console.log(`Studio 本机服务已启动：http://127.0.0.1:${port}/living/index.html（Ctrl+C 停止）`);
    break;
  }
  case "open": {
    if (!fs.existsSync(path.join(resolved.livingDir, "index.html"))) buildGallery(resolved);
    const port = rest[0] === "--port" ? Number(rest[1]) : DEFAULT_PORT;
    const url = `http://127.0.0.1:${port}/living/index.html`;
    if (!(await isServing(port, resolved))) {
      // 后台起服务，命令本身马上返回
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url), "serve", "--port", String(port)], {
        detached: true,
        stdio: "ignore",
        env: { ...process.env, DESIGN_PARTS_LOG: "off" },
      });
      child.unref();
      for (let i = 0; i < 30 && !(await isServing(port, resolved)); i++) await new Promise((r) => setTimeout(r, 100));
      if (!(await isServing(port, resolved))) fail(`本机服务没能在端口 ${port} 启动，可能端口被占用：换一个，design-parts open --port 4181`);
    }
    try {
      execFileSync("open", ["-a", "ego lite", url], { stdio: "ignore" }); // 用户默认用 ego 浏览器看本地预览
    } catch {
      try { execFileSync("open", [url], { stdio: "ignore" }); } catch {}
    }
    out({ url });
    break;
  }
  default:
    fail(`未知命令 "${cmd}"\n\n${HELP}`, 2);
}
