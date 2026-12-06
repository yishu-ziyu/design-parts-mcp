// Visual reference: affectui.com public Stepper Form showcase (https://www.affectui.com/components/stepper-form)
// Implemented from scratch as a zero-dependency native Web Component (<dp-stepper-form>) with progress bars, directional step slide, inline validation, review jump-back & success state.

const STYLES = `
:host {
  --sf-bg: var(--dp-surface, #ffffff);
  --sf-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --sf-ink: var(--dp-ink, #17181a);
  --sf-ink-2: var(--dp-ink-2, #3d3d3a);
  --sf-muted: var(--dp-muted, #787874);
  --sf-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --sf-radius: var(--dp-radius, 16px);
  --sf-accent: var(--dp-accent, #2558e8);
  --sf-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --sf-success: var(--dp-success, #1f7a4c);
  --sf-success-soft: rgba(31, 122, 76, 0.12);
  --sf-danger: var(--dp-danger, #c93b2b);
  --sf-danger-soft: rgba(201, 59, 43, 0.11);
  --sf-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sf-pop: cubic-bezier(0.34, 1.56, 0.64, 1);
  --sf-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --sf-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(460px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--sf-font);
  color: var(--sf-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --sf-bg: var(--dp-surface, #1c1d21);
  --sf-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --sf-ink: var(--dp-ink, #f2f2f0);
  --sf-ink-2: var(--dp-ink-2, #c8c8c2);
  --sf-muted: var(--dp-muted, #92928c);
  --sf-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --sf-accent: var(--dp-accent, #5b8cff);
  --sf-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --sf-success: var(--dp-success, #4ec283);
  --sf-success-soft: rgba(78, 194, 131, 0.16);
  --sf-danger: var(--dp-danger, #f06a5c);
  --sf-danger-soft: rgba(240, 106, 92, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--sf-bg);
  border: 1px solid var(--sf-line);
  border-radius: var(--sf-radius);
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.steps {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.step-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.bar-track {
  height: 2.5px;
  border-radius: 999px;
  background: var(--sf-line);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  width: 0%;
  background: var(--sf-accent);
  transition: width 260ms var(--sf-ease);
}

.step-item[data-state="active"] .bar-fill,
.step-item[data-state="done"] .bar-fill { width: 100%; }

.step-btn {
  appearance: none;
  border: 0;
  padding: 0;
  background: transparent;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--sf-font);
  font-size: 11px;
  font-weight: 600;
  color: var(--sf-muted);
  cursor: default;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.step-item[data-state="active"] .step-btn { color: var(--sf-accent); }
.step-item[data-state="done"] .step-btn { color: var(--sf-ink-2); cursor: pointer; }

.step-num {
  font-family: var(--sf-mono);
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
}

.compact-step {
  display: none;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  color: var(--sf-ink-2);
}

@media (max-width: 400px) {
  .steps { display: none; }
  .compact-step { display: flex; }
}

.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.body.fwd { animation: sf-fwd 220ms var(--sf-ease) both; }
.body.back { animation: sf-back 220ms var(--sf-ease) both; }

.heading {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--sf-ink);
  letter-spacing: -0.01em;
}

.sub {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--sf-muted);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.field.shake { animation: sf-shake 340ms var(--sf-ease); }

.f-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--sf-ink-2);
}

.in-box {
  display: flex;
  align-items: center;
  min-height: 36px;
  border-radius: 9px;
  border: 1px solid var(--sf-line);
  background: var(--sf-bg);
  padding: 0 10px;
  gap: 4px;
  transition: border-color 150ms var(--sf-ease), box-shadow 150ms var(--sf-ease);
}

.in-box:focus-within {
  border-color: var(--sf-accent);
  box-shadow: 0 0 0 3px var(--sf-accent-soft);
}

.field.invalid .in-box {
  border-color: var(--sf-danger);
  box-shadow: 0 0 0 3px var(--sf-danger-soft);
}

.prefix {
  font-family: var(--sf-mono);
  font-size: 12.5px;
  color: var(--sf-muted);
  flex-shrink: 0;
}

.in {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--sf-ink);
  font-family: var(--sf-font);
  font-size: 13px;
  padding: 7px 0;
}

.f-err {
  font-size: 11.5px;
  color: var(--sf-danger);
  font-weight: 500;
}

.f-hint {
  font-size: 11.5px;
  color: var(--sf-muted);
}

.choices {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.choice {
  width: 100%;
  appearance: none;
  border: 1px solid var(--sf-line);
  background: var(--sf-bg);
  border-radius: 10px;
  padding: 10px 12px;
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
  transition: border-color 150ms var(--sf-ease), background-color 150ms var(--sf-ease);
}

.choice[aria-checked="true"] {
  border-color: var(--sf-accent);
  background: var(--sf-accent-soft);
}

.c-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.c-title { font-size: 13px; font-weight: 600; color: var(--sf-ink); }
.c-aside { font-family: var(--sf-mono); font-size: 12px; font-weight: 600; color: var(--sf-ink-2); }
.c-desc { font-size: 12px; color: var(--sf-muted); }

.review {
  border: 1px solid var(--sf-line);
  border-radius: 10px;
  overflow: hidden;
}

.rev-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border-bottom: 1px solid var(--sf-line);
  font-size: 12.5px;
}

.rev-row:last-child { border-bottom: 0; }
.rev-k { color: var(--sf-muted); flex-shrink: 0; }
.rev-v { color: var(--sf-ink); font-weight: 600; flex: 1; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rev-edit {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--sf-accent);
  font-family: var(--sf-font);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 5px;
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 4px;
}

.btn {
  appearance: none;
  border: 1px solid var(--sf-line);
  background: var(--sf-bg);
  color: var(--sf-ink);
  font-family: var(--sf-font);
  font-size: 13px;
  font-weight: 500;
  padding: 7px 14px;
  border-radius: 9px;
  cursor: pointer;
  transition: background-color 140ms var(--sf-ease), transform 120ms var(--sf-ease), opacity 140ms var(--sf-ease);
}

.btn:active { transform: scale(0.97); }
.btn.primary {
  background: var(--sf-accent);
  border-color: var(--sf-accent);
  color: #ffffff;
  font-weight: 600;
  margin-left: auto;
}
.btn.dim { opacity: 0.58; }

.success {
  padding: 18px 8px 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
  animation: sf-fwd 240ms var(--sf-ease) both;
}

.ok-circle {
  width: 44px;
  height: 44px;
  border-radius: 999px;
  background: var(--sf-success-soft);
  color: var(--sf-success);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  animation: sf-pop 300ms var(--sf-pop) both;
}

@media (hover: hover) and (pointer: fine) {
  .choice:hover { border-color: color-mix(in srgb, var(--sf-accent) 45%, var(--sf-line)); }
  .btn:not(.primary):hover { background: var(--sf-subtle); }
  .rev-edit:hover { background: var(--sf-accent-soft); }
}

@keyframes sf-fwd {
  from { opacity: 0; transform: translateX(12px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes sf-back {
  from { opacity: 0; transform: translateX(-12px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes sf-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  60% { transform: translateX(4px); }
}

@keyframes sf-pop {
  from { transform: scale(0.8); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .body, .bar-fill, .ok-circle, .field, .btn, .choice { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .body,
:host([reduced-motion]) .bar-fill,
:host([reduced-motion]) .ok-circle,
:host([reduced-motion]) .field,
:host([reduced-motion]) .btn,
:host([reduced-motion]) .choice { animation: none !important; transition-duration: 1ms !important; }
`;

export class DpStepperForm extends HTMLElement {
  static observedAttributes = ["step", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._step = 0;
    this._dir = "";
    this._done = false;
    this._errors = {};
    this._config = {
      steps: [],
      plans: [],
      values: { name: "", slug: "", role: "", plan: "" },
    };
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <ol class="steps"></ol>
        <div class="compact-step"></div>
        <div class="body"></div>
        <div class="foot">
          <button class="btn prev" type="button">上一步</button>
          <button class="btn primary next" type="button">继续</button>
        </div>
      </div>
    `;
    this._stepsEl = this.shadowRoot.querySelector(".steps");
    this._compactEl = this.shadowRoot.querySelector(".compact-step");
    this._bodyEl = this.shadowRoot.querySelector(".body");
    this._footEl = this.shadowRoot.querySelector(".foot");
    this._prevBtn = this.shadowRoot.querySelector(".prev");
    this._nextBtn = this.shadowRoot.querySelector(".next");

    this._prevBtn.addEventListener("click", () => this.goTo(this._step - 1));
    this._nextBtn.addEventListener("click", () => this._advance());
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback(name, _old, next) {
    if (name === "step" && next != null && Number.isFinite(Number(next))) {
      this._done = false;
      this._step = Math.max(0, Math.min(3, Number(next)));
    }
    this._render();
  }

  set config(cfg) {
    if (cfg && typeof cfg === "object") {
      this._config = structuredClone(cfg);
      this._step = 0;
      this._done = false;
      this._errors = {};
      this._render();
    }
  }

  get values() { return structuredClone(this._config.values); }

  reset() {
    this._step = 0;
    this._done = false;
    this._errors = {};
    this._dir = "back";
    this._render();
  }

  goTo(idx) {
    if (idx < 0 || idx >= this._config.steps.length) return;
    this._dir = idx >= this._step ? "fwd" : "back";
    this._step = idx;
    this._done = false;
    this._errors = {};
    this._render();
    this.dispatchEvent(new CustomEvent("dp-step-change", { bubbles: true, composed: true, detail: { step: this._step } }));
  }

  _validateCurrent() {
    const v = this._config.values;
    const errs = {};
    if (this._step === 0) {
      if (!String(v.name || "").trim()) errs.name = "请填写名称";
      if (!/^[a-z0-9-]+$/.test(String(v.slug || "").trim())) errs.slug = "仅支持小写字母、数字与连字符";
    } else if (this._step === 1) {
      if (!String(v.role || "").trim()) errs.role = "请选择协作方式";
    } else if (this._step === 2) {
      if (!String(v.plan || "").trim()) errs.plan = "请选择一套方案";
    }
    return errs;
  }

  _advance() {
    const errs = this._validateCurrent();
    if (Object.keys(errs).length) {
      this._errors = errs;
      this._render();
      this.dispatchEvent(new CustomEvent("dp-invalid", { bubbles: true, composed: true, detail: { errors: errs } }));
      return;
    }
    this._errors = {};
    if (this._step < this._config.steps.length - 1) {
      this.goTo(this._step + 1);
    } else {
      this._done = true;
      this._render();
      this.dispatchEvent(new CustomEvent("dp-complete", { bubbles: true, composed: true, detail: { values: this.values } }));
    }
  }

  _render() {
    const steps = this._config.steps || [];
    if (!steps.length) return;
    const v = this._config.values;

    // Stepper header
    this._stepsEl.innerHTML = "";
    steps.forEach((st, i) => {
      const state = this._done || i < this._step ? "done" : i === this._step ? "active" : "todo";
      const li = document.createElement("li");
      li.className = "step-item";
      li.dataset.state = state;
      if (state === "active") li.setAttribute("aria-current", "step");
      const mark = state === "done"
        ? `<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>`
        : String(i + 1);
      li.innerHTML = `<div class="bar-track"><div class="bar-fill"></div></div><button class="step-btn" type="button"><span class="step-num">${mark}</span><span>${st.title}</span></button>`;
      if (state === "done") {
        li.querySelector(".step-btn").addEventListener("click", () => this.goTo(i));
      }
      this._stepsEl.appendChild(li);
    });

    this._compactEl.innerHTML = `<span>${this._done ? "全部完成" : `第 ${this._step + 1} / ${steps.length} 步 · ${steps[this._step].title}`}</span>`;

    // Body
    this._bodyEl.className = "body" + (this._dir === "fwd" ? " fwd" : this._dir === "back" ? " back" : "");
    this._dir = "";
    this._bodyEl.innerHTML = "";

    if (this._done) {
      this._footEl.hidden = true;
      const planLabel = (this._config.plans || []).find((p) => p.value === v.plan)?.title || v.plan;
      const box = document.createElement("div");
      box.className = "success";
      box.innerHTML = `
        <span class="ok-circle"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4 4L18.5 8"/></svg></span>
        <h3 class="heading">创建已完成</h3>
        <p class="sub">${v.name}（${this._config.urlPrefix || "app.local/"}${v.slug}）· ${planLabel}</p>
        <button class="btn reset-btn" type="button" style="margin-top:4px;">重新体验</button>
      `;
      box.querySelector(".reset-btn").addEventListener("click", () => this.reset());
      this._bodyEl.appendChild(box);
      return;
    }

    this._footEl.hidden = false;
    const curStep = steps[this._step];
    const headWrap = document.createElement("div");
    headWrap.innerHTML = `<h3 class="heading">${curStep.heading}</h3><p class="sub">${curStep.description}</p>`;
    this._bodyEl.appendChild(headWrap);

    if (this._step === 0) {
      const f1 = document.createElement("div");
      f1.className = "field" + (this._errors.name ? " invalid shake" : "");
      f1.innerHTML = `<label class="f-label">空间名称</label><div class="in-box"><input class="in" type="text" placeholder="输入工作区名称" /></div>${this._errors.name ? `<span class="f-err">${this._errors.name}</span>` : ""}`;
      const in1 = f1.querySelector("input");
      in1.value = v.name || "";
      in1.addEventListener("input", () => {
        v.name = in1.value;
        if (this._errors.name) { delete this._errors.name; this._renderFooter(); }
      });

      const f2 = document.createElement("div");
      f2.className = "field" + (this._errors.slug ? " invalid shake" : "");
      f2.innerHTML = `<label class="f-label">访问地址</label><div class="in-box"><span class="prefix">${this._config.urlPrefix || "app.local/"}</span><input class="in" type="text" placeholder="my-space" /></div>${this._errors.slug ? `<span class="f-err">${this._errors.slug}</span>` : `<span class="f-hint">仅支持小写字母、数字和连字符</span>`}`;
      const in2 = f2.querySelector("input");
      in2.value = v.slug || "";
      in2.addEventListener("input", () => {
        v.slug = in2.value;
        if (this._errors.slug) { delete this._errors.slug; this._renderFooter(); }
      });
      this._bodyEl.append(f1, f2);
    } else if (this._step === 1) {
      const list = document.createElement("div");
      list.className = "choices";
      list.setAttribute("role", "radiogroup");
      for (const opt of this._config.roles || []) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "choice";
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", String(v.role === opt.value));
        b.innerHTML = `<div class="c-top"><span class="c-title">${opt.title}</span><span class="c-aside">${opt.aside || ""}</span></div><span class="c-desc">${opt.description}</span>`;
        b.addEventListener("click", () => { v.role = opt.value; this._errors = {}; this._render(); });
        list.appendChild(b);
      }
      this._bodyEl.appendChild(list);
    } else if (this._step === 2) {
      const list = document.createElement("div");
      list.className = "choices";
      list.setAttribute("role", "radiogroup");
      for (const opt of this._config.plans || []) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "choice";
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", String(v.plan === opt.value));
        b.innerHTML = `<div class="c-top"><span class="c-title">${opt.title}</span><span class="c-aside">${opt.aside || ""}</span></div><span class="c-desc">${opt.description}</span>`;
        b.addEventListener("click", () => { v.plan = opt.value; this._errors = {}; this._render(); });
        list.appendChild(b);
      }
      this._bodyEl.appendChild(list);
    } else {
      const roleLabel = (this._config.roles || []).find((r) => r.value === v.role)?.title || v.role;
      const planLabel = (this._config.plans || []).find((p) => p.value === v.plan)?.title || v.plan;
      const rev = document.createElement("div");
      rev.className = "review";
      const rows = [
        { k: "空间名称", val: v.name, step: 0 },
        { k: "访问地址", val: `${this._config.urlPrefix || "app.local/"}${v.slug}`, step: 0 },
        { k: "协作规模", val: roleLabel, step: 1 },
        { k: "所选方案", val: planLabel, step: 2 },
      ];
      rows.forEach((r) => {
        const row = document.createElement("div");
        row.className = "rev-row";
        row.innerHTML = `<span class="rev-k">${r.k}</span><span class="rev-v"></span><button class="rev-edit" type="button">修改</button>`;
        row.querySelector(".rev-v").textContent = r.val;
        row.querySelector(".rev-edit").addEventListener("click", () => this.goTo(r.step));
        rev.appendChild(row);
      });
      this._bodyEl.appendChild(rev);
    }

    this._renderFooter();
  }

  _renderFooter() {
    this._prevBtn.hidden = this._step === 0;
    const isLast = this._step === this._config.steps.length - 1;
    this._nextBtn.textContent = isLast ? "完成创建" : "继续";
    const hasErr = Object.keys(this._validateCurrent()).length > 0;
    this._nextBtn.classList.toggle("dim", hasErr);
  }
}

if (!customElements.get("dp-stepper-form")) {
  customElements.define("dp-stepper-form", DpStepperForm);
}
