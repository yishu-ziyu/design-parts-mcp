// test.mjs — 真实验收：spawn 真实 server 子进程，走 stdio JSON-RPC。
// 两种数据路径各跑一遍：独立仓库模式（DESIGN_NOTES_PATH=none）+ 本机联合模式（挂接本地 Design note）。
// 输出断言计数（N/N passed），任何失败以非零码退出。
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_NOTES = process.env.DESIGN_NOTES_PATH || path.join(os.homedir(), "Desktop", "AI工作资料", "Design note");
const TIMEOUT = 15000;

const TEST_LOG = path.join(os.tmpdir(), `design-parts-test-${process.pid}.jsonl`);

class RpcClient {
  constructor(env) {
    const childEnv = { ...process.env };
    if (env.DESIGN_NOTES_PATH) childEnv.DESIGN_NOTES_PATH = env.DESIGN_NOTES_PATH;
    else delete childEnv.DESIGN_NOTES_PATH;
    childEnv.DESIGN_PARTS_LOG = TEST_LOG; // 测试不能写进真实调用记录
    this.child = spawn(process.execPath, ["server/index.js"], { cwd: REPO_ROOT, env: childEnv });
    this.buf = "";
    this.pending = new Map();
    this.nextId = 1;
    this.stderr = [];
    this.child.stdout.setEncoding("utf8");
    this.child.stdout.on("data", (d) => this._onData(d));
    this.child.stderr.setEncoding("utf8");
    this.child.stderr.on("data", (d) => this.stderr.push(d));
    this.child.on("exit", (code) => this.exitCode = code);
  }

  _onData(d) {
    this.buf += d;
    let idx;
    while ((idx = this.buf.indexOf("\n")) !== -1) {
      const line = this.buf.slice(0, idx).trim();
      this.buf = this.buf.slice(idx + 1);
      if (!line) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        continue;
      }
      if (msg.id !== undefined && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      }
    }
  }

  send(method, params) {
    const id = this.nextId++;
    const payload = { jsonrpc: "2.0", id, method, params };
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timeout waiting for ${method}`)), TIMEOUT);
      this.pending.set(id, {
        resolve: (r) => {
          clearTimeout(timer);
          resolve(r);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      this.child.stdin.write(JSON.stringify(payload) + "\n");
    });
  }

  notify(method, params) {
    this.child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n");
  }

  async callTool(name, args) {
    const res = await this.send("tools/call", { name, arguments: args });
    const text = res.content?.find((c) => c.type === "text")?.text ?? "";
    return { res, text, isError: Boolean(res.isError) };
  }

  json(text) {
    return JSON.parse(text);
  }

  close() {
    this.child.stdin.end();
    this.child.kill("SIGTERM");
  }
}

function makeT(label) {
  let pass = 0;
  const failures = [];
  return {
    assert(cond, name, actual = "") {
      if (cond) pass++;
      else failures.push({ name, actual: String(actual).slice(0, 300) });
    },
    get pass() {
      return pass;
    },
    get failures() {
      return failures;
    },
    get total() {
      return pass + failures.length;
    },
    label,
  };
}

async function runSuite(envLabel, env) {
  const t = makeT(envLabel);
  const c = new RpcClient(env);
  try {
    // 1. initialize 握手
    const init = await c.send("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "design-parts-mcp-test", version: "0.0.0" },
    });
    t.assert(init.serverInfo?.name === "design-parts-mcp", "initialize 返回 serverInfo.name=design-parts-mcp", init.serverInfo);
    t.assert(Boolean(init.capabilities?.tools), "initialize 声明 tools 能力", init.capabilities);
    c.notify("notifications/initialized", {});

    // 2. tools/list：恰好 6 个，schema 完整
    const list = await c.send("tools/list", {});
    const tools = list.tools ?? [];
    const names = tools.map((x) => x.name).sort();
    t.assert(
      names.length === 6 && names.join(",") === "get_part,get_source,get_studio_asset,report_used,search_parts,search_studio",
      "tools/list 恰好 6 个工具",
      names.join(",")
    );
    const byName = Object.fromEntries(tools.map((x) => [x.name, x]));
    for (const [tool, param] of [["search_parts", "query"], ["get_part", "id"], ["get_source", "name"], ["search_studio", "query"], ["get_studio_asset", "id"]]) {
      const schema = byName[tool]?.inputSchema;
      t.assert(
        schema?.properties?.[param]?.type === "string" && Array.isArray(schema?.required) && schema.required.includes(param),
        `${tool}.inputSchema.${param} 必填且为 string`,
        JSON.stringify(schema?.required)
      );
      t.assert(typeof byName[tool]?.description === "string" && byName[tool].description.length > 30, `${tool} description 非空`, byName[tool]?.description);
    }

    const isUnified = Boolean(env.DESIGN_NOTES_PATH && !["none", "off"].includes(env.DESIGN_NOTES_PATH));

    // 3. 基础组件检索（两种模式均命中仓库自带 living/ 组件）
    const sw = await c.callTool("search_parts", { query: "滑块" });
    const swj = c.json(sw.text);
    t.assert(!sw.isError && swj.results?.some((r) => r.note === "wake-slider"), "search_parts(滑块) 命中 wake-slider", sw.text.slice(0, 120));
    const swMulti = c.json((await c.callTool("search_parts", { query: "滑块 xyzzy" })).text);
    t.assert(swMulti.results?.some((r) => r.note === "wake-slider") && swMulti.unmatched?.includes("xyzzy"), "search_parts(多词) 命中任一词并报告未命中的词", JSON.stringify(swMulti.unmatched));

    // 4. search_parts("") 返回全量发明表
    const s0 = await c.callTool("search_parts", { query: "" });
    const s0j = c.json(s0.text);
    t.assert(s0j.results?.length >= 100 && s0j.results.every((r) => r.type === "invention"), "search_parts(空) 返回全量发明表(≥100)", s0j.results?.length);

    // 5. get_part("spine#dot") 光点机制参数
    const p = await c.callTool("get_part", { id: "spine#dot" });
    const pj = c.json(p.text);
    t.assert(pj.note === "spine" && pj.anchor === "dot", "get_part(spine#dot) note/anchor 正确", p.text.slice(0, 120));
    t.assert((pj.description ?? "").includes("光点"), "get_part(spine#dot) 返回光点说明", (pj.description ?? "").slice(0, 80));
    t.assert(Array.isArray(pj.params) && pj.params.length > 0, "get_part(spine#dot) 返回关键参数", JSON.stringify(pj.params));
    t.assert(path.isAbsolute(pj.indexHtmlPath ?? "") && pj.indexHtmlPath.endsWith(path.join("spine", "index.html")), "get_part 返回 index.html 绝对路径", pj.indexHtmlPath);

    // 6. get_source("tool-approval") 含 GitHub 来源 URL
    const g = await c.callTool("get_source", { name: "tool-approval" });
    const gj = c.json(g.text);
    t.assert(typeof gj.readme === "string" && gj.readme.includes("vercel/ai-elements"), "get_source(tool-approval) 返回完整 README", (gj.sourceUrl ?? "").slice(0, 80));
    t.assert((gj.sourceUrl ?? "").startsWith("https://"), "get_source(tool-approval) 提取来源 URL", gj.sourceUrl);

    // 7. 错误处理：未知笔记返回 isError
    const bad = await c.callTool("get_source", { name: "no-such-note" });
    t.assert(bad.isError && bad.text.includes("找不到笔记"), "get_source(未知笔记) 返回 isError", bad.text.slice(0, 80));

    // 8. bare 笔记名 get_part("flood") + 独立组件检索（两种模式都生效）
    const fp = c.json((await c.callTool("get_part", { id: "flood" })).text);
    t.assert(fp.anchors?.some((a) => a.anchor === "#card"), "get_part(flood) 列出 part.json 的锚点", fp.anchors?.length);
    const pf = c.json((await c.callTool("get_part", { id: "press-feedback#buttons" })).text);
    t.assert(
      Boolean(pf.componentPath) && fs.existsSync(pf.componentPath) && pf.ready === true && pf.problemGroup === "基础控件",
      "get_part(press-feedback#buttons) 返回存在的 componentPath、ready=true 与组件分类",
      JSON.stringify({ path: pf.componentPath, ready: pf.ready, group: pf.problemGroup })
    );

    if (isUnified) {
      // 历史研究笔记（存于本机 Design note/living/）在联合模式下自动合并可查
      const s = await c.callTool("search_parts", { query: "镜头" });
      t.assert(!s.isError && s.text.includes("bento") && s.text.includes("镜头"), "search_parts(镜头) 命中本机历史笔记 bento", s.text.slice(0, 120));
      const sentence = c.json((await c.callTool("search_parts", { query: "给首页做一个镜头巡游的动效，要有弹性" })).text);
      t.assert(sentence.results?.[0]?.note === "bento", "search_parts(长句) 把 bento 排在第一", JSON.stringify(sentence.results?.slice(0, 2)));
      t.assert(sentence.results.length <= 8, "search_parts(长句) 默认最多返回 8 条", sentence.results.length);
      const gb = c.json((await c.callTool("get_source", { name: "bento" })).text);
      t.assert(typeof gb.readme === "string" && gb.readme.includes("x.com/RomaTesla"), "get_source(bento) README 含 x.com 来源", (gb.sourceUrl ?? "").slice(0, 80));
      const bpj = c.json((await c.callTool("get_part", { id: "bento" })).text);
      t.assert(Array.isArray(bpj.detachables) && bpj.detachables.length === 4, "get_part(bento) 列出 4 个可拆锚点", bpj.detachables?.length);
      // 用户决定不进库的页面不能被搜到（2026-11-05）
      const hid = c.json((await c.callTool("search_parts", { query: "全息 等高线" })).text);
      t.assert(!hid.results.some((r) => r.note === "holographic-instrument"), "未登记的页面不进搜索结果", hid.results.length);
      const logged = fs.readFileSync(TEST_LOG, "utf8").trim().split("\n").map((l) => JSON.parse(l));
      t.assert(
        logged.some((r) => r.tool === "search_parts" && r.client === "design-parts-mcp-test" && Array.isArray(r.top)),
        "搜索调用写进调用记录，带客户端名和结果",
        logged.length
      );
      // 用户报告：只沾片段的条目占满结果，「底部抽屉」返回 60 条（2026-11-05）
      const dr = c.json((await c.callTool("search_parts", { query: "底部抽屉" })).text);
      t.assert(
        dr.results.length <= 20 && !dr.results.some((r) => r.matched.length === 1 && r.matched[0] === "底部"),
        "只沾「底部」的条目不进结果",
        dr.results.length
      );
      // 用户报告：同一个锚点在结果里出现两次（2026-11-05）
      const keys = dr.results.map((r) => `${r.note}#${r.anchor ?? ""}`);
      t.assert(new Set(keys).size === keys.length, "搜索结果里同一个锚点只出现一次", keys.length);
      // 参考站目录：零件检索后面附上相关外部网站，「待确认」的不附（2026-12-03）
      const tr = c.json((await c.callTool("search_parts", { query: "转场" })).text);
      t.assert(
        Array.isArray(tr.references) && tr.references.some((r) => r.name === "Transitions.dev") && tr.references.length <= 3,
        "search_parts(转场) 附上参考站 Transitions.dev，最多 3 个",
        JSON.stringify(tr.references?.map((r) => r.name))
      );
      t.assert(!tr.references.some((r) => r.kind === "待确认"), "附带的参考站不含「待确认」", tr.references.length);
      const referenceSentence = c.json((await c.callTool("search_parts", {
        query: "读者需要从回答切换到原文核查出处",
      })).text);
      t.assert(
        referenceSentence.references?.some(s => s.url === "https://www.diabrowser.com/parallax"),
        "中文需求可以找到原文核查示例",
        JSON.stringify(referenceSentence.references?.map(s => s.name))
      );
      const unrelatedReference = c.json((await c.callTool("search_parts", { query: "明天杭州天气怎么样" })).text);
      t.assert(unrelatedReference.references?.length === 0, "无关问题不附带设计参考", unrelatedReference.references?.length);
      // 检索回归保护：避免「目录」误伤、同义词抢走字面原词以及中文长词切出废片段
      const toc = c.json((await c.callTool("search_parts", { query: "页内目录" })).text);
      t.assert(
        toc.results?.slice(0, 3).some((r) => ["building-explainer", "transcript-reader"].includes(r.note)) &&
          !toc.results?.slice(0, 3).some((r) => ["chat-composer", "agent-finder", "repo-map"].includes(r.note)),
        "search_parts(页内目录) 不被文件目录类组件占满",
        JSON.stringify(toc.results?.slice(0, 3).map((r) => r.note))
      );
      const reviewCheck = c.json((await c.callTool("search_parts", { query: "清单 表格 状态标签 审阅 核对" })).text);
      t.assert(
        !reviewCheck.unmatched?.includes("核对"),
        "字面原词「核对」不被「审阅」同义词抢走而误报未命中",
        JSON.stringify(reviewCheck.unmatched)
      );
      const typed = c.json((await c.callTool("search_parts", { query: "文字逐字出现" })).text);
      t.assert(
        typed.results?.slice(0, 3).every((r) => r.fragmentOnly === false),
        "中文连续词「文字逐字出现」前 3 条不靠废片段凑数",
        JSON.stringify(typed.results?.slice(0, 3).map((r) => ({ note: r.note, matched: r.matched, frag: r.fragmentOnly })))
      );
      // 路径完整性回归：get_part 返回的入口页面与关键帧图片必须真实存在（MCP 侧不得因读图 ENOENT 报错）
      const ciMcp = await c.callTool("get_part", { id: "compress-images#compressor" });
      const { getPart: getPartDirect, resolveRoot: resolveRootForFrames } = await import("../server/library.js");
      const ci = getPartDirect(resolveRootForFrames(env.DESIGN_NOTES_PATH), "compress-images#compressor");
      t.assert(
        !ciMcp.isError && Array.isArray(ci.framePaths) && ci.framePaths.length === 4 && ci.framePaths.every((f) => fs.existsSync(f)),
        "get_part(compress-images#compressor) 返回 4 个真实存在的关键帧路径且 MCP 读图不报错",
        JSON.stringify({ isError: ciMcp.isError, framePaths: ci.framePaths })
      );
      const mf = c.json((await c.callTool("get_part", { id: "minifolio#drop" })).text);
      const trPart = c.json((await c.callTool("get_part", { id: "triage#toolbar" })).text);
      t.assert(
        fs.existsSync(mf.indexHtmlPath ?? "") && fs.existsSync(trPart.indexHtmlPath ?? ""),
        "get_part(minifolio#drop / triage#toolbar) 不再返回缺失的 replica.html",
        JSON.stringify({ mf: mf.indexHtmlPath, tr: trPart.indexHtmlPath })
      );
      // 网站生成：数据内联、卡片数与参考站数对得上，写到临时文件不碰正式页面
      const { buildGallery } = await import("../server/gallery.js");
      const { resolveRoot } = await import("../server/library.js");
      const tmpOut = path.join(os.tmpdir(), `design-parts-gallery-${process.pid}.html`);
      const built = buildGallery(resolveRoot(env.DESIGN_NOTES_PATH), { out: tmpOut });
      const html = fs.readFileSync(tmpOut, "utf8");
      fs.rmSync(tmpOut);
      t.assert(
        built.onWall === 122 && built.readyCount >= 121 && built.sites > 50 && html.includes("window.PARTS = ") && !html.includes("/*__DATA__*/"),
        "build 生成网站：122 个上墙组件数据已内联",
        JSON.stringify(built)
      );
      // 防止前端脚本出现语法错误导致页面空白（真实回归防护）
      const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
      let jsSyntaxOk = inlineScripts.length >= 2;
      let jsSyntaxErr = "";
      for (const code of inlineScripts) {
        try { new Function(code); } catch (err) { jsSyntaxOk = false; jsSyntaxErr = err.message; break; }
      }
      t.assert(jsSyntaxOk, "生成的 Studio 页面内联脚本全部通过 JS 语法解析", jsSyntaxErr);
      // 全量专业化校验：全部上墙零件含变体下拉、深色支持、产品文案与可交付源码，且至少 121 个已封装独立组件
      const dataMatch = html.match(/window\.PARTS = (\{[\s\S]*?\});\n<\/script>/);
      const galleryData = dataMatch ? JSON.parse(dataMatch[1]) : null;
      const missingMeta = (galleryData?.parts ?? []).filter(
        (x) =>
          !(
            x?.supportsDark &&
            x?.pitch &&
            x?.scenarios?.length &&
            x?.controls?.some((k) => k.type === "select") &&
            ((x?.component?.tag && x?.component?.install && x?.component?.usage) || (x?.code?.length ?? 0) > 0)
          )
      );
      const readyCompCount = (galleryData?.parts ?? []).filter(
        (x) => x?.component?.tag && x?.component?.install && x?.component?.usage
      ).length;
      t.assert(
        galleryData?.parts?.length === 122 && readyCompCount >= 121 && missingMeta.length === 0,
        "全部 122 个上墙零件含变体下拉、深色支持、产品文案与源码，且 ≥121 个含完整独立组件元数据",
        JSON.stringify({ total: galleryData?.parts?.length, readyCompCount, missing: missingMeta.map((x) => x.id) })
      );
      const { PROBLEM_GROUPS } = await import("../server/library.js");
      const { parsePartProvenance } = await import("../server/gallery.js");
      const validGroups = new Set(PROBLEM_GROUPS.map((g) => g.id));
      const readyList = c.json((await c.callTool("search_parts", { query: "", readyOnly: true })).text);
      t.assert(
        readyList.readyOnly === true &&
        readyList.results.length >= 30 &&
        readyList.results.every((r) => r.ready === true && validGroups.has(r.problemGroup)),
        "search_parts(空, readyOnly=true) 只返回已封装独立组件且全部带有效组件分类",
        JSON.stringify({ total: readyList.total, sample: readyList.results.slice(0, 2) })
      );
      const readyDrag = c.json((await c.callTool("search_parts", { query: "拖动", readyOnly: true })).text);
      t.assert(
        readyDrag.results.length > 0 && readyDrag.results.every((r) => r.ready === true),
        "search_parts(拖动, readyOnly=true) 严格过滤未封装条目",
        JSON.stringify(readyDrag.results.map((r) => ({ id: `${r.note}#${r.anchor}`, ready: r.ready })))
      );
      t.assert(
        (galleryData?.problemGroups?.length ?? 0) === PROBLEM_GROUPS.length &&
        (galleryData?.parts ?? []).every((p) => validGroups.has(p.problemGroup)),
        `构建数据含 ${PROBLEM_GROUPS.length} 个组件分类，且全部上墙组件归组完整`,
        JSON.stringify((galleryData?.parts ?? []).filter((p) => !validGroups.has(p.problemGroup)).map((p) => p.id))
      );
      const pOwn = parsePartProvenance("本机自有原型，采用 MIT 许可发布。");
      const pOssSingle = parsePartProvenance("开源移植自 vercel/ai-elements（https://github.com/vercel/ai-elements，Apache-2.0）。");
      const pOssDual = parsePartProvenance("开源移植自 kvnkld/aicss（https://github.com/kvnkld/aicss，MIT）与 vercel/ai-elements（https://github.com/vercel/ai-elements，Apache-2.0）。");
      const pVisual = parsePartProvenance("视觉与交互参考 affectui.com（https://affectui.com），独立重写。");
      const ownIds = ["drag-panel#panel", "press-feedback#buttons", "someday#sheet"];
      const ownOk = ownIds.every((id) => {
        const hit = (galleryData?.parts ?? []).find((x) => x.id === id);
        return !hit || (hit.provenance?.tier === "own" && hit.provenance?.label === "自研原创");
      });
      const ossParts = (galleryData?.parts ?? []).filter((x) => x.provenance?.label === "开源移植");
      const ossPartsOk = ossParts.every((x) => Boolean(x.provenance?.license) && x.provenance?.author && x.provenance.author !== "github.com");
      const toolApprovalPart = (galleryData?.parts ?? []).find((x) => x.id === "tool-approval#card");
      const reasoningPart = (galleryData?.parts ?? []).find((x) => x.id === "reasoning-effort#picker");
      const toolApprovalOk =
        !toolApprovalPart ||
        (toolApprovalPart.provenance?.label === "开源移植" &&
          toolApprovalPart.provenance?.author === "vercel/ai-elements" &&
          toolApprovalPart.provenance?.license === "Apache-2.0");
      const reasoningOk =
        !reasoningPart ||
        (reasoningPart.provenance?.label === "开源移植" &&
          reasoningPart.provenance?.author === "kvnkld/aicss + vercel/ai-elements" &&
          reasoningPart.provenance?.license === "MIT / Apache-2.0");
      t.assert(
        pOwn.tier === "own" && pOwn.label === "自研原创" &&
        pOssSingle.label === "开源移植" && pOssSingle.author === "vercel/ai-elements" && pOssSingle.license === "Apache-2.0" &&
        pOssDual.label === "开源移植" && pOssDual.author === "kvnkld/aicss + vercel/ai-elements" && pOssDual.license === "MIT / Apache-2.0" &&
        pVisual.label === "机制重写" && !pVisual.license &&
        ownOk && ossPartsOk && toolApprovalOk && reasoningOk,
        "开源移植归属解析支持单/双许可与 GitHub 仓库作者提取，且不误伤自有 MIT 组件",
        JSON.stringify({ pOwn, pOssSingle, pOssDual, pVisual, ownOk, ossCount: ossParts.length, toolApprovalProv: toolApprovalPart?.provenance, reasoningProv: reasoningPart?.provenance })
      );
      // Studio 统一入口资产校验（去重与四级归属校验：无 DESK 录屏刷屏、ui-morph-kit 3 配色合并为 1 卡、无未核实出处复刻、无音色测试草稿）
      const st = galleryData?.studio ?? {};
      t.assert(
        (st.works?.length ?? 0) >= 20 && (st.tokens?.length ?? 0) >= 6 && (st.promptCount ?? 0) >= 15 && (st.audio?.length ?? 0) >= 4 && (st.kits?.length ?? 0) >= 5 && (st.notes?.length ?? 0) >= 8,
        "Studio 聚合数据覆盖精简后的作品、令牌、音色、套件、笔记及底层模板计数",
        JSON.stringify({ works: st.works?.length, tokens: st.tokens?.length, promptCount: st.promptCount, audio: st.audio?.length, kits: st.kits?.length, notes: st.notes?.length })
      );
      const validTiers = new Set(["own", "rebuilt", "replica", "third_party"]);
      t.assert(
        (galleryData?.parts ?? []).every((x) => validTiers.has(x?.provenance?.tier) && Boolean(x?.provenance?.author)),
        "全部上墙组件均含结构化归属等级与原作者字段",
        JSON.stringify((galleryData?.parts ?? []).filter((x) => !validTiers.has(x?.provenance?.tier)).map((x) => x.id))
      );
      t.assert(
        (st.works ?? []).every((w) => validTiers.has(w?.provenance?.tier) && Boolean(w?.provenance?.author)) &&
        (st.works ?? []).filter((w) => w.provenance?.tier === "replica").every((w) => /^https:\/\//.test(w.provenance?.url ?? "") && Boolean(w.provenance?.boundary)),
        "全部作品含归属分级，且每条第三方临摹均带已核实 https 原出处链接与使用边界",
        JSON.stringify((st.works ?? []).filter((w) => w.provenance?.tier === "replica").map((w) => ({ id: w.id, url: w.provenance?.url })))
      );
      const morphCard = (st.works ?? []).find((w) => w.id === "morph:ui-morph-kit");
      t.assert(
        !(st.works ?? []).some((w) => w.id.startsWith("rec:")) &&
        (st.works ?? []).filter((w) => w.id.startsWith("morph:")).length === 1 &&
        (morphCard?.variants?.length ?? 0) === 3,
        "去重生效：6 条 DESK 重复录屏已摘牌，ui-morph-kit 3 配色合并为 1 卡 3 变体",
        JSON.stringify({ recs: (st.works ?? []).filter((w) => w.id.startsWith("rec:")).length, morphVariants: morphCard?.variants?.length ?? 0 })
      );
      const round2Ids = [
        "wb:untitled-toaster-replica/Untitled-Toaster-RECREATION-verified.html",
        "proto:upstatement_visual_canvas.html",
        "proto:animejs_layout_canvas_lab.html",
        "motion:output/economist.mp4",
        "motion:output/glitch-intro.mp4",
        "proto:wenjian-showcase.html",
        "proto:red-herring-interaction-proposal.html",
        "proto:luo-typography-preview.html",
        "poster:ai-assistant-x-bookmarks",
        "poster:shenzhen-journal-20261024",
        "videoref:own-do-research-promo-98s.mp4",
        "videoref:ref-swiftui-streaming-genui.mp4",
      ];
      t.assert(
        round2Ids.every((id) => (st.works ?? []).some((w) => w.id === id)),
        "第二与第三轮归拢的原型、研究海报墙、动效成片与外部视频参考已全部接入 Studio",
        JSON.stringify(round2Ids.filter((id) => !(st.works ?? []).some((w) => w.id === id)))
      );
      const pdfNotes = (st.notes ?? []).filter((n) => n.format === "pdf");
      const mechWorks = (st.works ?? []).filter((w) => w.kind === "交互机制");
      const livingWorks = (st.works ?? []).filter((w) => w.kind === "活标本");
      t.assert(
        pdfNotes.length >= 6 &&
        (st.notes ?? []).length >= 49 &&
        (st.kits ?? []).length >= 11 &&
        mechWorks.length >= 17 &&
        livingWorks.length >= 15 &&
        (st.tokens ?? []).some((tk) => tk.id === "token:botanical-cream-paper") &&
        (st.tokens ?? []).some((tk) => tk.id === "token:stylus-sage-paper"),
        "手册 PDF(≥6)、精选笔记(≥49)、视觉套件(≥11)、A 档交互机制(≥17)、活标本归档(≥15)与轻绿纸面色板均已接入 Studio",
        JSON.stringify({ pdfs: pdfNotes.length, notes: st.notes?.length, kits: st.kits?.length, mechs: mechWorks.length, living: livingWorks.length, tokens: st.tokens?.length })
      );
      t.assert(
        !(st.audio ?? []).some((a) => a.file.includes("测试")) &&
        (st.audio ?? []).every((a) => validTiers.has(a?.provenance?.tier) && Boolean(a?.provenance?.author)) &&
        (st.tokens ?? []).every((tk) => validTiers.has(tk?.provenance?.tier) && Boolean(tk?.provenance?.author)) &&
        (st.notes ?? []).every((n) => validTiers.has(n?.provenance?.tier) && Boolean(n?.provenance?.author)),
        "音色已剔除测试草稿，且音色、令牌、笔记均带完整归属与出处信息",
        JSON.stringify({ audio: (st.audio ?? []).map((a) => a.file) })
      );
      t.assert(
        (st.tokens ?? []).every((tk) => tk.specs?.length > 0 && tk.swatches?.length > 0 && /^token:[a-z0-9_-]+$/.test(tk.id)),
        "每套配色令牌含完整色块、变量说明及无空格 ASCII ID",
        JSON.stringify((st.tokens ?? []).map((tk) => ({ id: tk.id, specs: tk.specs?.length })))
      );
      // MCP search_studio & get_studio_asset 端到端实测（含默认排除 prompt、文章检索与 publicSafe 红线）
      const stOverview = c.json((await c.callTool("search_studio", { query: "" })).text);
      t.assert(
        stOverview.total >= 50 &&
        stOverview.counts?.essay >= 3 &&
        stOverview.counts?.token >= 6 &&
        stOverview.counts?.kit >= 5 &&
        stOverview.counts?.prompt >= 15 &&
        (stOverview.excludedDefaultTypes ?? []).includes("prompt") &&
        stOverview.results.every((r) => r.type !== "prompt"),
        "search_studio(空) 返回含文章的资产总览，并默认将 prompt 移出检索结果",
        JSON.stringify({ counts: stOverview.counts, excluded: stOverview.excludedDefaultTypes })
      );
      const stPromptDefault = c.json((await c.callTool("search_studio", { query: "风格 提示词" })).text);
      t.assert(
        stPromptDefault.results.every((r) => r.type !== "prompt"),
        "search_studio 未指定 type 时绝不返回 prompt 风格提示词",
        JSON.stringify(stPromptDefault.results.map((r) => r.id))
      );
      const stPromptExplicit = c.json((await c.callTool("search_studio", { query: "", type: "prompt" })).text);
      t.assert(
        stPromptExplicit.results.length >= 15 && stPromptExplicit.results.every((r) => r.type === "prompt" && r.publicSafe === false),
        "search_studio 显式传 type=prompt 时仍可查询且全部标为 publicSafe=false",
        JSON.stringify({ total: stPromptExplicit.total })
      );
      const stEssay = c.json((await c.callTool("search_studio", { query: "聊天框", type: "essay" })).text);
      t.assert(
        stEssay.results?.[0]?.id === "essay:beyond-the-chatbox" && stEssay.results?.[0]?.publicSafe === true,
        "search_studio(聊天框, essay) 命中首篇交互文章且标为可公开",
        JSON.stringify(stEssay.results?.slice(0, 2))
      );
      const essayDetail = c.json((await c.callTool("get_studio_asset", { id: "essay:beyond-the-chatbox" })).text);
      t.assert(
        essayDetail.type === "essay" && essayDetail.publicSafe === true && (essayDetail.relatedParts?.length ?? 0) >= 3 && fs.existsSync(essayDetail.absPath),
        "get_studio_asset(essay:beyond-the-chatbox) 返回真实路径、关联组件与公开标记",
        JSON.stringify({ parts: essayDetail.relatedParts, absPath: essayDetail.absPath })
      );
      const wallIdSet = new Set((galleryData?.parts ?? []).map((p) => p.id));
      t.assert(
        (st.essays?.length ?? 0) >= 3 &&
        (st.essays ?? []).every((e) => (e.relatedParts ?? []).every((id) => wallIdSet.has(id))),
        "Studio 首页文章清单 ≥3 篇，且关联组件 ID 全部指向真实上墙组件",
        JSON.stringify((st.essays ?? []).map((e) => ({ id: e.id, parts: e.relatedParts })))
      );
      const stWarm = c.json((await c.callTool("search_studio", { query: "暖纸", type: "token" })).text);
      t.assert(
        stWarm.results?.[0]?.id === "token:warm-paper-desktop",
        "search_studio(暖纸, token) 精准命中桌面暖纸令牌",
        JSON.stringify(stWarm.results?.slice(0, 2))
      );
      const stKit = c.json((await c.callTool("search_studio", { query: "流式 markdown" })).text);
      t.assert(
        stKit.results?.some((r) => r.id === "kit:web-streaming-markdown-ui"),
        "search_studio(流式 markdown) 命中 Web 流式 Markdown 套件",
        JSON.stringify(stKit.results?.slice(0, 3).map((r) => r.id))
      );
      const stVoice = c.json((await c.callTool("search_studio", { query: "上秋子", type: "audio" })).text);
      t.assert(
        stVoice.results?.length === 1 && stVoice.results.every((r) => r.type === "audio" && r.publicSafe === false),
        "search_studio(上秋子, audio) 去重后精准命中定稿音色且严格标为 publicSafe=false",
        JSON.stringify(stVoice.results)
      );
      const tokDetail = c.json((await c.callTool("get_studio_asset", { id: "token:warm-paper-desktop" })).text);
      t.assert(
        tokDetail.type === "token" && tokDetail.cssVars?.includes("#f8f6f3"),
        "get_studio_asset(token:warm-paper-desktop) 返回完整 CSS 变量",
        tokDetail.cssVars?.slice(0, 80)
      );
      const lgTok = c.json((await c.callTool("get_studio_asset", { id: "token:liquid-glass" })).text);
      const cinTok = c.json((await c.callTool("get_studio_asset", { id: "token:cinematic" })).text);
      t.assert(
        lgTok.cssVars?.includes("'Instrument Serif'") &&
          !lgTok.cssVars?.includes("mix-blend-mode:;") &&
          cinTok.cssVars?.includes("'Playfair Display'") &&
          !cinTok.cssVars?.includes("--env: radial-gradient;"),
        "token 解析保留完整字体名且不输出截断非法 CSS",
        `lg=${lgTok.cssVars} | cin=${cinTok.cssVars}`
      );
      const crtCard = c.json((await c.callTool("get_studio_asset", { id: "card:样本_复古CRT企业宣传播报帧.md" })).text);
      const ghCard = c.json((await c.callTool("get_studio_asset", { id: "card:样本_GitHub开源项目仓库界面.md" })).text);
      t.assert(
        Boolean(crtCard?.prompt?.startsWith("Create a widescreen retro corporate")) && (ghCard?.prompt ?? null) === "",
        "样本卡仅从 Prompt 标题章节提取，无 Prompt 章节时返回空串",
        `crtLen=${crtCard?.prompt?.length} ghPrompt=${JSON.stringify(ghCard?.prompt)}`
      );
      const kitDetail = c.json((await c.callTool("get_studio_asset", { id: "kit:web-streaming-markdown-ui" })).text);
      t.assert(
        kitDetail.type === "kit" && kitDetail.usageGuide?.length > 100 && fs.existsSync(kitDetail.entryPath),
        "get_studio_asset(kit) 返回入口路径与完整使用手册",
        `${kitDetail.entryPath} guideLen=${kitDetail.usageGuide?.length}`
      );
      const badAsset = await c.callTool("get_studio_asset", { id: "no-such-studio-asset" });
      t.assert(badAsset.isError, "get_studio_asset(未知 ID) 返回 isError", badAsset.text.slice(0, 80));
      // B1 纯 Web Audio 界面音效库断言
      t.assert(
        (st.uiSounds?.items?.length ?? 0) === 16 && Boolean(st.uiSounds?.source),
        "Studio 注入 16 个纯 Web Audio 界面音效及完整模块源码",
        `${st.uiSounds?.items?.length ?? 0}`
      );
      const stSfx = c.json((await c.callTool("search_studio", { query: "音效", type: "audio" })).text);
      t.assert(
        stSfx.results?.some((r) => r.id === "sound:kit") && stSfx.results?.some((r) => r.id.startsWith("sound:")),
        "search_studio(音效, audio) 命中程序化音效库与单音条目",
        JSON.stringify(stSfx.results?.slice(0, 4).map((r) => r.id))
      );
      const sfxClick = c.json((await c.callTool("get_studio_asset", { id: "sound:click" })).text);
      t.assert(
        sfxClick.kind === "ui-sound" && sfxClick.publicSafe === true && sfxClick.standaloneCode?.includes("AudioContext") && fs.existsSync(sfxClick.modulePath),
        "get_studio_asset(sound:click) 返回零依赖 Web Audio 单音代码、模块路径与 publicSafe=true",
        sfxClick.modulePath ?? ""
      );
      const sfxKit = c.json((await c.callTool("get_studio_asset", { id: "sound:kit" })).text);
      t.assert(
        sfxKit.kind === "sound-kit" && sfxKit.sounds?.length === 16,
        "get_studio_asset(sound:kit) 返回全部 16 个音效清单与用法",
        sfxKit.sounds?.length
      );
      // B3 旗舰产品样板断言
      t.assert(
        st.works?.[0]?.id === "showcase:ai-reading-workbench" && st.works?.[0]?.kind === "产品样板",
        "Studio 作品栏首位展示 AI 阅读工作台组合样板",
        JSON.stringify(st.works?.[0]?.id)
      );
      const stShow = c.json((await c.callTool("search_studio", { query: "阅读 工作台 样板", type: "work" })).text);
      t.assert(
        stShow.results?.[0]?.id === "showcase:ai-reading-workbench",
        "search_studio(阅读 工作台 样板, work) 首位命中组合样板",
        JSON.stringify(stShow.results?.slice(0, 2).map((r) => r.id))
      );
      // serve.js 实测：白名单挂载 200、音频 Range 206、目录越界 403、未知挂载 404
      if (!fs.existsSync(path.join(REPO_ROOT, "living", "index.html"))) {
        buildGallery(resolveRoot(env.DESIGN_NOTES_PATH));
      }
      const { startServer } = await import("../server/serve.js");
      const srv = await startServer(env.DESIGN_NOTES_PATH, 0);
      try {
        const port = srv.address().port;
        const baseUrl = `http://127.0.0.1:${port}`;
        const firstHtml = st.works.find((w) => w.media === "html" && w.url?.startsWith("/studio-assets/"));
        const htmlRes = await fetch(baseUrl + firstHtml.url);
        t.assert(htmlRes.status === 200, "serve.js 静态挂载作品返回 200", `${htmlRes.status} ${firstHtml.url}`);
        const sfxModRes = await fetch(baseUrl + "/living/_stage/dp-ui-sounds.js");
        t.assert(
          sfxModRes.status === 200 && (sfxModRes.headers.get("content-type") ?? "").includes("javascript"),
          "serve.js 正常提供 dp-ui-sounds.js 模块（200 + JS MIME）",
          `${sfxModRes.status} ${sfxModRes.headers.get("content-type")}`
        );
        const showRes = await fetch(baseUrl + "/living/showcase/index.html");
        t.assert(showRes.status === 200, "serve.js 正常提供旗舰样板 /living/showcase/index.html（200）", showRes.status);
        const siteRes = await fetch(baseUrl + "/living/index.html");
        const siteHtml = await siteRes.text();
        t.assert(
          siteRes.status === 200 &&
          siteHtml.includes('id="f-why"') &&
          siteHtml.includes('id="f-origin"') &&
          siteHtml.includes('id="f-stream-sound"') &&
          siteHtml.includes('id="f-cheat"') &&
          siteHtml.includes('id="copyLearnMd"') &&
          siteHtml.includes('class="fn-btn"'),
          "Studio 原则页包含分步判断卡、行内术语脚注、实时曲线/并排对照演示、速查手风琴与一键复制原则",
          `status=${siteRes.status}`
        );
        t.assert(
          siteHtml.includes('id="drawer"') &&
          siteHtml.includes('id="drawerOpen"') &&
          siteHtml.includes('id="sidebarTree"') &&
          siteHtml.includes('id="topQ"') &&
          siteHtml.includes('id="essayRibbon"') &&
          siteHtml.includes('id="readyFilterBtn"') &&
          siteHtml.includes('id="articles"') &&
          siteHtml.includes('data-route="articles"') &&
          siteHtml.includes('href="#/materials"') &&
          siteHtml.includes('id="stNotes"') &&
          siteHtml.includes('id="showcaseStrip"') &&
          siteHtml.includes('id="stLocal"') &&
          !siteHtml.includes('href="#/works"'),
          "Studio 为顶栏单主导航 + 按需抽屉目录树 + 单列资料页结构（组件库·设计手记·风格·声音·资料）",
          `hasDrawer=${siteHtml.includes('id="drawer"')} hasRibbon=${siteHtml.includes('id="essayRibbon"')}`
        );
        const essayPageRes = await fetch(baseUrl + "/living/essays/beyond-the-chatbox/index.html");
        const glassPageRes = await fetch(baseUrl + "/studio-assets/gallery/demos/liquid-glass.html");
        t.assert(
          essayPageRes.status === 200 && glassPageRes.status === 200,
          "serve.js 正常提供首批独立文章页（beyond-the-chatbox 与 liquid-glass 均返回 200）",
          `essay=${essayPageRes.status} glass=${glassPageRes.status}`
        );
        const nasaRes = await fetch(baseUrl + "/studio-assets/manuals/nasa_graphics_manual_nhb_1430-2_jan_1976.pdf", { method: "HEAD" });
        t.assert(
          nasaRes.status === 200 && (nasaRes.headers.get("content-type") ?? "").includes("application/pdf"),
          "serve.js 从 studio-vault/manuals 正常提供 NASA 1976 视觉规范手册 PDF",
          `${nasaRes.status} ${nasaRes.headers.get("content-type")}`
        );
        const hzPart = c.json((await c.callTool("get_part", { id: "horizons#bh" })).text);
        t.assert(
          Boolean(hzPart.fit) && Array.isArray(hzPart.aliases) && hzPart.aliases.includes("实时黑洞"),
          "从书签复刻笔记收编的新标本（horizons#bh）已进入结构化检索",
          JSON.stringify(hzPart.aliases)
        );
        // 大整理验收：所有 HTML 作品具备真实缩略图 + ncdai 复刻页内存重写可直开 + 20 隐身标本补齐 part.json
        const htmlWorks = st.works.filter((w) => w.media === "html");
        const missingThumbs = htmlWorks.filter((w) => !w.thumbUrl).map((w) => w.id);
        t.assert(
          htmlWorks.length >= 20 && missingThumbs.length === 0,
          "全部 HTML 作品均已挂接真实静态缩略图（零灰框占位）",
          `html=${htmlWorks.length} missing=${JSON.stringify(missingThumbs)}`
        );
        const thumbRes = await fetch(baseUrl + htmlWorks[0].thumbUrl);
        t.assert(
          thumbRes.status === 200 && (thumbRes.headers.get("content-type") ?? "").includes("image/jpeg"),
          "serve.js 正常提供作品真实缩略图（200 + JPEG）",
          `${thumbRes.status} ${thumbRes.headers.get("content-type")}`
        );
        const ncdaiWork = st.works.find((w) => w.id === "wb:ncdai-bizcard-replica/replication/dist/index.html");
        const ncdaiRes = await fetch(baseUrl + (ncdaiWork?.url ?? "/missing"));
        const ncdaiHtml = await ncdaiRes.text();
        t.assert(
          ncdaiWork?.media === "html" && ncdaiRes.status === 200 && ncdaiHtml.includes('./assets/') && ncdaiHtml.includes("<base href="),
          "ncdai 折叠名片已升级为站内预览且 serve.js 自动完成相对路径与路由归零",
          `status=${ncdaiRes.status}`
        );
        const rgPart = c.json((await c.callTool("get_part", { id: "regrid#board" })).text);
        t.assert(
          Array.isArray(rgPart.aliases) && rgPart.aliases.includes("三种排法 FLIP") && Boolean(rgPart.fit),
          "原缺 part.json 的标本（如 regrid#board）已升级为结构化检索返回",
          JSON.stringify(rgPart.aliases)
        );
        const firstAudio = st.audio[0];
        const rangeRes = await fetch(baseUrl + firstAudio.url, { headers: { Range: "bytes=0-63" } });
        const rangeBuf = Buffer.from(await rangeRes.arrayBuffer());
        t.assert(
          rangeRes.status === 206 && rangeRes.headers.get("accept-ranges") === "bytes" && rangeBuf.length === 64,
          "serve.js 音频 Range 请求返回 206 及精确字节段",
          `${rangeRes.status} len=${rangeBuf.length} cr=${rangeRes.headers.get("content-range")}`
        );
        // 用底层 http.request 发送未归一化的越界路径与隐藏文件，确认服务端返回 403
        const httpMod = await import("node:http");
        const rawStatus = (rawPath) =>
          new Promise((resolve, reject) => {
            const req = httpMod.request({ hostname: "127.0.0.1", port, path: rawPath, method: "GET" }, (res) => {
              res.resume();
              resolve(res.statusCode);
            });
            req.on("error", reject);
            req.end();
          });
        const travStatus = await rawStatus("/studio-assets/voices/..%2F..%2F00%20%E6%80%BB%E5%9C%B0%E5%9B%BE.md");
        const dotStatus = await rawStatus("/studio-assets/voices/.env");
        t.assert(travStatus === 403 && dotStatus === 403, "serve.js 拦截白名单越界路径与隐藏文件返回 403", `trav=${travStatus} dot=${dotStatus}`);
        const unkRes = await fetch(baseUrl + "/studio-assets/not-a-mount/a.txt");
        t.assert(unkRes.status === 404, "serve.js 未知挂载前缀返回 404", unkRes.status);
      } finally {
        await new Promise((r) => srv.close(r));
      }
    } else {
      // 独立仓库模式（无本机 Design note）：全部 122 个组件、旗舰样板、16 个 Web Audio 音效与公开文章均可直接运行，私人素材平滑为空
      const sr = c.json((await c.callTool("search_parts", { query: "滑块" })).text);
      t.assert(Array.isArray(sr.references) && sr.references.length === 0, "独立仓库模式无参考站目录时 references 为空", sr.references?.length);
      const readyList = c.json((await c.callTool("search_parts", { query: "", readyOnly: true })).text);
      t.assert(readyList.results?.length >= 121, "独立仓库模式直接返回全部 ≥121 个独立封装组件", readyList.results?.length);
      const { buildGallery } = await import("../server/gallery.js");
      const { collectStudioAssets } = await import("../server/studio-assets.js");
      const { resolveRoot } = await import("../server/library.js");
      const standaloneRoot = resolveRoot(false);
      const tmpOut = path.join(os.tmpdir(), `design-parts-standalone-${process.pid}.html`);
      const built = buildGallery(standaloneRoot, { out: tmpOut });
      fs.rmSync(tmpOut);
      t.assert(built.onWall === 122 && built.readyCount >= 121, "独立仓库模式 buildGallery 直接构建全部 122 个上墙组件", JSON.stringify(built));
      const snapStudio = collectStudioAssets(standaloneRoot);
      t.assert(
        snapStudio.works?.length === 1 &&
        snapStudio.works[0]?.id === "showcase:ai-reading-workbench" &&
        snapStudio.uiSounds?.items?.length === 16 &&
        snapStudio.essays?.length === 2 &&
        snapStudio.audio?.length === 0 &&
        snapStudio.tokens?.length === 0,
        "独立仓库模式保留旗舰样板、16 个程序化音效与 2 篇公开文章，其余私人素材平滑为空",
        JSON.stringify({ works: snapStudio.works?.length, sfx: snapStudio.uiSounds?.items?.length, essays: snapStudio.essays?.length, audio: snapStudio.audio?.length, tokens: snapStudio.tokens?.length })
      );
      const snapSearch = c.json((await c.callTool("search_studio", { query: "暖纸" })).text);
      t.assert(
        snapSearch.total === 0 && Array.isArray(snapSearch.results) && snapSearch.results.length === 0,
        "独立仓库模式下查本地私人令牌平滑返回空结果不报错",
        JSON.stringify(snapSearch.counts)
      );
    }
  } catch (e) {
    t.assert(false, `套件异常: ${e.message}`, c.stderr.join(""));
  } finally {
    c.close();
  }
  return t;
}

const results = [];
results.push(await runSuite("standalone(独立仓库)", { DESIGN_NOTES_PATH: "none" }));
if (fs.existsSync(path.join(SOURCE_NOTES, "living", "INDEX.md"))) {
  results.push(await runSuite("unified(仓库 + 本机 Design note)", { DESIGN_NOTES_PATH: SOURCE_NOTES }));
}

let totalPass = 0;
let total = 0;
for (const t of results) {
  console.log(`\n[${t.label}] ${t.pass}/${t.total} assertions passed`);
  for (const f of t.failures) console.log(`  FAIL: ${f.name}\n    actual: ${f.actual}`);
  totalPass += t.pass;
  total += t.total;
}
console.log(`\n${totalPass}/${total} assertions passed (${results.length} data paths)`);
process.exit(totalPass === total ? 0 : 1);
