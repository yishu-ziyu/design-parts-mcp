#!/usr/bin/env node
// design-parts CLI — 与 MCP server 共用 library.js，给只用 shell 的 Agent 调用。
// 用法见 design-parts --help。输出 JSON；get 的关键帧图片输出为文件路径（framePaths）。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { resolveRoot, search, getPart, getSource, DEFAULT_LIMIT } from "./library.js";

const HELP = `design-parts — 本地设计零件库 CLI

用法:
  design-parts search <检索词...> [--limit N] [--status 已验收,可参考]
                                     检索零件（中文优先；不给词 = 全量发明表）。默认回前 ${DEFAULT_LIMIT} 条。
                                     结果带 status（已验收 / 可参考 / 复刻）、coverage（覆盖查询几成）、fragmentOnly（只沾片段）
  design-parts get <note#anchor|note>  取零件完整说明（机制、参数、index.html 路径、关键帧图片路径）
  design-parts source <note>         取笔记来源 README 与来源 URL
  design-parts used <note#anchor> [一句话说明]
                                     零件真的用进代码后记一笔（只写本机调用记录）

数据源: DESIGN_NOTES_PATH（未设置时用仓库内置 library/ 快照）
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
  case "search": {
    const words = [];
    const opts = {};
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] === "--limit") opts.limit = Number.parseInt(rest[++i], 10);
      else if (rest[i] === "--status") opts.status = (rest[++i] ?? "").split(/[,，]/).filter(Boolean);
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
  default:
    fail(`未知命令 "${cmd}"\n\n${HELP}`, 2);
}
