/**
 * <dp-fallback-chain> — 模型降级回退链
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/fallback-chain）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 清晰呈现单次请求按主备顺位尝试不同模型供应商：失败路径标红断开，成功节点亮绿连向最终响应。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --fc-bg: var(--dp-surface, #ffffff);
  --fc-subtle: var(--dp-surface-subtle, #f4f5f7);
  --fc-ink: var(--dp-ink, #171717);
  --fc-ink-2: var(--dp-ink-2, #404040);
  --fc-muted: var(--dp-muted, #737373);
  --fc-accent: var(--dp-accent, #2558e8);
  --fc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --fc-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --fc-radius: var(--dp-radius, 14px);
  --fc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --fc-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --fc-ok: #15803d;
  --fc-ok-soft: rgba(22, 163, 74, 0.14);
  --fc-danger: #dc2626;
  --fc-danger-soft: rgba(220, 38, 38, 0.13);
  --fc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--fc-font);
  color: var(--fc-ink);
}

:host([theme="dark"]) {
  --fc-bg: var(--dp-surface, #1d1f24);
  --fc-subtle: var(--dp-surface-subtle, #262930);
  --fc-ink: var(--dp-ink, #f1f3f5);
  --fc-ink-2: var(--dp-ink-2, #cbd5e1);
  --fc-muted: var(--dp-muted, #94a3b8);
  --fc-accent: var(--dp-accent, #60a5fa);
  --fc-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --fc-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --fc-ok: #4ade80;
  --fc-ok-soft: rgba(74, 222, 128, 0.16);
  --fc-danger: #f87171;
  --fc-danger-soft: rgba(248, 113, 113, 0.18);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--fc-bg);
  border: 1px solid var(--fc-line);
  border-radius: var(--fc-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--fc-line);
}

.title { font-size: 13.5px; font-weight: 650; }
.h-right { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.meta { font-family: var(--fc-mono); font-size: 11.5px; color: var(--fc-muted); font-variant-numeric: tabular-nums; }

.replay-btn {
  appearance: none;
  border: 1px solid var(--fc-line);
  background: var(--fc-subtle);
  color: var(--fc-ink);
  font-family: var(--fc-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 7px;
  cursor: pointer;
}

.stage {
  padding: 14px;
  display: grid;
  grid-template-columns: 118px minmax(0, 1fr) 118px;
  align-items: center;
  gap: 10px;
  background: radial-gradient(circle, var(--fc-line) 1px, transparent 1px);
  background-size: 14px 14px;
}

@media (max-width: 520px) {
  .stage { grid-template-columns: 1fr; }
}

.end-card {
  background: var(--fc-bg);
  border: 1px solid var(--fc-line);
  border-radius: 10px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.end-card.done { border-color: var(--fc-ok); background: var(--fc-ok-soft); }
.e-t { font-size: 12px; font-weight: 650; }
.e-s { font-family: var(--fc-mono); font-size: 10.5px; color: var(--fc-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.chain { display: flex; flex-direction: column; gap: 7px; }

.attempt {
  background: var(--fc-bg);
  border: 1px solid var(--fc-line);
  border-radius: 10px;
  padding: 8px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  transition: border-color 180ms var(--fc-ease), opacity 180ms var(--fc-ease);
}

.attempt.failed { border-color: var(--fc-danger); background: var(--fc-danger-soft); }
.attempt.answered { border-color: var(--fc-ok); background: var(--fc-ok-soft); }
.attempt.skipped { opacity: 0.48; }

.a-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
.num {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background: var(--fc-subtle);
  border: 1px solid var(--fc-line);
  display: grid;
  place-items: center;
  font-family: var(--fc-mono);
  font-size: 10.5px;
  font-weight: 700;
  flex: none;
}

.a-info { display: flex; flex-direction: column; min-width: 0; }
.a-name { font-size: 12px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.a-prov { font-size: 10.5px; color: var(--fc-muted); }

.a-right { display: flex; flex-direction: column; align-items: flex-end; gap: 1px; flex: none; }
.st { font-size: 11px; font-weight: 650; white-space: nowrap; }
.attempt.failed .st { color: var(--fc-danger); }
.attempt.answered .st { color: var(--fc-ok); }
.attempt.skipped .st, .attempt.waiting .st { color: var(--fc-muted); }
.lat { font-family: var(--fc-mono); font-size: 10px; color: var(--fc-muted); }

.foot {
  border-top: 1px solid var(--fc-line);
  padding: 8px 14px;
  background: var(--fc-subtle);
  font-size: 11.5px;
  color: var(--fc-muted);
}

@media (hover: hover) and (pointer: fine) {
  .replay-btn:hover { background: var(--fc-bg); }
}

@media (prefers-reduced-motion: reduce) {
  .attempt { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .attempt { transition-duration: 1ms !important; }
`;

export class DpFallbackChain extends HTMLElement {
  static observedAttributes = ["title", "route", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._attempts = [];
    this._step = 3; // number of evaluated steps shown

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set attempts(arr) {
    this._attempts = Array.isArray(arr) ? structuredClone(arr) : [];
    this._step = this._attempts.length;
    this._render();
  }

  get answeredModel() {
    const visible = this._visibleAttempts();
    return visible.find((a) => a.status === "answered")?.model ?? null;
  }

  async replay() {
    const delay = this.hasAttribute("reduced-motion") ? 60 : 380;
    for (let i = 0; i <= this._attempts.length; i++) {
      this._step = i;
      this._render();
      if (i < this._attempts.length) await new Promise((r) => setTimeout(r, delay));
    }
    this.dispatchEvent(new CustomEvent("dp-replay-done", { bubbles: true, composed: true, detail: { answered: this.answeredModel } }));
  }

  _visibleAttempts() {
    return this._attempts.map((a, i) => (i < this._step ? a : { ...a, status: "waiting", reason: "等待尝试", latency: "—" }));
  }

  _render() {
    this._card.innerHTML = "";
    const vis = this._visibleAttempts();
    const ok = vis.find((a) => a.status === "answered");
    const totalMs = vis.filter((a) => a.status === "failed" || a.status === "answered").reduce((s, x) => s + (x.ms || 0), 0);

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span class="title"></span>
      <span class="h-right">
        <span class="meta">${ok ? `已由 ${ok.model} 接管` : "尝试中…"} · ${totalMs}ms</span>
        <button class="replay-btn" type="button">重放降级链</button>
      </span>
    `;
    head.querySelector(".title").textContent = this.getAttribute("title") || "请求降级回退链";
    head.querySelector(".replay-btn").addEventListener("click", () => this.replay());
    this._card.appendChild(head);

    const stage = document.createElement("div");
    stage.className = "stage";

    const req = document.createElement("div");
    req.className = "end-card";
    req.innerHTML = `<span class="e-t">统一入口</span><span class="e-s">${this.getAttribute("route") || "gateway/auto"}</span>`;

    const chain = document.createElement("div");
    chain.className = "chain";
    vis.forEach((a, i) => {
      const row = document.createElement("div");
      row.className = `attempt ${a.status}`;
      const stTxt = a.status === "failed" ? `✕ ${a.reason}` : a.status === "answered" ? `✓ 响应成功` : a.status === "skipped" ? "已跳过" : "等待顺位";
      row.innerHTML = `
        <span class="a-left">
          <span class="num">${i + 1}</span>
          <span class="a-info"><span class="a-name"></span><span class="a-prov">${a.provider}</span></span>
        </span>
        <span class="a-right"><span class="st">${stTxt}</span><span class="lat">${a.latency || "—"}</span></span>
      `;
      row.querySelector(".a-name").textContent = a.model;
      chain.appendChild(row);
    });

    const resp = document.createElement("div");
    resp.className = "end-card" + (ok ? " done" : "");
    resp.innerHTML = `<span class="e-t">${ok ? "✓ 已返回响应" : "等待响应…"}</span><span class="e-s">${ok ? `${ok.cost || "$0.01"} · 200 OK` : "待上游接管"}</span>`;

    stage.append(req, chain, resp);
    this._card.appendChild(stage);

    const foot = document.createElement("div");
    foot.className = "foot";
    foot.setAttribute("aria-live", "polite");
    const fails = vis.filter((x) => x.status === "failed").length;
    foot.textContent = ok
      ? `前 ${fails} 路触发降级后由第 ${vis.indexOf(ok) + 1} 顺位 ${ok.model} 接管完成，未触发末位模型`
      : "正在按主备顺序依次尝试可用模型供应商…";
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-fallback-chain")) {
  customElements.define("dp-fallback-chain", DpFallbackChain);
}
