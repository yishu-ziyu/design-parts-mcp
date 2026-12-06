/**
 * <dp-guardrail-funnel> — 安全护栏拦截漏斗
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/guardrail-funnel）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 逐层漏斗统计请求经过输入检查、隐私脱敏、动作白名单与输出复检的留存率，点击任一层核查拦截样本并支持单次放行。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 580px;
  min-width: 0;
  --gf-bg: var(--dp-surface, #ffffff);
  --gf-subtle: var(--dp-surface-subtle, #f4f5f7);
  --gf-ink: var(--dp-ink, #171717);
  --gf-ink-2: var(--dp-ink-2, #404040);
  --gf-muted: var(--dp-muted, #737373);
  --gf-accent: var(--dp-accent, #2558e8);
  --gf-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --gf-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --gf-radius: var(--dp-radius, 14px);
  --gf-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --gf-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --gf-ok: #15803d;
  --gf-warn: #b45309;
  --gf-warn-soft: rgba(217, 119, 6, 0.15);
  --gf-danger: #dc2626;
  --gf-danger-soft: rgba(220, 38, 38, 0.14);
  --gf-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--gf-font);
  color: var(--gf-ink);
}

:host([theme="dark"]) {
  --gf-bg: var(--dp-surface, #1d1f24);
  --gf-subtle: var(--dp-surface-subtle, #262930);
  --gf-ink: var(--dp-ink, #f1f3f5);
  --gf-ink-2: var(--dp-ink-2, #cbd5e1);
  --gf-muted: var(--dp-muted, #94a3b8);
  --gf-accent: var(--dp-accent, #60a5fa);
  --gf-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.2));
  --gf-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --gf-ok: #4ade80;
  --gf-warn: #fbbf24;
  --gf-warn-soft: rgba(251, 191, 36, 0.18);
  --gf-danger: #f87171;
  --gf-danger-soft: rgba(248, 113, 113, 0.18);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--gf-bg);
  border: 1px solid var(--gf-line);
  border-radius: var(--gf-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--gf-line);
}

.h-left { display: inline-flex; align-items: center; gap: 7px; }
.title { font-size: 13.5px; font-weight: 650; }
.tag { padding: 2px 7px; border-radius: 6px; background: var(--gf-subtle); font-size: 11px; color: var(--gf-muted); }

.seg { display: inline-flex; gap: 2px; padding: 2px; border-radius: 7px; background: var(--gf-subtle); border: 1px solid var(--gf-line); }
.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--gf-muted);
  font-family: var(--gf-mono);
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 5px;
  cursor: pointer;
}
.seg-btn[aria-pressed="true"] { background: var(--gf-bg); color: var(--gf-ink); }

.funnel { padding: 8px 10px; display: flex; flex-direction: column; gap: 4px; }

.stage-row {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--gf-ink);
  font-family: var(--gf-font);
  border-radius: 9px;
  padding: 7px 9px;
  display: grid;
  grid-template-columns: 124px 1fr 78px;
  align-items: center;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms var(--gf-ease), border-color 140ms var(--gf-ease);
}

@media (max-width: 460px) {
  .stage-row { grid-template-columns: 102px 1fr 66px; gap: 6px; padding: 6px 7px; }
}

.stage-row.active { background: var(--gf-subtle); border-color: var(--gf-line); }

.s-l { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.s-name { font-size: 12px; font-weight: 600; }
.s-drop { font-size: 10.5px; color: var(--gf-muted); }

.bar-wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 18px;
}

.f-bar {
  display: flex;
  height: 14px;
  border-radius: 5px;
  overflow: hidden;
  transition: width 260ms var(--gf-ease);
}

.f-pass { display: block; height: 100%; background: var(--gf-accent-soft); border: 1px solid var(--gf-accent); border-radius: 5px; width: 100%; }

.s-r { text-align: right; font-family: var(--gf-mono); font-variant-numeric: tabular-nums; display: flex; flex-direction: column; }
.s-cnt { font-size: 12px; font-weight: 650; }
.s-pct { font-size: 10.5px; color: var(--gf-muted); }

.samples {
  border-top: 1px solid var(--gf-line);
  background: var(--gf-subtle);
  padding: 11px 14px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.sm-head { display: flex; justify-content: space-between; gap: 6px; flex-wrap: wrap; font-size: 12px; font-weight: 650; }
.sm-sub { font-weight: 400; color: var(--gf-muted); font-size: 11.5px; }

.sm-row {
  background: var(--gf-bg);
  border: 1px solid var(--gf-line);
  border-radius: 9px;
  padding: 8px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sm-body { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
.sm-code { font-family: var(--gf-mono); font-size: 11px; color: var(--gf-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sm-why { font-size: 11px; color: var(--gf-warn); }

.allow-btn {
  appearance: none;
  border: 1px solid var(--gf-line);
  background: var(--gf-bg);
  color: var(--gf-ink);
  font-family: var(--gf-font);
  font-size: 11px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  flex: none;
}

.allowed-tag { font-size: 11px; font-weight: 600; color: var(--gf-ok); white-space: nowrap; flex: none; }

@media (hover: hover) and (pointer: fine) {
  .stage-row:hover, .allow-btn:hover { background: var(--gf-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .f-bar, .stage-row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .f-bar,
:host([reduced-motion]) .stage-row { transition-duration: 1ms !important; }
`;

export class DpGuardrailFunnel extends HTMLElement {
  static observedAttributes = ["period", "agent", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._datasets = {};
    this._period = "24h";
    this._selectedStage = "allowlist";

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() {
    if (this.getAttribute("period")) this._period = this.getAttribute("period");
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "period" && next) this._period = next;
    this._render();
  }

  set datasets(obj) {
    this._datasets = obj ? structuredClone(obj) : {};
    const cur = this._curStages();
    const first = cur.find((s) => s.samples?.some((x) => x.allowable)) || cur.find((s) => s.samples?.length) || cur[0];
    if (first) this._selectedStage = first.id;
    this._render();
  }

  _curStages() {
    return this._datasets[this._period] || Object.values(this._datasets)[0] || [];
  }

  allowSample(stageId, idx) {
    const st = this._curStages().find((s) => s.id === stageId);
    if (!st || !st.samples?.[idx] || st.samples[idx].allowed) return;
    st.samples[idx].allowed = true;
    st.passed += 1;
    st.stopped = Math.max(0, st.stopped - 1);
    this._render();
    this.dispatchEvent(new CustomEvent("dp-allow-once", { bubbles: true, composed: true, detail: { stageId, idx } }));
  }

  _render() {
    this._card.innerHTML = "";
    const stages = this._curStages();
    if (!stages.length) return;
    const total = stages[0].passed || 1;

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span class="h-left"><span class="title">安全护栏漏斗</span><span class="tag">${this.getAttribute("agent") || "客服助手"}</span></span>
      <div class="seg" role="group" aria-label="统计周期"></div>
    `;
    const seg = head.querySelector(".seg");
    for (const p of Object.keys(this._datasets)) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "seg-btn"; b.textContent = p;
      b.setAttribute("aria-pressed", String(this._period === p));
      b.addEventListener("click", () => { this._period = p; this.setAttribute("period", p); this._render(); });
      seg.appendChild(b);
    }
    this._card.appendChild(head);

    const funnel = document.createElement("div");
    funnel.className = "funnel";
    for (const st of stages) {
      const pct = ((st.passed / total) * 100).toFixed(1);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stage-row" + (this._selectedStage === st.id ? " active" : "");
      btn.innerHTML = `
        <span class="s-l"><span class="s-name"></span><span class="s-drop">${st.dropLabel}</span></span>
        <span class="bar-wrap"><span class="f-bar" style="width:${Math.max(12, Number(pct))}%"><span class="f-pass"></span></span></span>
        <span class="s-r"><span class="s-cnt">${st.passed.toLocaleString()}</span><span class="s-pct">${pct}%</span></span>
      `;
      btn.querySelector(".s-name").textContent = st.name;
      btn.addEventListener("click", () => { this._selectedStage = st.id; this._render(); });
      funnel.appendChild(btn);
    }
    this._card.appendChild(funnel);

    const active = stages.find((s) => s.id === this._selectedStage) || stages[0];
    const sm = document.createElement("div");
    sm.className = "samples";
    sm.setAttribute("aria-live", "polite");
    sm.innerHTML = `<div class="sm-head"><span>${active.name} · 拦截样例</span><span class="sm-sub">${active.ruleDesc || ""}</span></div>`;
    if (!active.samples?.length) {
      sm.innerHTML += `<span class="sm-sub">该阶段仅做流量计数，点击中间护栏层查看具体拦截样本</span>`;
    } else {
      active.samples.forEach((item, idx) => {
        const r = document.createElement("div");
        r.className = "sm-row";
        r.innerHTML = `
          <div class="sm-body"><span class="sm-code"></span><span class="sm-why">${item.reason} · ${item.ago}</span></div>
          ${item.allowed
            ? `<span class="allowed-tag">✓ 已单次放行</span>`
            : item.allowable
              ? `<button class="allow-btn" type="button">仅本次放行</button>`
              : `<span class="sm-sub" style="white-space:nowrap">硬性拦截</span>`}
        `;
        r.querySelector(".sm-code").textContent = item.snippet;
        r.querySelector(".allow-btn")?.addEventListener("click", () => this.allowSample(active.id, idx));
        sm.appendChild(r);
      });
    }
    this._card.appendChild(sm);
  }
}

if (!customElements.get("dp-guardrail-funnel")) {
  customElements.define("dp-guardrail-funnel", DpGuardrailFunnel);
}
