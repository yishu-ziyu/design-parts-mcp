/**
 * <dp-model-router> — 模型网关流量路由
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/model-router）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 切换省成本/均衡/高质量策略实时重绘各模型分流曲线粗细与综合单价，支持开关备用回退并发布策略。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 560px;
  min-width: 0;
  --mr-bg: var(--dp-surface, #ffffff);
  --mr-subtle: var(--dp-surface-subtle, #f4f5f7);
  --mr-ink: var(--dp-ink, #171717);
  --mr-ink-2: var(--dp-ink-2, #404040);
  --mr-muted: var(--dp-muted, #737373);
  --mr-accent: var(--dp-accent, #2558e8);
  --mr-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --mr-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --mr-radius: var(--dp-radius, 14px);
  --mr-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --mr-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --mr-ok: #15803d;
  --mr-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--mr-font);
  color: var(--mr-ink);
}

:host([theme="dark"]) {
  --mr-bg: var(--dp-surface, #1d1f24);
  --mr-subtle: var(--dp-surface-subtle, #262930);
  --mr-ink: var(--dp-ink, #f1f3f5);
  --mr-ink-2: var(--dp-ink-2, #cbd5e1);
  --mr-muted: var(--dp-muted, #94a3b8);
  --mr-accent: var(--dp-accent, #60a5fa);
  --mr-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --mr-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --mr-ok: #4ade80;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--mr-bg);
  border: 1px solid var(--mr-line);
  border-radius: var(--mr-radius);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.title { font-size: 13.5px; font-weight: 650; }
.env {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--mr-subtle);
  border: 1px solid var(--mr-line);
  font-family: var(--mr-mono);
  font-size: 11px;
  color: var(--mr-ink-2);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.e-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--mr-ok); }

.mid {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.price-box { display: flex; flex-direction: column; gap: 2px; }
.p-lbl { font-size: 11.5px; color: var(--mr-muted); }
.p-val { font-family: var(--mr-mono); font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }
.p-unit { font-size: 11.5px; color: var(--mr-muted); font-weight: 400; }

.seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 9px;
  background: var(--mr-subtle);
  border: 1px solid var(--mr-line);
  gap: 2px;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--mr-muted);
  font-family: var(--mr-font);
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
}

.seg-btn[aria-pressed="true"] { background: var(--mr-bg); color: var(--mr-ink); }

.svg { display: block; width: 100%; height: auto; }

.tbl { display: flex; flex-direction: column; gap: 5px; }
.t-head, .t-row {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) 54px 58px 66px;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}
.t-head { font-size: 11px; color: var(--mr-muted); padding-bottom: 3px; border-bottom: 1px solid var(--mr-line); }
.t-head span:not(:first-child), .num { text-align: right; font-family: var(--mr-mono); font-variant-numeric: tabular-nums; }
.m-name { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.m-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }

.foot {
  border-top: 1px solid var(--mr-line);
  padding-top: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.ver { font-size: 11.5px; color: var(--mr-muted); }

.deploy {
  appearance: none;
  border: 1px solid var(--mr-ink);
  background: var(--mr-ink);
  color: var(--mr-bg);
  font-family: var(--mr-font);
  font-size: 12px;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: 8px;
  cursor: pointer;
}

.deploy:disabled { opacity: 0.4; cursor: default; }

@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover { color: var(--mr-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .seg-btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .seg-btn { transition-duration: 1ms !important; }
`;

const STRATEGIES = [
  { id: "cost", label: "省成本" },
  { id: "balanced", label: "均衡" },
  { id: "quality", label: "高质量" },
];

export class DpModelRouter extends HTMLElement {
  static observedAttributes = ["strategy", "env", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._models = [];
    this._splits = {};
    this._strategy = "balanced";
    this._liveStrategy = "balanced";
    this._version = 14;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() {
    if (this.getAttribute("strategy")) this._strategy = this.getAttribute("strategy");
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "strategy" && next) this._strategy = next;
    this._render();
  }

  set routerData(obj) {
    if (!obj) return;
    this._models = structuredClone(obj.models || []);
    this._splits = structuredClone(obj.splits || {});
    this._render();
  }

  get version() { return this._version; }

  deploy() {
    if (this._strategy === this._liveStrategy) return;
    this._liveStrategy = this._strategy;
    this._version += 1;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-deploy", { bubbles: true, composed: true, detail: { strategy: this._liveStrategy, version: this._version } }));
  }

  _render() {
    this._card.innerHTML = "";
    if (!this._models.length) return;

    const weights = this._splits[this._strategy] || this._models.map(() => Math.round(100 / this._models.length));
    const blended = this._models.reduce((sum, m, i) => sum + (m.cost * (weights[i] || 0)) / 100, 0);
    const dirty = this._strategy !== this._liveStrategy;

    const top = document.createElement("div");
    top.className = "top";
    top.innerHTML = `<span class="title">模型网关路由</span><span class="env"><span class="e-dot"></span>${this.getAttribute("env") || "chat-prod"}</span>`;
    this._card.appendChild(top);

    const mid = document.createElement("div");
    mid.className = "mid";
    mid.innerHTML = `
      <div class="price-box">
        <span class="p-lbl">综合单价 · ${dirty ? "预览草稿" : "线上生效"}</span>
        <span class="p-val">$${blended.toFixed(4)} <span class="p-unit">/ 1K tokens</span></span>
      </div>
      <div class="seg" role="group" aria-label="路由策略"></div>
    `;
    const seg = mid.querySelector(".seg");
    for (const s of STRATEGIES) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "seg-btn"; b.textContent = s.label;
      b.setAttribute("aria-pressed", String(this._strategy === s.id));
      b.addEventListener("click", () => {
        this._strategy = s.id;
        this.setAttribute("strategy", s.id);
        this._render();
        this.dispatchEvent(new CustomEvent("dp-strategy-change", { bubbles: true, composed: true, detail: { strategy: s.id, blended } }));
      });
      seg.appendChild(b);
    }
    this._card.appendChild(mid);

    // SVG fan-out beams encoded by share width
    const W = 500, H = 112;
    const midY = H / 2;
    const ys = this._models.map((_, i) => 16 + (i * (H - 32)) / Math.max(1, this._models.length - 1));
    const paths = this._models.map((m, i) => {
      const share = weights[i] || 0;
      const sw = (1.2 + (share / 100) * 6).toFixed(1);
      const y = ys[i].toFixed(1);
      return `
        <path d="M 32 ${midY} C 125 ${midY}, 145 ${y}, 268 ${y}" fill="none" stroke="${m.color}" stroke-width="${sw}" stroke-linecap="round" opacity="${share > 0 ? 0.72 : 0.16}"/>
        <circle cx="274" cy="${y}" r="3.2" fill="${m.color}"/>
        <text x="284" y="${(ys[i] + 3.5).toFixed(1)}" font-size="11" font-weight="600" fill="var(--mr-ink)">${m.name}</text>
        <text x="488" y="${(ys[i] + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="600" fill="var(--mr-muted)">${share}%</text>
      `;
    }).join("");

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = `${paths}<circle cx="30" cy="${midY}" r="5" fill="var(--mr-bg)" stroke="var(--mr-accent)" stroke-width="2"/>`;
    this._card.appendChild(svg);

    const tbl = document.createElement("div");
    tbl.className = "tbl";
    tbl.innerHTML = `<div class="t-head"><span>模型线路</span><span>占比</span><span>P95</span><span>$/1K</span></div>`;
    this._models.forEach((m, i) => {
      const row = document.createElement("div");
      row.className = "t-row";
      row.innerHTML = `
        <span class="m-name"><span class="m-dot" style="background:${m.color}"></span><span></span></span>
        <span class="num">${weights[i] || 0}%</span>
        <span class="num">${m.p95}</span>
        <span class="num">$${m.cost.toFixed(4)}</span>
      `;
      row.querySelector(".m-name span:last-child").textContent = m.name;
      tbl.appendChild(row);
    });
    this._card.appendChild(tbl);

    const foot = document.createElement("div");
    foot.className = "foot";
    foot.setAttribute("aria-live", "polite");
    foot.innerHTML = `
      <span class="ver">策略 v${this._version} · ${dirty ? "有未发布改动" : "已在线生效"}</span>
      <button class="deploy" type="button" ${!dirty ? "disabled" : ""}>${dirty ? "发布新策略" : "当前已生效"}</button>
    `;
    foot.querySelector(".deploy").addEventListener("click", () => this.deploy());
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-model-router")) {
  customElements.define("dp-model-router", DpModelRouter);
}
