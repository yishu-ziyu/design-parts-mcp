// gallery.js — 生成零件库网站 living/index.html。
// 只有拆成「舞台页」的零件上墙：part.json 的锚点带 stage 字段（舞台页、交互动作、可调参数、代码文件）。
// 其余零件不上墙，AI 检索照常能查到。参考站来自 原料/参考站/sites.json。
// 网站要用 design-parts open 起本机服务打开：舞台页里有 ES 模块，file:// 下跑不了。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadLibrary, loadReferences, PROBLEM_GROUPS, problemGroupOf } from "./library.js";
import { collectStudioAssets } from "./studio-assets.js";

const TEMPLATE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "gallery");
export const VERBS = ["悬停", "按压", "拖动", "滑动", "输入", "选择", "加载", "转场"];

function readPartFile(livingDir, note) {
  const p = path.join(livingDir, note, "part.json");
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : {};
}

/** 代码文件只读零件自己目录里的，防止 ../ 跑出去 */
function readCode(livingDir, note, file) {
  const dir = path.join(livingDir, note);
  const abs = path.resolve(dir, file);
  if (!abs.startsWith(dir + path.sep) || !fs.existsSync(abs)) return null;
  return { name: file, content: fs.readFileSync(abs, "utf8") };
}

function readComponent(livingDir, note, comp) {
  if (!comp?.tag || !comp?.file) return null;
  const dir = path.join(livingDir, note);
  const abs = path.resolve(dir, comp.file);
  if (!abs.startsWith(dir + path.sep) || !fs.existsSync(abs)) {
    throw new Error(`组件文件不存在：${note}/${comp.file}`);
  }
  return {
    tag: comp.tag,
    file: comp.file,
    path: `living/${note}/${comp.file}`,
    deps: comp.deps ?? "无依赖（单个原生 Web Component 模块文件）",
    install: comp.install ?? "",
    usage: comp.usage ?? "",
    attrMap: comp.attrMap ?? {},
  };
}

export function parsePartProvenance(credit) {
  const raw = String(credit ?? "").trim();
  if (!raw) {
    return { tier: "rebuilt", label: "机制重写", author: "出处待补录", url: null, boundary: "请核实原出处后再用于公开项目" };
  }
  if (/^(本机自有|原创笔记)/.test(raw)) {
    const hasFluent = /Fluent Emoji/i.test(raw);
    return {
      tier: "own",
      label: "自研原创",
      author: "本机自研",
      url: null,
      license: hasFluent ? "MIT（含 Microsoft Fluent Emoji MIT 图标）" : "MIT / 自研",
      boundary: "原创组件，可直接复用源码与视觉",
    };
  }
  const urls = raw.match(/https?:\/\/[^\s，。；、）)》"']+/g)?.map((u) => u.replace(/[.,;]+$/, "")) ?? [];
  const url = urls[0] ?? null;
  const ghRepos = [...new Set(
    urls
      .map((u) => {
        try {
          const parsed = new URL(u);
          if (!/(^|\.)github\.com$/i.test(parsed.hostname)) return null;
          const segs = parsed.pathname.split("/").filter(Boolean);
          return segs.length >= 2 ? `${segs[0]}/${segs[1].replace(/\.git$/i, "")}` : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean)
  )];
  const licenseMatches = raw.match(/\b(?:Apache-2\.0|BSD-3-Clause|BSD-2-Clause|MPL-2\.0|MIT|ISC)\b/gi) ?? [];
  const normalizeLicense = (tok) => {
    const up = tok.toUpperCase();
    if (up === "APACHE-2.0") return "Apache-2.0";
    if (up === "BSD-3-CLAUSE") return "BSD-3-Clause";
    if (up === "BSD-2-CLAUSE") return "BSD-2-Clause";
    if (up === "MPL-2.0") return "MPL-2.0";
    return up;
  };
  const licenses = [...new Set(licenseMatches.map(normalizeLicense))];
  const license = licenses.length ? licenses.join(" / ") : null;

  let author = "";
  const atMatch = raw.match(/@[A-Za-z0-9_]+/);
  if (ghRepos.length) author = ghRepos.slice(0, 2).join(" + ");
  else if (/mr-tipton/i.test(raw) && /Aave/i.test(raw)) author = "mr-tipton / Aave";
  else if (/lab01\.dev/i.test(raw)) author = "lab01.dev";
  else if (/bencho\.dev/i.test(raw)) author = "bencho.dev";
  else if (/MiniFolio/i.test(raw)) author = "MiniFolio";
  else if (/cogito\.md/i.test(raw)) author = "cogito.md";
  else if (atMatch) author = atMatch[0];
  else if (url) {
    try { author = new URL(url).hostname.replace(/^www\./, ""); } catch { author = "外部作者"; }
  } else {
    author = raw.split(/[：:，。（(]/)[0].trim().slice(0, 28) || "外部作者";
  }

  if (license) {
    return {
      tier: "rebuilt",
      label: "开源移植",
      author,
      url,
      license,
      boundary: `基于上游开源组件（${license}）零依赖重写为原生 Web Component，对外发布请保留上游版权与许可声明`,
    };
  }
  return {
    tier: "rebuilt",
    label: "机制重写",
    author,
    url,
    boundary: "交互机制源自原作者，组件代码与示例内容已按中性规范重写；对外发布时请保留机制致谢",
  };
}

export function buildGallery(resolved, { out } = {}) {
  const lib = loadLibrary(resolved);
  const living = resolved.livingDir;
  const statusOf = new Map(lib.inventions.filter((i) => i.status).map((i) => [i.note, i.status]));
  const notes = [...new Set(lib.inventions.map((i) => i.note))];

  const parts = [];
  const allIds = new Set(lib.parts.map((p) => (p.anchor ? `${p.note}#${p.anchor}` : p.note)));
  for (const note of notes) {
    const pf = readPartFile(living, note);
    for (const [anchor, p] of Object.entries(pf)) {
      allIds.add(`${note}#${anchor}`);
      const s = p.stage;
      if (!s?.page) continue;
      if (!fs.existsSync(path.join(living, note, s.page))) throw new Error(`舞台页不存在：${note}/${s.page}`);
      const unknown = (s.verbs ?? []).filter((v) => !VERBS.includes(v));
      if (unknown.length) throw new Error(`${note}#${anchor} 的交互动作不在列表里：${unknown.join("、")}（可用：${VERBS.join("、")}）`);
      const component = readComponent(living, note, s.component);
      parts.push({
        id: `${note}#${anchor}`,
        note,
        anchor,
        name: s.name ?? p.aliases?.[0] ?? anchor,
        blurb: s.blurb ?? p.how ?? "",
        pitch: s.pitch ?? null,
        contrast: s.contrast && (s.contrast.naive || s.contrast.better) ? s.contrast : null,
        tryIt: s.tryIt ?? null,
        sounds: Array.isArray(s.sounds) ? s.sounds : null,
        formula: s.formula ?? null,
        refined: Boolean(s.contrast && s.formula),
        scenarios: Array.isArray(s.scenarios) ? s.scenarios : null,
        principles: s.principles ?? null,
        supportsDark: Boolean(s.supportsDark),
        component,
        kind: component ? "component" : "tool",
        kindLabel: component ? null : "多文件本地工具标本",
        verbs: s.verbs ?? [],
        problemGroup: problemGroupOf(note, anchor, s.problem),
        height: s.height ?? 380,
        controls: s.controls ?? [],
        stage: `${note}/${s.page}`,
        page: `${note}/${p.page ?? "index.html"}#${anchor}`,
        code: (s.code ?? []).map((f) => readCode(living, note, f)).filter(Boolean),
        status: p.status ?? statusOf.get(note) ?? null,
        how: p.how ?? "",
        fit: p.fit ?? null,
        avoid: p.avoid ?? null,
        replace: p.replace ?? null,
        states: p.states ?? null,
        a11y: p.a11y ?? null,
        aliases: p.aliases ?? [],
        params: p.params ?? null,
        credit: p.credit ?? null,
        provenance: parsePartProvenance(p.credit),
      });
    }
  }
  const rank = { 已验收: 0, 可参考: 1, 复刻: 2 };
  const featuredOrder = new Map([
    ["context-meter#meter", 0],
    ["huddle-room#room", 1],
    ["wake-slider#slider", 2],
    ["essentials#toast", 3],
    ["drag-panel#panel", 4],
    ["list-peek#view", 5],
  ]);
  parts.sort((a, b) => {
    const fa = featuredOrder.has(a.id) ? featuredOrder.get(a.id) : 99;
    const fb = featuredOrder.has(b.id) ? featuredOrder.get(b.id) : 99;
    return fa - fb || Number(b.refined) - Number(a.refined) || (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || a.id.localeCompare(b.id);
  });

  const studio = collectStudioAssets(resolved);
  const webStudio = {
    essays: studio.essays ?? [],
    works: studio.works,
    tokens: studio.tokens,
    promptCount: studio.styles.length + studio.sampleCards.length,
    audio: studio.audio,
    uiSounds: studio.uiSounds,
    kits: studio.kits,
    notes: studio.notes,
  };
  const readyCount = parts.filter((p) => Boolean(p.component)).length;
  const data = {
    built: new Date().toISOString().slice(0, 16).replace("T", " "),
    verbs: VERBS,
    problemGroups: PROBLEM_GROUPS,
    readyCount,
    parts,
    notOnWall: allIds.size - parts.length,
    sites: loadReferences(resolved),
    studio: webStudio,
  };
  const read = (f) => fs.readFileSync(path.join(TEMPLATE_DIR, f), "utf8");
  const json = JSON.stringify(data).replace(/</g, "\\u003c"); // 防止数据里的 </script> 提前结束脚本
  const html = read("gallery.html")
    .replace("/*__CSS__*/", () => read("gallery.css") + "\n" + read("learn.css"))
    .replace("/*__DATA__*/", () => `window.PARTS = ${json};`)
    .replace("/*__JS__*/", () => read("learn.js") + "\n" + read("gallery.js")); // learn.js 先定义 learnInit
  const target = out ?? path.join(living, "index.html");
  fs.writeFileSync(target, html);
  return {
    out: target,
    essays: (studio.essays ?? []).length,
    onWall: parts.length,
    readyCount,
    notOnWall: data.notOnWall,
    sites: data.sites.length,
    works: studio.works.length,
    styles: studio.styles.length + studio.sampleCards.length,
    tokens: studio.tokens.length,
    audio: studio.audio.length,
    uiSounds: studio.uiSounds?.items?.length ?? 0,
    kits: studio.kits.length,
    notes: studio.notes.length,
  };
}
