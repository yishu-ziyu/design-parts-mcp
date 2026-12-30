// library.js — 数据源解析（INDEX.md 表格 + 笔记页尾「可拆」dl + README.md）
// 仓库自身 living/ 是全部可复用组件的唯一真源；本机存在 Design note 时自动挂载剩余历史研究笔记与参考站。
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_LOCAL_NOTES = path.join(os.homedir(), "Desktop", "AI工作资料", "Design note");

/** 展开路径里的 ~ */
export function expandHome(p) {
  if (p === "~") return os.homedir();
  if (p.startsWith("~/")) return path.join(os.homedir(), p.slice(2));
  return p;
}

/**
 * 解析数据根目录。
 * 返回 { root, livingDir, indexFile, baseDir, notesRoot, extraLivingDir, extraIndexFile, mode }
 * - root / livingDir：始终指向本仓库自身（REPO_ROOT/living），保存全部可复用组件、_stage、showcase 与 essays。
 * - notesRoot：可选本机补充资料目录（显式传入、DESIGN_NOTES_PATH，或自动探测本机 Design note）；
 *   传入 false / "none" / "off" 时进入纯独立仓库模式，仅读取本仓库自身文件。
 */
export function resolveRoot(explicit) {
  const root = REPO_ROOT;
  const livingDir = path.join(root, "living");
  const indexFile = path.join(livingDir, "INDEX.md");
  if (!fs.existsSync(indexFile)) {
    throw new Error(`找不到组件索引 ${indexFile}`);
  }
  if (!fs.existsSync(livingDir)) {
    throw new Error(`找不到组件目录 ${livingDir}`);
  }

  let notesRoot = null;
  if (explicit === false) {
    notesRoot = null;
  } else if (typeof explicit === "string") {
    const trimmed = explicit.trim();
    if (trimmed && !["none", "off"].includes(trimmed.toLowerCase())) {
      notesRoot = path.resolve(expandHome(trimmed));
    }
  } else if (process.env.DESIGN_NOTES_PATH !== undefined) {
    const envVal = process.env.DESIGN_NOTES_PATH.trim();
    if (envVal && !["none", "off"].includes(envVal.toLowerCase())) {
      notesRoot = path.resolve(expandHome(envVal));
    }
  } else if (fs.existsSync(path.join(DEFAULT_LOCAL_NOTES, "living", "INDEX.md"))) {
    notesRoot = DEFAULT_LOCAL_NOTES;
  }

  if (notesRoot && path.resolve(notesRoot) === root) {
    notesRoot = null;
  }
  if (notesRoot && !fs.existsSync(notesRoot)) {
    notesRoot = null;
  }

  const extraLivingDir =
    notesRoot && fs.existsSync(path.join(notesRoot, "living"))
      ? path.join(notesRoot, "living")
      : null;
  const extraIndexFile =
    extraLivingDir && fs.existsSync(path.join(extraLivingDir, "INDEX.md"))
      ? path.join(extraLivingDir, "INDEX.md")
      : null;

  return {
    root,
    livingDir,
    indexFile,
    baseDir: livingDir,
    notesRoot,
    extraLivingDir,
    extraIndexFile,
    mode: notesRoot ? "unified" : "standalone",
  };
}

/** 定位某篇笔记实际所在的 living 目录（仓库自身优先，其次本机补充目录）。 */
export function resolveNoteLivingDir(resolved, note) {
  if (fs.existsSync(path.join(resolved.livingDir, note))) return resolved.livingDir;
  if (resolved.extraLivingDir && fs.existsSync(path.join(resolved.extraLivingDir, note))) {
    return resolved.extraLivingDir;
  }
  return resolved.livingDir;
}

function stripTags(html) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function splitRow(line) {
  return line
    .replace(/^\s*\|/, "")
    .replace(/\|\s*$/, "")
    .split("|")
    .map((c) => c.trim());
}

const LINK_RE = /\[([^\]]*)\]\(([^)\s]+)\)/;

/**
 * 把 INDEX.md 表格行里的链接解析成 { note, anchor, abs, external, valid }。
 * 相对 baseDir 解析；落在 livingDir 之外（如 ../halftone/）标 external。
 */
function resolveLink(url, baseDir, livingDir) {
  const [href, hash = ""] = url.split("#");
  const anchor = hash || null;
  const abs = path.resolve(baseDir, href);
  const rel = path.relative(livingDir, abs);
  const external = rel.startsWith("..");
  const note = external ? null : rel.split(path.sep)[0];
  const valid = fs.existsSync(abs);
  return { href, anchor, abs, external, note, valid };
}

/**
 * 条目 path：以数据根为基准的相对路径（两种模式统一，不靠字符串拼前缀）。
 */
function relFromRoot(resolved, link) {
  return path.relative(resolved.root, link.abs).split(path.sep).join("/");
}

function parseSingleIndex(indexFile, baseDir, livingDir, root) {
  const text = fs.readFileSync(indexFile, "utf8");
  const warnings = [];
  const inventions = [];
  const parts = [];
  let section = null; // "invention" | "parts" | null
  let subsection = null;
  let family = null; // 「## 零件：<模式家族>」

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const h2 = line.match(/^##\s+(?!#)(.+)/);
    if (h2) {
      const t = h2[1].trim();
      section = t.includes("发明") ? "invention" : t.includes("零件") ? "parts" : null;
      family = t.match(/^零件[：:]\s*(.+)/)?.[1].trim() ?? null;
      subsection = null;
      continue;
    }
    const h3 = line.match(/^###\s+(.+)/);
    if (h3) {
      subsection = h3[1].trim();
      continue;
    }
    if (!line.startsWith("|") || !section) continue;
    const cells = splitRow(line);
    if (cells.every((c) => /^:?-{2,}:?$/.test(c) || c === "")) continue; // 分隔行
    const linkCellIdx = cells.findIndex((c) => LINK_RE.test(c));
    if (linkCellIdx === -1) continue; // 无链接的行（如 skill 名）不进零件索引
    const m = LINK_RE.exec(cells[linkCellIdx]);
    const link = resolveLink(m[2], baseDir, livingDir);
    if (!link.valid || link.external || !link.note) {
      warnings.push(`INDEX.md 死链/库外链接已跳过: ${m[2]}`);
      continue;
    }
    const relPath = path.relative(root, link.abs).split(path.sep).join("/");
    if (section === "invention") {
      inventions.push({
        type: "invention",
        title: m[1] || link.note,
        note: link.note,
        anchor: link.anchor,
        path: relPath + (link.anchor ? `#${link.anchor}` : ""),
        description: cells[1] ?? "",
        when: cells[2] ?? "",
        status: cells[3]?.trim() || null,
      });
    } else {
      parts.push({
        type: "part",
        section: subsection ?? "",
        family,
        task: cells[0] ?? "",
        title: cells[0] ?? "",
        note: link.note,
        anchor: link.anchor,
        path: relPath + (link.anchor ? `#${link.anchor}` : ""),
        description: cells[2] ?? "",
      });
    }
  }
  return { inventions, parts, warnings };
}

/**
 * 解析 INDEX.md：发明表 + 零件表。
 * 优先解析仓库自身 living/INDEX.md，若存在本机补充目录则合并其中不重名的历史笔记。
 */
export function parseIndex(resolved) {
  const primary = parseSingleIndex(resolved.indexFile, resolved.baseDir, resolved.livingDir, resolved.root);
  if (!resolved.extraIndexFile || !resolved.extraLivingDir || !resolved.notesRoot) {
    return primary;
  }
  const primaryNotes = new Set(primary.inventions.map((i) => i.note));
  const extra = parseSingleIndex(resolved.extraIndexFile, resolved.extraLivingDir, resolved.extraLivingDir, resolved.notesRoot);
  return {
    inventions: [
      ...primary.inventions,
      ...extra.inventions.filter((i) => !primaryNotes.has(i.note)),
    ],
    parts: [
      ...primary.parts,
      ...extra.parts.filter((p) => !primaryNotes.has(p.note)),
    ],
    warnings: [...primary.warnings, ...extra.warnings],
  };
}

/**
 * 解析一篇笔记 index.html 页尾的「可拆」段：<h3>可拆</h3> 后的 <dl><dt><code>#anchor</code></dt><dd>说明</dd></dl>。
 * 没有「可拆」段返回 []（老笔记容错）。
 */
export function parseDetachable(html) {
  const tail = html.match(/<h3[^>]*>[^<]*可拆[^<]*<\/h3>([\s\S]*?)(?:<\/body>|<\/main>|$)/i);
  if (!tail) return [];
  const dl = tail[1].match(/<dl[^>]*>([\s\S]*?)<\/dl>/i);
  if (!dl) return [];
  const out = [];
  const itemRe = /<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/gi;
  let m;
  while ((m = itemRe.exec(dl[1]))) {
    const anchorMatch = stripTags(m[1]).match(/#([\w-]+)/);
    if (!anchorMatch) continue;
    out.push({ anchor: anchorMatch[1], text: stripTags(m[2]) });
  }
  return out;
}

/** 从说明文本里提取关键参数（时长/缓动/尺寸/频率/阈值） */
export function extractParams(text) {
  const re =
    /cubic-bezier\([^)]*\)|ease-(?:spring|in-out|in|out)|linear\(\)|\d+(?:\.\d+)?(?:ms|px|Hz|%|deg|s)\b/gi;
  const found = text.match(re) ?? [];
  return [...new Set(found)];
}

function loadReadme(livingDir, note) {
  const p = path.join(livingDir, note, "README.md");
  if (!fs.existsSync(p)) return null;
  return fs.readFileSync(p, "utf8");
}

const cache = new Map();
/** 默认只回前 8 条：真实调用里代理最多 get 3 条，20 条只会让它挑花眼。 */
export const DEFAULT_LIMIT = 8;
const RELEVANCE_FLOOR = 0.25;

/** Studio 组件墙与 AI 检索共用的组件分类。 */
export const PROBLEM_GROUPS = [
  {
    id: "AI 交互",
    label: "AI 交互",
    summary: "AI 步骤轨迹、流式回答、引用溯源、上下文用量与原地确认。",
  },
  {
    id: "基础控件",
    label: "基础控件",
    summary: "按钮、分段、菜单、命令面板、列表详情、勾选与轻弹层。",
  },
  {
    id: "反馈与手势",
    label: "反馈与手势",
    summary: "提示条、撤销收起、拖拽抽屉、上传进度与滚动锚定。",
  },
  {
    id: "视觉与工具",
    label: "视觉与工具",
    summary: "折射玻璃、花瓣取色、轮换标题、双视图、语音连麦与图片工具。",
  },
];

const PROBLEM_GROUP_MAP = new Map([
  // AI 交互 (10)
  ["context-meter#meter", "AI 交互"],
  ["ai-trace-view#top", "AI 交互"],
  ["ai-trace-view#list", "AI 交互"],
  ["trace#sweep", "AI 交互"],
  ["trace#stream", "AI 交互"],
  ["trace#chip", "AI 交互"],
  ["rag-flow#docs", "AI 交互"],
  ["highlight-ask-landing#margin", "AI 交互"],
  ["highlight-ask-landing#go", "AI 交互"],
  ["thought-preview#drawer", "AI 交互"],
  // 基础控件 (12)
  ["press-feedback#buttons", "基础控件"],
  ["essentials#segmented", "基础控件"],
  ["food-diary-timeline#tabs", "基础控件"],
  ["essentials#popover", "基础控件"],
  ["essentials#palette", "基础控件"],
  ["list-peek#view", "基础控件"],
  ["essentials#detail", "基础控件"],
  ["spine#spine", "基础控件"],
  ["triage#toolbar", "基础控件"],
  ["wake-slider#slider", "基础控件"],
  ["essentials#check", "基础控件"],
  ["someday#sheet", "基础控件"],
  // 反馈与手势 (10)
  ["essentials#toast", "反馈与手势"],
  ["triage#archive-collapse", "反馈与手势"],
  ["drag-panel#panel", "反馈与手势"],
  ["essentials#compare", "反馈与手势"],
  ["paper-echo#sling", "反馈与手势"],
  ["transcript-reader#now", "反馈与手势"],
  ["essentials#timeline", "反馈与手势"],
  ["flood#card", "反馈与手势"],
  ["minifolio#upload", "反馈与手势"],
  ["minifolio#drop", "反馈与手势"],
  // 视觉与工具 (6)
  ["liquid-glass#stage", "视觉与工具"],
  ["icon-toggles#slot", "视觉与工具"],
  ["bencho#copy", "视觉与工具"],
  ["cogito#swap", "视觉与工具"],
  ["huddle-room#room", "视觉与工具"],
  ["compress-images#compressor", "视觉与工具"],
]);

const VALID_PROBLEM_GROUPS = new Set(PROBLEM_GROUPS.map((g) => g.id));

/** 解析零件所属的组件分类：优先读 part.json 里 stage.problem，否则查内置映射。 */
export function problemGroupOf(note, anchor, explicit = null) {
  if (explicit && VALID_PROBLEM_GROUPS.has(explicit)) return explicit;
  return PROBLEM_GROUP_MAP.get(`${note}#${anchor}`) ?? "视觉与工具";
}

/** 载入并缓存整库数据；warnings 通过回调给出（server 打到 stderr）。 */
export function loadLibrary(resolved, onWarn = () => {}) {
  const key = `${resolved.root}|${resolved.notesRoot ?? ""}`;
  if (cache.has(key)) return cache.get(key);
  const data = parseIndex(resolved);
  for (const w of data.warnings) onWarn(w);

  const noteDirs = new Map();
  const scanDir = (dir) => {
    if (!dir || !fs.existsSync(dir)) return;
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!d.isDirectory() || noteDirs.has(d.name)) continue;
      if (fs.existsSync(path.join(dir, d.name, "index.html"))) {
        noteDirs.set(d.name, dir);
      }
    }
  };
  scanDir(resolved.livingDir);
  if (resolved.extraLivingDir) scanDir(resolved.extraLivingDir);

  const notes = [...noteDirs.keys()];
  const detachables = {};
  const readmes = {};
  for (const [note, dir] of noteDirs.entries()) {
    const html = fs.readFileSync(path.join(dir, note, "index.html"), "utf8");
    detachables[note] = parseDetachable(html);
    readmes[note] = loadReadme(dir, note);
  }
  const lib = { ...data, notes, noteDirs, detachables, readmes };
  cache.set(key, lib);
  return lib;
}

const EN_STOPWORDS = new Set(
  "a an and are as at be by for from in into is it my of on or our that the this to with your".split(" ")
);
// 中文长句按二字片段拆开时，丢掉只起语法作用的片段（如「卡片做」里的「片做」）
const ZH_FUNCTION_CHARS = /^[的了给做要有把让请吗呢吧很和与或在]|[的了给做要有把让请吗呢吧很和与或在]$/;
const ZH_STOP_FRAGMENTS = new Set(["一个", "一种", "这个", "那个", "我要", "我想", "帮我", "需要"]);

// 同一个界面概念的中英文说法。库以中文为主，英文查询靠这张表找到内容。
const SYNONYMS = [
  ["modal", "dialog", "弹窗", "对话框"],
  ["table", "表格"],
  ["command palette", "cmd", "命令面板"],
  ["login", "signin", "登录"],
  ["pricing", "定价", "价格"],
  ["empty", "空状态"],
  ["skeleton", "骨架屏"],
  ["counter", "ticker", "计数", "数字滚动"],
  ["hover", "悬停"],
  ["press", "按下"],
  ["drag", "拖动", "拖拽"],
  ["reorder", "排序"],
  ["transition", "转场", "过渡"],
  ["scroll", "滚动"],
  ["flip", "翻转", "翻页"],
  ["fold", "折叠"],
  ["blur", "模糊"],
  ["font", "字体", "字重"],
  ["onboarding", "引导", "新手"],
  ["spinner", "loading", "加载"],
  ["dashboard", "仪表盘"],
  ["sheet", "drawer", "抽屉"],
  ["sticker", "贴纸"],
  ["timeline", "时间轴"],
  ["map", "地图"],
  ["peek", "preview", "预览"],
  ["tooltip", "气泡"],
  ["toast", "通知", "提示条"],
  ["sidebar", "侧栏", "侧边栏"],
  ["navigation", "导航"],
  ["gallery", "carousel", "画廊", "轮播"],
  ["typing", "打字", "逐字"],
  ["upload", "上传"],
  ["progress", "进度"],
  ["toolbar", "工具栏"],
  ["card", "卡片"],
  ["button", "按钮"],
  ["icon", "图标"],
  ["slider", "滑块"],
  ["lightbox", "灯箱"],
  // 2026-12-03 从真实调用记录里查不到的词补齐（对照技能 references/vocabulary.md）
  ["segmented", "分段控件", "分段"],
  ["popover", "dropdown", "menu", "弹出菜单", "菜单"],
  ["streaming", "stream", "流式"],
  ["waveform", "波形"],
  ["selection", "lasso", "框选", "圈选"],
  ["callout", "annotation", "spotlight", "标注", "批注", "旁注"],
  ["master-detail", "详情"],
  ["breadcrumb", "面包屑"],
  ["citation", "引用", "出处", "溯源"],
  ["spring", "弹簧"],
  ["stagger", "错峰"],
  ["rubber", "橡皮筋"],
  ["glow", "光晕"],
  ["keyboard", "方向键", "快捷键"],
  ["anchoring", "回到当前位置"],
  ["toggle", "switch", "开关"],
  ["bulk", "批量"],
  ["审阅", "审核", "核查", "核对"],
  ["纠错", "更正", "修改"],
  ["页内目录", "toc", "table of contents", "粘性窄目录", "大纲", "章节导航"],
  ["生成式", "genui"],
];
const SYNONYM_OF = new Map(SYNONYMS.flatMap((g) => g.map((w) => [w, g])));
// 几乎每条都沾得上的泛词：降权，也不算「整词命中」，免得只命中「动画」的条目排上来
const GENERIC = new Set(["动画", "动效", "效果", "交互", "页面", "界面", "设计", "组件", "样式", "展示", "ui", "animation", "effect", "component", "style", "做"]);
const ZH_WORD_SEG = new Intl.Segmenter("zh", { granularity: "word" });
const ZH_SINGLE_NOISE = new Set([..."的了给做要有把让请吗呢吧很和与或在个种页条框式内上下中里面积"]);
// 领域词典：用库自带同义词与泛词里的中文词做最长匹配，避免 ICU 分词拆散「拖动/滑块/侧边栏/页内目录」
const DOMAIN_HAN_WORDS = [...new Set([...SYNONYM_OF.keys(), ...GENERIC])]
  .filter((w) => /^\p{Script=Han}{2,}$/u.test(w) && !ZH_STOP_FRAGMENTS.has(w))
  .sort((a, b) => b.length - a.length);

function segmentHanSpan(span) {
  const out = [];
  if (span.length <= 2) {
    if (span.length === 2 && !ZH_STOP_FRAGMENTS.has(span)) out.push(span);
    return out;
  }
  const parts = [...ZH_WORD_SEG.segment(span)].filter((s) => s.isWordLike).map((s) => s.segment);
  let singles = "";
  const flushSingles = () => {
    if (singles.length === 2 && !ZH_STOP_FRAGMENTS.has(singles)) out.push(singles);
    singles = "";
  };
  for (const part of parts) {
    if (part.length >= 2) {
      flushSingles();
      if (!ZH_STOP_FRAGMENTS.has(part)) out.push(part);
    } else if (!ZH_SINGLE_NOISE.has(part)) {
      singles += part;
    } else {
      flushSingles();
    }
  }
  flushSingles();
  return out;
}

function splitHanChunk(text) {
  if (text.length <= 2 || SYNONYM_OF.has(text) || GENERIC.has(text)) return [text];
  const tokens = [];
  let i = 0;
  let plain = "";
  const flushPlain = () => {
    if (!plain) return;
    tokens.push(...segmentHanSpan(plain));
    plain = "";
  };
  while (i < text.length) {
    let hit = null;
    for (const w of DOMAIN_HAN_WORDS) {
      if (text.startsWith(w, i)) {
        hit = w;
        break;
      }
    }
    if (hit) {
      flushPlain();
      tokens.push(hit);
      i += hit.length;
    } else {
      plain += text[i];
      i++;
    }
  }
  flushPlain();
  return tokens.length ? tokens : [text];
}

/** 把 query 拆成检索词：英文按单词，中文按领域词典最长匹配 + ICU 分词（不再切出跨词边界的废片段）。 */
function parseQuery(q) {
  const raw = q.match(/\p{Script=Han}+|[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?/gu) ?? [];
  const expanded = raw.flatMap((tok) => (/^\p{Script=Han}+$/u.test(tok) ? splitHanChunk(tok) : [tok]));
  const unique = [...new Set(expanded)];
  const content = unique.filter((t) => !EN_STOPWORDS.has(t));
  return (content.length ? content : unique).map((text) => {
    const fragments = [];
    // 未进入词典的 3 字以上长词仍保留二字切片作兜底，常见组合词已在 splitHanChunk 拆净
    if (/^\p{Script=Han}{3,}$/u.test(text) && !SYNONYM_OF.has(text)) {
      for (let i = 0; i + 2 <= text.length; i++) {
        const f = text.slice(i, i + 2);
        if (!ZH_FUNCTION_CHARS.test(f) && !ZH_STOP_FRAGMENTS.has(f)) fragments.push(f);
      }
    }
    const variants = (SYNONYM_OF.get(text) ?? []).filter((w) => w !== text);
    return { text, fragments, variants };
  });
}

/** 文本命中多少：先匹配字面原词，再匹配同义词，最后才看兜底片段，避免同义词抢走原词命中。 */
function scoreText(text, terms) {
  const lower = text.toLowerCase();
  let score = 0;
  let coverage = 0;
  const matched = [];
  const hitTerms = [];
  const weights = {};
  const wholeTerms = [];
  const usedWords = new Set();
  const resolved = new Set();

  // Pass 1: exact literal terms
  for (const term of terms) {
    if (!usedWords.has(term.text) && hasWord(lower, term.text)) {
      const generic = GENERIC.has(term.text) ? 0.3 : 1;
      usedWords.add(term.text);
      resolved.add(term.text);
      score += Math.max(2, term.fragments.length + 1);
      matched.push(term.text);
      hitTerms.push(term.text);
      weights[term.text] = generic;
      if (generic === 1) {
        wholeTerms.push(term.text);
        coverage += 1;
      }
    }
  }
  // Pass 2: synonym variants（稍低于字面原词，避免「过渡/引导」等宽泛同义词压过原词）
  for (const term of terms) {
    if (resolved.has(term.text)) continue;
    const generic = GENERIC.has(term.text) ? 0.3 : 1;
    const syn = term.variants.find((w) => !usedWords.has(w) && hasWord(lower, w));
    if (syn) {
      usedWords.add(syn);
      resolved.add(term.text);
      score += Math.max(2, term.fragments.length + 1);
      matched.push(syn);
      hitTerms.push(term.text);
      weights[syn] = generic * 0.8;
      if (generic === 1) {
        wholeTerms.push(term.text);
        coverage += 1;
      }
    }
  }
  // Pass 3: fallback fragments for unsegmented Han phrases
  for (const term of terms) {
    if (resolved.has(term.text) || !term.fragments.length) continue;
    const generic = GENERIC.has(term.text) ? 0.3 : 1;
    const partial = term.fragments.filter((f) => lower.includes(f));
    if (partial.length) {
      score += partial.length;
      matched.push(...partial);
      hitTerms.push(term.text);
      for (const f of partial) {
        const g = GENERIC.has(f) ? 0.3 : 1;
        weights[f] = generic * g * 0.7;
        if (generic === 1 && g === 1) coverage += 1 / term.fragments.length;
      }
    }
  }
  return { score, matched, hitTerms, weights, wholeTerms, coverage };
}

/** 中文直接包含；拉丁词要从词首开始，否则 flow 会命中 pageflow。 */
function hasWord(lower, word) {
  const i = lower.indexOf(word);
  if (i < 0) return false;
  if (!/^[a-z0-9]/.test(word)) return true;
  return new RegExp(`(^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(lower);
}

/**
 * search_parts：无 query 返回全量发明表（传 readyOnly 时返回全部已封装独立组件的现役舞台件）。
 * 排序：先比整词命中了几个查询词（泛词不算），再比覆盖了多少（片段按占比算），再比分数（少见的词权重高、笔记名命中加分、已封装独立组件与已验收加分）。
 * opts.limit 默认 8；opts.status 只留这些成熟度（如 ["已验收", "可参考"]）；opts.readyOnly 只留已封装独立单文件组件的现役件。
 */
export function search(resolved, query, onWarn = () => {}, opts = {}) {
  const lib = loadLibrary(resolved, onWarn);
  const limit = Number.isInteger(opts.limit) && opts.limit > 0 ? opts.limit : DEFAULT_LIMIT;
  const statusOf = noteStatusMap(lib);
  const allow = opts.status?.length ? new Set(opts.status) : null;
  const readyOnly = Boolean(opts.readyOnly);
  const indexed = new Set([...lib.inventions, ...lib.parts].map((e) => e.note));

  // 收集 part.json 中已拆舞台页 / 已封装独立组件的元数据，供排序提权与 readyOnly 过滤
  const partFiles = new Map();
  const stageMeta = new Map();
  for (const note of indexed) {
    const dir = lib.noteDirs.get(note) ?? resolved.livingDir;
    const pf = loadPartFile(dir, note);
    if (!pf) continue;
    partFiles.set(note, pf);
    for (const [anchor, p] of Object.entries(pf)) {
      if (!p?.stage?.page) continue;
      const ready = Boolean(p.stage?.component?.file);
      stageMeta.set(`${note}#${anchor}`, {
        note,
        anchor,
        title: p.stage.name ?? p.aliases?.[0] ?? anchor,
        description: p.stage.blurb ?? p.how ?? "",
        path: `living/${note}/${p.page ?? "index.html"}#${anchor}`,
        status: p.status ?? statusOf.get(note) ?? null,
        hasStage: true,
        ready,
        problemGroup: problemGroupOf(note, anchor, p.stage.problem),
      });
    }
  }

  const q = (query ?? "").trim().toLowerCase();
  if (!q) {
    if (readyOnly) {
      const rank = { 已验收: 0, 可参考: 1, 复刻: 2 };
      const allReady = [...stageMeta.values()]
        .filter((m) => m.ready && (!allow || allow.has(m.status)))
        .sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || `${a.note}#${a.anchor}`.localeCompare(`${b.note}#${b.anchor}`))
        .map((m) => ({
          type: "part-detail",
          title: m.title,
          note: m.note,
          anchor: m.anchor,
          path: m.path,
          description: m.description,
          status: m.status,
          ready: true,
          hasStage: true,
          problemGroup: m.problemGroup,
        }));
      return { query: "", readyOnly: true, total: allReady.length, results: allReady };
    }
    const all = lib.inventions.filter((i) => !allow || allow.has(i.status));
    return { query: "", total: all.length, results: all };
  }
  const terms = parseQuery(q);
  const scored = [];
  const seenTerms = new Set();
  const add = (entry, s, primary = "") => {
    if (!s.score) return;
    s.hitTerms.forEach((t) => seenTerms.add(t));
    const part = entry.anchor ? partFiles.get(entry.note)?.[entry.anchor] : null;
    const status = part?.status ?? entry.status ?? statusOf.get(entry.note) ?? null;
    const sm = entry.anchor ? stageMeta.get(`${entry.note}#${entry.anchor}`) : null;
    // primary：标题、「要做」列和别名。命中在这里比只出现在描述里更说明问题
    scored.push({
      entry: {
        ...entry,
        status,
        ready: Boolean(sm?.ready),
        ...(sm ? { hasStage: true, problemGroup: sm.problemGroup } : {}),
        matched: s.matched,
      },
      weights: s.weights,
      whole: s.wholeTerms.length,
      coverage: Math.round(s.coverage * 100) / 100,
      primary,
    });
  };
  for (const inv of lib.inventions) {
    add(inv, scoreText([inv.note, inv.title, inv.description, inv.when].join(" "), terms), inv.description);
  }
  for (const p of lib.parts) {
    add(p, scoreText([p.note, p.section, p.task, p.description, p.anchor ?? ""].join(" "), terms), p.task);
  }
  // 没登记进 INDEX 的笔记（失败或待定的复刻页）不进搜索结果
  for (const [note, items] of Object.entries(lib.detachables)) {
    if (!indexed.has(note)) continue;
    for (const it of items) {
      add(
        {
          type: "detachable",
          title: `${note}#${it.anchor}`,
          note,
          anchor: it.anchor,
          path: `living/${note}/index.html#${it.anchor}`,
          description: it.text,
        },
        scoreText([note, it.anchor, it.text].join(" "), terms)
      );
    }
  }
  for (const [note, pf] of partFiles.entries()) {
    for (const [anchor, p] of Object.entries(pf)) {
      add(
        {
          type: "part-detail",
          title: p.stage?.name ?? `${note}#${anchor}`,
          note,
          anchor,
          path: `living/${note}/${p.page ?? "index.html"}#${anchor}`,
          description: p.how,
          status: p.status ?? null,
        },
        scoreText([note, anchor, p.how, p.fit, p.stage?.name, ...(p.aliases ?? [])].filter(Boolean).join(" "), terms),
        (p.aliases ?? []).join(" ")
      );
    }
  }
  for (const [note, readme] of Object.entries(lib.readmes)) {
    if (!readme || !indexed.has(note)) continue;
    let best = null;
    let bestLine = "";
    for (const line of readme.split(/\r?\n/)) {
      const s = scoreText(line, terms);
      if (s.score && (!best || s.score > best.score)) {
        best = s;
        bestLine = line;
      }
    }
    if (best) {
      add(
        {
          type: "readme",
          title: `${note} — README`,
          note,
          anchor: null,
          path: `living/${note}/README.md`,
          description: bestLine.trim().slice(0, 240),
        },
        best
      );
    }
  }
  // 按去重后的笔记数算 IDF（避免同一篇笔记多条索引把真正稀有的词稀释掉）
  const termNotes = {};
  const noteSet = new Set();
  for (const x of scored) {
    noteSet.add(x.entry.note);
    for (const t of Object.keys(x.weights)) {
      (termNotes[t] ??= new Set()).add(x.entry.note);
    }
  }
  const totalNotes = Math.max(1, noteSet.size);
  const docFreq = Object.fromEntries(Object.entries(termNotes).map(([t, s]) => [t, s.size]));
  const idf = (t) => Math.log(1 + totalNotes / docFreq[t]);
  const sum = (w) => Object.entries(w).reduce((n, [t, v]) => n + v * (docFreq[t] ? idf(t) : 1), 0);
  const STATUS_BOOST = { 已验收: 1.15, 可参考: 1.05 };
  for (const x of scored) {
    const readyBoost = x.entry.ready ? 1.12 : x.entry.hasStage ? 1.05 : 1;
    x.score =
      (sum(x.weights) * (x.entry.type === "readme" ? 0.5 : 1) +
        sum(scoreText(x.primary, terms).weights) * 0.8 +
        sum(scoreText(x.entry.note ?? "", terms).weights) * 1.5) *
      (STATUS_BOOST[x.entry.status] ?? 1) *
      readyBoost;
  }
  scored.sort((a, b) => b.whole - a.whole || b.coverage - a.coverage || b.score - a.score);
  // 同一篇的同一个锚点可能同时来自零件表、页面清单和 part.json，只留排在最前的一条
  const seen = new Set();
  let kept = scored.filter((x) => {
    const key = `${x.entry.note}#${x.entry.anchor ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (allow) kept = kept.filter((x) => allow.has(x.entry.status));
  if (readyOnly) kept = kept.filter((x) => x.entry.ready);
  // 有足够的整词命中时，只靠二字片段沾上的条目不再返回（「底部抽屉」里只含「底部」的条目）
  const wholeCount = kept.filter((x) => x.whole > 0).length;
  if (wholeCount >= 3) kept = kept.filter((x) => x.whole > 0);
  // 同一层（整词命中数相同）里分数远低于该层最好结果的，也只是顺带沾到
  const tierBest = new Map();
  for (const x of kept) tierBest.set(x.whole, Math.max(tierBest.get(x.whole) ?? 0, x.score));
  kept = kept.filter((x) => x.score >= tierBest.get(x.whole) * RELEVANCE_FLOOR);
  // 最好的结果命中了两个以上的词时，只命中一个词的条目比它少两层以上，算噪声
  const topWhole = kept.reduce((m, x) => Math.max(m, x.whole), 0);
  if (topWhole >= 2) kept = kept.filter((x) => x.whole >= topWhole - 1);
  // 同一篇最多连占两条，给其他笔记留位置
  const perNote = new Map();
  const diverse = [];
  const overflow = [];
  for (const x of kept) {
    const n = (perNote.get(x.entry.note) ?? 0) + 1;
    perNote.set(x.entry.note, n);
    (n <= 2 ? diverse : overflow).push(x);
  }
  const ranked = [...diverse, ...overflow];
  const nonGenericCount = terms.filter((t) => !GENERIC.has(t.text)).length || terms.length;
  return {
    query,
    total: kept.length,
    ...(readyOnly ? { readyOnly: true } : {}),
    // coverage：这条覆盖了查询非泛词的几成（0–1）；fragmentOnly：一个整词都没命中，只靠二字片段沾上
    results: ranked.slice(0, limit).map((x) => ({
      ...x.entry,
      coverage: nonGenericCount ? Math.round((x.coverage / nonGenericCount) * 100) / 100 : 0,
      fragmentOnly: x.whole === 0,
    })),
    unmatched: terms.map((t) => t.text).filter((t) => !seenTerms.has(t)),
    // 相关参考站：外部网站，不是本库零件；需要细看时再打开网址
    references: searchReferences(resolved, query, { limit: 3, attached: true }).results,
  };
}

/** 参考站目录：<本机资料目录>/原料/参考站/sites.json（独立仓库模式无此目录时返回空）。 */
export function loadReferences(resolved) {
  const base = resolved.notesRoot ?? resolved.root;
  const file = path.join(base, "原料", "参考站", "sites.json");
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, "utf8")).sites ?? [];
}

// 只拆参考目录明确标出的中文词组。任意二字片段仍不能单独触发推荐。
function referenceTerms(query, sites) {
  const terms = parseQuery(query);
  const phrases = terms.map(t => t.text).filter(t => /^\p{Script=Han}{5,}$/u.test(t));
  if (!phrases.length) return terms;

  const found = new Set();
  for (const { keywords = [] } of sites) {
    for (const word of keywords) {
      if (/^\p{Script=Han}{2,}$/u.test(word) && !GENERIC.has(word)
          && phrases.some(p => p.includes(word))) found.add(word);
    }
  }
  // “刷新”不应让“下拉刷新”重复计分。
  const distinct = [...found].filter(w => ![...found].some(v => v !== w && v.includes(w)));
  return distinct.length ? parseQuery([query, ...distinct].join(" ")) : terms;
}

/**
 * 检索参考站。排序同零件：整词命中数 → 覆盖度 → 分数。
 * opts.attached：附在零件检索后面时，不返回「待确认」的站，也不返回只靠片段沾上的站。
 */
export function searchReferences(resolved, query, opts = {}) {
  const sites = loadReferences(resolved);
  const limit = Number.isInteger(opts.limit) && opts.limit > 0 ? opts.limit : DEFAULT_LIMIT;
  const q = (query ?? "").trim().toLowerCase();
  if (!q) return { query: "", total: sites.length, results: sites };
  const terms = referenceTerms(q, sites);
  const ranked = [];
  for (const site of sites) {
    if (opts.attached && site.kind === "待确认") continue;
    const host = site.url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
    const details = [site.name, host, site.lookFor, site.yourNote, ...(site.keywords ?? [])].join(" ");
    const text = [details, site.kind, ...(site.families ?? [])].join(" ");
    const sc = scoreText(text, terms);
    if (!sc.score) continue;
    if (opts.attached && sc.wholeTerms.length === 0) continue;
    // 名字、「适合查什么」和你的原话里命中的，比只靠家族名命中的更说明问题
    const primary = scoreText(details, terms).wholeTerms.length;
    ranked.push({ site, whole: sc.wholeTerms.length, primary, coverage: sc.coverage, score: sc.score });
  }
  ranked.sort((a, b) => b.whole - a.whole || b.primary - a.primary || b.coverage - a.coverage || b.score - a.score);
  return {
    query,
    total: ranked.length,
    results: ranked.slice(0, limit).map((x) => ({
      ...x.site,
      coverage: terms.length ? Math.round((x.coverage / terms.length) * 100) / 100 : 0,
    })),
  };
}

/** 每篇笔记的成熟度：发明表第四列（已验收 / 可参考 / 复刻）。 */
function noteStatusMap(lib) {
  const m = new Map();
  for (const i of lib.inventions) if (i.status && !m.has(i.note)) m.set(i.note, i.status);
  return m;
}

/** 读笔记的 part.json：按锚点写好的机制、参数、代码和关键帧。没有这个文件的笔记走旧格式。 */
function loadPartFile(livingDir, note) {
  const p = path.join(livingDir, note, "part.json");
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null;
}

/** get_part：入参 "bento#chart" / "spine#dot" / "bento"。 */
export function getPart(resolved, id, onWarn = () => {}) {
  const lib = loadLibrary(resolved, onWarn);
  const raw = (id ?? "").trim().replace(/^living\//, "");
  const [noteName, anchor] = raw.split("#");
  const note = noteName;
  if (!note || !lib.notes.includes(note)) {
    return {
      error: `找不到笔记 "${note}"。可用笔记：${lib.notes.join(", ")}`,
    };
  }
  const dir = lib.noteDirs.get(note) ?? resolveNoteLivingDir(resolved, note);
  const indexHtmlPath = path.join(dir, note, "index.html");
  const detach = lib.detachables[note] ?? [];
  const invention = lib.inventions.find((i) => i.note === note) ?? null;
  const indexParts = lib.parts.filter((p) => p.note === note);

  if (anchor) {
    const rich = loadPartFile(dir, note)?.[anchor];
    if (rich) {
      const { frames = [], how, params = {}, page, ...fields } = rich;
      const componentFile = rich.stage?.component?.file;
      return {
        note,
        anchor,
        description: how,
        params: Object.entries(params).map(([k, v]) => `${k}：${v}`),
        ...fields,
        ready: Boolean(componentFile),
        ...(rich.stage?.page ? { problemGroup: problemGroupOf(note, anchor, rich.stage.problem) } : {}),
        ...(componentFile ? { componentPath: path.join(dir, note, componentFile) } : {}),
        indexHtmlPath: page ? path.join(dir, note, page) : indexHtmlPath,
        framePaths: frames
          .map((f) => {
            const inAssets = path.join(dir, note, "assets", f);
            if (fs.existsSync(inAssets)) return inAssets;
            const inRoot = path.join(dir, note, f);
            return fs.existsSync(inRoot) ? inRoot : null;
          })
          .filter(Boolean),
      };
    }
    const entry = detach.find((d) => d.anchor === anchor);
    const related = indexParts.filter((p) => p.anchor === anchor);
    if (!entry && related.length === 0) {
      return {
        error: `笔记 "${note}" 没有锚点 #${anchor}。可用锚点：${[...new Set([
          ...detach.map((d) => `#${d.anchor}`),
          ...Object.keys(loadPartFile(dir, note) ?? {}).map((a) => `#${a}`),
          ...indexParts.filter((p) => p.anchor).map((p) => `#${p.anchor}`),
        ])].join(", ") || "（无）"}`,
      };
    }
    return {
      note,
      anchor,
      description: entry ? entry.text : related.map((r) => r.description).join("；"),
      params: entry ? extractParams(entry.text) : extractParams(related.map((r) => r.description).join("；")),
      relatedIndexEntries: related.map((r) => ({ task: r.task, section: r.section, detail: r.description })),
      indexHtmlPath,
      readme: lib.readmes[note],
    };
  }

  return {
    note,
    summary: invention ? invention.description : "",
    when: invention ? invention.when : "",
    detachables: detach.map((d) => ({ anchor: `#${d.anchor}`, text: d.text })),
    // part.json 里写好的锚点，用 get_part("笔记#锚点") 取代码、参数和关键帧
    anchors: Object.entries(loadPartFile(dir, note) ?? {}).map(([a, p]) => ({
      anchor: `#${a}`,
      description: p.how,
      fit: p.fit,
    })),
    indexEntries: indexParts.map((p) => ({
      task: p.task,
      section: p.section,
      anchor: p.anchor,
      path: p.path,
      detail: p.description,
    })),
    indexHtmlPath,
    hasReadme: Boolean(lib.readmes[note]),
  };
}

/** get_source：返回某篇笔记的 README 全文 + 来源 URL + 机制记录。 */
export function getSource(resolved, name, onWarn = () => {}) {
  const lib = loadLibrary(resolved, onWarn);
  const note = (name ?? "").trim();
  if (!note || !lib.notes.includes(note)) {
    return { error: `找不到笔记 "${note}"。可用笔记：${lib.notes.join(", ")}` };
  }
  const dir = lib.noteDirs.get(note) ?? resolveNoteLivingDir(resolved, note);
  const readme = lib.readmes[note];
  const invention = lib.inventions.find((i) => i.note === note) ?? null;
  const urls = readme
    ? [...new Set((readme.match(/https?:\/\/[^\s)\]>"'，。；]+/g) ?? []).map((u) => u.replace(/[.,;]+$/, "")))]
    : [];
  return {
    name: note,
    sourceUrl: urls[0] ?? null,
    urls,
    readme,
    indexHtmlPath: path.join(dir, note, "index.html"),
    summary: invention ? invention.description : "",
    note: readme ? undefined : "本篇暂无 README，只有发明表描述。",
  };
}
