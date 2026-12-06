// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/skeleton.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-skeleton>) with synchronized shimmer sweep, anti-flash delayed reveal & live loaded-state toggle.

const STYLES = `
:host {
  --sk-bg: var(--dp-surface, #ffffff);
  --sk-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.065));
  --sk-ink: var(--dp-ink, #17181a);
  --sk-ink-2: var(--dp-ink-2, #3d3d3a);
  --sk-muted: var(--dp-muted, #787874);
  --sk-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --sk-radius: var(--dp-radius, 14px);
  --sk-accent: var(--dp-accent, #2558e8);
  --sk-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --sk-sheen: rgba(255, 255, 255, 0.65);
  --sk-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sk-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  display: block;
  width: min(390px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--sk-font);
  color: var(--sk-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --sk-bg: var(--dp-surface, #1c1d21);
  --sk-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --sk-ink: var(--dp-ink, #f2f2f0);
  --sk-ink-2: var(--dp-ink-2, #c8c8c2);
  --sk-muted: var(--dp-muted, #92928c);
  --sk-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --sk-accent: var(--dp-accent, #5b8cff);
  --sk-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --sk-sheen: rgba(255, 255, 255, 0.12);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--sk-bg);
  border: 1px solid var(--sk-line);
  border-radius: var(--sk-radius);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.row {
  display: flex;
  align-items: center;
  gap: 11px;
}

.bone {
  position: relative;
  display: block;
  background: var(--sk-subtle);
  border-radius: 7px;
  overflow: hidden;
  background-image: linear-gradient(100deg, transparent 25%, var(--sk-sheen) 50%, transparent 75%);
  background-size: 220% 100%;
  background-attachment: fixed;
  animation: sk-sweep 1650ms var(--sk-ease) infinite;
}

.bone.circle { border-radius: 999px; flex-shrink: 0; }
.line-box { height: 20px; display: flex; align-items: center; }

.loaded-head {
  display: flex;
  align-items: center;
  gap: 11px;
  animation: sk-in 220ms var(--sk-ease) both;
}

.av {
  width: 38px;
  height: 38px;
  border-radius: 999px;
  background: var(--sk-accent-soft);
  color: var(--sk-accent);
  font-size: 13px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.name { font-size: 13.5px; font-weight: 600; color: var(--sk-ink); line-height: 20px; }
.sub { font-size: 12px; color: var(--sk-muted); line-height: 20px; }
.body-txt { margin: 0; font-size: 13px; line-height: 20px; color: var(--sk-ink-2); animation: sk-in 220ms var(--sk-ease) both; }

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 4px;
}

.status-txt { font-size: 11.5px; color: var(--sk-muted); }

.toggle-btn {
  appearance: none;
  border: 1px solid var(--sk-line);
  background: var(--sk-subtle);
  color: var(--sk-ink);
  font-family: var(--sk-font);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 8px;
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  .toggle-btn:hover { border-color: color-mix(in srgb, var(--sk-ink) 26%, var(--sk-line)); }
}

@keyframes sk-sweep {
  from { background-position: 120% 0; }
  to { background-position: -120% 0; }
}

@keyframes sk-in {
  from { opacity: 0; transform: translateY(3px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (prefers-reduced-motion: reduce) {
  .bone, .loaded-head, .body-txt { animation: none !important; }
}

:host([reduced-motion]) .bone,
:host([reduced-motion]) .loaded-head,
:host([reduced-motion]) .body-txt { animation: none !important; }
`;

export class DpSkeleton extends HTMLElement {
  static observedAttributes = ["loading", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._sample = { initials: "DP", title: "数据模块已就绪", subtitle: "耗时 142ms · 零布局跳动", body: "骨架占位采用与真实文本一致的 20px 行盒，真实数据落位时卡片高度完全不变。" };
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="content"></div>
        <div class="foot">
          <span class="status-txt"></span>
          <button class="toggle-btn" type="button"></button>
        </div>
      </div>
    `;
    this._contentEl = this.shadowRoot.querySelector(".content");
    this._statusEl = this.shadowRoot.querySelector(".status-txt");
    this._btnEl = this.shadowRoot.querySelector(".toggle-btn");

    this._btnEl.addEventListener("click", () => {
      const next = !this.hasAttribute("loading");
      this.toggleAttribute("loading", next);
      this.dispatchEvent(new CustomEvent("dp-loading-change", { bubbles: true, composed: true, detail: { loading: next } }));
    });
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set sample(obj) {
    if (obj && typeof obj === "object") this._sample = obj;
    this._render();
  }

  _render() {
    const loading = this.hasAttribute("loading");
    this._contentEl.setAttribute("aria-busy", String(loading));
    this._statusEl.textContent = loading ? "加载中 · 全块同步扫光" : "已就绪 · 高度零跳动";
    this._btnEl.textContent = loading ? "模拟加载完成" : "重看骨架态";

    if (loading) {
      this._contentEl.innerHTML = `
        <div class="row" style="margin-bottom:12px;">
          <span class="bone circle" style="width:38px;height:38px;"></span>
          <div style="flex:1;display:flex;flex-direction:column;gap:2px;">
            <div class="line-box"><span class="bone" style="width:52%;height:12px;"></span></div>
            <div class="line-box"><span class="bone" style="width:38%;height:10px;"></span></div>
          </div>
        </div>
        <div class="line-box"><span class="bone" style="width:100%;height:11px;"></span></div>
        <div class="line-box"><span class="bone" style="width:82%;height:11px;"></span></div>
      `;
    } else {
      const s = this._sample;
      this._contentEl.innerHTML = `
        <div class="loaded-head" style="margin-bottom:12px;">
          <span class="av"></span>
          <div class="meta">
            <span class="name"></span>
            <span class="sub"></span>
          </div>
        </div>
        <p class="body-txt"></p>
      `;
      this._contentEl.querySelector(".av").textContent = s.initials;
      this._contentEl.querySelector(".name").textContent = s.title;
      this._contentEl.querySelector(".sub").textContent = s.subtitle;
      this._contentEl.querySelector(".body-txt").textContent = s.body;
    }
  }
}

if (!customElements.get("dp-skeleton")) {
  customElements.define("dp-skeleton", DpSkeleton);
}
