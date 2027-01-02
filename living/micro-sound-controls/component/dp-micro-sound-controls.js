/**
 * <dp-micro-sound-controls> — 声画精工微控件
 *
 * 灵感参考 X 公开帖（https://x.com/i/status/2131481100253835600，ronda.gg 带精密声音反馈的产品微交互合集）。
 * 全部组件源码、物理刻度与磁阱模型、3D 机械翻盖、实时 Canvas 声波包络示波器及
 * 纯 Web Audio API 零样本合成引擎均为原创实现，零第三方依赖、零外部音频资源。
 *
 * 属性：
 *   timbre="brass|timber|ceramic"   材质音色（默认 brass）
 *   sound="off|on"                  纯 Web Audio 合成声效开关（默认 off，点击激活）
 *   dial-value="0..23"              棘轮转盘当前齿位（默认 6）
 *   slider-value="-50..50"          磁吸滑块当前数值（默认 0）
 *   theme="light|dark"              深浅外观主题
 *   reduced-motion                  布尔属性，减弱动效模式
 *
 * 事件：
 *   dp-dial    { detail: { value, step, major, degrees } }
 *   dp-slider  { detail: { value, locked } }
 *   dp-cover   { detail: { open } }
 *   dp-confirm { detail: { count } }
 *   dp-timbre  { detail: { timbre } }
 *   dp-sound   { detail: { sound } }
 *
 * 方法：stepDial(delta), setSlider(val), toggleCover(open?), triggerConfirm(), setTimbre(id), setSound(on), replay()
 */

const DIAL_TEETH = 24;
const DIAL_MAJOR_STEP = 6;
const SLIDER_MIN = -50;
const SLIDER_MAX = 50;
const MAGNET_CAPTURE = 6;
const MAGNET_RELEASE = 8;

const TIMBRES = {
  brass: {
    id: "brass",
    label: "黄铜",
    fullLabel: "精密黄铜",
    ratchetFreq: 2950,
    ratchetQ: 5.2,
    ratchetDurMs: 18,
    majorFreq: 2180,
    majorDurMs: 26,
    magnetLo: 175,
    magnetEnd: 66,
    magnetClick: 2400,
    magnetDurMs: 64,
    releaseStart: 360,
    releaseEnd: 640,
    releaseDurMs: 22,
    coverOpenFreq: 1620,
    coverCloseFreq: 980,
    coverDurMs: 42,
    confirmClick: 2100,
    confirmChimeA: 1046.5,
    confirmChimeB: 1568.0,
    confirmDurMs: 96,
    oscType: "triangle",
    harmonicRatio: 2.02,
  },
  timber: {
    id: "timber",
    label: "硬木",
    fullLabel: "温润硬木",
    ratchetFreq: 1580,
    ratchetQ: 3.1,
    ratchetDurMs: 20,
    majorFreq: 1180,
    majorDurMs: 28,
    magnetLo: 148,
    magnetEnd: 58,
    magnetClick: 1320,
    magnetDurMs: 68,
    releaseStart: 280,
    releaseEnd: 490,
    releaseDurMs: 24,
    coverOpenFreq: 1120,
    coverCloseFreq: 720,
    coverDurMs: 46,
    confirmClick: 1240,
    confirmChimeA: 659.25,
    confirmChimeB: 987.77,
    confirmDurMs: 92,
    oscType: "sine",
    harmonicRatio: 1.5,
  },
  ceramic: {
    id: "ceramic",
    label: "陶瓷",
    fullLabel: "清脆陶瓷",
    ratchetFreq: 4120,
    ratchetQ: 7.4,
    ratchetDurMs: 15,
    majorFreq: 3120,
    majorDurMs: 22,
    magnetLo: 210,
    magnetEnd: 78,
    magnetClick: 3350,
    magnetDurMs: 58,
    releaseStart: 460,
    releaseEnd: 820,
    releaseDurMs: 19,
    coverOpenFreq: 2280,
    coverCloseFreq: 1460,
    coverDurMs: 38,
    confirmClick: 3080,
    confirmChimeA: 1318.5,
    confirmChimeB: 1975.5,
    confirmDurMs: 98,
    oscType: "sine",
    harmonicRatio: 2.75,
  },
};

const TIMBRE_IDS = ["brass", "timber", "ceramic"];

function getTimbre(id) {
  return Object.hasOwn(TIMBRES, id) ? TIMBRES[id] : TIMBRES.brass;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function mod(n, m) {
  return ((n % m) + m) % m;
}

function wrapDeltaAngle(delta) {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function formatFreq(hz) {
  if (hz >= 1000) return `${(hz / 1000).toFixed(1)} kHz`;
  return `${Math.round(hz)} Hz`;
}

/**
 * 纯 Web Audio 零样本微交互合成器
 * 仅在用户显式启用后惰性创建 AudioContext，卸载时完整关闭释放。
 */
class MicroSoundSynth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.comp = null;
    this.noiseBuf = null;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    let ctx;
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.002;
    comp.release.value = 0.08;

    const master = ctx.createGain();
    master.gain.value = 0.58;
    master.connect(comp);
    comp.connect(ctx.destination);

    // 预生成 90ms 白噪缓冲，供精密瞬态点击滤波复用（零外部样本）
    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.09));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }

    this.ctx = ctx;
    this.master = master;
    this.comp = comp;
    this.noiseBuf = buf;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  _noiseBurst(now, freq, q, durSec, gainVal) {
    if (!this.ctx || !this.noiseBuf || !this.master) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(freq, now);
    bp.Q.setValueAtTime(q, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, gainVal), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);

    src.start(now);
    src.stop(now + durSec + 0.01);
    src.onended = () => {
      try {
        src.disconnect();
        bp.disconnect();
        g.disconnect();
      } catch {}
    };
  }

  _tonePulse(now, type, fStart, fEnd, durSec, gainVal) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, fStart), now);
    if (fEnd !== fStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + durSec);
    }

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.0018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    osc.connect(g);
    g.connect(this.master);

    osc.start(now);
    osc.stop(now + durSec + 0.012);
    osc.onended = () => {
      try {
        osc.disconnect();
        g.disconnect();
      } catch {}
    };
  }

  play(eventType, timbreId, intensity = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = getTimbre(timbreId);
    const now = ctx.currentTime + 0.001;
    const vel = clamp(intensity, 0.72, 1.35);

    if (eventType === "ratchet-minor") {
      const f = t.ratchetFreq * (0.94 + vel * 0.08);
      this._noiseBurst(now, f, t.ratchetQ, t.ratchetDurMs / 1000, 0.42 * vel);
      this._tonePulse(now, t.oscType, f * 0.56, f * 0.32, (t.ratchetDurMs * 0.85) / 1000, 0.16 * vel);
    } else if (eventType === "ratchet-major") {
      const f = t.majorFreq * (0.95 + vel * 0.07);
      this._noiseBurst(now, f * 1.25, t.ratchetQ * 0.9, t.majorDurMs / 1000, 0.52 * vel);
      this._tonePulse(now, t.oscType, f * 0.52, f * 0.28, t.majorDurMs / 1000, 0.26 * vel);
      this._tonePulse(now, "sine", f * 0.24, f * 0.16, (t.majorDurMs * 1.15) / 1000, 0.18 * vel);
    } else if (eventType === "magnet-lock") {
      const d = t.magnetDurMs / 1000;
      // 低频磁阱落锁下沉 + 金属/木座瞬态微击
      this._tonePulse(now, "sine", t.magnetLo, t.magnetEnd, d, 0.56);
      this._tonePulse(now, "triangle", t.magnetLo * 1.85, t.magnetEnd * 1.2, d * 0.55, 0.16);
      this._noiseBurst(now + 0.004, t.magnetClick, t.ratchetQ * 0.85, 0.015, 0.34);
    } else if (eventType === "magnet-release") {
      const d = t.releaseDurMs / 1000;
      this._tonePulse(now, "sine", t.releaseStart, t.releaseEnd, d, 0.22);
      this._noiseBurst(now, t.ratchetFreq * 0.85, t.ratchetQ * 0.75, d * 0.8, 0.22);
    } else if (eventType === "cover-open") {
      const d = t.coverDurMs / 1000;
      // 两段式铰链解锁：扣舌弹开 + 弹簧上扬
      this._noiseBurst(now, t.coverOpenFreq, 4.2, 0.016, 0.36);
      this._tonePulse(now + 0.006, t.oscType, t.coverOpenFreq * 0.42, t.coverOpenFreq * 0.86, d * 0.85, 0.22);
      this._noiseBurst(now + 0.02, t.coverOpenFreq * 1.45, 5.5, 0.014, 0.22);
    } else if (eventType === "cover-close") {
      const d = (t.coverDurMs * 0.88) / 1000;
      this._tonePulse(now, "triangle", t.coverCloseFreq * 0.48, t.coverCloseFreq * 0.2, d, 0.30);
      this._noiseBurst(now + 0.005, t.coverCloseFreq, 3.6, 0.018, 0.34);
    } else if (eventType === "confirm-press") {
      const d = t.confirmDurMs / 1000;
      // 重手感触底微动开关 + 22ms 后精工双音微鸣
      this._noiseBurst(now, t.confirmClick, 4.6, 0.015, 0.48);
      this._tonePulse(now, "sine", 195, 74, 0.042, 0.44);
      this._tonePulse(now + 0.02, "sine", t.confirmChimeA, t.confirmChimeA, d * 0.85, 0.24);
      this._tonePulse(now + 0.032, "sine", t.confirmChimeB, t.confirmChimeB, d * 0.78, 0.16);
    }
  }

  dispose() {
    if (this.master) {
      try { this.master.disconnect(); } catch {}
      this.master = null;
    }
    if (this.comp) {
      try { this.comp.disconnect(); } catch {}
      this.comp = null;
    }
    this.noiseBuf = null;
    if (this.ctx) {
      const old = this.ctx;
      this.ctx = null;
      try {
        if (old.state !== "closed") {
          old.close().catch(() => {});
        }
      } catch {}
    }
  }
}

/**
 * 为示波器生成与合成事件完全对齐的 128 点解析声波与包络缓冲
 * 静音态同样可视化真实瞬态形状，保证声画毫秒级一致。
 */
function buildEnvelopeProfile(eventType, timbreId, intensity = 1) {
  const t = getTimbre(timbreId);
  const N = 128;
  const wave = new Float32Array(N);
  const env = new Float32Array(N);
  const vel = clamp(intensity, 0.75, 1.3);

  let freqHz = t.ratchetFreq;
  let durMs = t.ratchetDurMs;
  let sourceLabel = "棘轮转盘";
  let eventLabel = "单齿微响";

  if (eventType === "ratchet-minor") {
    freqHz = Math.round(t.ratchetFreq * (0.94 + vel * 0.08));
    durMs = t.ratchetDurMs;
    sourceLabel = "棘轮转盘";
    eventLabel = "单齿微响";
    const cycles = 11 + (timbreId === "ceramic" ? 5 : timbreId === "timber" ? -3 : 0);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const a = Math.pow(u / 0.04, 1.2);
      const e = u < 0.04 ? a : Math.exp(-(u - 0.04) * 9.5);
      const s = Math.sin(u * Math.PI * 2 * cycles) * 0.78 + Math.sin(u * Math.PI * 2 * cycles * t.harmonicRatio) * 0.22;
      env[i] = clamp(e * 0.88 * vel, 0, 1);
      wave[i] = s * env[i];
    }
  } else if (eventType === "ratchet-major") {
    freqHz = Math.round(t.majorFreq * (0.95 + vel * 0.07));
    durMs = t.majorDurMs;
    sourceLabel = "棘轮转盘";
    eventLabel = "主刻度双谐波";
    const cycles = 9 + (timbreId === "ceramic" ? 4 : timbreId === "timber" ? -2 : 0);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const e = u < 0.035 ? u / 0.035 : Math.exp(-(u - 0.035) * 6.8);
      const s = Math.sin(u * Math.PI * 2 * cycles) * 0.65 + Math.sin(u * Math.PI * 2 * cycles * 0.5) * 0.35;
      env[i] = clamp(e * 0.96, 0, 1);
      wave[i] = s * env[i];
    }
  } else if (eventType === "magnet-lock") {
    freqHz = t.magnetLo;
    durMs = t.magnetDurMs;
    sourceLabel = "磁吸滑块";
    eventLabel = "中点磁阱落锁";
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      // 初始座底清击 + 低频下沉包络
      const clickE = u < 0.14 ? Math.exp(-Math.pow((u - 0.045) / 0.032, 2)) * 0.92 : 0;
      const bodyE = u < 0.05 ? u / 0.05 : Math.exp(-(u - 0.05) * 4.1);
      const phase = 2 * Math.PI * (5.2 * u - 1.9 * u * u);
      const lowWave = Math.sin(phase) * bodyE * 0.88;
      const clickWave = Math.sin(u * Math.PI * 2 * 24) * clickE * 0.42;
      env[i] = clamp(Math.max(bodyE * 0.9, clickE * 0.95), 0, 1);
      wave[i] = clamp(lowWave + clickWave, -1, 1);
    }
  } else if (eventType === "magnet-release") {
    freqHz = t.releaseEnd;
    durMs = t.releaseDurMs;
    sourceLabel = "磁吸滑块";
    eventLabel = "挣脱磁阱释放";
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const e = u < 0.06 ? u / 0.06 : Math.exp(-(u - 0.06) * 8.2);
      const phase = 2 * Math.PI * (3.5 * u + 4.8 * u * u);
      env[i] = clamp(e * 0.72, 0, 1);
      wave[i] = Math.sin(phase) * env[i];
    }
  } else if (eventType === "cover-open") {
    freqHz = t.coverOpenFreq;
    durMs = t.coverDurMs;
    sourceLabel = "翻盖确认";
    eventLabel = "掀盖解锁 · 武装";
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      // 两段脉冲：扣舌解锁 + 弹簧到位
      const e1 = u < 0.03 ? u / 0.03 : Math.exp(-(u - 0.03) * 10.5);
      const e2 = u > 0.36 ? Math.exp(-Math.pow((u - 0.46) / 0.14, 2)) * 0.72 : 0;
      const e = clamp(Math.max(e1 * 0.86, e2), 0, 1);
      const phase = 2 * Math.PI * (8 * u + 5.5 * u * u);
      env[i] = e;
      wave[i] = (Math.sin(phase) * 0.75 + Math.sin(phase * 1.9) * 0.25) * e;
    }
  } else if (eventType === "cover-close") {
    freqHz = t.coverCloseFreq;
    durMs = Math.round(t.coverDurMs * 0.88);
    sourceLabel = "翻盖确认";
    eventLabel = "保护盖合拢复位";
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const e = u < 0.05 ? u / 0.05 : Math.exp(-(u - 0.05) * 6.4);
      const phase = 2 * Math.PI * (7.2 * u - 2.4 * u * u);
      env[i] = clamp(e * 0.82, 0, 1);
      wave[i] = Math.sin(phase) * env[i];
    }
  } else {
    // confirm-press
    freqHz = Math.round(t.confirmChimeA);
    durMs = t.confirmDurMs;
    sourceLabel = "翻盖确认";
    eventLabel = "触底确认 · 双音回执";
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const clickE = u < 0.2 ? Math.exp(-Math.pow((u - 0.05) / 0.045, 2)) * 0.96 : 0;
      const chimeE = u > 0.18 ? Math.min(1, (u - 0.18) / 0.06) * Math.exp(-(u - 0.22) * 3.4) * 0.82 : 0;
      const clickW = Math.sin(u * Math.PI * 2 * 18) * clickE;
      const chimeW = (Math.sin(u * Math.PI * 2 * 11) * 0.65 + Math.sin(u * Math.PI * 2 * 16.5) * 0.35) * chimeE;
      env[i] = clamp(Math.max(clickE, chimeE), 0, 1);
      wave[i] = clamp(clickW * 0.85 + chimeW, -1, 1);
    }
  }

  return { wave, env, freqHz, durMs, sourceLabel, eventLabel, timbreLabel: t.label };
}

const CSS = `
  :host {
    display: block;
    width: 100%;
    max-width: 680px;
    box-sizing: border-box;
    font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
    color: var(--dp-ink, #18181b);
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f4f3ef);
    --_ink: var(--dp-ink, #18181b);
    --_muted: var(--dp-muted, #71717a);
    --_accent: var(--dp-accent, #2563eb);
    --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
    --_radius: var(--dp-radius, 18px);
    --_knob-top: color-mix(in srgb, var(--_surface) 92%, #ffffff 8%);
    --_knob-bot: color-mix(in srgb, var(--_surface-subtle) 85%, var(--_ink) 8%);
    --_well-bg: color-mix(in srgb, var(--_surface-subtle) 78%, var(--_ink) 6%);
    --_shadow: 0 14px 36px -20px rgba(15, 18, 28, 0.18), 0 1px 2px rgba(15, 18, 28, 0.06);
    --_cover-glass: color-mix(in srgb, var(--_surface) 64%, transparent);
    --_cover-stripe: color-mix(in srgb, var(--_ink) 8%, transparent);
  }

  :host([theme="dark"]) {
    color: var(--dp-ink, #f4f4f5);
    --_surface: var(--dp-surface, #16171c);
    --_surface-subtle: var(--dp-surface-subtle, #20222a);
    --_ink: var(--dp-ink, #f4f4f5);
    --_muted: var(--dp-muted, #989ca8);
    --_accent: var(--dp-accent, #60a5fa);
    --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
    --_knob-top: color-mix(in srgb, var(--_surface-subtle) 86%, #ffffff 10%);
    --_knob-bot: color-mix(in srgb, var(--_surface) 88%, #000000 12%);
    --_well-bg: color-mix(in srgb, var(--_surface) 76%, #000000 24%);
    --_shadow: 0 18px 44px -18px rgba(0, 0, 0, 0.62), 0 1px 2px rgba(0, 0, 0, 0.44);
    --_cover-glass: color-mix(in srgb, var(--_surface-subtle) 68%, transparent);
    --_cover-stripe: rgba(255, 255, 255, 0.08);
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .accent-probe {
    position: absolute;
    width: 0;
    height: 0;
    pointer-events: none;
    background-color: var(--_accent);
    color: var(--_ink);
    border-color: var(--_line);
  }

  .shell {
    position: relative;
    width: 100%;
    container-type: inline-size;
    background: var(--_surface);
    color: var(--_ink);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    box-shadow: var(--_shadow);
    font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  }

  /* ---- 顶栏 ---- */
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .brand-mark {
    width: 30px;
    height: 30px;
    border-radius: calc(var(--_radius) * 0.45);
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    display: grid;
    place-items: center;
    color: var(--_accent);
    flex-shrink: 0;
  }

  .brand-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: -0.01em;
    color: var(--_ink);
  }

  .subtitle {
    font-size: 11.5px;
    line-height: 1.3;
    color: var(--_muted);
  }

  .top-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .timbre-group {
    display: inline-flex;
    align-items: center;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    border-radius: 999px;
    padding: 2px;
    gap: 2px;
  }

  .timbre-btn {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--_muted);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1;
    padding: 6px 9px;
    border-radius: 999px;
    cursor: pointer;
    transition: background-color 140ms ease-out, color 140ms ease-out, box-shadow 140ms ease-out;
  }

  .timbre-btn[aria-checked="true"] {
    background: var(--_surface);
    color: var(--_ink);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }

  .sound-btn {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
    color: var(--_ink);
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    padding: 7px 11px;
    border-radius: 999px;
    cursor: pointer;
    transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 110ms ease-out;
  }

  .sound-btn:active {
    transform: scale(0.96);
  }

  .sound-btn[data-active="true"] {
    background: var(--_accent);
    border-color: var(--_accent);
    color: #ffffff;
  }

  .sound-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--_muted);
    transition: background-color 150ms ease-out, box-shadow 150ms ease-out;
  }

  .sound-btn[data-active="true"] .sound-dot {
    background: #ffffff;
    box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.28);
  }

  /* ---- 实时声波包络示波器条 ---- */
  .scope-bar {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    gap: 12px;
    align-items: center;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    border-radius: calc(var(--_radius) - 4px);
    padding: 10px 12px;
  }

  .scope-canvas-wrap {
    position: relative;
    height: 54px;
    border-radius: 8px;
    background: var(--_surface);
    border: 1px solid var(--_line);
    overflow: hidden;
  }

  .scope-canvas {
    display: block;
    width: 100%;
    height: 100%;
  }

  .scope-axis-tag {
    position: absolute;
    right: 6px;
    bottom: 3px;
    font-size: 9.5px;
    font-variant-numeric: tabular-nums;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    color: var(--_muted);
    pointer-events: none;
    opacity: 0.82;
  }

  .scope-meta {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  .scope-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .scope-source {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    font-weight: 600;
    color: var(--_accent);
    background: color-mix(in srgb, var(--_accent) 12%, transparent);
    padding: 2px 7px;
    border-radius: 999px;
    white-space: nowrap;
  }

  .scope-event {
    font-size: 12px;
    font-weight: 600;
    color: var(--_ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .scope-metrics {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    color: var(--_muted);
  }

  .scope-metrics strong {
    color: var(--_ink);
    font-weight: 600;
  }

  /* ---- 三件精工微控件实验台 ---- */
  .bench {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .module {
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    border-radius: calc(var(--_radius) - 4px);
    padding: 13px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
  }

  .mod-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .mod-title {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    font-weight: 600;
    color: var(--_ink);
    white-space: nowrap;
  }

  .mod-index {
    font-size: 10.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    color: var(--_muted);
  }

  .mod-readout {
    font-size: 11.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    color: var(--_ink);
    background: var(--_surface);
    border: 1px solid var(--_line);
    padding: 2px 7px;
    border-radius: 6px;
    white-space: nowrap;
    transition: border-color 140ms ease-out, color 140ms ease-out, background-color 140ms ease-out;
  }

  .mod-readout[data-highlight="true"] {
    border-color: var(--_accent);
    color: var(--_accent);
    background: color-mix(in srgb, var(--_accent) 10%, var(--_surface));
  }

  .mod-stage {
    flex: 1;
    min-height: 152px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
  }

  .mod-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding-top: 8px;
    border-top: 1px solid var(--_line);
  }

  .mod-note {
    font-size: 11px;
    color: var(--_muted);
    line-height: 1.25;
  }

  .mini-btns {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .mini-btn {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_ink);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    padding: 5px 8px;
    border-radius: 6px;
    cursor: pointer;
    transition: background-color 120ms ease-out, border-color 120ms ease-out, transform 100ms ease-out;
  }

  .mini-btn:active {
    transform: scale(0.95);
  }

  /* ---- 01 棘轮刻度转盘 ---- */
  .dial-wrap {
    position: relative;
    width: 140px;
    height: 140px;
    display: grid;
    place-items: center;
    touch-action: none;
    user-select: none;
    cursor: grab;
    border-radius: 50%;
    outline: none;
  }

  .dial-wrap[data-dragging="true"] {
    cursor: grabbing;
  }

  .dial-wrap:focus-visible {
    box-shadow: 0 0 0 2px var(--_surface-subtle), 0 0 0 4px var(--_accent);
  }

  .dial-svg {
    width: 140px;
    height: 140px;
    overflow: visible;
    pointer-events: none;
  }

  .dial-tick {
    stroke: var(--_muted);
    stroke-linecap: round;
    opacity: 0.42;
    transition: stroke 130ms ease-out, opacity 130ms ease-out, transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
    transform-box: fill-box;
    transform-origin: center;
  }

  .dial-tick[data-major="true"] {
    stroke: var(--_ink);
    opacity: 0.68;
  }

  .dial-tick[data-active="true"] {
    stroke: var(--_accent);
    opacity: 1;
  }

  .dial-tick[data-kick="true"] {
    transform: scale(1.28);
  }

  .dial-cap {
    fill: var(--_surface);
    stroke: var(--_line);
    stroke-width: 1.5;
  }

  .dial-cap-inner {
    fill: none;
    stroke: var(--_line);
    stroke-width: 0.9;
    opacity: 0.65;
  }

  .dial-ring {
    fill: none;
    stroke: var(--_line);
    stroke-width: 1;
    stroke-dasharray: 2 3.2;
  }

  .dial-pointer-tip {
    fill: var(--_accent);
  }

  .dial-center-readout {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    pointer-events: none;
  }

  .dial-deg {
    font-size: 16px;
    font-weight: 700;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
    color: var(--_ink);
  }

  .dial-unit {
    font-size: 9.5px;
    font-variant-numeric: tabular-nums;
    color: var(--_muted);
  }

  /* ---- 02 磁吸区间滑块 ---- */
  .slider-shell {
    width: 100%;
    padding: 8px 4px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .magnet-status-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 22px;
  }

  .magnet-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    font-weight: 600;
    color: var(--_muted);
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: 999px;
    padding: 2px 9px;
    transition: color 150ms ease-out, border-color 150ms ease-out, background-color 150ms ease-out;
  }

  .magnet-badge[data-locked="true"] {
    color: var(--_accent);
    border-color: var(--_accent);
    background: color-mix(in srgb, var(--_accent) 12%, var(--_surface));
  }

  .magnet-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  .slider-track-area {
    position: relative;
    height: 46px;
    display: flex;
    align-items: center;
    touch-action: none;
    user-select: none;
    cursor: pointer;
    outline: none;
    border-radius: 10px;
  }

  .slider-track-area:focus-visible {
    box-shadow: 0 0 0 2px var(--_surface-subtle), 0 0 0 4px var(--_accent);
  }

  .slider-well {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    transform: translate(-50%, -50%) scale(0.94);
    border: 1px dashed color-mix(in srgb, var(--_accent) 42%, transparent);
    background: color-mix(in srgb, var(--_accent) 7%, transparent);
    pointer-events: none;
    opacity: 0.65;
    transition: opacity 150ms ease-out, transform 180ms cubic-bezier(0.22, 1, 0.36, 1), border-color 150ms ease-out;
  }

  .slider-well[data-locked="true"] {
    opacity: 1;
    border-style: solid;
    border-color: var(--_accent);
    transform: translate(-50%, -50%) scale(1.04);
  }

  .slider-pulse {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 2px solid var(--_accent);
    transform: translate(-50%, -50%) scale(0.92);
    opacity: 0;
    pointer-events: none;
  }

  .slider-pulse[data-ring="true"] {
    animation: dp-mag-ring 360ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  @keyframes dp-mag-ring {
    0% {
      opacity: 0.85;
      transform: translate(-50%, -50%) scale(0.92);
    }
    100% {
      opacity: 0;
      transform: translate(-50%, -50%) scale(1.95);
    }
  }

  .slider-rail {
    position: relative;
    width: 100%;
    height: 8px;
    border-radius: 999px;
    background: var(--_well-bg);
    border: 1px solid var(--_line);
  }

  .slider-center-notch {
    position: absolute;
    left: 50%;
    top: -6px;
    width: 2px;
    height: 18px;
    transform: translateX(-50%);
    background: var(--_accent);
    border-radius: 2px;
    opacity: 0.55;
    pointer-events: none;
  }

  .slider-fill {
    position: absolute;
    top: -1px;
    height: 8px;
    border-radius: 999px;
    background: var(--_accent);
    pointer-events: none;
  }

  .slider-thumb {
    position: absolute;
    top: 50%;
    width: 24px;
    height: 30px;
    border-radius: 7px;
    background: var(--_surface);
    border: 1.5px solid var(--_ink);
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.45);
    transform: translate(-50%, -50%);
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    transition: border-color 140ms ease-out, box-shadow 140ms ease-out;
  }

  .slider-thumb::after {
    content: "";
    width: 2px;
    height: 12px;
    border-radius: 2px;
    background: var(--_ink);
    transition: background-color 140ms ease-out;
  }

  .slider-thumb[data-locked="true"] {
    border-color: var(--_accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--_accent) 22%, transparent), 0 3px 8px rgba(0, 0, 0, 0.18);
  }

  .slider-thumb[data-locked="true"]::after {
    background: var(--_accent);
  }

  .slider-scale {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    font-variant-numeric: tabular-nums;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    color: var(--_muted);
    padding: 0 2px;
  }

  /* ---- 03 机械翻盖确认键 ---- */
  .flip-stage {
    width: 100%;
    max-width: 168px;
    padding: 34px 8px 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }

  .switch-housing {
    position: relative;
    width: 136px;
    height: 74px;
    border-radius: 13px;
    background: var(--_well-bg);
    border: 1px solid var(--_line);
    padding: 11px 10px 9px;
    perspective: 460px;
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.12);
  }

  .hinge-barrel {
    position: absolute;
    top: -5px;
    left: 22px;
    right: 22px;
    height: 9px;
    border-radius: 999px;
    background: linear-gradient(180deg, var(--_knob-top), var(--_knob-bot));
    border: 1px solid var(--_line);
    box-shadow: 0 2px 3px rgba(0, 0, 0, 0.16);
    z-index: 4;
    pointer-events: none;
  }

  .confirm-btn {
    position: relative;
    width: 100%;
    height: 100%;
    appearance: none;
    border: 1px solid color-mix(in srgb, var(--_accent) 85%, #000000 15%);
    border-radius: 9px;
    background: var(--_accent);
    color: #ffffff;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 700;
    letter-spacing: 0.02em;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    cursor: pointer;
    box-shadow: 0 4px 0 color-mix(in srgb, var(--_accent) 62%, #000000 38%), 0 6px 12px rgba(0, 0, 0, 0.18);
    transform: translateY(-2px);
    transition: transform 90ms ease-out, box-shadow 90ms ease-out, opacity 160ms ease-out, filter 140ms ease-out;
    z-index: 1;
  }

  .confirm-btn[data-armed="false"] {
    opacity: 0.62;
    cursor: not-allowed;
  }

  .confirm-btn:active,
  .confirm-btn[data-pressed="true"] {
    transform: translateY(1.5px);
    box-shadow: 0 1px 0 color-mix(in srgb, var(--_accent) 62%, #000000 38%), 0 2px 4px rgba(0, 0, 0, 0.16);
  }

  .confirm-btn:focus-visible {
    outline: 2px solid var(--_ink);
    outline-offset: 2px;
  }

  .confirm-sub {
    font-size: 10px;
    font-weight: 500;
    opacity: 0.88;
  }

  .flip-cover {
    position: absolute;
    inset: 4px 5px 5px 5px;
    appearance: none;
    border: 1.5px solid color-mix(in srgb, var(--_ink) 26%, transparent);
    border-radius: 11px;
    background:
      repeating-linear-gradient(
        -45deg,
        var(--_cover-stripe) 0px,
        var(--_cover-stripe) 4px,
        transparent 4px,
        transparent 9px
      ),
      var(--_cover-glass);
    backdrop-filter: blur(2.5px);
    -webkit-backdrop-filter: blur(2.5px);
    color: var(--_ink);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    cursor: pointer;
    transform-origin: top center;
    transform: rotateX(0deg);
    box-shadow: 0 6px 14px -6px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.5);
    transition: transform 280ms cubic-bezier(0.22, 1.18, 0.36, 1), box-shadow 240ms ease-out, border-color 150ms ease-out;
    z-index: 3;
  }

  .flip-cover[data-open="true"] {
    transform: rotateX(104deg);
    box-shadow: 0 -4px 10px -4px rgba(0, 0, 0, 0.2);
    border-color: var(--_accent);
  }

  .flip-cover:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }

  .cover-lip {
    width: 30px;
    height: 3.5px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--_ink) 40%, transparent);
    margin-top: 2px;
  }

  .cover-label {
    background: color-mix(in srgb, var(--_surface) 88%, transparent);
    padding: 2px 7px;
    border-radius: 999px;
    border: 1px solid var(--_line);
    font-size: 10.5px;
    color: var(--_ink);
    transition: opacity 140ms ease-out;
  }

  .flip-cover[data-open="true"] .cover-label {
    opacity: 0;
  }

  .stage-steps {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 10.5px;
    color: var(--_muted);
  }

  .step-pill {
    padding: 2px 7px;
    border-radius: 999px;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_muted);
    transition: color 140ms ease-out, border-color 140ms ease-out, background-color 140ms ease-out;
  }

  .step-pill[data-current="true"] {
    color: var(--_accent);
    border-color: var(--_accent);
    background: color-mix(in srgb, var(--_accent) 12%, var(--_surface));
    font-weight: 600;
  }

  /* ---- 精准桌面指针悬停（严格包裹在 hover:hover + pointer:fine 内） ---- */
  @media (hover: hover) and (pointer: fine) {
    .timbre-btn:hover:not([aria-checked="true"]) {
      color: var(--_ink);
    }

    .sound-btn:hover:not([data-active="true"]) {
      border-color: var(--_accent);
    }

    .mini-btn:hover {
      border-color: var(--_accent);
      color: var(--_accent);
    }

    .flip-cover:hover:not([data-open="true"]) {
      border-color: var(--_accent);
      transform: rotateX(10deg);
    }

    .confirm-btn:hover:not([data-armed="false"]) {
      filter: brightness(1.06);
    }
  }

  /* ---- 响应式窄容器与 366px 移动端零溢出 ---- */
  @container (max-width: 560px) {
    .scope-bar {
      grid-template-columns: minmax(0, 1fr);
    }

    .bench {
      grid-template-columns: minmax(0, 1fr);
    }

    .mod-stage {
      min-height: 128px;
    }
  }

  @media (max-width: 600px) {
    .shell {
      padding: 13px;
    }

    .scope-bar {
      grid-template-columns: minmax(0, 1fr);
    }

    .bench {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  /* ---- 减弱动效适配（系统偏好 + 组件属性双重响应） ---- */
  @media (prefers-reduced-motion: reduce) {
    .dial-tick,
    .slider-well,
    .slider-pulse,
    .flip-cover,
    .confirm-btn,
    .sound-btn,
    .mini-btn,
    .timbre-btn {
      transition: none !important;
      animation: none !important;
    }

    .dial-tick[data-kick="true"] {
      transform: none;
    }
  }

  :host([reduced-motion]) .dial-tick,
  :host([reduced-motion]) .slider-well,
  :host([reduced-motion]) .slider-pulse,
  :host([reduced-motion]) .flip-cover,
  :host([reduced-motion]) .confirm-btn,
  :host([reduced-motion]) .sound-btn,
  :host([reduced-motion]) .mini-btn,
  :host([reduced-motion]) .timbre-btn {
    transition: none !important;
    animation: none !important;
  }

  :host([reduced-motion]) .dial-tick[data-kick="true"] {
    transform: none;
  }
`;

export class DpMicroSoundControls extends HTMLElement {
  static get observedAttributes() {
    return ["timbre", "sound", "dial-value", "slider-value", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._els = null;
    this._ac = null;
    this._ro = null;
    this._mqReduced = null;

    this._synth = new MicroSoundSynth();
    this._timbre = "brass";
    this._soundOn = false;

    // 控件 1：棘轮刻度转盘
    this._dialValue = 6;
    this._dialDisplayDeg = 6 * (360 / DIAL_TEETH);
    this._dialTargetDeg = this._dialDisplayDeg;
    this._dialVelDeg = 0;
    this._dialDragging = false;
    this._dialPtrId = null;
    this._dialLastAngle = 0;
    this._dialAccumAngle = 0;
    this._dialLastTs = 0;
    this._dialRaf = 0;

    // 控件 2：磁吸区间滑块
    this._sliderValue = 0;
    this._sliderVisual = 0;
    this._sliderLocked = true;
    this._sliderDragging = false;
    this._sliderPtrId = null;
    this._sliderRaf = 0;

    // 控件 3：机械翻盖确认键
    this._coverOpen = false;
    this._confirmCount = 0;

    // 实时声波包络示波器
    this._scopeProfile = buildEnvelopeProfile("ratchet-minor", "brass", 0.9);
    this._scopeProfile.sourceLabel = "待机就绪";
    this._scopeProfile.eventLabel = "拨动下方控件预览波形";
    this._scopeIdle = true;
    this._scopeStartTs = 0;
    this._scopeRaf = 0;

    // 全部定时器集中管理（disconnectedCallback 彻底归零）
    this._timers = new Set();
    this._autoCloseTimer = null;
    this._replayTimers = new Set();
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }

    // 读取初始属性
    const initTimbre = this.getAttribute("timbre");
    if (initTimbre && Object.hasOwn(TIMBRES, initTimbre)) {
      this._timbre = initTimbre;
    }
    const initDial = Number.parseInt(this.getAttribute("dial-value") ?? "", 10);
    if (!Number.isNaN(initDial)) {
      this._dialValue = mod(initDial, DIAL_TEETH);
      this._dialDisplayDeg = this._dialValue * (360 / DIAL_TEETH);
      this._dialTargetDeg = this._dialDisplayDeg;
    }
    const initSlider = Number.parseFloat(this.getAttribute("slider-value") ?? "");
    if (!Number.isNaN(initSlider)) {
      const clamped = clamp(Math.round(initSlider), SLIDER_MIN, SLIDER_MAX);
      this._sliderLocked = Math.abs(clamped) <= MAGNET_CAPTURE;
      this._sliderValue = this._sliderLocked ? 0 : clamped;
      this._sliderVisual = this._sliderValue;
    }
    const initSound = this.getAttribute("sound");
    this._soundOn = initSound === "on" || initSound === "true";

    // 防重挂重复绑定：每次挂载重建 AbortController
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    this._bindEvents(this._ac.signal);

    // 响应系统 prefers-reduced-motion
    if (window.matchMedia) {
      this._mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      const onMq = () => this._drawScope(1);
      if (this._mqReduced.addEventListener) {
        this._mqReduced.addEventListener("change", onMq, { signal: this._ac.signal });
      }
    }

    // 示波器画布自适应高清 DPR
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (typeof ResizeObserver !== "undefined" && this._els?.scopeWrap) {
      this._ro = new ResizeObserver(() => {
        this._resizeScopeCanvas();
        this._drawScope(1);
      });
      this._ro.observe(this._els.scopeWrap);
    }

    this._syncAllUi();
    this._resizeScopeCanvas();
    this._drawScope(1);
  }

  disconnectedCallback() {
    // 1. 移除全部监听器与观察器
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    this._mqReduced = null;

    // 2. 取消全部 rAF 并彻底归零
    if (this._scopeRaf) {
      cancelAnimationFrame(this._scopeRaf);
      this._scopeRaf = 0;
    }
    if (this._dialRaf) {
      cancelAnimationFrame(this._dialRaf);
      this._dialRaf = 0;
    }
    if (this._sliderRaf) {
      cancelAnimationFrame(this._sliderRaf);
      this._sliderRaf = 0;
    }

    // 3. 清理全部定时器并归零
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
    for (const id of this._replayTimers) clearTimeout(id);
    this._replayTimers.clear();
    this._autoCloseTimer = null;

    // 4. 复位进行中的拖拽/按压状态
    this._dialDragging = false;
    this._dialPtrId = null;
    this._dialAccumAngle = 0;
    this._dialLastTs = 0;
    this._sliderDragging = false;
    this._sliderPtrId = null;
    if (this._els) {
      this._els.dialWrap.setAttribute("data-dragging", "false");
      this._els.confirmBtn.setAttribute("data-pressed", "false");
    }

    // 5. 完整关闭并释放 AudioContext，同时复位静音态防重挂失步
    this._synth.dispose();
    this._soundOn = false;
    const soundAttr = this.getAttribute("sound");
    if (soundAttr === "on" || soundAttr === "true") {
      this.setAttribute("sound", "off");
    }
    if (this._els) {
      this._syncSoundUi();
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "timbre") {
      this._applyTimbre(newVal, false);
    } else if (name === "sound") {
      if (!this.isConnected) return;
      this._applySound(newVal === "on" || newVal === "true", false);
    } else if (name === "dial-value") {
      const n = Number.parseInt(newVal ?? "", 10);
      if (!Number.isNaN(n)) {
        this._dialValue = mod(n, DIAL_TEETH);
        this._dialTargetDeg = this._dialValue * (360 / DIAL_TEETH);
        this._dialDisplayDeg = this._dialTargetDeg;
        this._syncDialUi();
      }
    } else if (name === "slider-value") {
      const n = Number.parseFloat(newVal ?? "");
      if (!Number.isNaN(n)) {
        const clamped = clamp(Math.round(n), SLIDER_MIN, SLIDER_MAX);
        this._sliderLocked = Math.abs(clamped) <= MAGNET_CAPTURE;
        this._sliderValue = this._sliderLocked ? 0 : clamped;
        this._sliderVisual = this._sliderValue;
        this._syncSliderUi();
      }
    } else if (name === "theme" || name === "reduced-motion") {
      this._drawScope(1);
    }
  }

  // ---- 公开方法 ----
  stepDial(delta = 1) {
    this._cancelReplay();
    const step = delta >= 0 ? 1 : -1;
    this._advanceDial(step, 1.0, true);
  }

  setSlider(val) {
    this._cancelReplay();
    this._updateSliderFromRaw(Number(val) || 0, true, true);
  }

  toggleCover(forceOpen) {
    this._cancelReplay();
    const next = typeof forceOpen === "boolean" ? forceOpen : !this._coverOpen;
    this._setCoverOpen(next, true);
  }

  triggerConfirm() {
    this._cancelReplay();
    if (!this._coverOpen) {
      this._setCoverOpen(true, true);
    }
    this._executeConfirm(true);
  }

  setTimbre(id) {
    this._applyTimbre(String(id), true);
  }

  setSound(on) {
    this._applySound(Boolean(on), true);
  }

  replay() {
    this._cancelReplay();
    this._setCoverOpen(false, false);

    const schedule = (ms, fn) => {
      const tid = setTimeout(() => {
        this._replayTimers.delete(tid);
        fn();
      }, ms);
      this._replayTimers.add(tid);
    };

    // 编排三件控件完整声画联演
    schedule(180, () => this._advanceDial(1, 0.95, false));
    schedule(330, () => this._advanceDial(1, 1.05, false));
    schedule(470, () => this._advanceDial(1, 1.15, false));
    schedule(610, () => this._advanceDial(1, 1.05, false));
    schedule(920, () => this._updateSliderFromRaw(-34, false, true));
    schedule(1180, () => this._updateSliderFromRaw(-16, false, true));
    schedule(1400, () => this._updateSliderFromRaw(-3, false, true)); // 落入中点磁阱
    schedule(1920, () => this._setCoverOpen(true, false));
    schedule(2420, () => this._executeConfirm(false));
  }

  // ---- 辅助工具 ----
  _isReduced() {
    return this.hasAttribute("reduced-motion") || Boolean(this._mqReduced?.matches);
  }

  _setTimer(ms, fn) {
    const tid = setTimeout(() => {
      this._timers.delete(tid);
      fn();
    }, ms);
    this._timers.add(tid);
    return tid;
  }

  _cancelReplay() {
    for (const id of this._replayTimers) clearTimeout(id);
    this._replayTimers.clear();
  }

  _announce(text) {
    if (this._els?.live) {
      this._els.live.textContent = "";
      this._setTimer(16, () => {
        if (this._els?.live) this._els.live.textContent = text;
      });
    }
  }

  // ---- 声音 + 示波器毫秒对齐触发器 ----
  _triggerAcoustic(eventType, intensity = 1, customEventLabel = null) {
    if (this._soundOn) {
      this._synth.play(eventType, this._timbre, intensity);
    }

    const prof = buildEnvelopeProfile(eventType, this._timbre, intensity);
    if (customEventLabel) prof.eventLabel = customEventLabel;
    this._scopeProfile = prof;
    this._scopeIdle = false;

    if (this._els) {
      this._els.scopeSource.textContent = prof.sourceLabel;
      this._els.scopeEvent.textContent = prof.eventLabel;
      this._els.scopeFreq.textContent = formatFreq(prof.freqHz);
      this._els.scopeDur.textContent = `${prof.durMs} ms`;
      this._els.scopeTimbre.textContent = prof.timbreLabel;
    }

    if (this._isReduced()) {
      if (this._scopeRaf) {
        cancelAnimationFrame(this._scopeRaf);
        this._scopeRaf = 0;
      }
      this._drawScope(1);
      return;
    }

    this._scopeStartTs = performance.now();
    if (!this._scopeRaf) {
      const tick = (now) => {
        const elapsed = now - this._scopeStartTs;
        const p = clamp(elapsed / 320, 0, 1);
        this._drawScope(p);
        if (p < 1) {
          this._scopeRaf = requestAnimationFrame(tick);
        } else {
          this._scopeRaf = 0;
        }
      };
      this._scopeRaf = requestAnimationFrame(tick);
    }
  }

  // ---- DOM 构建 ----
  _build() {
    const ticksSvg = Array.from({ length: DIAL_TEETH }, (_, i) => {
      const deg = i * (360 / DIAL_TEETH) - 90;
      const rad = (deg * Math.PI) / 180;
      const major = i % DIAL_MAJOR_STEP === 0;
      const r1 = major ? 54 : 57;
      const r2 = major ? 65 : 64;
      const x1 = (70 + Math.cos(rad) * r1).toFixed(2);
      const y1 = (70 + Math.sin(rad) * r1).toFixed(2);
      const x2 = (70 + Math.cos(rad) * r2).toFixed(2);
      const y2 = (70 + Math.sin(rad) * r2).toFixed(2);
      const sw = major ? 2.1 : 1.35;
      return `<line class="dial-tick" data-tick="${i}" data-major="${major}" data-active="false" data-kick="false" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${sw}" />`;
    }).join("");

    const timbreBtnsHtml = TIMBRE_IDS.map((id) => {
      const t = TIMBRES[id];
      return `<button type="button" class="timbre-btn" role="radio" aria-checked="false" data-timbre="${t.id}">${t.label}</button>`;
    }).join("");

    this.shadowRoot.innerHTML = `
      <style>${CSS}</style>
      <div class="accent-probe" data-el="probe" aria-hidden="true"></div>
      <section class="shell" data-el="shell" aria-label="声画精工微控件实验台">
        <header class="header">
          <div class="brand">
            <span class="brand-mark" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M1.5 8H4L5.6 3.5L8 12.5L10.4 5.5L12 8H14.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
            <div class="brand-text">
              <h2 class="title">声画精工微控件</h2>
              <span class="subtitle">三件声画对齐控件 · 零样本合成</span>
            </div>
          </div>

          <div class="top-actions">
            <div class="timbre-group" role="radiogroup" aria-label="材质音色选择">
              ${timbreBtnsHtml}
            </div>
            <button
              type="button"
              class="sound-btn"
              data-el="soundBtn"
              data-active="false"
              aria-pressed="false"
              aria-label="切换纯 Web Audio 合成声效，默认静音"
            >
              <span class="sound-dot" aria-hidden="true"></span>
              <span data-el="soundText">静音 · 开声</span>
            </button>
          </div>
        </header>

        <div class="scope-bar" aria-label="实时声波包络示波器">
          <div class="scope-canvas-wrap" data-el="scopeWrap" data-dp-clip-ok="1">
            <canvas class="scope-canvas" data-el="scopeCanvas"></canvas>
            <span class="scope-axis-tag">0 — 100 ms</span>
          </div>
          <div class="scope-meta">
            <div class="scope-row">
              <span class="scope-source" data-el="scopeSource">待机就绪</span>
              <span class="scope-event" data-el="scopeEvent">拨动下方控件预览波形</span>
            </div>
            <div class="scope-metrics">
              <span>主频 <strong data-el="scopeFreq">2.9 kHz</strong></span>
              <span>包络 <strong data-el="scopeDur">18 ms</strong></span>
              <span>材质 <strong data-el="scopeTimbre">黄铜</strong></span>
            </div>
          </div>
        </div>

        <div class="bench">
          <!-- 01 棘轮刻度转盘 -->
          <article class="module" aria-label="棘轮刻度转盘">
            <div class="mod-head">
              <span class="mod-title"><span class="mod-index">01</span>棘轮转盘</span>
              <span class="mod-readout" data-el="dialReadout" data-highlight="false">06 / 24</span>
            </div>
            <div class="mod-stage">
              <div
                class="dial-wrap"
                data-el="dialWrap"
                data-dragging="false"
                tabindex="0"
                role="slider"
                aria-label="棘轮刻度转盘，拖拽、滚轮或方向键跨齿调节"
                aria-valuemin="0"
                aria-valuemax="23"
                aria-valuenow="6"
                aria-valuetext="第 06 齿，90 度"
              >
                <svg class="dial-svg" viewBox="0 0 140 140" aria-hidden="true">
                  <g data-el="dialTicks">${ticksSvg}</g>
                  <g class="dial-rotor" data-el="dialRotor" transform="rotate(90 70 70)">
                    <circle class="dial-cap" cx="70" cy="70" r="44" />
                    <circle class="dial-cap-inner" cx="70" cy="70" r="40.5" />
                    <circle class="dial-ring" cx="70" cy="70" r="36" />
                    <rect class="dial-pointer-tip" x="68.2" y="29" width="3.6" height="12" rx="1.8" />
                  </g>
                </svg>
                <div class="dial-center-readout" aria-hidden="true">
                  <span class="dial-deg" data-el="dialDeg">90°</span>
                  <span class="dial-unit" data-el="dialStepLabel">主刻度</span>
                </div>
              </div>
            </div>
            <div class="mod-foot">
              <span class="mod-note">每齿清脆微响</span>
              <div class="mini-btns">
                <button type="button" class="mini-btn" data-el="dialDec" aria-label="逆时针拨动一齿">−1</button>
                <button type="button" class="mini-btn" data-el="dialInc" aria-label="顺时针拨动一齿">+1</button>
              </div>
            </div>
          </article>

          <!-- 02 磁吸区间滑块 -->
          <article class="module" aria-label="磁吸区间滑块">
            <div class="mod-head">
              <span class="mod-title"><span class="mod-index">02</span>磁吸滑块</span>
              <span class="mod-readout" data-el="sliderReadout" data-highlight="true">0</span>
            </div>
            <div class="mod-stage">
              <div class="slider-shell">
                <div class="magnet-status-row">
                  <span class="magnet-badge" data-el="magnetBadge" data-locked="true">
                    <span class="magnet-dot" aria-hidden="true"></span>
                    <span data-el="magnetText">中点磁阱已落锁</span>
                  </span>
                </div>
                <div
                  class="slider-track-area"
                  data-el="sliderTrack"
                  tabindex="0"
                  role="slider"
                  aria-label="磁吸区间滑块，靠近 0 点自动磁吸落锁"
                  aria-valuemin="-50"
                  aria-valuemax="50"
                  aria-valuenow="0"
                  aria-valuetext="0，已吸附中点磁阱"
                >
                  <div class="slider-well" data-el="sliderWell" data-locked="true" aria-hidden="true"></div>
                  <div class="slider-pulse" data-el="sliderPulse" data-ring="false" aria-hidden="true"></div>
                  <div class="slider-rail" aria-hidden="true">
                    <div class="slider-center-notch"></div>
                    <div class="slider-fill" data-el="sliderFill" style="left: 50%; width: 0%;"></div>
                    <div class="slider-thumb" data-el="sliderThumb" data-locked="true" style="left: 50%;"></div>
                  </div>
                </div>
                <div class="slider-scale" aria-hidden="true">
                  <span>-50</span>
                  <span>-25</span>
                  <span>0</span>
                  <span>+25</span>
                  <span>+50</span>
                </div>
              </div>
            </div>
            <div class="mod-foot">
              <span class="mod-note">中点磁阱 ±6</span>
              <div class="mini-btns">
                <button type="button" class="mini-btn" data-el="sliderPull" aria-label="拉偏到 -32">拉偏</button>
                <button type="button" class="mini-btn" data-el="sliderZero" aria-label="磁吸归零">归零</button>
              </div>
            </div>
          </article>

          <!-- 03 机械翻盖确认键 -->
          <article class="module" aria-label="机械翻盖确认键">
            <div class="mod-head">
              <span class="mod-title"><span class="mod-index">03</span>翻盖确认</span>
              <span class="mod-readout" data-el="confirmReadout" data-highlight="false">已锁闭</span>
            </div>
            <div class="mod-stage">
              <div class="flip-stage" data-dp-clip-ok="1">
                <div class="switch-housing">
                  <div class="hinge-barrel" aria-hidden="true"></div>
                  <button
                    type="button"
                    class="confirm-btn"
                    data-el="confirmBtn"
                    data-armed="false"
                    data-pressed="false"
                    tabindex="-1"
                    aria-disabled="true"
                    aria-label="机械确认按键，需先掀开保护盖"
                  >
                    <span data-el="confirmTitle">确认执行</span>
                    <span class="confirm-sub" data-el="confirmSub">待掀盖解锁</span>
                  </button>
                  <button
                    type="button"
                    class="flip-cover"
                    data-el="flipCover"
                    data-open="false"
                    aria-expanded="false"
                    aria-label="机械保护盖，点击或按空格掀开"
                  >
                    <span class="cover-label" data-el="coverLabel">① 掀开保护盖</span>
                    <span class="cover-lip" aria-hidden="true"></span>
                  </button>
                </div>

                <div class="stage-steps" aria-hidden="true">
                  <span class="step-pill" data-el="step1" data-current="true">① 掀盖</span>
                  <span>→</span>
                  <span class="step-pill" data-el="step2" data-current="false">② 按下</span>
                </div>
              </div>
            </div>
            <div class="mod-foot">
              <span class="mod-note" data-el="confirmCountText">已触发 0 次</span>
              <div class="mini-btns">
                <button type="button" class="mini-btn" data-el="coverToggleBtn" aria-label="切换保护盖开合">掀盖</button>
              </div>
            </div>
          </article>
        </div>

        <div class="sr-only" aria-live="polite" data-el="live"></div>
      </section>
    `;

    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._els = {
      probe: q('[data-el="probe"]'),
      shell: q('[data-el="shell"]'),
      soundBtn: q('[data-el="soundBtn"]'),
      soundText: q('[data-el="soundText"]'),
      timbreBtns: [...this.shadowRoot.querySelectorAll("[data-timbre]")],
      scopeWrap: q('[data-el="scopeWrap"]'),
      scopeCanvas: q('[data-el="scopeCanvas"]'),
      scopeSource: q('[data-el="scopeSource"]'),
      scopeEvent: q('[data-el="scopeEvent"]'),
      scopeFreq: q('[data-el="scopeFreq"]'),
      scopeDur: q('[data-el="scopeDur"]'),
      scopeTimbre: q('[data-el="scopeTimbre"]'),
      dialWrap: q('[data-el="dialWrap"]'),
      dialRotor: q('[data-el="dialRotor"]'),
      dialTicks: [...this.shadowRoot.querySelectorAll("[data-tick]")],
      dialReadout: q('[data-el="dialReadout"]'),
      dialDeg: q('[data-el="dialDeg"]'),
      dialStepLabel: q('[data-el="dialStepLabel"]'),
      dialDec: q('[data-el="dialDec"]'),
      dialInc: q('[data-el="dialInc"]'),
      sliderReadout: q('[data-el="sliderReadout"]'),
      magnetBadge: q('[data-el="magnetBadge"]'),
      magnetText: q('[data-el="magnetText"]'),
      sliderTrack: q('[data-el="sliderTrack"]'),
      sliderWell: q('[data-el="sliderWell"]'),
      sliderPulse: q('[data-el="sliderPulse"]'),
      sliderFill: q('[data-el="sliderFill"]'),
      sliderThumb: q('[data-el="sliderThumb"]'),
      sliderPull: q('[data-el="sliderPull"]'),
      sliderZero: q('[data-el="sliderZero"]'),
      confirmReadout: q('[data-el="confirmReadout"]'),
      confirmBtn: q('[data-el="confirmBtn"]'),
      confirmTitle: q('[data-el="confirmTitle"]'),
      confirmSub: q('[data-el="confirmSub"]'),
      flipCover: q('[data-el="flipCover"]'),
      coverLabel: q('[data-el="coverLabel"]'),
      step1: q('[data-el="step1"]'),
      step2: q('[data-el="step2"]'),
      confirmCountText: q('[data-el="confirmCountText"]'),
      coverToggleBtn: q('[data-el="coverToggleBtn"]'),
      live: q('[data-el="live"]'),
    };
  }

  _bindEvents(signal) {
    const {
      soundBtn,
      timbreBtns,
      dialWrap,
      dialDec,
      dialInc,
      sliderTrack,
      sliderPull,
      sliderZero,
      flipCover,
      confirmBtn,
      coverToggleBtn,
    } = this._els;

    // 音频上下文恢复（满足浏览器自动播放策略）
    const resumeIfNeeded = () => {
      if (this._soundOn && this._synth.ctx && this._synth.ctx.state === "suspended") {
        this._synth.ctx.resume().catch(() => {});
      }
    };
    this.shadowRoot.addEventListener("pointerdown", resumeIfNeeded, { signal, capture: true });
    this.shadowRoot.addEventListener("keydown", resumeIfNeeded, { signal, capture: true });

    // 声效总开关
    soundBtn.addEventListener("click", () => {
      this._cancelReplay();
      const next = !this._soundOn;
      this._applySound(next, true);
      if (next) {
        this._triggerAcoustic("ratchet-major", 1.0, "纯合成声效已开启");
      }
    }, { signal });

    // 材质音色切换
    for (const btn of timbreBtns) {
      btn.addEventListener("click", () => {
        this._cancelReplay();
        this._applyTimbre(btn.dataset.timbre, true);
        this._triggerAcoustic("ratchet-major", 1.0, `切换${getTimbre(this._timbre).fullLabel}`);
      }, { signal });

      btn.addEventListener("keydown", (e) => {
        const idx = TIMBRE_IDS.indexOf(this._timbre);
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          const nextId = TIMBRE_IDS[(idx + 1) % TIMBRE_IDS.length];
          this._applyTimbre(nextId, true);
          this._els.timbreBtns[(idx + 1) % TIMBRE_IDS.length]?.focus();
          this._triggerAcoustic("ratchet-major", 1.0, `切换${getTimbre(nextId).fullLabel}`);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          const prevId = TIMBRE_IDS[(idx - 1 + TIMBRE_IDS.length) % TIMBRE_IDS.length];
          this._applyTimbre(prevId, true);
          this._els.timbreBtns[(idx - 1 + TIMBRE_IDS.length) % TIMBRE_IDS.length]?.focus();
          this._triggerAcoustic("ratchet-major", 1.0, `切换${getTimbre(prevId).fullLabel}`);
        }
      }, { signal });
    }

    // ---- 01 棘轮刻度转盘交互 ----
    const getDialAngle = (clientX, clientY) => {
      const rect = dialWrap.getBoundingClientRect();
      return Math.atan2(clientY - (rect.top + rect.height * 0.5), clientX - (rect.left + rect.width * 0.5));
    };

    dialWrap.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      this._cancelReplay();
      dialWrap.focus();
      this._dialDragging = true;
      this._dialPtrId = e.pointerId;
      this._dialLastAngle = getDialAngle(e.clientX, e.clientY);
      this._dialAccumAngle = 0;
      this._dialLastTs = performance.now();
      dialWrap.setAttribute("data-dragging", "true");
      try { dialWrap.setPointerCapture(e.pointerId); } catch {}
    }, { signal });

    dialWrap.addEventListener("pointermove", (e) => {
      if (!this._dialDragging || e.pointerId !== this._dialPtrId) return;
      const now = performance.now();
      const angle = getDialAngle(e.clientX, e.clientY);
      const dAngle = wrapDeltaAngle(angle - this._dialLastAngle);
      this._dialLastAngle = angle;

      const dt = Math.max(0.008, (now - (this._dialLastTs || now)) / 1000);
      this._dialLastTs = now;

      this._dialAccumAngle += dAngle;
      const toothRad = (Math.PI * 2) / DIAL_TEETH;
      while (Math.abs(this._dialAccumAngle) >= toothRad) {
        const dir = this._dialAccumAngle > 0 ? 1 : -1;
        this._dialAccumAngle -= dir * toothRad;
        const speedIntensity = clamp(0.85 + Math.abs(dAngle / dt) * 0.045, 0.82, 1.32);
        this._advanceDial(dir, speedIntensity, true);
      }
    }, { signal });

    const endDialDrag = (e) => {
      if (!this._dialDragging || (e.pointerId !== undefined && e.pointerId !== this._dialPtrId)) return;
      this._dialDragging = false;
      this._dialPtrId = null;
      this._dialAccumAngle = 0;
      dialWrap.setAttribute("data-dragging", "false");
    };
    dialWrap.addEventListener("pointerup", endDialDrag, { signal });
    dialWrap.addEventListener("pointercancel", endDialDrag, { signal });

    dialWrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      this._cancelReplay();
      const dir = (e.deltaY || e.deltaX) > 0 ? 1 : -1;
      this._advanceDial(dir, 1.0, true);
    }, { signal, passive: false });

    dialWrap.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        this._cancelReplay();
        this._advanceDial(1, 1.0, true);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        this._cancelReplay();
        this._advanceDial(-1, 1.0, true);
      } else if (e.key === "PageUp") {
        e.preventDefault();
        this._cancelReplay();
        this._advanceDial(DIAL_MAJOR_STEP, 1.12, true);
      } else if (e.key === "PageDown") {
        e.preventDefault();
        this._cancelReplay();
        this._advanceDial(-DIAL_MAJOR_STEP, 1.12, true);
      } else if (e.key === "Home") {
        e.preventDefault();
        this._cancelReplay();
        const delta = -this._dialValue;
        if (delta !== 0) this._advanceDial(delta, 1.05, true);
      }
    }, { signal });

    dialDec.addEventListener("click", () => this.stepDial(-1), { signal });
    dialInc.addEventListener("click", () => this.stepDial(1), { signal });

    // ---- 02 磁吸区间滑块交互 ----
    const clientXToRaw = (clientX) => {
      const rect = sliderTrack.getBoundingClientRect();
      const pad = 12;
      const usable = Math.max(1, rect.width - pad * 2);
      const t = clamp((clientX - rect.left - pad) / usable, 0, 1);
      return SLIDER_MIN + t * (SLIDER_MAX - SLIDER_MIN);
    };

    sliderTrack.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      this._cancelReplay();
      sliderTrack.focus();
      this._sliderDragging = true;
      this._sliderPtrId = e.pointerId;
      try { sliderTrack.setPointerCapture(e.pointerId); } catch {}
      this._updateSliderFromRaw(clientXToRaw(e.clientX), true, false);
    }, { signal });

    sliderTrack.addEventListener("pointermove", (e) => {
      if (!this._sliderDragging || e.pointerId !== this._sliderPtrId) return;
      this._updateSliderFromRaw(clientXToRaw(e.clientX), true, false);
    }, { signal });

    const endSliderDrag = (e) => {
      if (!this._sliderDragging || (e.pointerId !== undefined && e.pointerId !== this._sliderPtrId)) return;
      this._sliderDragging = false;
      this._sliderPtrId = null;
    };
    sliderTrack.addEventListener("pointerup", endSliderDrag, { signal });
    sliderTrack.addEventListener("pointercancel", endSliderDrag, { signal });

    sliderTrack.addEventListener("dblclick", () => {
      this._cancelReplay();
      this._updateSliderFromRaw(0, true, true);
    }, { signal });

    sliderTrack.addEventListener("keydown", (e) => {
      let next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") next = this._sliderValue + (this._sliderLocked ? MAGNET_RELEASE : 2);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = this._sliderValue - (this._sliderLocked ? MAGNET_RELEASE : 2);
      else if (e.key === "PageUp") next = this._sliderValue + 10;
      else if (e.key === "PageDown") next = this._sliderValue - 10;
      else if (e.key === "Home") next = SLIDER_MIN;
      else if (e.key === "End") next = SLIDER_MAX;
      else if (e.key === "0") next = 0;

      if (next !== null) {
        e.preventDefault();
        this._cancelReplay();
        this._updateSliderFromRaw(next, true, true);
      }
    }, { signal });

    sliderPull.addEventListener("click", () => {
      this._cancelReplay();
      const target = this._sliderValue < 0 ? 32 : -32;
      this._updateSliderFromRaw(target, true, true);
    }, { signal });

    sliderZero.addEventListener("click", () => {
      this._cancelReplay();
      this._updateSliderFromRaw(0, true, true);
    }, { signal });

    // ---- 03 机械翻盖确认键交互 ----
    flipCover.addEventListener("click", () => {
      this._cancelReplay();
      const next = !this._coverOpen;
      this._setCoverOpen(next, true);
      if (next) {
        this._els.confirmBtn.focus();
      }
    }, { signal });

    coverToggleBtn.addEventListener("click", () => {
      this._cancelReplay();
      const next = !this._coverOpen;
      this._setCoverOpen(next, true);
    }, { signal });

    confirmBtn.addEventListener("click", () => {
      if (!this._coverOpen) return;
      this._cancelReplay();
      this._executeConfirm(true);
    }, { signal });

    this.shadowRoot.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this._coverOpen) {
        e.preventDefault();
        this._cancelReplay();
        this._setCoverOpen(false, true);
        flipCover.focus();
      }
    }, { signal });
  }

  // ---- 状态迁移：音色与声效 ----
  _applyTimbre(id, emit) {
    const t = getTimbre(id);
    if (this._timbre === t.id && !emit) return;
    this._timbre = t.id;
    this._syncTimbreUi();
    if (emit) {
      this._announce(`音色已切换为${t.fullLabel}`);
      this.dispatchEvent(new CustomEvent("dp-timbre", { bubbles: true, composed: true, detail: { timbre: t.id } }));
    }
  }

  _applySound(on, emit) {
    this._soundOn = Boolean(on);
    if (this._soundOn) {
      this._synth.ensureContext();
    } else {
      this._synth.dispose();
    }
    this._syncSoundUi();
    if (emit) {
      this._announce(this._soundOn ? "合成声效已开启" : "合成声效已静音");
      this.dispatchEvent(new CustomEvent("dp-sound", { bubbles: true, composed: true, detail: { sound: this._soundOn } }));
    }
  }

  // ---- 状态迁移：01 棘轮转盘 ----
  _advanceDial(deltaSteps, intensity, emit) {
    if (!deltaSteps) return;
    const prev = this._dialValue;
    this._dialValue = mod(prev + deltaSteps, DIAL_TEETH);
    const major = this._dialValue % DIAL_MAJOR_STEP === 0;
    const stepDeg = 360 / DIAL_TEETH;

    // 累进目标角，保证顺逆跨越 0 点连续转动并附加微小机械回弹脉冲
    this._dialTargetDeg += deltaSteps * stepDeg;
    const recoilImpulse = (deltaSteps > 0 ? 1 : -1) * (major ? 4.2 : 2.6);
    this._dialVelDeg += recoilImpulse * 18;

    this._syncDialUi();
    this._kickDialTick(this._dialValue);

    const deg = this._dialValue * (360 / DIAL_TEETH);
    const numStr = String(this._dialValue).padStart(2, "0");
    this._triggerAcoustic(
      major ? "ratchet-major" : "ratchet-minor",
      intensity,
      major ? `主刻度 #${numStr} (${deg}°)` : `棘轮齿 #${numStr} (${deg}°)`
    );

    if (this._isReduced()) {
      this._dialDisplayDeg = this._dialTargetDeg;
      this._dialVelDeg = 0;
      this._els.dialRotor.setAttribute("transform", `rotate(${this._dialDisplayDeg.toFixed(2)} 70 70)`);
    } else {
      this._startDialSpring();
    }

    if (emit) {
      this._announce(`棘轮转盘第 ${numStr} 齿，${deg} 度${major ? "，主刻度" : ""}`);
      this.dispatchEvent(new CustomEvent("dp-dial", {
        bubbles: true,
        composed: true,
        detail: { value: this._dialValue, step: deltaSteps, major, degrees: deg },
      }));
    }
  }

  _kickDialTick(idx) {
    const tickEl = this._els?.dialTicks[idx];
    if (!tickEl || this._isReduced()) return;
    tickEl.setAttribute("data-kick", "true");
    this._setTimer(160, () => {
      tickEl.setAttribute("data-kick", "false");
    });
  }

  _startDialSpring() {
    if (this._dialRaf) return;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - last) / 1000));
      last = now;
      const err = this._dialTargetDeg - this._dialDisplayDeg;
      // 高刚度轻过冲棘轮弹簧
      const acc = err * 420 - this._dialVelDeg * 28;
      this._dialVelDeg += acc * dt;
      this._dialDisplayDeg += this._dialVelDeg * dt;

      if (this._els?.dialRotor) {
        this._els.dialRotor.setAttribute("transform", `rotate(${this._dialDisplayDeg.toFixed(2)} 70 70)`);
      }

      if (Math.abs(err) < 0.08 && Math.abs(this._dialVelDeg) < 0.5) {
        this._dialDisplayDeg = this._dialTargetDeg;
        this._dialVelDeg = 0;
        if (this._els?.dialRotor) {
          this._els.dialRotor.setAttribute("transform", `rotate(${this._dialDisplayDeg.toFixed(2)} 70 70)`);
        }
        this._dialRaf = 0;
      } else {
        this._dialRaf = requestAnimationFrame(step);
      }
    };
    this._dialRaf = requestAnimationFrame(step);
  }

  // ---- 状态迁移：02 磁吸区间滑块 ----
  _updateSliderFromRaw(rawVal, emit, animateVisual) {
    const raw = clamp(rawVal, SLIDER_MIN, SLIDER_MAX);
    const prevLocked = this._sliderLocked;
    const prevVal = this._sliderValue;

    let nextLocked = prevLocked;
    let nextVal = Math.round(raw);

    if (!prevLocked && Math.abs(raw) <= MAGNET_CAPTURE) {
      nextLocked = true;
      nextVal = 0;
    } else if (prevLocked) {
      if (Math.abs(raw) >= MAGNET_RELEASE) {
        nextLocked = false;
        nextVal = Math.round(raw);
      } else {
        nextLocked = true;
        nextVal = 0;
      }
    }

    const lockedJustNow = !prevLocked && nextLocked;
    const releasedJustNow = prevLocked && !nextLocked;
    const changed = nextVal !== prevVal || nextLocked !== prevLocked;

    this._sliderLocked = nextLocked;
    this._sliderValue = nextVal;

    // 当处于磁阱内拖动尚未挣脱时，给出轻微拉扯阻尼位移（±2.2 内微拉扯感）
    const visualTarget = nextLocked && this._sliderDragging ? raw * 0.22 : nextVal;

    if (!animateVisual && !lockedJustNow) {
      this._sliderVisual = visualTarget;
      this._syncSliderUi();
    } else if (this._isReduced()) {
      this._sliderVisual = visualTarget;
      this._syncSliderUi();
    } else {
      this._animateSliderTo(visualTarget);
    }

    if (lockedJustNow) {
      this._triggerMagnetRing();
      this._triggerAcoustic("magnet-lock", 1.0, "中点磁阱落锁 (0)");
      if (emit) this._announce("滑块已吸附至中点 0 磁阱落锁");
    } else if (releasedJustNow) {
      this._triggerAcoustic("magnet-release", 0.95, `挣脱磁阱 (${nextVal > 0 ? `+${nextVal}` : nextVal})`);
      if (emit) this._announce(`滑块离开磁阱，当前 ${nextVal}`);
    } else if (changed && Math.abs(nextVal - prevVal) >= 12) {
      // 大幅度跳变（如点击拉偏）给一声轻柔微响反馈
      this._triggerAcoustic("ratchet-minor", 0.76, `区间位移 (${nextVal > 0 ? `+${nextVal}` : nextVal})`);
    } else if (changed) {
      this._syncSliderUi();
    }

    if (changed && emit) {
      this.dispatchEvent(new CustomEvent("dp-slider", {
        bubbles: true,
        composed: true,
        detail: { value: this._sliderValue, locked: this._sliderLocked },
      }));
    }
  }

  _animateSliderTo(target) {
    if (this._sliderRaf) {
      cancelAnimationFrame(this._sliderRaf);
      this._sliderRaf = 0;
    }
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - last) / 1000));
      last = now;
      const diff = target - this._sliderVisual;
      this._sliderVisual += diff * (1 - Math.exp(-24 * dt));
      this._syncSliderUi();
      if (Math.abs(diff) < 0.08) {
        this._sliderVisual = target;
        this._syncSliderUi();
        this._sliderRaf = 0;
      } else {
        this._sliderRaf = requestAnimationFrame(tick);
      }
    };
    this._sliderRaf = requestAnimationFrame(tick);
  }

  _triggerMagnetRing() {
    const pulse = this._els?.sliderPulse;
    if (!pulse || this._isReduced()) return;
    pulse.setAttribute("data-ring", "false");
    void pulse.offsetWidth;
    pulse.setAttribute("data-ring", "true");
    this._setTimer(380, () => {
      pulse.setAttribute("data-ring", "false");
    });
  }

  // ---- 状态迁移：03 机械翻盖确认键 ----
  _setCoverOpen(open, emit) {
    const next = Boolean(open);
    if (this._autoCloseTimer) {
      clearTimeout(this._autoCloseTimer);
      this._timers.delete(this._autoCloseTimer);
      this._autoCloseTimer = null;
    }
    if (this._coverOpen === next) {
      this._syncCoverUi();
      return;
    }
    this._coverOpen = next;
    this._syncCoverUi();

    if (next) {
      this._triggerAcoustic("cover-open", 1.0, "掀开保护盖 · 已武装");
      if (emit) this._announce("保护盖已掀开，确认键已解锁，可按空格确认或按 Esc 合盖");
    } else {
      this._triggerAcoustic("cover-close", 0.95, "保护盖合拢复位");
      if (emit) this._announce("保护盖已合拢锁闭");
    }

    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-cover", {
        bubbles: true,
        composed: true,
        detail: { open: this._coverOpen },
      }));
    }
  }

  _executeConfirm(emit) {
    this._confirmCount += 1;
    const { confirmBtn, confirmReadout, confirmTitle, confirmSub, confirmCountText } = this._els;

    confirmBtn.setAttribute("data-pressed", "true");
    confirmReadout.textContent = `已确认 #${this._confirmCount}`;
    confirmReadout.setAttribute("data-highlight", "true");
    confirmTitle.textContent = "已触发 ✓";
    confirmSub.textContent = `回执 #${this._confirmCount}`;
    confirmCountText.textContent = `已触发 ${this._confirmCount} 次`;

    this._triggerAcoustic("confirm-press", 1.05, `机械确认触发 #${this._confirmCount}`);

    this._setTimer(160, () => {
      if (this._els?.confirmBtn) {
        this._els.confirmBtn.setAttribute("data-pressed", "false");
      }
    });

    if (this._autoCloseTimer) {
      clearTimeout(this._autoCloseTimer);
      this._timers.delete(this._autoCloseTimer);
    }
    this._autoCloseTimer = this._setTimer(1150, () => {
      this._autoCloseTimer = null;
      if (this._coverOpen) {
        this._setCoverOpen(false, false);
      }
    });

    if (emit) {
      this._announce(`已触发机械确认，累计 ${this._confirmCount} 次，保护盖即将自动合拢`);
      this.dispatchEvent(new CustomEvent("dp-confirm", {
        bubbles: true,
        composed: true,
        detail: { count: this._confirmCount },
      }));
    }
  }

  // ---- UI 同步 ----
  _syncAllUi() {
    this._syncTimbreUi();
    this._syncSoundUi();
    this._syncDialUi();
    this._syncSliderUi();
    this._syncCoverUi();
  }

  _syncTimbreUi() {
    if (!this._els) return;
    for (const btn of this._els.timbreBtns) {
      btn.setAttribute("aria-checked", String(btn.dataset.timbre === this._timbre));
    }
    this._els.scopeTimbre.textContent = getTimbre(this._timbre).label;
  }

  _syncSoundUi() {
    if (!this._els) return;
    this._els.soundBtn.setAttribute("data-active", String(this._soundOn));
    this._els.soundBtn.setAttribute("aria-pressed", String(this._soundOn));
    this._els.soundText.textContent = this._soundOn ? "声效已启" : "静音 · 开声";
  }

  _syncDialUi() {
    if (!this._els) return;
    const numStr = String(this._dialValue).padStart(2, "0");
    const deg = this._dialValue * (360 / DIAL_TEETH);
    const major = this._dialValue % DIAL_MAJOR_STEP === 0;

    this._els.dialReadout.textContent = `${numStr} / ${DIAL_TEETH}`;
    this._els.dialReadout.setAttribute("data-highlight", String(major));
    this._els.dialDeg.textContent = `${deg}°`;
    this._els.dialStepLabel.textContent = major ? "主刻度" : `齿 #${numStr}`;
    this._els.dialWrap.setAttribute("aria-valuenow", String(this._dialValue));
    this._els.dialWrap.setAttribute("aria-valuetext", `第 ${numStr} 齿，${deg} 度${major ? "，主刻度" : ""}`);
    this._els.dialRotor.setAttribute("transform", `rotate(${this._dialDisplayDeg.toFixed(2)} 70 70)`);

    for (let i = 0; i < this._els.dialTicks.length; i++) {
      this._els.dialTicks[i].setAttribute("data-active", String(i === this._dialValue));
    }
  }

  _syncSliderUi() {
    if (!this._els) return;
    const pct = ((this._sliderVisual - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100;
    const leftPct = Math.min(50, pct);
    const widthPct = Math.abs(pct - 50);

    this._els.sliderThumb.style.left = `${pct.toFixed(2)}%`;
    this._els.sliderThumb.setAttribute("data-locked", String(this._sliderLocked));
    this._els.sliderFill.style.left = `${leftPct.toFixed(2)}%`;
    this._els.sliderFill.style.width = `${widthPct.toFixed(2)}%`;
    this._els.sliderWell.setAttribute("data-locked", String(this._sliderLocked));
    this._els.magnetBadge.setAttribute("data-locked", String(this._sliderLocked));

    const valStr = this._sliderValue > 0 ? `+${this._sliderValue}` : String(this._sliderValue);
    this._els.sliderReadout.textContent = valStr;
    this._els.sliderReadout.setAttribute("data-highlight", String(this._sliderLocked));
    this._els.magnetText.textContent = this._sliderLocked
      ? "中点磁阱已落锁"
      : Math.abs(this._sliderValue) <= 14
        ? "逼近磁阱边界"
        : `自由滑行 ${valStr}`;

    this._els.sliderTrack.setAttribute("aria-valuenow", String(this._sliderValue));
    this._els.sliderTrack.setAttribute(
      "aria-valuetext",
      this._sliderLocked ? "0，已吸附中点磁阱" : `${valStr}，自由区间`
    );
  }

  _syncCoverUi() {
    if (!this._els) return;
    const open = this._coverOpen;
    const {
      flipCover,
      coverLabel,
      confirmBtn,
      confirmTitle,
      confirmSub,
      confirmReadout,
      step1,
      step2,
      coverToggleBtn,
    } = this._els;

    flipCover.setAttribute("data-open", String(open));
    flipCover.setAttribute("aria-expanded", String(open));
    coverLabel.textContent = open ? "合拢保护盖" : "① 掀开保护盖";

    confirmBtn.setAttribute("data-armed", String(open));
    confirmBtn.setAttribute("aria-disabled", String(!open));
    confirmBtn.tabIndex = open ? 0 : -1;
    if (open) {
      confirmBtn.removeAttribute("inert");
      confirmTitle.textContent = "② 按下确认";
      confirmSub.textContent = "机械触底发声";
      confirmReadout.textContent = "待确认";
      confirmReadout.setAttribute("data-highlight", "true");
    } else {
      confirmBtn.setAttribute("inert", "");
      confirmTitle.textContent = "确认执行";
      confirmSub.textContent = "待掀盖解锁";
      confirmReadout.textContent = "已锁闭";
      confirmReadout.setAttribute("data-highlight", "false");
    }

    step1.setAttribute("data-current", String(!open));
    step2.setAttribute("data-current", String(open));
    coverToggleBtn.textContent = open ? "合盖" : "掀盖";
  }

  // ---- 高清 Canvas 实时声波包络示波器 ----
  _resizeScopeCanvas() {
    if (!this._els?.scopeCanvas || !this._els?.scopeWrap) return;
    const rect = this._els.scopeWrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(120, Math.round(rect.width));
    const h = Math.max(44, Math.round(rect.height));
    const canvas = this._els.scopeCanvas;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
  }

  _drawScope(progress) {
    const canvas = this._els?.scopeCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const midY = h * 0.5;
    const ampY = h * 0.40;

    // 实时读取宿主的 --dp-accent / --dp-line 计算色，确保陌生主题注入同步换色
    const probeCs = getComputedStyle(this._els.probe);
    const accent = probeCs.backgroundColor || "rgb(37, 99, 235)";
    const lineColor = probeCs.borderTopColor || "rgba(24, 24, 27, 0.14)";

    ctx.clearRect(0, 0, w, h);

    // 1. 毫秒级刻度标线与中轴线
    ctx.save();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = Math.max(1, w / 360);
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    ctx.setLineDash([2, 3]);
    for (let k = 1; k <= 3; k++) {
      const gx = (w * k) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, 4);
      ctx.lineTo(gx, h - 4);
      ctx.stroke();
    }
    ctx.restore();

    const prof = this._scopeProfile;
    if (!prof) return;
    const { wave, env } = prof;
    const n = wave.length;
    const drawCount = Math.max(2, Math.round(n * clamp(progress, 0.04, 1)));
    const idleAlpha = this._scopeIdle ? 0.36 : 1.0;

    // 2. 包络半透明填充轮廓
    ctx.save();
    ctx.globalAlpha = 0.16 * idleAlpha;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    for (let i = 0; i < drawCount; i++) {
      const x = (i / (n - 1)) * w;
      ctx.lineTo(x, midY - env[i] * ampY);
    }
    for (let i = drawCount - 1; i >= 0; i--) {
      const x = (i / (n - 1)) * w;
      ctx.lineTo(x, midY + env[i] * ampY);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3. 上下包络细边界线
    ctx.save();
    ctx.globalAlpha = 0.42 * idleAlpha;
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1, h / 54);
    ctx.beginPath();
    for (let i = 0; i < drawCount; i++) {
      const x = (i / (n - 1)) * w;
      const y = midY - env[i] * ampY;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // 4. 核心瞬态波形主线
    ctx.save();
    ctx.globalAlpha = 0.95 * idleAlpha;
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.5, h / 34);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < drawCount; i++) {
      const x = (i / (n - 1)) * w;
      const y = midY - wave[i] * ampY;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 5. 播放扫描光点（进行中显示，结束自动消隐）
    if (progress < 1 && !this._scopeIdle) {
      const headIdx = drawCount - 1;
      const hx = (headIdx / (n - 1)) * w;
      const hy = midY - wave[headIdx] * ampY;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(hx, hy, Math.max(2.5, h / 22), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

if (!customElements.get("dp-micro-sound-controls")) {
  customElements.define("dp-micro-sound-controls", DpMicroSoundControls);
}
