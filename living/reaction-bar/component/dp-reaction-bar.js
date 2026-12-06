// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/reaction-bar.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-reaction-bar>) with popping icons & digit-by-digit rolling counters.

const STYLES = `
:host {
  --rb-bg: var(--dp-surface, #ffffff);
  --rb-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.05));
  --rb-ink: var(--dp-ink, #17181a);
  --rb-ink-2: var(--dp-ink-2, #3d3d3a);
  --rb-muted: var(--dp-muted, #787874);
  --rb-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --rb-radius: var(--dp-radius, 999px);
  --rb-accent: var(--dp-accent, #2558e8);
  --rb-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --rb-like: #e11d48;
  --rb-repost: #15803d;
  --rb-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --rb-pop: cubic-bezier(0.34, 1.56, 0.64, 1);
  --rb-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --rb-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: inline-block;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--rb-font);
  color: var(--rb-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --rb-bg: var(--dp-surface, #1c1d21);
  --rb-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --rb-ink: var(--dp-ink, #f2f2f0);
  --rb-ink-2: var(--dp-ink-2, #c8c8c2);
  --rb-muted: var(--dp-muted, #92928c);
  --rb-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --rb-accent: var(--dp-accent, #5b8cff);
  --rb-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --rb-like: #fb7185;
  --rb-repost: #4ade80;
}

*, *::before, *::after { box-sizing: border-box; }

.pill {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  background: var(--rb-bg);
  border: 1px solid var(--rb-line);
  border-radius: var(--rb-radius);
  box-shadow: 0 2px 8px -2px rgba(0, 0, 0, 0.08);
  max-width: 100%;
  flex-wrap: wrap;
}

.act {
  appearance: none;
  border: 0;
  height: 32px;
  padding: 0 11px;
  border-radius: 999px;
  background: transparent;
  color: var(--rb-ink-2);
  font-family: var(--rb-font);
  font-size: 12.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 140ms var(--rb-ease), color 150ms var(--rb-ease);
}

.act:focus-visible { outline: 2px solid var(--rb-accent); outline-offset: 1px; }

.act[data-key="like"][aria-pressed="true"] { color: var(--rb-like); background: color-mix(in srgb, var(--rb-like) 12%, transparent); }
.act[data-key="repost"][aria-pressed="true"] { color: var(--rb-repost); background: color-mix(in srgb, var(--rb-repost) 12%, transparent); }
.act[data-key="comment"][aria-pressed="true"],
.act[data-key="share"][aria-pressed="true"] { color: var(--rb-accent); background: var(--rb-accent-soft); }

.ico {
  width: 15px;
  height: 15px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.act.pop .ico { animation: rb-pop 280ms var(--rb-pop) both; }

.num {
  display: inline-flex;
  font-family: var(--rb-mono);
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 16px;
  height: 16px;
  overflow: hidden;
}

.dig {
  display: inline-block;
  animation: rb-up 210ms var(--rb-ease) both;
}

.dig.down { animation-name: rb-down; }

@media (hover: hover) and (pointer: fine) {
  .act:not([aria-pressed="true"]):hover { background: var(--rb-subtle); color: var(--rb-ink); }
}

@keyframes rb-pop {
  0% { transform: scale(0.78); }
  55% { transform: scale(1.22); }
  100% { transform: scale(1); }
}

@keyframes rb-up {
  from { opacity: 0; transform: translateY(7px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes rb-down {
  from { opacity: 0; transform: translateY(-7px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (prefers-reduced-motion: reduce) {
  .act, .ico, .dig { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .act,
:host([reduced-motion]) .ico,
:host([reduced-motion]) .dig { animation: none !important; transition-duration: 1ms !important; }
`;

const META = {
  like: { label: "点赞", path: "M12 20.5s-7.5-4.7-9.3-9A5.2 5.2 0 0 1 12 6.8a5.2 5.2 0 0 1 9.3 4.7c-1.8 4.3-9.3 9-9.3 9z" },
  comment: { label: "评论", path: "M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 20.5l1.5-5.1A8.5 8.5 0 1 1 21 11.5z" },
  repost: { label: "转发", path: "M17 2l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3" },
  share: { label: "分享", path: "M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13" },
};

export class DpReactionBar extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._state = {
      like: { count: 128, active: false },
      comment: { count: 24, active: false },
      repost: { count: 19, active: false },
      share: { count: 7, active: false },
    };
    this._lastDir = {};
    this._popKey = null;
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="pill" part="surface" role="group" aria-label="互动操作"></div>`;
    this._pillEl = this.shadowRoot.querySelector(".pill");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set reactions(obj) {
    if (obj && typeof obj === "object") {
      for (const k of Object.keys(META)) {
        if (obj[k]) this._state[k] = { count: Math.max(0, Math.floor(obj[k].count || 0)), active: Boolean(obj[k].active) };
      }
      this._render();
    }
  }

  toggle(key) {
    const cur = this._state[key];
    if (!cur) return;
    cur.active = !cur.active;
    cur.count = Math.max(0, cur.count + (cur.active ? 1 : -1));
    this._lastDir[key] = cur.active ? "up" : "down";
    this._popKey = key;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-react", { bubbles: true, composed: true, detail: { key, ...cur } }));
  }

  _render() {
    this._pillEl.innerHTML = "";
    for (const [key, meta] of Object.entries(META)) {
      const st = this._state[key];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "act" + (this._popKey === key ? " pop" : "");
      btn.dataset.key = key;
      btn.setAttribute("aria-pressed", String(st.active));
      btn.setAttribute("aria-label", `${meta.label} ${st.count}`);
      const filled = key === "like" && st.active ? "currentColor" : "none";
      const dir = this._lastDir[key] === "down" ? " down" : "";
      const digits = String(st.count).split("").map((ch, idx) =>
        `<span class="dig${this._popKey === key ? dir : ""}" style="animation-delay:${idx * 18}ms">${ch}</span>`
      ).join("");
      btn.innerHTML = `
        <span class="ico" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="${filled}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${meta.path}"/></svg>
        </span>
        <span class="num">${digits}</span>
      `;
      btn.addEventListener("click", () => this.toggle(key));
      this._pillEl.appendChild(btn);
    }
    this._popKey = null;
  }
}

if (!customElements.get("dp-reaction-bar")) {
  customElements.define("dp-reaction-bar", DpReactionBar);
}
