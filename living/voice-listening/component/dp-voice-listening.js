// Independent zero-dependency Web Component (<dp-voice-listening>) for single-user AI voice capture & transcript confirmation.
// Visual reference: local ai-assistant-x-bookmarks #5/#7/#10 & speech-input state boundaries; built from scratch with simulated amplitude + optional real MediaStream/AnalyserNode hook.

const BAR_COUNT = 12;

const STYLES = `
:host {
  --vl-bg: var(--dp-surface, #ffffff);
  --vl-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --vl-ink: var(--dp-ink, #17181a);
  --vl-ink-2: var(--dp-ink-2, #3d3d3a);
  --vl-muted: var(--dp-muted, #787874);
  --vl-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --vl-radius: var(--dp-radius, 16px);
  --vl-accent: var(--dp-accent, #2558e8);
  --vl-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --vl-success: var(--dp-success, #1f7a4c);
  --vl-danger: var(--dp-danger, #c93b2b);
  --vl-danger-soft: rgba(201, 59, 43, 0.11);
  --vl-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif);
  --vl-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(460px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--vl-font);
  color: var(--vl-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --vl-bg: var(--dp-surface, #1c1d21);
  --vl-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --vl-ink: var(--dp-ink, #f2f2f0);
  --vl-ink-2: var(--dp-ink-2, #c8c8c2);
  --vl-muted: var(--dp-muted, #92928c);
  --vl-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --vl-accent: var(--dp-accent, #5b8cff);
  --vl-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --vl-success: var(--dp-success, #4ec283);
  --vl-danger: var(--dp-danger, #f06a5c);
  --vl-danger-soft: rgba(240, 106, 92, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  width: 100%;
  background: var(--vl-bg);
  color: var(--vl-ink);
  border: 1px solid var(--vl-line);
  border-radius: var(--vl-radius);
  padding: 13px 15px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  transition: border-color 180ms cubic-bezier(0.2, 0, 0, 1);
}

:host([variant="capsule"]) .card {
  border-radius: 999px;
  padding: 9px 14px;
}

.card[data-state="listening"] {
  border-color: color-mix(in srgb, var(--vl-accent) 42%, var(--vl-line));
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.status-left {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.mic-badge {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  background: var(--vl-subtle);
  color: var(--vl-ink-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background-color 160ms ease-out, color 160ms ease-out;
}

.card[data-state="listening"] .mic-badge {
  background: var(--vl-accent-soft);
  color: var(--vl-accent);
}

.card[data-state="muted"] .mic-badge {
  background: var(--vl-danger-soft);
  color: var(--vl-danger);
}

.card[data-state="review"] .mic-badge {
  background: rgba(31, 122, 76, 0.12);
  color: var(--vl-success);
}

.state-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.state-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--vl-ink);
  line-height: 1.3;
}

.timer {
  font-family: var(--vl-mono);
  font-size: 11px;
  color: var(--vl-muted);
  font-variant-numeric: tabular-nums;
}

.wave {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 24px;
  padding: 0 4px;
  flex-shrink: 0;
}

.bar {
  width: 3px;
  height: 22px;
  border-radius: 999px;
  background: var(--vl-accent);
  transform-origin: center;
  transform: scaleY(0.2);
  will-change: transform;
  opacity: 0.88;
}

.card[data-state="idle"] .bar,
.card[data-state="muted"] .bar {
  background: var(--vl-muted);
  opacity: 0.35;
}

.card[data-state="review"] .bar {
  background: var(--vl-success);
  opacity: 0.65;
}

.transcript-box {
  background: var(--vl-subtle);
  border: 1px solid var(--vl-line);
  border-radius: calc(var(--vl-radius) - 6px);
  padding: 10px 12px;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--vl-ink);
  word-break: break-word;
}

:host([variant="capsule"]) .transcript-box {
  display: none;
}

.transcript-placeholder {
  color: var(--vl-muted);
}

.kw {
  background: var(--vl-accent-soft);
  color: var(--vl-accent);
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 5px;
}

.actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 7px;
  flex-wrap: wrap;
}

:host([variant="capsule"]) .actions {
  justify-content: flex-end;
}

.btn {
  appearance: none;
  border: 1px solid var(--vl-line);
  background: var(--vl-bg);
  color: var(--vl-ink);
  font-family: var(--vl-font);
  font-size: 12px;
  font-weight: 550;
  line-height: 1;
  padding: 7px 11px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out, transform 90ms ease-out;
}

.btn:active { transform: scale(0.97); }
.btn:focus-visible {
  outline: 2px solid var(--vl-accent);
  outline-offset: 2px;
}

.btn-primary {
  background: var(--vl-accent);
  border-color: var(--vl-accent);
  color: #ffffff;
}

.btn-danger {
  color: var(--vl-danger);
}

@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: var(--vl-subtle); }
  .btn-primary:hover { background: color-mix(in srgb, var(--vl-accent) 88%, #000000); }
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  animation-duration: 0.01ms !important;
  transition-duration: 0.01ms !important;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;

const STATE_LABEL = {
  idle: "点击开始语音输入",
  listening: "正在聆听",
  review: "识别完成 · 请确认",
  muted: "麦克风已静音",
};

function escHtml(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export class DpVoiceListening extends HTMLElement {
  static get observedAttributes() {
    return ["state", "variant", "duration", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._transcript = "";
    this._highlights = [];
    this._raf = 0;
    this._audioCtx = null;
    this._analyser = null;
    this._freqData = null;
    this._sourceNode = null;
    this._phase = 0;
  }

  connectedCallback() {
    this.render();
    this._syncLoop();
  }

  disconnectedCallback() {
    this._stopLoop();
    this.detachMediaStream();
  }

  attributeChangedCallback() {
    if (this.isConnected) {
      this.render();
      this._syncLoop();
    }
  }

  get transcript() {
    return this._transcript;
  }

  set transcript(val) {
    this._transcript = String(val ?? "");
    if (this.isConnected) this.render();
  }

  get highlights() {
    return this._highlights;
  }

  set highlights(val) {
    this._highlights = Array.isArray(val) ? val.map((x) => String(x)).filter(Boolean) : [];
    if (this.isConnected) this.render();
  }

  /** 可选真实麦克风接入钩子：传入 MediaStream 后改由 AnalyserNode 驱动频谱 */
  attachMediaStream(stream) {
    this.detachMediaStream();
    if (!stream || typeof AudioContext === "undefined") return false;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this._audioCtx = new Ctx();
      this._analyser = this._audioCtx.createAnalyser();
      this._analyser.fftSize = 64;
      this._sourceNode = this._audioCtx.createMediaStreamSource(stream);
      this._sourceNode.connect(this._analyser);
      this._freqData = new Uint8Array(this._analyser.frequencyBinCount);
      this._syncLoop();
      return true;
    } catch {
      this.detachMediaStream();
      return false;
    }
  }

  detachMediaStream() {
    try { this._sourceNode?.disconnect(); } catch {}
    try { this._audioCtx?.close(); } catch {}
    this._sourceNode = null;
    this._analyser = null;
    this._freqData = null;
    this._audioCtx = null;
  }

  setState(next) {
    if (!STATE_LABEL[next]) return;
    this.setAttribute("state", next);
    this.dispatchEvent(
      new CustomEvent("dp-voice-state", { bubbles: true, composed: true, detail: { state: next } })
    );
  }

  confirm() {
    this.dispatchEvent(
      new CustomEvent("dp-voice-confirm", {
        bubbles: true,
        composed: true,
        detail: { transcript: this._transcript, highlights: [...this._highlights] },
      })
    );
    this.setState("idle");
  }

  cancel() {
    this.dispatchEvent(new CustomEvent("dp-voice-cancel", { bubbles: true, composed: true }));
    this.setState("idle");
  }

  _state() {
    const s = (this.getAttribute("state") || "listening").toLowerCase();
    return STATE_LABEL[s] ? s : "listening";
  }

  _reduced() {
    return this.hasAttribute("reduced-motion") || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  }

  _stopLoop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
  }

  _paintStaticBars(state) {
    const bars = this.shadowRoot.querySelectorAll(".bar");
    const preset = [0.28, 0.52, 0.72, 0.44, 0.85, 0.62, 0.92, 0.58, 0.78, 0.42, 0.60, 0.30];
    bars.forEach((b, i) => {
      const v = state === "listening" ? preset[i % preset.length] : state === "review" ? preset[i % preset.length] * 0.65 : 0.18;
      b.style.transform = `scaleY(${v.toFixed(3)})`;
    });
  }

  _syncLoop() {
    this._stopLoop();
    const st = this._state();
    if (st !== "listening" || this._reduced()) {
      this._paintStaticBars(st);
      return;
    }
    const tick = () => {
      const bars = this.shadowRoot.querySelectorAll(".bar");
      if (!bars.length || this._state() !== "listening") {
        this._raf = 0;
        return;
      }
      this._phase += 0.085;
      if (this._analyser && this._freqData) {
        this._analyser.getByteFrequencyData(this._freqData);
        bars.forEach((b, i) => {
          const bin = this._freqData[Math.min(this._freqData.length - 1, i + 1)] || 0;
          const level = Math.max(0.18, Math.min(1, bin / 220));
          b.style.transform = `scaleY(${level.toFixed(3)})`;
        });
      } else {
        bars.forEach((b, i) => {
          const centerWeight = 1 - Math.abs(i - (BAR_COUNT - 1) / 2) / ((BAR_COUNT + 1) / 2);
          const wave =
            0.5 +
            0.32 * Math.sin(this._phase * 1.4 + i * 0.72) +
            0.18 * Math.cos(this._phase * 2.3 - i * 1.15);
          const level = Math.max(0.18, Math.min(1, wave * (0.55 + 0.55 * centerWeight)));
          b.style.transform = `scaleY(${level.toFixed(3)})`;
        });
      }
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _renderTranscriptHtml() {
    if (!this._transcript) {
      const st = this._state();
      const emptyMsg =
        st === "idle"
          ? "点击「开始说话」后在此预览识别文字。"
          : st === "muted"
            ? "当前已静音，恢复收音后继续转写。"
            : "正在聆听，请直接说出指令…";
      return `<span class="transcript-placeholder">${emptyMsg}</span>`;
    }
    let html = escHtml(this._transcript);
    for (const kw of this._highlights) {
      const escapedKw = escHtml(kw);
      if (!escapedKw) continue;
      html = html.split(escapedKw).join(`<mark class="kw">${escapedKw}</mark>`);
    }
    return html;
  }

  render() {
    const state = this._state();
    const clock = formatClock(this.getAttribute("duration") ?? 8);
    const barsHtml = Array.from({ length: BAR_COUNT }, () => `<span class="bar"></span>`).join("");

    const micIcon =
      state === "muted"
        ? `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 2.5 13.5 13.5M6 6.2v1.6a2 2 0 0 0 3.3 1.5M10 7.6V4.5a2 2 0 0 0-3.8-.8M4.2 7.8a3.8 3.8 0 0 0 6.2 2.9M8 11.6v2" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>`
        : `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="5.8" y="2.2" width="4.4" height="7.4" rx="2.2" stroke="currentColor" stroke-width="1.35"/><path d="M3.8 7.5a4.2 4.2 0 0 0 8.4 0M8 11.7v2.1" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>`;

    let actionsHtml = "";
    if (state === "idle") {
      actionsHtml = `<button type="button" class="btn btn-primary" data-act="start">开始说话</button>`;
    } else if (state === "listening") {
      actionsHtml = `
        <button type="button" class="btn" data-act="mute">静音</button>
        <button type="button" class="btn btn-danger" data-act="cancel">取消</button>
        <button type="button" class="btn btn-primary" data-act="finish">说完确认</button>`;
    } else if (state === "muted") {
      actionsHtml = `
        <button type="button" class="btn btn-danger" data-act="cancel">取消</button>
        <button type="button" class="btn btn-primary" data-act="resume">恢复收音</button>`;
    } else {
      actionsHtml = `
        <button type="button" class="btn" data-act="retry">重说</button>
        <button type="button" class="btn btn-primary" data-act="confirm">发送指令</button>`;
    }

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <section class="card" data-state="${state}" role="region" aria-label="语音输入状态条">
        <div class="top">
          <div class="status-left">
            <span class="mic-badge" aria-hidden="true">${micIcon}</span>
            <div class="state-text">
              <span class="state-label" role="status" aria-live="polite">${STATE_LABEL[state]}</span>
              <span class="timer">${state === "idle" ? "就绪" : clock}</span>
            </div>
          </div>
          <div class="wave" aria-hidden="true">${barsHtml}</div>
        </div>
        <div class="transcript-box">${this._renderTranscriptHtml()}</div>
        <div class="actions" role="group" aria-label="语音控制">${actionsHtml}</div>
      </section>
    `;

    this._paintStaticBars(state);
    this.shadowRoot.querySelector('[data-act="start"]')?.addEventListener("click", () => this.setState("listening"));
    this.shadowRoot.querySelector('[data-act="mute"]')?.addEventListener("click", () => this.setState("muted"));
    this.shadowRoot.querySelector('[data-act="resume"]')?.addEventListener("click", () => this.setState("listening"));
    this.shadowRoot.querySelector('[data-act="finish"]')?.addEventListener("click", () => this.setState("review"));
    this.shadowRoot.querySelector('[data-act="retry"]')?.addEventListener("click", () => this.setState("listening"));
    this.shadowRoot.querySelector('[data-act="cancel"]')?.addEventListener("click", () => this.cancel());
    this.shadowRoot.querySelector('[data-act="confirm"]')?.addEventListener("click", () => this.confirm());
  }
}

if (!customElements.get("dp-voice-listening")) {
  customElements.define("dp-voice-listening", DpVoiceListening);
}
