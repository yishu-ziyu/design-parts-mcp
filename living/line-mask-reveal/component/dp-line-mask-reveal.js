/**
 * <dp-line-mask-reveal> — 按浏览器实际断行拆分的遮罩揭示
 *
 * 思路与动效参数参考 edoardolunardi/kugiri（https://github.com/edoardolunardi/kugiri）
 * Copyright (c) 2026 Edoardo Lunardi, MIT License
 *
 * 本文件是零依赖重写的精简版，没有打包 kugiri 源码。
 * 许可全文见同目录上一级 README.md。
 *
 * 原理：不猜哪里换行。先让浏览器排好版，用 Range 逐字读出每个字落在哪一行，
 * 再按这些位置切开。揭示结束后直接显示原始内容，页面绑在链接上的事件和样式都还在。
 *
 * 用法：
 *   <dp-line-mask-reveal unit="lines">正文，可含 <em>、<a>、<br></dp-line-mask-reveal>
 * 属性：unit=lines|words|chars、duration、stagger、show-masks、manual、theme=dark、reduced-motion
 */

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const DURATION = 1000;
const STAGGER = { lines: 100, words: 30, chars: 14 };
const MAX_SPREAD = 1100; // 长段落时压缩间隔，最后一个单位不用等太久
const CJK = /[\u{3000}-\u{303f}\u{3040}-\u{30ff}\u{3400}-\u{9fff}\u{f900}-\u{faff}\u{ff00}-\u{ffef}]/u;
const HYPHEN_SIDE = /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u;
const SHY = "\xad";
const WHOLE = "\u{fffc}";
const COPIED = ["display", "font-family", "font-size", "font-style", "font-weight", "font-stretch", "font-variant", "font-feature-settings", "font-variation-settings", "letter-spacing", "word-spacing", "line-height", "text-transform", "vertical-align", "color", "background-color", "background-image", "text-decoration-line", "text-decoration-color", "text-decoration-style", "text-decoration-thickness", "text-underline-offset"];
const SPACING = ["padding-left", "padding-right", "margin-left", "margin-right", "border-left-width", "border-right-width"];

const STYLES = `
:host {
  display: block;
  position: relative;
  min-width: 0;
  color: var(--dp-ink, #16181f);
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --lm-accent: var(--dp-accent, #b4532a);
  --lm-accent-soft: var(--dp-accent-soft, rgba(180, 83, 42, 0.07));
}
:host([theme="dark"]) {
  color: var(--dp-ink, #f3f1ec);
  --lm-accent: var(--dp-accent, #f0a070);
  --lm-accent-soft: var(--dp-accent-soft, rgba(240, 160, 112, 0.1));
}
.type { display: block; }
a, ::slotted(a) { color: var(--lm-accent); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.16em; }
mark, ::slotted(mark) { color: inherit; background: var(--lm-accent-soft); }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.line { display: block; white-space: pre; }
.line > .u { display: block; }
.line.justify { text-align-last: justify; white-space: pre-line; }
.w { display: inline-block; white-space: pre; text-decoration: inherit; }
.w > .u { display: inline-block; text-decoration: inherit; }
/* 遮罩用 clip-path：不改变基线和行高，四周留一点余量给下伸部和斜体 */
.m { clip-path: inset(-0.14em -0.12em); }
.type.settled .m { clip-path: none; }
:host([show-masks]) .m { outline: 1px solid color-mix(in srgb, var(--lm-accent) 45%, transparent); background: var(--lm-accent-soft); }
`;

const graphemeSeg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const wordSeg = new Intl.Segmenter("zh-CN", { granularity: "word" });

/** 按文档顺序收集每个字（及 <br>、整块元素） */
function collect(root) {
  const atoms = [];
  const walk = (node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        for (const { segment, index } of graphemeSeg.segment(child.data)) {
          atoms.push({ node: child, start: index, end: index + segment.length, text: segment });
        }
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.tagName === "BR") atoms.push({ br: true, node: child, text: "\n" });
        else if (child.matches("img, svg, input, button, [data-whole]")) atoms.push({ whole: true, node: child, text: WHOLE });
        else walk(child);
      }
    }
  };
  walk(root);
  return atoms;
}

function rectOf(atom, range) {
  let list;
  if (atom.whole) list = atom.node.getClientRects();
  else {
    range.setStart(atom.node, atom.start);
    range.setEnd(atom.node, atom.end);
    list = range.getClientRects();
  }
  let best = null;
  for (const r of list) if (!best || r.width > best.width) best = r;
  return best && best.width > 0 ? best : null;
}

/** 西文按空白分词；中日文用 Intl.Segmenter，标点贴在前一个词上 */
function markWords(atoms) {
  let text = "";
  const offsets = atoms.map((a) => { const at = text.length; text += a.text; return at; });
  const starts = new Set();
  for (const { index, segment, isWordLike } of wordSeg.segment(text)) {
    if (CJK.test(segment) && isWordLike) starts.add(index);
  }
  let word = -1;
  let open = false;
  let prevCJK = false;
  atoms.forEach((a, i) => {
    if (a.br || /^\s+$/.test(a.text)) { open = false; return; }
    const cjk = CJK.test(a.text);
    const punct = /^\p{P}+$/u.test(a.text);
    if (!open || starts.has(offsets[i]) || (prevCJK && !cjk && !punct)) word += 1;
    open = true;
    prevCJK = cjk;
    a.word = word;
  });
}

export class DpLineMaskReveal extends HTMLElement {
  static observedAttributes = ["unit", "show-masks", "reduced-motion"];

  #type;
  #sr = null;
  #animations = [];
  #run = 0;
  #width = 0;
  #seen = false;
  #io;
  #ro;
  #mo;

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLES}</style><div class="type" part="type"></div>`;
    this.#type = root.querySelector(".type");
    this.report = null;
  }

  get unit() {
    const v = this.getAttribute("unit");
    return v === "words" || v === "chars" ? v : "lines";
  }

  get reduced() {
    return this.hasAttribute("reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  connectedCallback() {
    this.#restore();
    this.#mo = new MutationObserver(() => this.replay());
    this.#mo.observe(this, { childList: true, subtree: true, characterData: true });
    // 宽度一变，旧的切点就失效：停掉动画，需要看遮罩框时按新排版重切
    this.#width = this.clientWidth;
    this.#ro = new ResizeObserver(() => {
      const w = this.clientWidth;
      if (w === this.#width) return;
      this.#width = w;
      // 推到下一帧再改结构，避免在观察回调里改高度引发 ResizeObserver 循环告警
      if (this.#sr) requestAnimationFrame(() => this.#sr && this.#rest());
    });
    this.#ro.observe(this);
    if (this.hasAttribute("manual") || this.#seen) return;
    this.#type.style.visibility = "hidden";
    this.#io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      this.#io.disconnect();
      this.replay();
    }, { threshold: 0.2 });
    this.#io.observe(this);
  }

  disconnectedCallback() {
    this.#io?.disconnect();
    this.#ro?.disconnect();
    this.#mo?.disconnect();
    this.#cancel();
  }

  attributeChangedCallback(name, prev, next) {
    if (prev === next || !this.isConnected || !this.#mo) return;
    if (name === "unit") this.replay();
    else this.#rest();
  }

  /** 从头播放一次 */
  async replay() {
    this.#seen = true;
    this.#io?.disconnect();
    this.#cancel();
    const run = this.#run;
    this.#type.style.visibility = "hidden";
    await document.fonts.ready;
    if (run !== this.#run || !this.isConnected) return;
    if (this.reduced) { this.#rest(); return; }

    this.split();
    const mine = this.#run;
    const units = [...this.#type.querySelectorAll(".u")];
    const count = units.reduce((n, el) => Math.max(n, Number(el.dataset.i) + 1), 0);
    const base = Number(this.getAttribute("stagger")) || STAGGER[this.unit];
    const step = count > 1 ? Math.min(base, MAX_SPREAD / (count - 1)) : 0;
    const duration = Number(this.getAttribute("duration")) || DURATION;

    this.#animations = units.map((el) =>
      el.animate(
        [{ transform: "translateY(115%)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }],
        { duration, delay: Number(el.dataset.i) * step, easing: EASE, fill: "backwards" }
      )
    );
    try {
      await Promise.all(this.#animations.map((a) => a.finished));
    } catch { return; }
    if (mine !== this.#run) return;
    this.#animations = [];
    if (this.hasAttribute("show-masks")) this.#type.classList.add("settled");
    else this.#restore();
    this.dispatchEvent(new CustomEvent("dp-reveal-end", { bubbles: true, composed: true }));
  }

  /** 按当前实际排版切开并保持切开状态，返回核对结果 */
  split() {
    this.#cancel();
    const type = this.#type;
    type.replaceChildren(...this.#copies());
    const style = getComputedStyle(type);
    const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
    const scale = type.offsetWidth ? type.getBoundingClientRect().width / type.offsetWidth : 1;
    const atoms = collect(type);
    const range = document.createRange();
    const lines = [];
    let line = null;
    let center = -Infinity;
    let brs = 0;

    for (const atom of atoms) {
      if (atom.br) {
        if (brs > 0 || !line) lines.push({ atoms: [], forced: true });
        if (line) line.forced = true;
        brs += 1;
        center = -Infinity;
        continue;
      }
      const r = /^\s+$/.test(atom.text) || atom.text === SHY ? null : rectOf(atom, range);
      if (r) {
        const c = r.top + r.height / 2;
        if (c > center + lineHeight * scale * 0.5) {
          line = { atoms: [], forced: false };
          lines.push(line);
          center = c;
        }
        brs = 0;
        atom.x = r.left;
        atom.y = r.top;
        line.atoms.push(atom);
      } else if (line && !brs) line.atoms.push(atom);
    }
    markWords(atoms);

    const unit = this.unit;
    const justify = style.textAlign === "justify";
    const hyphenates = style.hyphens === "auto" || style.webkitHyphens === "auto";
    const fragment = document.createDocumentFragment();
    const placed = [];
    let index = -1;
    let lastWord = null;

    lines.forEach((ln, n) => {
      const block = document.createElement("span");
      block.className = "line" + (unit === "lines" ? " m" : "") + (justify && !ln.forced && n < lines.length - 1 ? " justify" : "");
      let host = block;
      if (unit === "lines") {
        host = document.createElement("span");
        host.className = "u";
        host.dataset.i = n;
        block.append(host);
      }
      const list = ln.atoms.filter((a) => a.text !== SHY);
      while (list.length && /^\s+$/.test(list[list.length - 1].text)) list.pop();

      // 行内元素（链接、强调等）按行各复制一层，跨行的链接两半都保留样式
      const stack = [];
      let leaf = null;
      let leafKey = null;
      for (const atom of list) {
        const chain = [];
        for (let p = atom.node.parentNode; p !== type; p = p.parentNode) chain.unshift(p);
        let depth = 0;
        while (depth < stack.length && depth < chain.length && stack[depth].src === chain[depth]) depth += 1;
        if (depth < stack.length || depth < chain.length) leaf = null;
        stack.length = depth;
        for (; depth < chain.length; depth += 1) {
          const copy = chain[depth].cloneNode(false);
          (depth ? stack[depth - 1].copy : host).append(copy);
          stack.push({ src: chain[depth], copy });
        }
        const parent = stack.length ? stack[stack.length - 1].copy : host;
        const space = /^\s+$/.test(atom.text);
        const text = space ? " " : atom.text;

        if (atom.whole) {
          parent.append(atom.node.cloneNode(true));
          leaf = null;
          continue;
        }
        const key = unit === "lines" || space ? "plain" : unit === "words" ? "w" + atom.word : null;
        if (!leaf || key === null || key !== leafKey) {
          const node = document.createTextNode("");
          if (key === "plain") parent.append(node);
          else {
            const mask = document.createElement("span");
            mask.className = "w m";
            const u = document.createElement("span");
            u.className = "u";
            if (unit === "chars" || atom.word !== lastWord) index += 1;
            lastWord = atom.word;
            u.dataset.i = index;
            u.append(node);
            mask.append(u);
            parent.append(mask);
          }
          leaf = node;
          leafKey = key;
        }
        placed.push({ atom, node: leaf, start: leaf.length });
        leaf.appendData(text);
      }

      // 浏览器在单词中间断行（自动连字符）时，把连字符补回来
      const tail = list[list.length - 1];
      const next = lines[n + 1]?.atoms[0];
      if (tail && next && !ln.forced && leaf) {
        const at = atoms.indexOf(tail);
        const soft = atoms[at + 1]?.text === SHY;
        if (atoms[at + (soft ? 2 : 1)] === next && (soft || hyphenates) && HYPHEN_SIDE.test(tail.text) && HYPHEN_SIDE.test(next.text)) {
          leaf.appendData("-");
        }
      }
      if (!list.length) block.style.height = lineHeight + "px";
      fragment.append(block);
    });

    const sr = document.createElement("div");
    sr.className = "sr";
    sr.append(...[...this.childNodes].map((n) => n.cloneNode(true)));
    for (const a of sr.querySelectorAll("a, button")) a.tabIndex = -1;
    this.shadowRoot.append(sr);
    this.#sr = sr;
    type.replaceChildren(fragment);
    type.setAttribute("aria-hidden", "true");
    for (const a of type.querySelectorAll("a, button")) a.tabIndex = -1;

    // 实测核对：切完以后每个字离原来的位置有多远
    let maxShift = 0;
    for (const p of placed) {
      if (p.atom.x === undefined) continue;
      const r = rectOf({ node: p.node, start: p.start, end: p.start + p.atom.text.length }, range);
      if (r) maxShift = Math.max(maxShift, Math.hypot(r.left - p.atom.x, r.top - p.atom.y) / scale);
    }
    this.report = {
      unit,
      lines: lines.length,
      units: unit === "lines" ? lines.length : index + 1,
      maxShift: Math.round(maxShift * 100) / 100,
      text: lines.map((l) => l.atoms.map((a) => a.text).join("").trim()),
    };
    this.dispatchEvent(new CustomEvent("dp-split", { bubbles: true, composed: true, detail: this.report }));
    return this.report;
  }

  /** 复制原始内容；页面给里面元素写的样式进不了影子树，趁原件还显示着抄到副本上，动画和静止时排版才一致 */
  #copies() {
    const originals = [...this.querySelectorAll("*")];
    const looks = originals.map((el) => {
      const cs = getComputedStyle(el);
      // 跨行的元素会按行拆成几份，左右留白不抄，免得每一份都多占一次
      const names = el.getClientRects().length > 1 ? COPIED : [...COPIED, ...SPACING];
      return names.map((name) => [name, cs.getPropertyValue(name)]);
    });
    const copies = [...this.childNodes].map((n) => n.cloneNode(true));
    const holder = document.createDocumentFragment();
    holder.append(...copies);
    holder.querySelectorAll("*").forEach((el, i) => {
      for (const [name, value] of looks[i] ?? []) el.style?.setProperty(name, value);
    });
    return copies;
  }

  #rest() {
    if (this.hasAttribute("show-masks")) {
      this.split();
      this.#type.classList.add("settled");
    } else this.#cancel();
  }

  #cancel() {
    this.#run += 1;
    for (const a of this.#animations) a.cancel();
    this.#animations = [];
    this.#restore();
  }

  #restore() {
    this.#sr?.remove();
    this.#sr = null;
    this.#type.classList.remove("settled");
    this.#type.removeAttribute("aria-hidden");
    this.#type.style.visibility = "";
    this.#type.replaceChildren(document.createElement("slot"));
  }
}

if (!customElements.get("dp-line-mask-reveal")) {
  customElements.define("dp-line-mask-reveal", DpLineMaskReveal);
}
