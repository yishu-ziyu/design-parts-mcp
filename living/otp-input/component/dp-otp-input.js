// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/otp-input.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-otp-input>) with gliding focus ring, paste stagger, shake & Verified pill morph.

const STYLES = `
:host {
  --otp-bg: var(--dp-surface, #ffffff);
  --otp-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --otp-ink: var(--dp-ink, #17181a);
  --otp-ink-2: var(--dp-ink-2, #3d3d3a);
  --otp-muted: var(--dp-muted, #787874);
  --otp-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --otp-radius: var(--dp-radius, 14px);
  --otp-accent: var(--dp-accent, #2558e8);
  --otp-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --otp-success: var(--dp-success, #1f7a4c);
  --otp-success-soft: rgba(31, 122, 76, 0.12);
  --otp-danger: var(--dp-danger, #c93b2b);
  --otp-danger-soft: rgba(201, 59, 43, 0.12);
  --otp-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --otp-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --otp-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(360px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--otp-font);
  color: var(--otp-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --otp-bg: var(--dp-surface, #1c1d21);
  --otp-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --otp-ink: var(--dp-ink, #f2f2f0);
  --otp-ink-2: var(--dp-ink-2, #c8c8c2);
  --otp-muted: var(--dp-muted, #92928c);
  --otp-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --otp-accent: var(--dp-accent, #5b8cff);
  --otp-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --otp-success: var(--dp-success, #4ec283);
  --otp-success-soft: rgba(78, 194, 131, 0.16);
  --otp-danger: var(--dp-danger, #f06a5c);
  --otp-danger-soft: rgba(240, 106, 92, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--otp-bg);
  border: 1px solid var(--otp-line);
  border-radius: var(--otp-radius);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

:host([align="center"]) .card { align-items: center; text-align: center; }

.label {
  font-size: 13px;
  font-weight: 600;
  color: var(--otp-ink);
}

.field {
  position: relative;
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  min-height: 46px;
}

.slots {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  transition: opacity 220ms var(--otp-ease), transform 260ms var(--otp-ease);
}

.slots.shaking {
  animation: otp-shake 380ms var(--otp-ease);
}

.slots.verified {
  opacity: 0;
  transform: scale(0.95);
  pointer-events: none;
}

.box {
  position: relative;
  width: 40px;
  height: 46px;
  border-radius: calc(var(--otp-radius) - 4px);
  border: 1px solid var(--otp-line);
  background: var(--otp-subtle);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--otp-mono);
  font-size: 18px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--otp-ink);
  transition: border-color 180ms var(--otp-ease), background-color 180ms var(--otp-ease), color 180ms var(--otp-ease);
  overflow: hidden;
}

.box.filled {
  background: var(--otp-bg);
  border-color: color-mix(in srgb, var(--otp-ink) 22%, var(--otp-line));
}

.box.error {
  border-color: var(--otp-danger);
  background: var(--otp-danger-soft);
  color: var(--otp-danger);
}

.box.verifying::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--otp-accent) 18%, transparent), transparent);
  transform: translateX(-100%);
  animation: otp-shimmer 1100ms var(--otp-ease) infinite;
}

.char {
  display: inline-block;
  animation: otp-pop 200ms var(--otp-ease) both;
}

.caret {
  width: 1.5px;
  height: 20px;
  border-radius: 1px;
  background: var(--otp-accent);
  animation: otp-blink 1050ms steps(2, start) infinite;
}

.sep {
  width: 8px;
  height: 1.5px;
  border-radius: 1px;
  background: var(--otp-muted);
  opacity: 0.55;
  flex-shrink: 0;
}

.ring {
  position: absolute;
  top: 0;
  left: 0;
  width: 40px;
  height: 46px;
  border-radius: calc(var(--otp-radius) - 4px);
  border: 2px solid var(--otp-accent);
  box-shadow: 0 0 0 3px var(--otp-accent-soft);
  pointer-events: none;
  opacity: 0;
  transition: transform 200ms var(--otp-ease), width 180ms var(--otp-ease), opacity 160ms var(--otp-ease);
}

.ring.visible { opacity: 1; }

.native {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  border: 0;
  padding: 0;
  margin: 0;
  cursor: text;
  font-size: 16px;
}

.native:disabled { cursor: not-allowed; }

.pill {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%) scale(0.95);
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  background: var(--otp-success-soft);
  border: 1px solid color-mix(in srgb, var(--otp-success) 32%, transparent);
  color: var(--otp-success);
  font-size: 13px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 220ms var(--otp-ease), transform 260ms var(--otp-ease);
}

:host([align="center"]) .pill {
  left: 50%;
  transform: translate(-50%, -50%) scale(0.95);
}

.pill.visible {
  opacity: 1;
  transform: translateY(-50%) scale(1);
  pointer-events: auto;
}

:host([align="center"]) .pill.visible {
  transform: translate(-50%, -50%) scale(1);
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 20px;
  font-size: 12px;
}

.msg {
  color: var(--otp-muted);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.msg.error { color: var(--otp-danger); font-weight: 500; }
.msg.verifying { color: var(--otp-accent); font-weight: 500; }
.msg.success { color: var(--otp-success); font-weight: 500; }

.resend {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 2px 4px;
  border-radius: 6px;
  font-family: var(--otp-font);
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--otp-accent);
  cursor: pointer;
}

.resend:disabled {
  color: var(--otp-muted);
  cursor: default;
}

.resend:focus-visible {
  outline: 2px solid var(--otp-accent);
  outline-offset: 2px;
}

@media (hover: hover) and (pointer: fine) {
  .resend:not(:disabled):hover {
    background: var(--otp-accent-soft);
  }
}

@media (max-width: 390px) {
  .slots { gap: 5px; }
  .box, .ring { width: 35px; height: 42px; font-size: 16px; }
}

@keyframes otp-pop {
  from { opacity: 0; transform: translateY(4px) scale(0.88); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes otp-blink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}

@keyframes otp-shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  45% { transform: translateX(5px); }
  70% { transform: translateX(-3px); }
}

@keyframes otp-shimmer {
  to { transform: translateX(100%); }
}

@media (prefers-reduced-motion: reduce) {
  .slots, .box, .ring, .pill, .char, .caret { animation: none !important; transition-duration: 1ms !important; }
  .box.verifying::after { animation: none !important; display: none; }
}

:host([reduced-motion]) .slots,
:host([reduced-motion]) .box,
:host([reduced-motion]) .ring,
:host([reduced-motion]) .pill,
:host([reduced-motion]) .char,
:host([reduced-motion]) .caret {
  animation: none !important;
  transition-duration: 1ms !important;
}
:host([reduced-motion]) .box.verifying::after { animation: none !important; display: none; }
`;

function normalizeDigits(text) {
  return String(text ?? "")
    .normalize("NFKC")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
}

export class DpOtpInput extends HTMLElement {
  static observedAttributes = ["length", "separator", "numeric", "status", "label", "error-message", "success-label", "resend-in", "align", "disabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._code = "";
    this._focused = false;
    this._activeIdx = 0;
    this._delays = [];
    this._countdown = 0;
    this._timer = null;
    this._errorTimer = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="label"></div>
        <div class="field">
          <div class="slots" aria-hidden="true"></div>
          <span class="ring" aria-hidden="true"></span>
          <input class="native" type="text" autocomplete="one-time-code" spellcheck="false" />
          <span class="pill" role="status" aria-live="polite">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4 4L18.5 8"/></svg>
            <span class="pill-text"></span>
          </span>
        </div>
        <div class="foot">
          <span class="msg" role="status" aria-live="polite"></span>
          <button class="resend" type="button"></button>
        </div>
      </div>
    `;
    this._labelEl = this.shadowRoot.querySelector(".label");
    this._slotsEl = this.shadowRoot.querySelector(".slots");
    this._ringEl = this.shadowRoot.querySelector(".ring");
    this._inputEl = this.shadowRoot.querySelector(".native");
    this._pillEl = this.shadowRoot.querySelector(".pill");
    this._pillTextEl = this.shadowRoot.querySelector(".pill-text");
    this._msgEl = this.shadowRoot.querySelector(".msg");
    this._resendBtn = this.shadowRoot.querySelector(".resend");

    this._inputEl.addEventListener("focus", () => {
      this._focused = true;
      this._activeIdx = Math.min(this._code.length, this._len() - 1);
      this._render();
    });
    this._inputEl.addEventListener("blur", () => {
      this._focused = false;
      this._render();
    });
    this._inputEl.addEventListener("input", () => this._onInput());
    this._inputEl.addEventListener("paste", (e) => this._onPaste(e));
    this._inputEl.addEventListener("keydown", (e) => this._onKeyDown(e));
    this._resendBtn.addEventListener("click", () => {
      if (this._countdown > 0) return;
      this._startCountdown();
      this.dispatchEvent(new CustomEvent("dp-resend", { bubbles: true, composed: true }));
    });
  }

  connectedCallback() {
    this._startCountdown(true);
    this._render();
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    clearTimeout(this._errorTimer);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (name === "status" && newVal === "error" && oldVal !== "error") {
      this._triggerErrorShake();
    }
    if (name === "resend-in") {
      this._startCountdown(true);
    }
    this._render();
  }

  get value() {
    return this._code;
  }

  set value(v) {
    const cleaned = this._clean(v);
    this._delays = [...cleaned].map((_, i) => i * 40);
    this._code = cleaned;
    this._inputEl.value = cleaned;
    this._activeIdx = Math.min(cleaned.length, this._len() - 1);
    this._render();
  }

  reset() {
    this._code = "";
    this._inputEl.value = "";
    this._activeIdx = 0;
    this.setAttribute("status", "idle");
    this._render();
  }

  _len() {
    const n = Number(this.getAttribute("length") || 6);
    return Number.isFinite(n) ? Math.min(8, Math.max(4, Math.floor(n))) : 6;
  }

  _isNumeric() {
    return this.getAttribute("numeric") !== "false";
  }

  _clean(raw) {
    const len = this._len();
    const numeric = this._isNumeric();
    let out = "";
    for (const ch of normalizeDigits(raw)) {
      const ok = numeric ? /[0-9]/.test(ch) : /[a-z0-9]/i.test(ch);
      if (ok && out.length < len) out += numeric ? ch : ch.toUpperCase();
    }
    return out;
  }

  _onInput() {
    const status = this.getAttribute("status") || "idle";
    if (status === "verifying" || status === "success") {
      this._inputEl.value = this._code;
      return;
    }
    const next = this._clean(this._inputEl.value);
    const bulk = Math.abs(next.length - this._code.length) > 1;
    this._delays = [...next].map((_, i) => (bulk ? i * 42 : 0));
    this._commit(next);
  }

  _onPaste(e) {
    e.preventDefault();
    const status = this.getAttribute("status") || "idle";
    if (status === "verifying" || status === "success") return;
    const raw = e.clipboardData?.getData("text") || "";
    const cleaned = this._clean(raw);
    if (!cleaned) return;
    this._delays = [...cleaned].map((_, i) => i * 45);
    this._commit(cleaned);
  }

  _onKeyDown(e) {
    if (e.key === "ArrowLeft") {
      this._activeIdx = Math.max(0, this._activeIdx - 1);
      this._render();
    } else if (e.key === "ArrowRight") {
      this._activeIdx = Math.min(this._code.length, this._len() - 1, this._activeIdx + 1);
      this._render();
    } else if (e.key === "Escape") {
      this._inputEl.blur();
    }
  }

  _commit(next) {
    const changed = next !== this._code;
    this._code = next;
    this._inputEl.value = next;
    this._activeIdx = Math.min(next.length, this._len() - 1);
    if (this.getAttribute("status") === "error" && next.length > 0) {
      this.setAttribute("status", "idle");
    }
    this._render();
    if (changed) {
      this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value: next } }));
      if (next.length === this._len()) {
        this.dispatchEvent(new CustomEvent("dp-complete", { bubbles: true, composed: true, detail: { value: next } }));
      }
    }
  }

  _triggerErrorShake() {
    this._slotsEl.classList.remove("shaking");
    void this._slotsEl.offsetWidth;
    this._slotsEl.classList.add("shaking");
    clearTimeout(this._errorTimer);
    if (this.getAttribute("clear-on-error") !== "false") {
      this._errorTimer = setTimeout(() => {
        if (this.getAttribute("status") === "error") {
          this._code = "";
          this._inputEl.value = "";
          this._activeIdx = 0;
          this._render();
        }
      }, 650);
    }
  }

  _startCountdown(initial = false) {
    clearInterval(this._timer);
    const secs = Number(this.getAttribute("resend-in") ?? 30);
    this._countdown = Number.isFinite(secs) && secs > 0 ? Math.floor(secs) : 0;
    if (initial && this._countdown > 0) {
      this._updateResend();
    }
    if (this._countdown > 0) {
      this._timer = setInterval(() => {
        this._countdown = Math.max(0, this._countdown - 1);
        this._updateResend();
        if (this._countdown === 0) clearInterval(this._timer);
      }, 1000);
    } else {
      this._updateResend();
    }
  }

  _updateResend() {
    const status = this.getAttribute("status") || "idle";
    this._resendBtn.hidden = status === "success";
    if (this._countdown > 0) {
      this._resendBtn.disabled = true;
      this._resendBtn.textContent = `${this._countdown}s 后可重发`;
    } else {
      this._resendBtn.disabled = this.hasAttribute("disabled");
      this._resendBtn.textContent = "重新发送";
    }
  }

  _render() {
    const len = this._len();
    const status = this.getAttribute("status") || "idle";
    const sepAt = this.hasAttribute("separator") ? Math.floor(len / 2) : 0;
    const disabled = this.hasAttribute("disabled");
    const numeric = this._isNumeric();

    this._labelEl.textContent = this.getAttribute("label") || "安全验证码";
    this._inputEl.disabled = disabled || status === "verifying" || status === "success";
    this._inputEl.inputMode = numeric ? "numeric" : "text";
    this._inputEl.maxLength = len;
    this._inputEl.setAttribute("aria-label", this._labelEl.textContent);

    const frag = document.createDocumentFragment();
    const boxes = [];
    for (let i = 0; i < len; i++) {
      if (sepAt && i === sepAt) {
        const sep = document.createElement("span");
        sep.className = "sep";
        frag.appendChild(sep);
      }
      const box = document.createElement("span");
      const ch = this._code[i] || "";
      box.className = "box";
      if (ch) box.classList.add("filled");
      if (status === "error") box.classList.add("error");
      if (status === "verifying") box.classList.add("verifying");
      if (ch) {
        const span = document.createElement("span");
        span.className = "char";
        span.style.animationDelay = `${this._delays[i] || 0}ms`;
        span.textContent = ch;
        box.appendChild(span);
      } else if (this._focused && i === this._activeIdx && status === "idle") {
        const caret = document.createElement("span");
        caret.className = "caret";
        box.appendChild(caret);
      }
      boxes.push(box);
      frag.appendChild(box);
    }
    this._slotsEl.innerHTML = "";
    this._slotsEl.appendChild(frag);
    this._slotsEl.classList.toggle("verified", status === "success");

    this._pillTextEl.textContent = this.getAttribute("success-label") || "验证已通过";
    this._pillEl.classList.toggle("visible", status === "success");

    const showRing = !disabled && status !== "verifying" && status !== "success" && (this._focused || (this._code.length > 0 && this._code.length < len));
    this._ringEl.classList.toggle("visible", showRing);
    requestAnimationFrame(() => {
      const target = boxes[Math.min(this._activeIdx, len - 1)];
      if (target) {
        this._ringEl.style.transform = `translateX(${target.offsetLeft}px)`;
        this._ringEl.style.width = `${target.offsetWidth}px`;
        this._ringEl.style.height = `${target.offsetHeight}px`;
      }
    });

    this._msgEl.className = "msg";
    if (status === "error") {
      this._msgEl.classList.add("error");
      this._msgEl.textContent = this.getAttribute("error-message") || "验证码不正确，请重新输入";
    } else if (status === "verifying") {
      this._msgEl.classList.add("verifying");
      this._msgEl.textContent = "正在校验…";
    } else if (status === "success") {
      this._msgEl.classList.add("success");
      this._msgEl.textContent = "身份验证完成";
    } else {
      this._msgEl.textContent = `支持直接粘贴 ${len} 位验证码`;
    }
    this._updateResend();
  }
}

if (!customElements.get("dp-otp-input")) {
  customElements.define("dp-otp-input", DpOtpInput);
}
