/**
 * <dp-rate-limit-planner> — 速率限制排期器
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/rate-limit-planner）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 上方日负载折线图标出红虚线限额与斜线超限区，下方逐行左右挪动任务时段或点「自动打散」降低峰值。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --rl-bg: var(--dp-surface, #ffffff);
  --rl-subtle: var(--dp-surface-subtle, #f4f5f7);
  --rl-ink: var(--dp-ink, #171717);
  --rl-ink-2: var(--dp-ink-2, #404040);
  --rl-muted: var(--dp-muted, #737373);
  --rl-accent: var(--dp-accent, #2558e8);
  --rl-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --rl-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --rl-radius: var(--dp-radius, 14px);
  --rl-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --rl-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --rl-ok: #15803d;
  --rl-ok-soft: rgba(22, 163, 74, 0.13);
  --rl-danger: #dc2626;
  --rl-danger-soft: rgba(220, 38, 38, 0.14);
  --rl-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--rl-font);
  color: var(--rl-ink);
}

:host([theme="dark"]) {
  --rl-bg: var(--dp-surface, #1d1f24);
  --rl-subtle: var(--dp-surface-subtle, #262930);
  --rl-ink: var(--dp-ink, #f1f3f5);
  --rl-ink-2: var(--dp-ink-2, #cbd5e1);
  --rl-muted: var(--dp-muted, #94a3b8);
  --rl-accent: var(--dp-accent, #60a5fa);
  --rl-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.2));
  --rl-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --rl-ok: #4ade80;
  --rl-ok-soft: rgba(74, 222, 128, 0.16);
  --rl-danger: #f87171;
  --rl-danger-soft: rgba(248, 113, 113, 0.18);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--rl-bg);
  border: 1px solid var(--rl-line);
  border-radius: var(--rl-radius);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.h-left { display: flex; flex-direction: column; gap: 2px; }
.title { font-size: 13.5px; font-weight: 650; }
.sub { font-size: 11.5px; color: var(--rl-muted); font-family: var(--rl-mono); }

.h-right { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }

.peak-pill {
  padding: 3px 8px;
  border-radius: 7px;
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  background: var(--rl-ok-soft);
  color: var(--rl-ok);
}

.peak-pill.over { background: var(--rl-danger-soft); color: var(--rl-danger); }

.spread-btn {
  appearance: none;
  border: 1px solid var(--rl-line);
  background: var(--rl-bg);
  color: var(--rl-ink);
  font-family: var(--rl-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
}

.chart-svg { display: block; width: 100%; height: auto; }

.runs { display: flex; flex-direction: column; gap: 6px; }

.run-row {
  display: grid;
  grid-template-columns: 102px 46px 1fr auto;
  align-items: center;
  gap: 8px;
}

@media (max-width: 480px) {
  .run-row { grid-template-columns: 82px 42px 1fr auto; gap: 5px; }
}

.r-name { font-size: 12px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.r-time { font-family: var(--rl-mono); font-size: 11px; color: var(--rl-muted); font-variant-numeric: tabular-nums; }

.track {
  position: relative;
  height: 24px;
  background: var(--rl-subtle);
  border-radius: 6px;
  overflow: hidden;
}

.bar {
  position: absolute;
  top: 2px;
  height: 20px;
  min-width: 34px;
  border-radius: 5px;
  border: 1px solid currentColor;
  padding: 0 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--rl-mono);
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  cursor: grab;
  touch-action: none;
  user-select: none;
  transition: left 200ms var(--rl-ease);
}

.nudge { display: inline-flex; gap: 3px; }
.n-btn {
  appearance: none;
  border: 1px solid var(--rl-line);
  background: var(--rl-bg);
  color: var(--rl-ink-2);
  width: 22px;
  height: 22px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 11px;
  display: grid;
  place-items: center;
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--rl-line);
  font-size: 11.5px;
  color: var(--rl-muted);
}

.add-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--rl-accent);
  font-family: var(--rl-font);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  padding: 2px 4px;
}

@media (hover: hover) and (pointer: fine) {
  .spread-btn:hover, .n-btn:hover { background: var(--rl-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .bar { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .bar { transition-duration: 1ms !important; }
`;

export class DpRateLimitPlanner extends HTMLElement {
  static observedAttributes = ["limit", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._runs = [];
    this._limit = 120; // k tokens / min

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() {
    if (this.getAttribute("limit")) this._limit = Number(this.getAttribute("limit")) || 120;
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "limit" && next) this._limit = Number(next) || 120;
    this._render();
  }

  set runs(arr) {
    this._runs = Array.isArray(arr) ? structuredClone(arr) : [];
    this._render();
  }

  get peakTpm() {
    return Math.max(...this._hourlyLoad());
  }

  nudge(id, deltaHour) {
    const r = this._runs.find((x) => x.id === id);
    if (!r) return;
    r.start = Math.max(0, Math.min(24 - r.duration, r.start + deltaHour));
    this._render();
    this.dispatchEvent(new CustomEvent("dp-schedule-change", { bubbles: true, composed: true, detail: { id, start: r.start, peak: this.peakTpm } }));
  }

  spreadOut() {
    const step = Math.max(2, Math.floor(20 / Math.max(1, this._runs.length)));
    this._runs.forEach((r, i) => {
      r.start = Math.min(24 - r.duration, 1 + i * step);
    });
    this._render();
    this.dispatchEvent(new CustomEvent("dp-schedule-change", { bubbles: true, composed: true, detail: { spread: true, peak: this.peakTpm } }));
  }

  addRun() {
    const n = this._runs.length + 1;
    this._runs.push({
      id: `run-${Date.now()}`,
      name: `批处理 #${n}`,
      start: 10,
      duration: 3,
      tpm: 48,
      color: "#7c3aed",
      soft: "rgba(124, 58, 237, 0.14)",
    });
    this._render();
  }

  _hourlyLoad() {
    const load = new Array(25).fill(0);
    for (const r of this._runs) {
      for (let h = 0; h <= 24; h++) {
        if (h >= r.start && h <= r.start + r.duration) {
          const mid = r.start + r.duration / 2;
          const dist = Math.abs(h - mid) / Math.max(0.5, r.duration / 2);
          load[h] += Math.round(r.tpm * Math.max(0.35, 1 - dist * 0.45));
        }
      }
    }
    return load;
  }

  _render() {
    this._card.innerHTML = "";
    const loads = this._hourlyLoad();
    const peak = Math.max(...loads, 1);
    const peakIdx = loads.indexOf(peak);
    const pct = Math.round((peak / this._limit) * 100);
    const over = peak > this._limit;

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <div class="h-left">
        <span class="title">速率限制排期器</span>
        <span class="sub">${this._runs.length} 个定时任务 · 上限 ${this._limit}k / 分</span>
      </div>
      <div class="h-right">
        <span class="peak-pill${over ? " over" : ""}">${over ? `超出限额 · 峰值 ${pct}%` : `未超限 · 峰值 ${pct}%`}</span>
        <button class="spread-btn" type="button">自动打散</button>
      </div>
    `;
    head.querySelector(".spread-btn").addEventListener("click", () => this.spreadOut());
    this._card.appendChild(head);

    // SVG load chart
    const W = 540, H = 124, padL = 34, padR = 20, padT = 14, padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxY = Math.max(this._limit * 1.25, peak * 1.12);
    const xOf = (h) => padL + (h / 24) * plotW;
    const yOf = (v) => padT + plotH - (v / maxY) * plotH;
    const limY = yOf(this._limit);

    const pts = loads.map((v, h) => `${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
    const areaD = `M ${xOf(0)},${yOf(0)} ` + loads.map((v, h) => `L ${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ") + ` L ${xOf(24)},${yOf(0)} Z`;
    const overD = `M ${xOf(0)},${limY.toFixed(1)} ` + loads.map((v, h) => `L ${xOf(h).toFixed(1)},${Math.min(limY, yOf(v)).toFixed(1)}`).join(" ") + ` L ${xOf(24)},${limY.toFixed(1)} Z`;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "chart-svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = `
      <defs>
        <pattern id="rl-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--rl-danger)" stroke-width="2" opacity="0.55"/>
        </pattern>
      </defs>
      <line x1="${padL}" y1="${limY.toFixed(1)}" x2="${W - padR}" y2="${limY.toFixed(1)}" stroke="var(--rl-danger)" stroke-width="1.2" stroke-dasharray="4 3"/>
      <text x="${padL - 4}" y="${(limY + 3).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="600" fill="var(--rl-danger)">${this._limit}k</text>
      <path d="${areaD}" fill="var(--rl-accent-soft)"/>
      ${over ? `<path d="${overD}" fill="url(#rl-hatch)"/>` : ""}
      <polyline points="${pts}" fill="none" stroke="${over ? "var(--rl-danger)" : "var(--rl-accent)"}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="${xOf(peakIdx).toFixed(1)}" cy="${yOf(peak).toFixed(1)}" r="3.5" fill="${over ? "var(--rl-danger)" : "var(--rl-accent)"}"/>
      ${[0, 6, 12, 18, 24].map((h) => `<text x="${xOf(h).toFixed(1)}" y="${H - 5}" text-anchor="${h === 0 ? "start" : h === 24 ? "end" : "middle"}" font-size="9.5" fill="var(--rl-muted)">${String(h % 24).padStart(2, "0")}:00</text>`).join("")}
    `;
    this._card.appendChild(svg);

    const runsEl = document.createElement("div");
    runsEl.className = "runs";
    for (const r of this._runs) {
      const row = document.createElement("div");
      row.className = "run-row";
      const leftPct = (r.start / 24) * 100;
      const widthPct = Math.max(10, (r.duration / 24) * 100);
      row.innerHTML = `
        <span class="r-name"></span>
        <span class="r-time">${String(r.start).padStart(2, "0")}:00</span>
        <div class="track">
          <div class="bar" style="left:${leftPct}%;width:${widthPct}%;color:${r.color};background:${r.soft}">${r.tpm}k</div>
        </div>
        <span class="nudge">
          <button class="n-btn prev-btn" type="button" aria-label="提前一小时">‹</button>
          <button class="n-btn next-btn" type="button" aria-label="延后一小时">›</button>
        </span>
      `;
      row.querySelector(".r-name").textContent = r.name;
      row.querySelector(".prev-btn").addEventListener("click", () => this.nudge(r.id, -1));
      row.querySelector(".next-btn").addEventListener("click", () => this.nudge(r.id, 1));
      const track = row.querySelector(".track");
      const bar = row.querySelector(".bar");
      bar.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        const rect = track.getBoundingClientRect();
        if (!rect.width) return;
        const startX = e.clientX;
        const origStart = r.start;
        const onMove = (ev) => {
          const dh = Math.round(((ev.clientX - startX) / rect.width) * 24);
          const next = Math.max(0, Math.min(24 - r.duration, origStart + dh));
          if (next !== r.start) {
            r.start = next;
            this._render();
          }
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          this.dispatchEvent(new CustomEvent("dp-schedule-change", { bubbles: true, composed: true, detail: { id: r.id, start: r.start, peak: this.peakTpm } }));
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
      runsEl.appendChild(row);
    }
    this._card.appendChild(runsEl);

    const foot = document.createElement("div");
    foot.className = "foot";
    foot.setAttribute("aria-live", "polite");
    foot.innerHTML = `
      <button class="add-btn" type="button">+ 新增一条定时任务</button>
      <span>峰值出现在 ${String(peakIdx % 24).padStart(2, "0")}:00（${peak}k / 分）</span>
    `;
    foot.querySelector(".add-btn").addEventListener("click", () => this.addRun());
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-rate-limit-planner")) {
  customElements.define("dp-rate-limit-planner", DpRateLimitPlanner);
}
