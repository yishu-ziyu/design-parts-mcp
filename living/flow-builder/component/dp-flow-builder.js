/**
 * <dp-flow-builder> — 原地流程编排器
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/flow-builder）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 自上而下串联触发器、Agent 节点与 If/Else 双分支；点连线上的 + 原地插步，点「试运行」逐节点亮光回放。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 580px;
  min-width: 0;
  --fb-bg: var(--dp-surface, #ffffff);
  --fb-subtle: var(--dp-surface-subtle, #f4f5f7);
  --fb-ink: var(--dp-ink, #171717);
  --fb-ink-2: var(--dp-ink-2, #404040);
  --fb-muted: var(--dp-muted, #737373);
  --fb-accent: var(--dp-accent, #2558e8);
  --fb-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --fb-line: var(--dp-line, rgba(17, 24, 39, 0.11));
  --fb-radius: var(--dp-radius, 14px);
  --fb-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --fb-ok: #15803d;
  --fb-ok-soft: rgba(22, 163, 74, 0.14);
  --fb-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--fb-font);
  color: var(--fb-ink);
}

:host([theme="dark"]) {
  --fb-bg: var(--dp-surface, #1d1f24);
  --fb-subtle: var(--dp-surface-subtle, #262930);
  --fb-ink: var(--dp-ink, #f1f3f5);
  --fb-ink-2: var(--dp-ink-2, #cbd5e1);
  --fb-muted: var(--dp-muted, #94a3b8);
  --fb-accent: var(--dp-accent, #60a5fa);
  --fb-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --fb-line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --fb-ok: #4ade80;
  --fb-ok-soft: rgba(74, 222, 128, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--fb-bg);
  border: 1px solid var(--fb-line);
  border-radius: var(--fb-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--fb-line);
}

.h-left { display: inline-flex; align-items: center; gap: 8px; }
.title { font-size: 13.5px; font-weight: 650; }
.cnt { font-size: 12px; color: var(--fb-muted); }

.h-right { display: inline-flex; align-items: center; gap: 6px; }

.br-sel {
  appearance: none;
  border: 1px solid var(--fb-line);
  background: var(--fb-subtle);
  color: var(--fb-ink);
  font-family: var(--fb-font);
  font-size: 11.5px;
  font-weight: 500;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
}

.run-btn {
  appearance: none;
  border: 1px solid var(--fb-ink);
  background: var(--fb-ink);
  color: var(--fb-bg);
  font-family: var(--fb-font);
  font-size: 12px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 8px;
  cursor: pointer;
}

.canvas {
  padding: 16px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.node {
  width: 100%;
  max-width: 280px;
  border: 1px solid var(--fb-line);
  background: var(--fb-bg);
  border-radius: 11px;
  padding: 9px 11px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  transition: border-color 180ms var(--fb-ease), background-color 180ms var(--fb-ease);
}

.node.running { border-color: var(--fb-accent); background: var(--fb-accent-soft); }
.node.passed { border-color: var(--fb-ok); background: var(--fb-ok-soft); }
.node.dim { opacity: 0.48; }

.n-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.n-title { font-size: 12.5px; font-weight: 650; }
.n-kind {
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--fb-subtle);
  color: var(--fb-muted);
  font-weight: 600;
}
.n-desc { font-size: 11.5px; color: var(--fb-muted); line-height: 1.4; }

.conn {
  position: relative;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.conn::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1.5px;
  background: var(--fb-line);
}

.plus {
  position: relative;
  z-index: 1;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1px solid var(--fb-line);
  background: var(--fb-bg);
  color: var(--fb-muted);
  font-family: var(--fb-font);
  font-size: 13px;
  line-height: 1;
  display: grid;
  place-items: center;
  cursor: pointer;
}

.picker {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 5px;
  padding: 6px 8px;
  margin-bottom: 6px;
  border-radius: 9px;
  background: var(--fb-subtle);
  border: 1px solid var(--fb-line);
}

.pick-btn {
  appearance: none;
  border: 1px solid var(--fb-line);
  background: var(--fb-bg);
  color: var(--fb-ink);
  font-family: var(--fb-font);
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  cursor: pointer;
}

.branches {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 8px;
  padding-top: 10px;
  border-top: 1.5px dashed var(--fb-line);
}

@media (max-width: 460px) {
  .branches { grid-template-columns: 1fr; }
}

.br-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
}

.br-tag {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--fb-subtle);
  color: var(--fb-ink-2);
}

.br-tag.active { background: var(--fb-accent-soft); color: var(--fb-accent); }

.foot {
  padding: 8px 14px;
  border-top: 1px solid var(--fb-line);
  background: var(--fb-subtle);
  font-size: 11.5px;
  color: var(--fb-muted);
}

@media (hover: hover) and (pointer: fine) {
  .plus:hover, .pick-btn:hover { border-color: var(--fb-accent); color: var(--fb-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .node { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .node { transition-duration: 1ms !important; }
`;

export class DpFlowBuilder extends HTMLElement {
  static observedAttributes = ["title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._flow = null;
    this._insertAt = null;
    this._testBranch = "left";
    this._runningId = null;
    this._passedIds = new Set();

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set flowData(obj) {
    this._flow = obj ? structuredClone(obj) : null;
    this._insertAt = null;
    this._runningId = null;
    this._passedIds.clear();
    this._render();
  }

  get stepCount() {
    if (!this._flow) return 0;
    return (this._flow.trunk?.length || 0) + (this._flow.left?.nodes?.length || 0) + (this._flow.right?.nodes?.length || 0);
  }

  insertStep(idx, preset) {
    if (!this._flow) return;
    this._flow.trunk.splice(idx, 0, { id: `n-${Date.now()}`, ...preset });
    this._insertAt = null;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-flow-change", { bubbles: true, composed: true, detail: { count: this.stepCount } }));
  }

  async runTest() {
    if (!this._flow) return;
    this._passedIds.clear();
    const seq = [
      ...this._flow.trunk.map((n) => n.id),
      ...(this._testBranch === "left" ? this._flow.left.nodes : this._flow.right.nodes).map((n) => n.id),
    ];
    const delay = this.hasAttribute("reduced-motion") ? 40 : 280;
    for (const id of seq) {
      this._runningId = id;
      this._render();
      await new Promise((r) => setTimeout(r, delay));
      this._passedIds.add(id);
    }
    this._runningId = null;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-test-done", { bubbles: true, composed: true, detail: { branch: this._testBranch, passed: seq.length } }));
  }

  _nodeEl(n, dim = false) {
    const d = document.createElement("div");
    const st = this._runningId === n.id ? " running" : this._passedIds.has(n.id) ? " passed" : dim ? " dim" : "";
    d.className = "node" + st;
    d.innerHTML = `<span class="n-top"><span class="n-title"></span><span class="n-kind">${n.kind}</span></span><span class="n-desc"></span>`;
    d.querySelector(".n-title").textContent = n.title;
    d.querySelector(".n-desc").textContent = n.desc;
    return d;
  }

  _render() {
    this._card.innerHTML = "";
    const f = this._flow;
    if (!f) return;

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span class="h-left"><span class="title"></span><span class="cnt">${this.stepCount} 个节点</span></span>
      <span class="h-right">
        <select class="br-sel" aria-label="试运行分支">
          <option value="left" ${this._testBranch === "left" ? "selected" : ""}>走「${f.left.label}」</option>
          <option value="right" ${this._testBranch === "right" ? "selected" : ""}>走「${f.right.label}」</option>
        </select>
        <button class="run-btn" type="button">▶ 试运行</button>
      </span>
    `;
    head.querySelector(".title").textContent = this.getAttribute("title") || f.title || "自动化编排";
    head.querySelector(".br-sel").addEventListener("change", (e) => { this._testBranch = e.target.value; this._passedIds.clear(); this._render(); });
    head.querySelector(".run-btn").addEventListener("click", () => this.runTest());
    this._card.appendChild(head);

    const canvas = document.createElement("div");
    canvas.className = "canvas";

    const presets = [
      { title: "补全行业背景", kind: "Agent", desc: "补充检索客户公开动态与团队规模" },
      { title: "等待 1 天", kind: "等待", desc: "留出试用体验窗口后再跟进" },
      { title: "发送内部提醒", kind: "动作", desc: "在协作群内同步关键摘要" },
    ];

    f.trunk.forEach((n, idx) => {
      canvas.appendChild(this._nodeEl(n));
      if (idx < f.trunk.length - 1) {
        const conn = document.createElement("div");
        conn.className = "conn";
        const plus = document.createElement("button");
        plus.type = "button";
        plus.className = "plus";
        plus.setAttribute("aria-label", "在此处插入步骤");
        plus.textContent = "+";
        plus.addEventListener("click", () => { this._insertAt = this._insertAt === idx + 1 ? null : idx + 1; this._render(); });
        conn.appendChild(plus);
        canvas.appendChild(conn);

        if (this._insertAt === idx + 1) {
          const pk = document.createElement("div");
          pk.className = "picker";
          for (const pr of presets) {
            const pb = document.createElement("button");
            pb.type = "button";
            pb.className = "pick-btn";
            pb.textContent = `+ ${pr.title}`;
            pb.addEventListener("click", () => this.insertStep(idx + 1, pr));
            pk.appendChild(pb);
          }
          canvas.appendChild(pk);
        }
      }
    });

    const br = document.createElement("div");
    br.className = "branches";
    for (const side of ["left", "right"]) {
      const col = document.createElement("div");
      col.className = "br-col";
      const isSelected = this._testBranch === side;
      const tag = document.createElement("span");
      tag.className = "br-tag" + (isSelected ? " active" : "");
      tag.textContent = f[side].label;
      col.appendChild(tag);
      for (const bn of f[side].nodes) {
        col.appendChild(this._nodeEl(bn, this._passedIds.size > 0 && !isSelected));
      }
      br.appendChild(col);
    }
    canvas.appendChild(br);
    this._card.appendChild(canvas);

    const foot = document.createElement("div");
    foot.className = "foot";
    foot.setAttribute("aria-live", "polite");
    foot.textContent = this._passedIds.size
      ? `试运行完成：共通过 ${this._passedIds.size} 个节点`
      : "点击连线上的 + 在原地插入节点，或点右上「试运行」观察分支执行路径";
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-flow-builder")) {
  customElements.define("dp-flow-builder", DpFlowBuilder);
}
