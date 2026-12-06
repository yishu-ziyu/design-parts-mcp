// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/code-block.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-code-block>) with built-in JS/TS/JSON/Bash/Python highlighter, sticky line numbers, line highlights & copy check morph.

const STYLES = `
:host {
  --cbk-bg: var(--dp-surface, #ffffff);
  --cbk-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --cbk-ink: var(--dp-ink, #17181a);
  --cbk-ink-2: var(--dp-ink-2, #3d3d3a);
  --cbk-muted: var(--dp-muted, #787874);
  --cbk-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --cbk-radius: var(--dp-radius, 14px);
  --cbk-accent: var(--dp-accent, #2558e8);
  --cbk-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.11));
  --cbk-success: var(--dp-success, #1f7a4c);
  --cbk-tok-kw: #7c3aed;
  --cbk-tok-str: #0f766e;
  --cbk-tok-num: #c2410c;
  --cbk-tok-fn: #2558e8;
  --cbk-tok-com: #8b8b85;
  --cbk-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --cbk-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --cbk-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(540px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--cbk-font);
  color: var(--cbk-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --cbk-bg: var(--dp-surface, #1c1d21);
  --cbk-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.065));
  --cbk-ink: var(--dp-ink, #f2f2f0);
  --cbk-ink-2: var(--dp-ink-2, #c8c8c2);
  --cbk-muted: var(--dp-muted, #92928c);
  --cbk-line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --cbk-accent: var(--dp-accent, #5b8cff);
  --cbk-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --cbk-success: var(--dp-success, #4ec283);
  --cbk-tok-kw: #c4b5fd;
  --cbk-tok-str: #5eead4;
  --cbk-tok-num: #fdba74;
  --cbk-tok-fn: #93c5fd;
  --cbk-tok-com: #7e8088;
}

*, *::before, *::after { box-sizing: border-box; }

.tray {
  background: var(--cbk-subtle);
  border: 1px solid var(--cbk-line);
  border-radius: var(--cbk-radius);
  padding: 5px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px;
}

.file-wrap {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.lang-pill {
  font-family: var(--cbk-mono);
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--cbk-bg);
  border: 1px solid var(--cbk-line);
  color: var(--cbk-muted);
  flex-shrink: 0;
}

.filename {
  font-family: var(--cbk-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--cbk-ink-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.copy-btn {
  appearance: none;
  border: 1px solid var(--cbk-line);
  background: var(--cbk-bg);
  color: var(--cbk-ink-2);
  font-family: var(--cbk-font);
  font-size: 11.5px;
  font-weight: 500;
  height: 26px;
  padding: 0 9px;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  flex-shrink: 0;
  transition: border-color 140ms var(--cbk-ease), color 140ms var(--cbk-ease), transform 120ms var(--cbk-ease);
}

.copy-btn:active { transform: scale(0.96); }
.copy-btn.copied { color: var(--cbk-success); border-color: color-mix(in srgb, var(--cbk-success) 40%, var(--cbk-line)); }
.copy-btn:focus-visible { outline: 2px solid var(--cbk-accent); outline-offset: 1px; }

.surface {
  background: var(--cbk-bg);
  border: 1px solid var(--cbk-line);
  border-radius: calc(var(--cbk-radius) - 4px);
  overflow-x: auto;
  overflow-y: auto;
  max-height: 290px;
}

pre {
  margin: 0;
  padding: 10px 0;
  font-family: var(--cbk-mono);
  font-size: 12.5px;
  line-height: 1.65;
  tab-size: 2;
}

.line {
  display: flex;
  align-items: baseline;
  padding: 0 14px 0 0;
  min-width: max-content;
}

:host([wrap]) .line { min-width: 0; white-space: pre-wrap; word-break: break-word; }

.line.hl {
  background: var(--cbk-accent-soft);
  box-shadow: inset 2.5px 0 0 var(--cbk-accent);
}

.ln {
  position: sticky;
  left: 0;
  width: 40px;
  flex-shrink: 0;
  padding: 0 10px 0 10px;
  text-align: right;
  color: var(--cbk-muted);
  opacity: 0.65;
  user-select: none;
  font-variant-numeric: tabular-nums;
  background: var(--cbk-bg);
}

.line.hl .ln {
  background: color-mix(in srgb, var(--cbk-accent-soft) 100%, var(--cbk-bg));
  color: var(--cbk-accent);
  opacity: 1;
  font-weight: 600;
}

:host(:not([line-numbers])) .ln { display: none; }
:host(:not([line-numbers])) .code-txt { padding-left: 14px; }

.code-txt { white-space: pre; }
:host([wrap]) .code-txt { white-space: pre-wrap; }

.tok-kw { color: var(--cbk-tok-kw); font-weight: 500; }
.tok-str { color: var(--cbk-tok-str); }
.tok-num { color: var(--cbk-tok-num); }
.tok-fn { color: var(--cbk-tok-fn); }
.tok-com { color: var(--cbk-tok-com); font-style: italic; }

@media (hover: hover) and (pointer: fine) {
  .copy-btn:hover { border-color: color-mix(in srgb, var(--cbk-ink) 26%, var(--cbk-line)); color: var(--cbk-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .copy-btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .copy-btn { transition-duration: 1ms !important; }
`;

const KW = new Set(["const","let","var","function","return","async","await","import","from","export","default","if","else","for","of","in","new","try","catch","true","false","null","undefined","def","class","with","as","yield","type","interface"]);

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function highlightLine(raw, lang) {
  if (!lang || lang === "text" || lang === "plain") return esc(raw);
  const re = /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][\w$]*(?=\s*\()|\b[A-Za-z_][\w$]*\b)/g;
  let out = "", last = 0, m;
  while ((m = re.exec(raw))) {
    out += esc(raw.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("//") || (tok.startsWith("#") && (lang === "bash" || lang === "sh" || lang === "python"))) {
      out += `<span class="tok-com">${esc(tok)}</span>`;
    } else if (tok[0] === '"' || tok[0] === "'" || tok[0] === "`") {
      out += `<span class="tok-str">${esc(tok)}</span>`;
    } else if (/^\d/.test(tok)) {
      out += `<span class="tok-num">${esc(tok)}</span>`;
    } else if (KW.has(tok)) {
      out += `<span class="tok-kw">${esc(tok)}</span>`;
    } else if (raw[m.index + tok.length] === "(") {
      out += `<span class="tok-fn">${esc(tok)}</span>`;
    } else {
      out += esc(tok);
    }
    last = re.lastIndex;
  }
  return out + esc(raw.slice(last));
}

export class DpCodeBlock extends HTMLElement {
  static observedAttributes = ["filename", "language", "line-numbers", "highlight", "wrap", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._code = "";
    this._copyTimer = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="tray">
        <div class="head">
          <div class="file-wrap">
            <span class="lang-pill"></span>
            <span class="filename"></span>
          </div>
          <button class="copy-btn" type="button" aria-label="复制代码">
            <span class="c-ico"></span>
            <span class="c-lbl">复制</span>
          </button>
        </div>
        <div class="surface" part="surface"><pre></pre></div>
      </div>
    `;
    this._langEl = this.shadowRoot.querySelector(".lang-pill");
    this._fileEl = this.shadowRoot.querySelector(".filename");
    this._copyBtn = this.shadowRoot.querySelector(".copy-btn");
    this._cIco = this.shadowRoot.querySelector(".c-ico");
    this._cLbl = this.shadowRoot.querySelector(".c-lbl");
    this._pre = this.shadowRoot.querySelector("pre");
    this._setCopied(false);

    this._copyBtn.addEventListener("click", () => {
      navigator.clipboard?.writeText(this._code).catch(() => {});
      this._setCopied(true);
      clearTimeout(this._copyTimer);
      this._copyTimer = setTimeout(() => this._setCopied(false), 1600);
      this.dispatchEvent(new CustomEvent("dp-copy", { bubbles: true, composed: true, detail: { code: this._code } }));
    });
  }

  connectedCallback() { this._render(); }
  disconnectedCallback() { clearTimeout(this._copyTimer); }
  attributeChangedCallback() { this._render(); }

  get code() { return this._code; }
  set code(v) { this._code = String(v ?? ""); this._render(); }

  _setCopied(ok) {
    this._copyBtn.classList.toggle("copied", ok);
    this._cLbl.textContent = ok ? "已复制" : "复制";
    this._cIco.innerHTML = ok
      ? `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>`
      : `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="8.5" height="8.5" rx="1.5"/><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"/></svg>`;
  }

  _highlightSet() {
    const raw = this.getAttribute("highlight") || "";
    const set = new Set();
    for (const part of raw.split(",")) {
      const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
      if (!m) continue;
      const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) set.add(i);
    }
    return set;
  }

  _render() {
    const lang = (this.getAttribute("language") || "ts").toLowerCase();
    const fn = this.getAttribute("filename") || "";
    this._langEl.textContent = lang;
    this._fileEl.textContent = fn || `snippet.${lang}`;
    const hl = this._highlightSet();
    const lines = this._code.replace(/\r\n/g, "\n").split("\n");
    this._pre.innerHTML = lines
      .map((line, i) => {
        const n = i + 1;
        return `<div class="line${hl.has(n) ? " hl" : ""}"><span class="ln">${n}</span><span class="code-txt">${highlightLine(line, lang)}</span></div>`;
      })
      .join("");
  }
}

if (!customElements.get("dp-code-block")) {
  customElements.define("dp-code-block", DpCodeBlock);
}
