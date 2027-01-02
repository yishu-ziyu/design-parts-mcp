/**
 * <dp-code-cadence-reader> · 代码化韵律阅读版式（Code-Shaped Rhythmic Reader）
 * 原创实现，灵感参考 X 收藏 https://x.com/i/status/2128407735809290440（codeshape 面向注意力友好的代码化阅读排版）；
 * 全部源码、从句分级解析器、语义着色与中英文技术说明样文均为本库原创，零外部依赖。
 *
 * 属性：
 *   mode          "cadence" | "prose" | "focus"  默认 "cadence"
 *   sample        "zh" | "en"                    默认 "zh"
 *   density       "compact" | "balanced" | "airy" 默认 "balanced"
 *   highlights    "on" | "off"                   默认 "on"
 *   theme         "light" | "dark"               默认 "light"
 *   reduced-motion                               减弱动效开关
 *
 * 属性（JS Property）：
 *   text          传入自定义长文（自动实时转为代码化韵律版式）
 *   titleText     自定义文章标题
 *
 * 方法：
 *   step(delta)   逐句聚焦前进/后退（+1 / -1）
 *   setMode(m)    切换模式（prose / cadence / focus）
 *   toggleAllFold() 全部折叠或展开段落
 *   reset()       重置到首句并展开全部段落
 *
 * 事件：
 *   dp-mode-change   { mode }
 *   dp-clause-focus  { index, total, depth, role, paragraphIndex, text }
 *   dp-fold-change   { paragraphIndex, collapsed }
 */

const SAMPLES = {
  zh: {
    id: "zh",
    lang: "zh",
    tabLabel: "中文 · 帧预算机制",
    title: "16.6ms 帧预算与布局抖动成因",
    kicker: "RENDER PIPELINE · ZH",
    text: [
      "浏览器在 60Hz 屏幕上只有 16.6ms 的帧预算来完成单帧画面更新。当主线程在同一帧内依次执行脚本、样式重算、重排与绘制时，留给业务代码的安全时间通常不足 10ms；如果某次计算占用了 14ms 以上，下一帧就会错过垂直同步信号，从而直接表现为滚动卡顿或动画掉帧。",
      "布局抖动（Layout Thrashing）往往不是因为单次计算太重，而是因为代码在循环里交替读写几何属性。例如在修改元素宽度后立刻读取 `offsetHeight` 或 `getBoundingClientRect`，浏览器不得不中止批处理并触发强制同步重排；一旦循环执行 30 次以上，原本只需 1 次的版面计算会被放大成 30 次连续阻塞，最终拖垮整条渲染管线。",
      "消除这类卡顿的核心原则，是把所有几何读取与样式写入拆成两个独立阶段。通过先把需要测量的尺寸一次性读入局部变量，再在 `requestAnimationFrame` 回调里统一提交变更，主线程就能将多次修改合并为单次重排；相反，如果只做位移与透明度变化，优先交给 `transform` 与 `opacity` 走合成层，就能绕开重排并把单帧耗时压回 2ms 以内。"
    ].join("\n\n"),
  },
  en: {
    id: "en",
    lang: "en",
    tabLabel: "EN · Local-First Sync",
    title: "Why Local-First Apps Separate Optimistic Writes from Network Sync",
    kicker: "ARCHITECTURE · EN",
    text: [
      "Interactive software feels instantaneous when state changes land locally within 16ms instead of waiting on a remote round trip. Because mobile and Wi-Fi networks routinely spike past 250ms at p99, blocking the interface on server confirmation turns every click into visible hesitation; once users perceive delays above 100ms, their sense of direct manipulation breaks down and editing rhythm stalls.",
      "Local-first architecture solves this by splitting every edit into an immediate local mutation and an asynchronous sync log. When a user reorders a card or edits a note, the app commits an optimistic write straight to `IndexedDB` and repaints on the very next frame; meanwhile, the same intent is appended to an offline queue with a `Lamport` timestamp, so that the background worker can replay changes in causal order whenever connectivity returns.",
      "Merging concurrent edits without central locks requires data structures that converge identically on every device. Specifically, pairing idempotent operations with a `CRDT` state model ensures that out-of-order packets still settle to the exact same document; however, if two edits touch the same scalar field offline, the client resolves the tie deterministically by logical clock and surfaces a non-blocking revision trail rather than overwriting silently."
    ].join("\n\n"),
  },
};

const MODES = {
  prose: { zh: "普通段落", en: "Prose" },
  cadence: { zh: "韵律分层", en: "Cadence" },
  focus: { zh: "专注单句", en: "Spotlight" },
};
const MODE_ORDER = ["prose", "cadence", "focus"];

const DENSITIES = {
  compact: { zh: "紧凑", en: "Tight", indent: 14, indentMobile: 10, rowPad: 5, gap: 2 },
  balanced: { zh: "标准", en: "Balanced", indent: 22, indentMobile: 14, rowPad: 7, gap: 4 },
  airy: { zh: "舒展", en: "Airy", indent: 30, indentMobile: 18, rowPad: 10, gap: 7 },
};
const DENSITY_ORDER = ["compact", "balanced", "airy"];

const ROLE_META = {
  anchor: { zh: "主干论点", en: "Main claim", glyph: "■" },
  cond: { zh: "条件前提", en: "Condition", glyph: "?" },
  cause: { zh: "因果推演", en: "Cause / Effect", glyph: "→" },
  contrast: { zh: "转折对比", en: "Contrast", glyph: "⇄" },
  method: { zh: "执行路径", en: "Mechanism", glyph: "▸" },
  detail: { zh: "举例细则", en: "Detail", glyph: "·" },
};

const UI_COPY = {
  zh: {
    density: "缩进密度",
    highlights: "语义标色",
    foldAll: "折叠非当前段",
    expandAll: "全部展开",
    prev: "上一句",
    next: "下一句",
    hint: "↑↓ 逐句 · ←→ 折叠",
    clausesUnit: "条从句",
    parasUnit: "段",
    depthLabel: "层级",
    foldedText: (n) => `已折叠 ${n} 条从句`,
    proseNotice: "普通段落态 · 点击任意句子同步焦点，切到韵律分层即时对照",
    focusNotice: "专注单句态 · 按 ↑ / ↓ 或点击任意行逐句推进",
    cadenceNotice: "韵律分层态 · 按逻辑从句自动分级缩进与左侧导轨对齐",
    liveFocus: (i, total, role, depth) => `第 ${i} 句，共 ${total} 句，${role}，缩进层级 ${depth}`,
    liveMode: (m) => `已切换至${m}模式`,
    liveFold: (p, collapsed) => `第 ${p} 段已${collapsed ? "折叠" : "展开"}`,
    foldBtnTitle: (collapsed) => (collapsed ? "展开本段从句" : "折叠本段从句"),
    modeGroup: "阅读模式",
    sampleGroup: "样文切换",
    densityGroup: "缩进密度",
    readerRegion: "代码化韵律正文阅读区",
  },
  en: {
    density: "Indent",
    highlights: "Syntax tint",
    foldAll: "Fold others",
    expandAll: "Expand all",
    prev: "Prev",
    next: "Next",
    hint: "↑↓ step · ←→ fold",
    clausesUnit: "clauses",
    parasUnit: "blocks",
    depthLabel: "Depth",
    foldedText: (n) => `${n} clauses folded`,
    proseNotice: "Prose view · Click any sentence to keep your place when switching to Cadence",
    focusNotice: "Spotlight view · Use ↑ / ↓ keys or click any line to advance clause by clause",
    cadenceNotice: "Cadence view · Clauses indented by logical hierarchy with left guide rails",
    liveFocus: (i, total, role, depth) => `Clause ${i} of ${total}, ${role}, depth ${depth}`,
    liveMode: (m) => `Switched to ${m} mode`,
    liveFold: (p, collapsed) => `Block ${p} ${collapsed ? "folded" : "expanded"}`,
    foldBtnTitle: (collapsed) => (collapsed ? "Expand block clauses" : "Fold block clauses"),
    modeGroup: "Reading mode",
    sampleGroup: "Sample article",
    densityGroup: "Indent density",
    readerRegion: "Code-shaped rhythmic reading area",
  },
};

// ---------------- 逻辑从句解析器（中英文双语，零依赖） ----------------

const ZH_COND_RE = /^(?:当|如果|一旦|只要|若|每当|倘若)/;
const ZH_CAUSE_RE = /^(?:因为|由于|因此|所以|结果|从而|进而|最终|导致|而是因为|就能)/;
const ZH_CONTRAST_RE = /^(?:但是|然而|不过|相反|否则|而不是|却|但)/;
const ZH_METHOD_RE = /^(?:通过|借助|先|再|把|优先交给|是把)/;
const ZH_DETAIL_RE = /^(?:例如|比如|具体来说|换句话说|也就是|尤其|其中|同时|甚至|并|留给|原本|下一帧|浏览器不得不)/;

const EN_COND_RE = /^(?:when|if|once|whenever|unless|while)\b/i;
const EN_CAUSE_RE = /^(?:because|since|therefore|so that|so|as a result|causing|turning|ensures that)\b/i;
const EN_CONTRAST_RE = /^(?:however|but|yet|instead|otherwise|rather than|meanwhile)\b/i;
const EN_METHOD_RE = /^(?:by|using|pairing|first|then|blocking|splitting)\b/i;
const EN_DETAIL_RE = /^(?:specifically|for example|for instance|in other words|which|meaning|even|especially|the app|the client|their sense)\b/i;

function detectLang(text) {
  const han = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  return han >= 8 ? "zh" : "en";
}

function splitZhClauses(para) {
  // 先按终结标点拆句，再在句内按分号、冒号、逗号拆从句，同时避免过短碎片
  const sentences = para.match(/[^。！？]+[。！？]?/g) || [para];
  const clauses = [];
  for (let sIdx = 0; sIdx < sentences.length; sIdx++) {
    const sent = sentences[sIdx].trim();
    if (!sent) continue;
    const rawParts = sent.match(/[^，；：]+[，；：]?/g) || [sent];
    const merged = [];
    for (const raw of rawParts) {
      const part = raw.trim();
      if (!part) continue;
      const isStrongCue =
        ZH_COND_RE.test(part) ||
        ZH_CAUSE_RE.test(part) ||
        ZH_CONTRAST_RE.test(part) ||
        ZH_DETAIL_RE.test(part) ||
        ZH_METHOD_RE.test(part);
      if (merged.length > 0 && part.length < 9 && !isStrongCue) {
        merged[merged.length - 1] += part;
      } else if (merged.length > 0 && merged[merged.length - 1].length < 8 && !isStrongCue) {
        merged[merged.length - 1] += part;
      } else {
        merged.push(part);
      }
    }
    for (let cIdx = 0; cIdx < merged.length; cIdx++) {
      clauses.push({ text: merged[cIdx], isSentenceStart: cIdx === 0, sentenceIndex: sIdx });
    }
  }
  return clauses;
}

function splitEnClauses(para) {
  // 按句号/问号/感叹号拆句（避开小数与常见缩写）
  const rawSentences = para
    .replace(/\b(e\.g|i\.e|vs|Dr|Mr|Ms)\./gi, "$1\u0000")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/\u0000/g, ".").trim())
    .filter(Boolean);

  const clauses = [];
  for (let sIdx = 0; sIdx < rawSentences.length; sIdx++) {
    const sent = rawSentences[sIdx];
    // 先按分号/冒号/破折号拆，再按长逗号从句拆分
    const majorParts = sent.split(/(?<=[;:])\s+|\s+—\s+/).filter(Boolean);
    const subParts = [];
    for (const mp of majorParts) {
      const commaParts = mp.split(/(?<=,)\s+/);
      let acc = "";
      for (let i = 0; i < commaParts.length; i++) {
        const piece = commaParts[i];
        const nextStartsCue =
          EN_COND_RE.test(piece) ||
          EN_CAUSE_RE.test(piece) ||
          EN_CONTRAST_RE.test(piece) ||
          EN_DETAIL_RE.test(piece) ||
          EN_METHOD_RE.test(piece);
        if (!acc) {
          acc = piece;
        } else if (acc.length < 18) {
          // 避免把 "Specifically," / "however," / "meanwhile," 拆成孤立短行
          acc += " " + piece;
        } else if (nextStartsCue || acc.length >= 36 || piece.length >= 36) {
          subParts.push(acc);
          acc = piece;
        } else {
          acc += " " + piece;
        }
      }
      if (acc) subParts.push(acc);
    }

    // 针对较长且含內嵌 "when / instead of / so that / rather than" 的主句做一次轻度逻辑断行
    const refined = [];
    for (const sp of subParts) {
      if (sp.length > 76) {
        const m = sp.match(/^(.{26,}?)\s+((?:when|instead of|so that|rather than|because|while)\b.+)$/i);
        if (m) {
          refined.push(m[1].trim(), m[2].trim());
          continue;
        }
      }
      refined.push(sp);
    }

    for (let cIdx = 0; cIdx < refined.length; cIdx++) {
      clauses.push({ text: refined[cIdx], isSentenceStart: cIdx === 0, sentenceIndex: sIdx });
    }
  }
  return clauses;
}

function classifyClause(text, lang, isParaFirst, isSentenceStart, prevDepth, prevText) {
  if (isParaFirst) return { depth: 0, role: "anchor" };
  const afterColonOrSemi = /[；：;:]$/.test(prevText || "");

  if (lang === "zh") {
    if (ZH_DETAIL_RE.test(text)) {
      return { depth: Math.min(2, Math.max(1, prevDepth + (afterColonOrSemi ? 1 : 0))), role: "detail" };
    }
    if (ZH_CONTRAST_RE.test(text)) {
      return { depth: isSentenceStart ? 1 : Math.min(2, Math.max(1, prevDepth)), role: "contrast" };
    }
    if (ZH_CAUSE_RE.test(text)) {
      const d = /^(?:从而|进而|最终|导致|就能)/.test(text) ? Math.min(2, prevDepth + 1) : 1;
      return { depth: d, role: "cause" };
    }
    if (ZH_COND_RE.test(text)) {
      return { depth: 1, role: "cond" };
    }
    if (ZH_METHOD_RE.test(text)) {
      return { depth: isSentenceStart ? 1 : Math.min(2, Math.max(1, prevDepth)), role: "method" };
    }
    if (isSentenceStart) return { depth: 0, role: "anchor" };
    return { depth: Math.min(2, Math.max(1, afterColonOrSemi ? prevDepth + 1 : prevDepth)), role: "detail" };
  }

  // English
  if (EN_DETAIL_RE.test(text)) {
    const bump = /^(?:specifically|for example|for instance|in other words|meaning|which)/i.test(text) ? 2 : Math.max(1, prevDepth);
    return { depth: Math.min(2, Math.min(prevDepth + 1, bump)), role: "detail" };
  }
  if (EN_CONTRAST_RE.test(text)) {
    return { depth: isSentenceStart ? 1 : Math.min(2, Math.max(1, prevDepth)), role: "contrast" };
  }
  if (EN_CAUSE_RE.test(text)) {
    const deep = /^(?:so that|as a result|causing|turning)/i.test(text);
    return { depth: deep ? Math.min(2, prevDepth + 1) : 1, role: "cause" };
  }
  if (EN_COND_RE.test(text)) {
    return { depth: 1, role: "cond" };
  }
  if (EN_METHOD_RE.test(text)) {
    return { depth: isSentenceStart ? 1 : Math.min(2, Math.max(1, prevDepth)), role: "method" };
  }
  if (isSentenceStart) return { depth: 0, role: "anchor" };
  return { depth: Math.min(2, Math.max(1, afterColonOrSemi ? prevDepth + 1 : prevDepth)), role: "detail" };
}

function parseArticle(rawText) {
  const clean = String(rawText || "").trim();
  const lang = detectLang(clean);
  const rawParas = clean
    .split(/\n{2,}|\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const paragraphs = [];
  let globalIndex = 0;

  for (let pIdx = 0; pIdx < rawParas.length; pIdx++) {
    const raw = rawParas[pIdx];
    const rawClauses = lang === "zh" ? splitZhClauses(raw) : splitEnClauses(raw);
    const clauses = [];
    let prevDepth = 0;
    let prevText = "";

    for (let i = 0; i < rawClauses.length; i++) {
      const item = rawClauses[i];
      const { depth, role } = classifyClause(item.text, lang, i === 0, item.isSentenceStart, prevDepth, prevText);
      const clampedDepth = i === 0 ? 0 : Math.min(2, Math.min(prevDepth + 1, Math.max(0, depth)));
      clauses.push({
        id: globalIndex,
        lineNo: globalIndex + 1,
        paragraphIndex: pIdx,
        localIndex: i,
        text: item.text,
        depth: clampedDepth,
        role,
        isSentenceStart: item.isSentenceStart,
      });
      prevDepth = clampedDepth;
      prevText = item.text;
      globalIndex++;
    }

    paragraphs.push({
      index: pIdx,
      raw,
      clauses,
    });
  }

  return { lang, paragraphs, totalClauses: globalIndex };
}

// ---------------- 轻量语义着色切分器（纯安全文本节点，零 innerHTML 注入） ----------------

const ZH_TOKEN_RE =
  /(`[^`]+`|\d+(?:\.\d+)?\s*(?:ms|Hz|fps|px|%|×|次)|\b(?:p99|60Hz|120Hz|Layout Thrashing)\b|主线程|帧预算|强制同步重排|布局抖动|样式重算|渲染管线|合成层|垂直同步信号|重排|批处理|局部变量|当|如果|一旦|只要|因为|由于|因此|所以|从而|进而|最终|但是|然而|相反|否则|而是因为|通过|例如|比如|优先交给)/g;

const EN_TOKEN_RE =
  /(`[^`]+`|\b\d+(?:\.\d+)?(?:ms|s|Hz|fps|px|%|x)\b|\bp99\b|\b(?:When|If|Once|Whenever|Because|Since|Therefore|However|But|Instead|Meanwhile|Specifically|Otherwise|So that|Rather than|Without|when|instead of|so that|rather than|because|while|however|meanwhile)\b|\b(?:optimistic write|offline queue|causal order|idempotent operations|logical clock|local-first|revision trail|state model|round trip|sync log)\b)/g;

const ZH_CONN_SET = new Set([
  "当", "如果", "一旦", "只要", "因为", "由于", "因此", "所以", "从而",
  "进而", "最终", "但是", "然而", "相反", "否则", "而是因为", "通过", "例如", "比如", "优先交给",
]);

const EN_CONN_SET = new Set([
  "when", "if", "once", "whenever", "because", "since", "therefore", "however",
  "but", "instead", "instead of", "meanwhile", "specifically", "otherwise", "so that", "rather than", "without", "while",
]);

const METRIC_RE = /^(?:\d+(?:\.\d+)?\s*(?:ms|s|Hz|fps|px|%|×|x|次)|p99)$/;

function tokenizeClause(text, lang) {
  const re = lang === "zh" ? ZH_TOKEN_RE : EN_TOKEN_RE;
  re.lastIndex = 0;
  const tokens = [];
  let cursor = 0;
  let m;

  while ((m = re.exec(text)) !== null) {
    if (m.index > cursor) {
      tokens.push({ type: "plain", text: text.slice(cursor, m.index) });
    }
    const raw = m[0];
    if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push({ type: "code", text: raw.slice(1, -1) });
    } else if (METRIC_RE.test(raw)) {
      tokens.push({ type: "metric", text: raw });
    } else if ((lang === "zh" && ZH_CONN_SET.has(raw)) || (lang === "en" && EN_CONN_SET.has(raw.toLowerCase()))) {
      tokens.push({ type: "conn", text: raw });
    } else {
      tokens.push({ type: "term", text: raw });
    }
    cursor = m.index + raw.length;
  }

  if (cursor < text.length) {
    tokens.push({ type: "plain", text: text.slice(cursor) });
  }
  return tokens;
}

function renderTokensInto(container, text, lang, highlightOn) {
  container.textContent = "";
  const tokens = tokenizeClause(text, lang);
  for (const tok of tokens) {
    if (!highlightOn && tok.type !== "code") {
      container.append(document.createTextNode(tok.text));
      continue;
    }
    if (tok.type === "plain") {
      container.append(document.createTextNode(tok.text));
    } else {
      const span = document.createElement("span");
      span.className = `tok tok-${tok.type}`;
      span.textContent = tok.text;
      container.append(span);
    }
  }
}

// ---------------- 样式表（严格遵守 --dp-* 令牌消费与 CSS 红线） ----------------

const STYLES = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f4f2);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #434447);
  --_muted: var(--dp-muted, #78797e);
  --_accent: var(--dp-accent, #2558e8);
  --_accent-soft: var(--dp-accent-soft, color-mix(in srgb, var(--_accent) 11%, transparent));
  --_line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --_radius: var(--dp-radius, 16px);
  --_font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  --_mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  --_ease: cubic-bezier(0.23, 1, 0.32, 1);

  --_tok-metric-bg: color-mix(in srgb, var(--_accent) 10%, var(--_subtle));
  --_tok-metric-ink: var(--_accent);
  --_tok-term-bg: color-mix(in srgb, var(--_ink) 5%, transparent);
  --_tok-term-line: color-mix(in srgb, var(--_ink) 20%, transparent);
  --_tok-code-bg: var(--_subtle);
  --_rail-active: var(--_accent);
  --_shadow:
    0 0 0 0.5px var(--_line),
    0 1px 2px rgba(23, 24, 26, 0.04),
    0 10px 26px -10px rgba(23, 24, 26, 0.11);

  --_indent-step: 22px;
  --_indent-step-m: 14px;
  --_row-pad: 7px;
  --_row-gap: 4px;

  display: block;
  width: min(740px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1a1b1f);
  --_subtle: var(--dp-surface-subtle, #23252b);
  --_ink: var(--dp-ink, #f1f2f0);
  --_ink-2: var(--dp-ink-2, #c6c7cc);
  --_muted: var(--dp-muted, #8e9099);
  --_accent: var(--dp-accent, #6c98ff);
  --_accent-soft: var(--dp-accent-soft, color-mix(in srgb, var(--_accent) 16%, transparent));
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_tok-term-bg: rgba(255, 255, 255, 0.06);
  --_tok-term-line: rgba(255, 255, 255, 0.2);
  --_shadow:
    0 0 0 0.5px var(--_line),
    0 2px 6px rgba(0, 0, 0, 0.28),
    0 16px 36px -12px rgba(0, 0, 0, 0.52);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

.card {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow);
  display: flex;
  flex-direction: column;
  overflow-wrap: break-word;
}

/* 顶部栏：样文切换 + 模式切换 */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: var(--_subtle);
  border-bottom: 1px solid var(--_line);
  border-radius: calc(var(--_radius) - 1px) calc(var(--_radius) - 1px) 0 0;
}

.sample-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex-wrap: wrap;
}

.sample-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--_muted);
  font-family: var(--_font);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
  padding: 6px 10px;
  border-radius: calc(var(--_radius) * 0.5);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 160ms var(--_ease), color 160ms var(--_ease), border-color 160ms var(--_ease), transform 120ms var(--_ease);
}

.sample-btn[aria-selected="true"] {
  background: var(--_surface);
  color: var(--_ink);
  border-color: var(--_line);
  font-weight: 600;
}

.sample-btn:active {
  transform: scale(0.97);
}

.sample-btn:focus-visible,
.mode-btn:focus-visible,
.chip-btn:focus-visible,
.fold-btn:focus-visible,
.step-btn:focus-visible,
.folded-pill:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.mode-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  background: color-mix(in srgb, var(--_ink) 5%, transparent);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.56);
  max-width: 100%;
}

.mode-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--_muted);
  font-family: var(--_font);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
  padding: 5px 10px;
  border-radius: calc(var(--_radius) * 0.4);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 180ms var(--_ease), color 180ms var(--_ease), box-shadow 180ms var(--_ease), transform 120ms var(--_ease);
}

.mode-btn[aria-checked="true"] {
  background: var(--_surface);
  color: var(--_ink);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(23, 24, 26, 0.08);
}

.mode-btn[data-mode="focus"][aria-checked="true"] {
  color: var(--_accent);
}

.mode-btn:active {
  transform: scale(0.97);
}

/* 次级参数栏：缩进密度 + 语义标色 + 全部折叠 */
.subbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 8px 14px;
  background: var(--_surface);
  border-bottom: 1px solid var(--_line);
}

.doc-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
  min-width: 0;
  flex: 1 1 320px;
}

.doc-title {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
  line-height: 1.35;
  color: var(--_ink);
  letter-spacing: -0.01em;
}

.doc-meta {
  font-family: var(--_mono);
  font-size: 11px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.controls-inline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.density-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.45);
}

.density-label {
  font-size: 11px;
  color: var(--_muted);
  padding: 0 6px 0 5px;
  white-space: nowrap;
}

.chip-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--_muted);
  font-family: var(--_font);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.2;
  padding: 4px 8px;
  border-radius: calc(var(--_radius) * 0.34);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 150ms var(--_ease), color 150ms var(--_ease), border-color 150ms var(--_ease), transform 120ms var(--_ease);
}

.chip-btn.standalone {
  background: var(--_subtle);
  border-color: var(--_line);
  color: var(--_ink-2);
  padding: 5px 9px;
}

.chip-btn[aria-pressed="true"],
.chip-btn[aria-checked="true"] {
  background: var(--_surface);
  color: var(--_ink);
  border-color: var(--_line);
  font-weight: 600;
}

.chip-btn.standalone[aria-pressed="true"] {
  background: var(--_accent-soft);
  border-color: color-mix(in srgb, var(--_accent) 32%, var(--_line));
  color: var(--_accent);
}

.chip-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.chip-btn:active:not(:disabled) {
  transform: scale(0.97);
}

/* 正文舞台（固定舒适视窗高度，保留顶栏与底栏常驻可见） */
.stage-body {
  position: relative;
  padding: 12px 16px 14px;
  background: var(--_surface);
  min-width: 0;
  max-height: 456px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--_line) transparent;
  outline: none;
}

.stage-body:focus-visible {
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--_accent) 36%, transparent);
}

.mode-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 11.5px;
  color: var(--_muted);
}

.mode-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--_accent);
  flex-shrink: 0;
}

/* 普通段落模式（密集块状对照） */
.prose-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.prose-para {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.72;
  color: var(--_ink-2);
  text-align: left;
}

.prose-clause {
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 150ms var(--_ease), color 150ms var(--_ease);
}

.prose-clause.is-active {
  background: var(--_accent-soft);
  color: var(--_ink);
  box-shadow: 0 0 0 2px var(--_accent-soft);
}

/* 韵律分层 & 专注单句模式 */
.cadence-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.para-block {
  display: flex;
  flex-direction: column;
  gap: var(--_row-gap);
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--_line);
}

.para-block:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.clause-row {
  position: relative;
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  align-items: baseline;
  gap: 8px;
  padding: var(--_row-pad) 10px var(--_row-pad) 6px;
  border-radius: calc(var(--_radius) * 0.5);
  border-left: 2.5px solid transparent;
  cursor: pointer;
  transition:
    background-color 170ms var(--_ease),
    border-color 170ms var(--_ease),
    opacity 200ms var(--_ease),
    padding 180ms var(--_ease);
}

.clause-row.is-active {
  background: var(--_accent-soft);
  border-left-color: var(--_accent);
}

.cadence-view.is-focus-mode .clause-row {
  opacity: 0.27;
}

.cadence-view.is-focus-mode .clause-row.is-active {
  opacity: 1;
  background: var(--_accent-soft);
  border-left-color: var(--_accent);
}

.cadence-view.is-focus-mode .clause-row.is-neighbor {
  opacity: 0.48;
}

.gutter {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  user-select: none;
  flex-shrink: 0;
}

.fold-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--_muted);
  width: 18px;
  height: 18px;
  padding: 0;
  border-radius: 5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms var(--_ease), color 140ms var(--_ease), transform 180ms var(--_ease);
}

.fold-btn svg {
  width: 12px;
  height: 12px;
  transition: transform 180ms var(--_ease);
}

.fold-btn[aria-expanded="false"] svg {
  transform: rotate(-90deg);
}

.fold-spacer {
  display: inline-block;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.line-no {
  font-family: var(--_mono);
  font-size: 11px;
  line-height: 1.4;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  min-width: 18px;
  text-align: right;
  transition: color 160ms var(--_ease);
}

.clause-row.is-active .line-no {
  color: var(--_accent);
  font-weight: 600;
}

/* 缩进槽与左侧导轨线 */
.clause-cell {
  position: relative;
  min-width: 0;
  padding-left: calc(var(--_depth, 0) * var(--_indent-step));
  transition: padding-left 200ms var(--_ease);
}

.guide-rail {
  position: absolute;
  top: -4px;
  bottom: -4px;
  width: 1px;
  left: calc((var(--_rail-idx, 0) * var(--_indent-step)) + 6px);
  background: var(--_line);
  pointer-events: none;
  transition: background-color 180ms var(--_ease), left 200ms var(--_ease);
}

.para-block.has-active .guide-rail {
  background: color-mix(in srgb, var(--_accent) 26%, var(--_line));
}

.clause-row.is-active .guide-rail.is-deepest {
  background: var(--_rail-active);
  width: 1.5px;
}

.clause-content {
  display: inline;
  font-size: 14px;
  line-height: 1.62;
  color: var(--_ink);
  overflow-wrap: anywhere;
}

.clause-row[data-depth="0"] .clause-content {
  font-weight: 560;
  color: var(--_ink);
}

.clause-row[data-depth="1"] .clause-content {
  color: var(--_ink);
}

.clause-row[data-depth="2"] .clause-content {
  color: var(--_ink-2);
}

.depth-mark {
  display: inline-block;
  font-family: var(--_mono);
  font-size: 10.5px;
  color: var(--_muted);
  margin-right: 6px;
  user-select: none;
  opacity: 0.72;
}

.clause-row.is-active .depth-mark {
  color: var(--_accent);
  opacity: 1;
}

/* 轻量语义色标 */
.tok-conn {
  color: var(--_accent);
  font-weight: 600;
}

.tok-metric {
  font-family: var(--_mono);
  font-size: 0.89em;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--_tok-metric-ink);
  background: var(--_tok-metric-bg);
  padding: 1px 5px;
  border-radius: 5px;
  margin: 0 1px;
}

.tok-term {
  background: var(--_tok-term-bg);
  border-bottom: 1px solid var(--_tok-term-line);
  padding: 0 3px;
  border-radius: 3px;
}

.tok-code {
  font-family: var(--_mono);
  font-size: 0.88em;
  background: var(--_tok-code-bg);
  border: 1px solid var(--_line);
  padding: 0.5px 5px;
  border-radius: 5px;
  color: var(--_ink);
}

/* 折叠摘要胶囊 */
.folded-pill {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: 8px;
  padding: 2px 8px;
  border: 1px solid var(--_line);
  border-radius: 999px;
  background: var(--_subtle);
  color: var(--_muted);
  font-family: var(--_mono);
  font-size: 11px;
  line-height: 1.4;
  cursor: pointer;
  vertical-align: middle;
  transition: background-color 150ms var(--_ease), color 150ms var(--_ease), border-color 150ms var(--_ease), transform 120ms var(--_ease);
}

.folded-pill:active {
  transform: scale(0.97);
}

.clause-row.is-hidden {
  display: none;
}

/* 底部进度与逐句步进条 */
.footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 9px 14px;
  background: var(--_subtle);
  border-top: 1px solid var(--_line);
  border-radius: 0 0 calc(var(--_radius) - 1px) calc(var(--_radius) - 1px);
}

.status-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 180px;
}

.counter {
  font-family: var(--_mono);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.role-pill {
  font-size: 11px;
  font-weight: 500;
  color: var(--_accent);
  background: var(--_accent-soft);
  padding: 2px 7px;
  border-radius: 999px;
  white-space: nowrap;
}

.progress-track {
  flex: 1 1 64px;
  max-width: 110px;
  height: 4px;
  border-radius: 999px;
  background: var(--_line);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: var(--_accent);
  transition: width 200ms var(--_ease);
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.kbd-hint {
  font-family: var(--_mono);
  font-size: 11px;
  color: var(--_muted);
  white-space: nowrap;
  margin-right: 4px;
}

.step-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_ink);
  font-family: var(--_font);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.2;
  padding: 5px 9px;
  border-radius: calc(var(--_radius) * 0.42);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  transition: background-color 140ms var(--_ease), border-color 140ms var(--_ease), color 140ms var(--_ease), transform 120ms var(--_ease);
}

.step-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.step-btn:active:not(:disabled) {
  transform: scale(0.97);
}

/* 全部 :hover 严格包裹在 pointer: fine 媒体查询中 */
@media (hover: hover) and (pointer: fine) {
  .sample-btn:hover:not([aria-selected="true"]) {
    color: var(--_ink);
    background: color-mix(in srgb, var(--_ink) 5%, transparent);
  }

  .mode-btn:hover:not([aria-checked="true"]) {
    color: var(--_ink);
  }

  .chip-btn:hover:not(:disabled):not([aria-checked="true"]):not([aria-pressed="true"]) {
    color: var(--_ink);
    background: color-mix(in srgb, var(--_ink) 6%, transparent);
  }

  .prose-clause:hover:not(.is-active) {
    background: color-mix(in srgb, var(--_ink) 5%, transparent);
  }

  .clause-row:hover:not(.is-active) {
    background: color-mix(in srgb, var(--_ink) 4%, transparent);
  }

  .cadence-view.is-focus-mode .clause-row:hover:not(.is-active) {
    opacity: 0.64;
  }

  .fold-btn:hover {
    background: color-mix(in srgb, var(--_ink) 8%, transparent);
    color: var(--_ink);
  }

  .folded-pill:hover {
    border-color: var(--_accent);
    color: var(--_accent);
    background: var(--_accent-soft);
  }

  .step-btn:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--_accent) 45%, var(--_line));
    color: var(--_accent);
  }
}

/* 窄屏 366px 适配：零横向溢出 */
@media (max-width: 560px) {
  .topbar {
    padding: 9px 10px;
    gap: 8px;
  }

  .subbar {
    padding: 8px 10px;
    gap: 6px;
  }

  .stage-body {
    padding: 12px 10px 14px;
  }

  .footer {
    padding: 8px 10px;
  }

  .mode-seg {
    width: 100%;
    justify-content: space-between;
  }

  .mode-btn {
    flex: 1 1 0;
    text-align: center;
    padding: 5px 6px;
    font-size: 11.5px;
  }

  .clause-row {
    grid-template-columns: 36px minmax(0, 1fr);
    gap: 4px;
    padding-left: 4px;
    padding-right: 6px;
  }

  .clause-cell {
    padding-left: calc(var(--_depth, 0) * var(--_indent-step-m));
  }

  .guide-rail {
    left: calc((var(--_rail-idx, 0) * var(--_indent-step-m)) + 4px);
  }

  .clause-content {
    font-size: 13.5px;
    line-height: 1.58;
  }

  .prose-para {
    font-size: 13.5px;
    line-height: 1.66;
  }

  .kbd-hint,
  .progress-track {
    display: none;
  }
}

/* 减弱动效：同时支持系统偏好与 reduced-motion 属性 */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  transition-duration: 0.01ms !important;
  animation-duration: 0.01ms !important;
}
`;

// ---------------- 原生 Web Component 实现 ----------------

export class DpCodeCadenceReader extends HTMLElement {
  static observedAttributes = ["mode", "sample", "density", "highlights", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._ac = null;
    this._customText = null;
    this._customTitle = null;

    this._mode = "cadence";
    this._sampleKey = "zh";
    this._densityKey = "balanced";
    this._highlights = true;
    this._activeIndex = 0;
    this._collapsed = new Set();

    this._parsed = parseArticle(SAMPLES.zh.text);
  }

  get mode() {
    return this._mode;
  }
  set mode(val) {
    if (Object.hasOwn(MODES, val)) {
      this.setAttribute("mode", val);
    }
  }

  get sample() {
    return this._sampleKey;
  }
  set sample(val) {
    if (Object.hasOwn(SAMPLES, val)) {
      this._customText = null;
      this.setAttribute("sample", val);
    }
  }

  get density() {
    return this._densityKey;
  }
  set density(val) {
    if (Object.hasOwn(DENSITIES, val)) {
      this.setAttribute("density", val);
    }
  }

  get text() {
    return this._customText ?? SAMPLES[this._sampleKey].text;
  }
  set text(val) {
    const str = String(val ?? "").trim();
    this._customText = str || null;
    this._reparseAndReset();
  }

  get titleText() {
    return this._customTitle ?? SAMPLES[this._sampleKey].title;
  }
  set titleText(val) {
    this._customTitle = val ? String(val) : null;
    if (this._built) this._renderAll();
  }

  get activeIndex() {
    return this._activeIndex;
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }
    this._syncFromAttributes();
    this._bindEvents();
    this._applyDensityVars();
    this._renderAll();
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "mode") {
      if (Object.hasOwn(MODES, newVal)) this._mode = newVal;
    } else if (name === "sample") {
      if (Object.hasOwn(SAMPLES, newVal)) {
        this._sampleKey = newVal;
        this._customText = null;
        this._parsed = parseArticle(SAMPLES[this._sampleKey].text);
        this._collapsed.clear();
        this._activeIndex = 0;
      }
    } else if (name === "density") {
      if (Object.hasOwn(DENSITIES, newVal)) {
        this._densityKey = newVal;
        this._applyDensityVars();
      }
    } else if (name === "highlights") {
      this._highlights = newVal !== "off" && newVal !== "false";
    }
    if (this._built) this._renderAll();
  }

  // 公开方法
  setMode(mode) {
    if (!Object.hasOwn(MODES, mode)) return;
    const prev = this._mode;
    this._mode = mode;
    if (this.getAttribute("mode") !== mode) {
      this.setAttribute("mode", mode);
    } else if (this._built) {
      this._renderAll();
    }
    if (prev !== mode) {
      const lang = this._uiLang();
      this._announce(UI_COPY[lang].liveMode(MODES[mode][lang]));
      this.dispatchEvent(new CustomEvent("dp-mode-change", { detail: { mode }, bubbles: true, composed: true }));
    }
  }

  step(delta) {
    const visibleIds = this._getVisibleClauseIds();
    if (!visibleIds.length) return;
    let pos = visibleIds.indexOf(this._activeIndex);
    if (pos === -1) pos = 0;
    const nextPos = Math.max(0, Math.min(visibleIds.length - 1, pos + delta));
    const nextId = visibleIds[nextPos];
    if (nextId !== this._activeIndex) {
      this._focusClause(nextId, true);
    }
  }

  toggleAllFold() {
    const paras = this._parsed.paragraphs;
    if (paras.length <= 1) return;
    const allOthersFolded = paras.every((p) => {
      const hasActive = p.clauses.some((c) => c.id === this._activeIndex);
      return hasActive || this._collapsed.has(p.index);
    });
    if (allOthersFolded && this._collapsed.size > 0) {
      this._collapsed.clear();
    } else {
      for (const p of paras) {
        const hasActive = p.clauses.some((c) => c.id === this._activeIndex);
        if (!hasActive && p.clauses.length > 1) {
          this._collapsed.add(p.index);
        }
      }
    }
    this._renderAll();
  }

  reset() {
    this._collapsed.clear();
    this._activeIndex = 0;
    this._mode = "cadence";
    this.setAttribute("mode", "cadence");
    this._renderAll();
  }

  // 内部辅助
  _uiLang() {
    return this._parsed.lang === "en" ? "en" : "zh";
  }

  _isReducedMotion() {
    return this.hasAttribute("reduced-motion") || Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  }

  _syncFromAttributes() {
    const m = this.getAttribute("mode");
    if (m && Object.hasOwn(MODES, m)) this._mode = m;
    const s = this.getAttribute("sample");
    if (s && Object.hasOwn(SAMPLES, s) && s !== this._sampleKey && !this._customText) {
      this._sampleKey = s;
      this._parsed = parseArticle(SAMPLES[this._sampleKey].text);
    }
    const d = this.getAttribute("density");
    if (d && Object.hasOwn(DENSITIES, d)) this._densityKey = d;
    const h = this.getAttribute("highlights");
    if (h !== null) this._highlights = h !== "off" && h !== "false";
  }

  _reparseAndReset() {
    this._parsed = parseArticle(this.text);
    this._collapsed.clear();
    this._activeIndex = 0;
    if (this._built) this._renderAll();
  }

  _applyDensityVars() {
    const cfg = Object.hasOwn(DENSITIES, this._densityKey) ? DENSITIES[this._densityKey] : DENSITIES.balanced;
    this.style.setProperty("--_indent-step", `${cfg.indent}px`);
    this.style.setProperty("--_indent-step-m", `${cfg.indentMobile}px`);
    this.style.setProperty("--_row-pad", `${cfg.rowPad}px`);
    this.style.setProperty("--_row-gap", `${cfg.gap}px`);
  }

  _getVisibleClauseIds() {
    const ids = [];
    for (const p of this._parsed.paragraphs) {
      const collapsed = this._mode !== "prose" && this._collapsed.has(p.index);
      for (const c of p.clauses) {
        if (collapsed && c.localIndex > 0) continue;
        ids.push(c.id);
      }
    }
    return ids;
  }

  _findClauseById(id) {
    for (const p of this._parsed.paragraphs) {
      for (const c of p.clauses) {
        if (c.id === id) return c;
      }
    }
    return null;
  }

  _announce(msg) {
    if (this._liveEl) {
      this._liveEl.textContent = "";
      this._liveEl.textContent = msg;
    }
  }

  _build() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = STYLES;

    const card = document.createElement("section");
    card.className = "card";

    // Topbar
    const topbar = document.createElement("header");
    topbar.className = "topbar";

    const sampleTabs = document.createElement("div");
    sampleTabs.className = "sample-tabs";
    sampleTabs.setAttribute("role", "tablist");

    this._sampleBtns = {};
    for (const key of Object.keys(SAMPLES)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sample-btn";
      btn.setAttribute("role", "tab");
      btn.dataset.sample = key;
      btn.textContent = SAMPLES[key].tabLabel;
      sampleTabs.append(btn);
      this._sampleBtns[key] = btn;
    }

    const modeSeg = document.createElement("div");
    modeSeg.className = "mode-seg";
    modeSeg.setAttribute("role", "radiogroup");

    this._modeBtns = {};
    for (const key of MODE_ORDER) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mode-btn";
      btn.setAttribute("role", "radio");
      btn.dataset.mode = key;
      modeSeg.append(btn);
      this._modeBtns[key] = btn;
    }

    topbar.append(sampleTabs, modeSeg);

    // Subbar
    const subbar = document.createElement("div");
    subbar.className = "subbar";

    const docHead = document.createElement("div");
    docHead.className = "doc-head";
    const docTitle = document.createElement("h2");
    docTitle.className = "doc-title";
    const docMeta = document.createElement("span");
    docMeta.className = "doc-meta";
    docHead.append(docTitle, docMeta);

    const controlsInline = document.createElement("div");
    controlsInline.className = "controls-inline";

    const densityGroup = document.createElement("div");
    densityGroup.className = "density-group";
    densityGroup.setAttribute("role", "radiogroup");

    const densityLabel = document.createElement("span");
    densityLabel.className = "density-label";
    densityGroup.append(densityLabel);

    this._densityBtns = {};
    for (const key of DENSITY_ORDER) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      btn.setAttribute("role", "radio");
      btn.dataset.density = key;
      densityGroup.append(btn);
      this._densityBtns[key] = btn;
    }

    const hlBtn = document.createElement("button");
    hlBtn.type = "button";
    hlBtn.className = "chip-btn standalone";
    hlBtn.dataset.action = "toggle-hl";

    const foldAllBtn = document.createElement("button");
    foldAllBtn.type = "button";
    foldAllBtn.className = "chip-btn standalone";
    foldAllBtn.dataset.action = "toggle-fold-all";

    controlsInline.append(densityGroup, hlBtn, foldAllBtn);
    subbar.append(docHead, controlsInline);

    // Reading stage body
    const stageBody = document.createElement("div");
    stageBody.className = "stage-body";
    stageBody.setAttribute("tabindex", "0");
    stageBody.setAttribute("role", "region");

    const modeBanner = document.createElement("div");
    modeBanner.className = "mode-banner";
    const modeDot = document.createElement("span");
    modeDot.className = "mode-dot";
    modeDot.setAttribute("aria-hidden", "true");
    const modeBannerText = document.createElement("span");
    modeBanner.append(modeDot, modeBannerText);

    const contentHost = document.createElement("div");
    stageBody.append(modeBanner, contentHost);

    // Footer
    const footer = document.createElement("footer");
    footer.className = "footer";

    const statusLeft = document.createElement("div");
    statusLeft.className = "status-left";
    const counter = document.createElement("span");
    counter.className = "counter";
    const rolePill = document.createElement("span");
    rolePill.className = "role-pill";
    const progTrack = document.createElement("div");
    progTrack.className = "progress-track";
    progTrack.setAttribute("aria-hidden", "true");
    const progFill = document.createElement("div");
    progFill.className = "progress-fill";
    progTrack.append(progFill);
    statusLeft.append(counter, rolePill, progTrack);

    const navRight = document.createElement("div");
    navRight.className = "nav-right";
    const kbdHint = document.createElement("span");
    kbdHint.className = "kbd-hint";
    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "step-btn";
    prevBtn.dataset.action = "prev";
    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "step-btn";
    nextBtn.dataset.action = "next";
    navRight.append(kbdHint, prevBtn, nextBtn);

    footer.append(statusLeft, navRight);

    const liveEl = document.createElement("div");
    liveEl.className = "sr-only";
    liveEl.setAttribute("aria-live", "polite");

    card.append(topbar, subbar, stageBody, footer, liveEl);
    root.append(style, card);

    this._card = card;
    this._sampleTabs = sampleTabs;
    this._modeSeg = modeSeg;
    this._densityGroup = densityGroup;
    this._densityLabel = densityLabel;
    this._docTitle = docTitle;
    this._docMeta = docMeta;
    this._hlBtn = hlBtn;
    this._foldAllBtn = foldAllBtn;
    this._stageBody = stageBody;
    this._modeBannerText = modeBannerText;
    this._contentHost = contentHost;
    this._counterEl = counter;
    this._rolePillEl = rolePill;
    this._progFill = progFill;
    this._kbdHint = kbdHint;
    this._prevBtn = prevBtn;
    this._nextBtn = nextBtn;
    this._liveEl = liveEl;
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    this._card.addEventListener(
      "click",
      (e) => {
        const target = e.target;
        if (!(target instanceof Element)) return;

        // 1. 样文切换
        const sampleBtn = target.closest("[data-sample]");
        if (sampleBtn instanceof HTMLElement) {
          const key = sampleBtn.dataset.sample;
          if (key && Object.hasOwn(SAMPLES, key)) {
            this._customText = null;
            this._sampleKey = key;
            this.setAttribute("sample", key);
            this._parsed = parseArticle(SAMPLES[key].text);
            this._collapsed.clear();
            this._activeIndex = 0;
            this._renderAll();
          }
          return;
        }

        // 2. 模式切换
        const modeBtn = target.closest("[data-mode]");
        if (modeBtn instanceof HTMLElement) {
          const mode = modeBtn.dataset.mode;
          if (mode && Object.hasOwn(MODES, mode)) {
            this.setMode(mode);
          }
          return;
        }

        // 3. 缩进密度
        const densityBtn = target.closest("[data-density]");
        if (densityBtn instanceof HTMLElement) {
          const d = densityBtn.dataset.density;
          if (d && Object.hasOwn(DENSITIES, d)) {
            this._densityKey = d;
            this.setAttribute("density", d);
            this._applyDensityVars();
            this._renderControlsState();
          }
          return;
        }

        // 4. 段落折叠按钮或折叠摘要胶囊
        const foldBtn = target.closest("[data-fold-para]");
        if (foldBtn instanceof HTMLElement) {
          e.stopPropagation();
          const pIdx = Number(foldBtn.dataset.foldPara);
          if (Number.isInteger(pIdx)) {
            this._toggleParagraphFold(pIdx);
          }
          return;
        }

        // 5. 快捷动作按钮
        const actionBtn = target.closest("[data-action]");
        if (actionBtn instanceof HTMLElement) {
          const act = actionBtn.dataset.action;
          if (act === "toggle-hl") {
            this._highlights = !this._highlights;
            this.setAttribute("highlights", this._highlights ? "on" : "off");
            this._renderAll();
          } else if (act === "toggle-fold-all") {
            this.toggleAllFold();
          } else if (act === "prev") {
            this.step(-1);
          } else if (act === "next") {
            this.step(1);
          }
          return;
        }

        // 6. 点击任意从句聚焦
        const clauseEl = target.closest("[data-clause-id]");
        if (clauseEl instanceof HTMLElement) {
          const id = Number(clauseEl.dataset.clauseId);
          if (Number.isInteger(id)) {
            this._focusClause(id, false);
          }
        }
      },
      { signal }
    );

    // 键盘逐句导航、折叠与模式快捷键
    this._stageBody.addEventListener(
      "keydown",
      (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const key = e.key;
        if (key === "ArrowDown" || key === "j" || key === "J") {
          e.preventDefault();
          this.step(1);
        } else if (key === "ArrowUp" || key === "k" || key === "K") {
          e.preventDefault();
          this.step(-1);
        } else if (key === "Home") {
          e.preventDefault();
          const vis = this._getVisibleClauseIds();
          if (vis.length) this._focusClause(vis[0], true);
        } else if (key === "End") {
          e.preventDefault();
          const vis = this._getVisibleClauseIds();
          if (vis.length) this._focusClause(vis[vis.length - 1], true);
        } else if (key === "ArrowLeft" && this._mode !== "prose") {
          const cur = this._findClauseById(this._activeIndex);
          if (cur) {
            e.preventDefault();
            this._setParagraphFold(cur.paragraphIndex, true);
          }
        } else if (key === "ArrowRight" && this._mode !== "prose") {
          const cur = this._findClauseById(this._activeIndex);
          if (cur) {
            e.preventDefault();
            this._setParagraphFold(cur.paragraphIndex, false);
          }
        } else if (key === "1") {
          e.preventDefault();
          this.setMode("prose");
        } else if (key === "2") {
          e.preventDefault();
          this.setMode("cadence");
        } else if (key === "3") {
          e.preventDefault();
          this.setMode("focus");
        }
      },
      { signal }
    );
  }

  _toggleParagraphFold(pIdx) {
    this._setParagraphFold(pIdx, !this._collapsed.has(pIdx));
  }

  _setParagraphFold(pIdx, collapse) {
    const para = this._parsed.paragraphs[pIdx];
    if (!para || para.clauses.length <= 1) return;
    if (collapse) {
      this._collapsed.add(pIdx);
      // 若当前聚焦在本段被折叠的子从句上，自动落回本段主干句
      const activeInPara = para.clauses.some((c) => c.id === this._activeIndex);
      if (activeInPara && para.clauses[0]) {
        this._activeIndex = para.clauses[0].id;
      }
    } else {
      this._collapsed.delete(pIdx);
    }
    const lang = this._uiLang();
    this._announce(UI_COPY[lang].liveFold(pIdx + 1, collapse));
    this.dispatchEvent(
      new CustomEvent("dp-fold-change", {
        detail: { paragraphIndex: pIdx, collapsed: collapse },
        bubbles: true,
        composed: true,
      })
    );
    this._renderAll();
  }

  _focusClause(id, scrollIntoView) {
    const clause = this._findClauseById(id);
    if (!clause) return;
    this._activeIndex = id;
    this._updateActiveVisuals(scrollIntoView);
    const lang = this._uiLang();
    const roleName = Object.hasOwn(ROLE_META, clause.role) ? ROLE_META[clause.role][lang] : clause.role;
    this._announce(UI_COPY[lang].liveFocus(clause.lineNo, this._parsed.totalClauses, roleName, clause.depth));
    this.dispatchEvent(
      new CustomEvent("dp-clause-focus", {
        detail: {
          index: clause.id,
          total: this._parsed.totalClauses,
          depth: clause.depth,
          role: clause.role,
          paragraphIndex: clause.paragraphIndex,
          text: clause.text,
        },
        bubbles: true,
        composed: true,
      })
    );
  }

  _renderControlsState() {
    const lang = this._uiLang();
    const copy = UI_COPY[lang];

    this._sampleTabs.setAttribute("aria-label", copy.sampleGroup);
    this._modeSeg.setAttribute("aria-label", copy.modeGroup);
    this._densityGroup.setAttribute("aria-label", copy.densityGroup);
    this._stageBody.setAttribute("aria-label", copy.readerRegion);

    for (const key of Object.keys(this._sampleBtns)) {
      this._sampleBtns[key].setAttribute("aria-selected", String(!this._customText && this._sampleKey === key));
    }

    for (const key of MODE_ORDER) {
      const btn = this._modeBtns[key];
      btn.textContent = MODES[key][lang];
      btn.setAttribute("aria-checked", String(this._mode === key));
    }

    this._densityLabel.textContent = copy.density;
    const isProse = this._mode === "prose";
    for (const key of DENSITY_ORDER) {
      const btn = this._densityBtns[key];
      btn.textContent = DENSITIES[key][lang];
      btn.setAttribute("aria-checked", String(this._densityKey === key));
      btn.disabled = isProse;
    }

    this._hlBtn.textContent = copy.highlights;
    this._hlBtn.setAttribute("aria-pressed", String(this._highlights));
    this._hlBtn.disabled = isProse;

    const hasCollapsed = this._collapsed.size > 0;
    this._foldAllBtn.textContent = hasCollapsed ? copy.expandAll : copy.foldAll;
    this._foldAllBtn.setAttribute("aria-pressed", String(hasCollapsed));
    this._foldAllBtn.disabled = isProse || this._parsed.paragraphs.length <= 1;

    this._docTitle.textContent = this.titleText;
    this._docMeta.textContent = `${this._parsed.totalClauses} ${copy.clausesUnit} · ${this._parsed.paragraphs.length} ${copy.parasUnit}`;

    this._modeBannerText.textContent =
      this._mode === "prose"
        ? copy.proseNotice
        : this._mode === "focus"
          ? copy.focusNotice
          : copy.cadenceNotice;

    this._kbdHint.textContent = copy.hint;
    this._prevBtn.textContent = `↑ ${copy.prev}`;
    this._nextBtn.textContent = `↓ ${copy.next}`;
  }

  _renderBody() {
    const lang = this._uiLang();
    const copy = UI_COPY[lang];
    const host = this._contentHost;
    host.textContent = "";

    if (this._mode === "prose") {
      const wrap = document.createElement("div");
      wrap.className = "prose-view";
      for (const p of this._parsed.paragraphs) {
        const pEl = document.createElement("p");
        pEl.className = "prose-para";
        for (let i = 0; i < p.clauses.length; i++) {
          const c = p.clauses[i];
          const span = document.createElement("span");
          span.className = "prose-clause";
          span.dataset.clauseId = String(c.id);
          span.textContent = c.text.replace(/`/g, "");
          pEl.append(span);
          if (lang === "en" && i < p.clauses.length - 1) {
            pEl.append(document.createTextNode(" "));
          }
        }
        wrap.append(pEl);
      }
      host.append(wrap);
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = `cadence-view${this._mode === "focus" ? " is-focus-mode" : ""}`;

    for (const p of this._parsed.paragraphs) {
      const block = document.createElement("div");
      block.className = "para-block";
      block.dataset.paraIdx = String(p.index);
      const isCollapsed = this._collapsed.has(p.index);
      const hiddenCount = Math.max(0, p.clauses.length - 1);

      for (const c of p.clauses) {
        const row = document.createElement("div");
        row.className = "clause-row";
        row.dataset.clauseId = String(c.id);
        row.dataset.depth = String(c.depth);
        if (isCollapsed && c.localIndex > 0) {
          row.classList.add("is-hidden");
        }

        // 左侧行号与段落折叠按钮
        const gutter = document.createElement("div");
        gutter.className = "gutter";

        if (c.localIndex === 0 && hiddenCount > 0) {
          const foldBtn = document.createElement("button");
          foldBtn.type = "button";
          foldBtn.className = "fold-btn";
          foldBtn.dataset.foldPara = String(p.index);
          foldBtn.setAttribute("aria-expanded", String(!isCollapsed));
          foldBtn.setAttribute("aria-label", copy.foldBtnTitle(isCollapsed));
          foldBtn.title = copy.foldBtnTitle(isCollapsed);

          const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          svg.setAttribute("viewBox", "0 0 12 12");
          svg.setAttribute("fill", "none");
          svg.setAttribute("aria-hidden", "true");
          const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
          path.setAttribute("d", "M3 4.5L6 7.5L9 4.5");
          path.setAttribute("stroke", "currentColor");
          path.setAttribute("stroke-width", "1.5");
          path.setAttribute("stroke-linecap", "round");
          path.setAttribute("stroke-linejoin", "round");
          svg.append(path);
          foldBtn.append(svg);
          gutter.append(foldBtn);
        } else {
          const sp = document.createElement("span");
          sp.className = "fold-spacer";
          sp.setAttribute("aria-hidden", "true");
          gutter.append(sp);
        }

        const ln = document.createElement("span");
        ln.className = "line-no";
        ln.textContent = String(c.lineNo).padStart(2, "0");
        gutter.append(ln);

        // 右侧缩进导轨与语义文本
        const cell = document.createElement("div");
        cell.className = "clause-cell";
        cell.style.setProperty("--_depth", String(c.depth));

        for (let r = 0; r < c.depth; r++) {
          const rail = document.createElement("span");
          rail.className = `guide-rail${r === c.depth - 1 ? " is-deepest" : ""}`;
          rail.style.setProperty("--_rail-idx", String(r));
          rail.setAttribute("aria-hidden", "true");
          cell.append(rail);
        }

        const content = document.createElement("span");
        content.className = "clause-content";

        if (c.depth > 0 && Object.hasOwn(ROLE_META, c.role)) {
          const mark = document.createElement("span");
          mark.className = "depth-mark";
          mark.setAttribute("aria-hidden", "true");
          mark.textContent = ROLE_META[c.role].glyph;
          cell.append(mark);
        }

        renderTokensInto(content, c.text, this._parsed.lang, this._highlights);
        cell.append(content);

        if (c.localIndex === 0 && isCollapsed && hiddenCount > 0) {
          const pill = document.createElement("button");
          pill.type = "button";
          pill.className = "folded-pill";
          pill.dataset.foldPara = String(p.index);
          pill.textContent = `⋯ ${copy.foldedText(hiddenCount)}`;
          cell.append(pill);
        }

        row.append(gutter, cell);
        block.append(row);
      }

      wrap.append(block);
    }

    host.append(wrap);
  }

  _updateActiveVisuals(scrollIntoView) {
    const lang = this._uiLang();
    const copy = UI_COPY[lang];
    const vis = this._getVisibleClauseIds();
    if (!vis.includes(this._activeIndex) && vis.length > 0) {
      this._activeIndex = vis[0];
    }

    const activeClause = this._findClauseById(this._activeIndex);
    const activeParaIdx = activeClause ? activeClause.paragraphIndex : 0;

    // 高亮所属段落导轨
    this._contentHost.querySelectorAll(".para-block").forEach((b) => {
      b.classList.toggle("has-active", Number(b.dataset.paraIdx) === activeParaIdx);
    });

    // 高亮当前从句与邻近句
    const visPos = vis.indexOf(this._activeIndex);
    const prevVisId = visPos > 0 ? vis[visPos - 1] : -1;
    const nextVisId = visPos >= 0 && visPos < vis.length - 1 ? vis[visPos + 1] : -1;

    let activeEl = null;
    this._contentHost.querySelectorAll("[data-clause-id]").forEach((el) => {
      const id = Number(el.dataset.clauseId);
      const isAct = id === this._activeIndex;
      el.classList.toggle("is-active", isAct);
      el.classList.toggle("is-neighbor", id === prevVisId || id === nextVisId);
      el.setAttribute("aria-current", isAct ? "step" : "false");
      if (isAct) activeEl = el;
    });

    // 更新底部进度与角色读数
    const total = this._parsed.totalClauses;
    const curNo = activeClause ? activeClause.lineNo : 1;
    this._counterEl.textContent = `${String(curNo).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    const roleLabel =
      activeClause && Object.hasOwn(ROLE_META, activeClause.role) ? ROLE_META[activeClause.role][lang] : "";
    const depthNum = activeClause ? activeClause.depth : 0;
    this._rolePillEl.textContent = `${roleLabel} · ${copy.depthLabel} ${depthNum}`;

    const pct = total > 0 ? Math.round((curNo / total) * 100) : 0;
    this._progFill.style.width = `${pct}%`;

    this._prevBtn.disabled = visPos <= 0;
    this._nextBtn.disabled = visPos === -1 || visPos >= vis.length - 1;

    if (scrollIntoView && activeEl && typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({
        block: "nearest",
        behavior: this._isReducedMotion() ? "auto" : "smooth",
      });
    }
  }

  _renderAll() {
    this._renderControlsState();
    this._renderBody();
    this._updateActiveVisuals(false);
  }
}

if (!customElements.get("dp-code-cadence-reader")) {
  customElements.define("dp-code-cadence-reader", DpCodeCadenceReader);
}
