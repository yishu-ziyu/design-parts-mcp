/**
 * <dp-agent-loaders> · AI Agent 单曲线多态加载指示器
 * 机制灵感源自 Vibe Design Tips 031（@Kubai087，https://vibedesign.tips/031-agent-loaders/）；
 * 曲线算法、状态变形、画布渲染、交互界面与示例文案均为本库原创自写，零外部依赖。
 *
 * 属性：
 *   state   — thinking | searching | tooling | writing | waiting | done | error（兼容 working -> tooling）
 *   family  — rose | lemniscate | spirograph | superellipse | ripple | moon | three-bodies | precession | lorenz | circle
 *   layout  — single | compare
 *   pace    — 节奏倍率 0.4 ~ 2.0（默认 1）
 *   controls — 默认显示；设 "none" 可仅保留紧凑单态指示
 *   theme   — light | dark
 *   reduced-motion — 布尔属性，开启减弱动效
 *
 * 事件：dp-state-change、dp-family-change、dp-layout-change
 * 方法：setState(s)、setFamily(f)、replay()、runDemo()、stopDemo()
 */

const N_PTS = 240;
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

const STATE_ORDER = ["thinking", "searching", "tooling", "writing", "waiting", "done", "error"];

const STATES = {
  thinking: {
    label: "思考",
    short: "思考中",
    copy: "正在拆解目标并规划步骤",
    note: "冷静基础形态 · 匀速巡航",
    speed: 60,
    spin: 0,
    trail: 0.28,
    guide: 1.0,
    clockRate: 1.0,
    tier: 0,
    shimmer: true,
    mark: null,
  },
  searching: {
    label: "检索",
    short: "检索中",
    copy: "正在检索索引与关联片段",
    note: "扩展扫描形态 · 轻幅旋进",
    speed: 82,
    spin: 0.42,
    trail: 0.24,
    guide: 1.0,
    clockRate: 1.35,
    tier: 1,
    shimmer: true,
    mark: null,
  },
  tooling: {
    label: "工具调用",
    short: "调用工具",
    copy: "正在并行运行 2 项工具",
    note: "高密忙碌形态 · 提速自转",
    speed: 96,
    spin: 0.9,
    trail: 0.22,
    guide: 1.0,
    clockRate: 1.8,
    tier: 2,
    shimmer: true,
    mark: null,
  },
  writing: {
    label: "写入",
    short: "写入中",
    copy: "正在写入修订结果并校验",
    note: "顺滑长尾形态 · 稳定输出",
    speed: 72,
    spin: 0.22,
    trail: 0.34,
    guide: 0.92,
    clockRate: 1.15,
    tier: 3,
    shimmer: true,
    mark: null,
  },
  waiting: {
    label: "等待",
    short: "待确认",
    copy: "等待你的确认后继续执行",
    note: "极简低频形态 · 导轨淡化",
    speed: 26,
    spin: 0,
    trail: 0.42,
    guide: 0.6,
    clockRate: 0.45,
    tier: 4,
    shimmer: false,
    mark: null,
  },
  done: {
    label: "完成",
    short: "已完成",
    copy: "当前步骤已顺利完成",
    note: "轨迹淡出 · 逐笔绘出对勾",
    speed: 0,
    spin: 0,
    trail: 0.28,
    guide: 0,
    clockRate: 0,
    tier: 0,
    shimmer: false,
    mark: "tick",
  },
  error: {
    label: "异常",
    short: "调用异常",
    copy: "请求超时，准备重试",
    note: "绘出叉号 · 阻尼横向轻抖",
    speed: 0,
    spin: 0,
    trail: 0.28,
    guide: 0,
    clockRate: 0,
    tier: 0,
    shimmer: false,
    mark: "cross",
  },
};

const FAMILIES = {
  rose: { label: "玫瑰线", kind: "curve", desc: "极坐标花瓣曲线，瓣数随状态变化，适合大多数产品默认。" },
  lemniscate: { label: "双纽线", kind: "curve", desc: "伯努利 ∞ 轨道与静圆间连续变形，节奏克制。" },
  spirograph: { label: "万花尺", kind: "curve", desc: "内摆线多瓣轨迹，适合强调精密运转与多路调度。" },
  superellipse: { label: "超椭圆", kind: "curve", desc: "圆角方、菱形、星形与正圆之间连续过渡。" },
  ripple: { label: "波纹环", kind: "curve", desc: "径向谐波环，波数与振幅随忙碌程度收放。" },
  moon: { label: "月相", kind: "moon", desc: "静谧实心球面明暗界线，无干扰的克制记号。" },
  "three-bodies": { label: "三体轨", kind: "three-bodies", desc: "三枚光首等距沿 8 字与拉格朗日圆协同穿行。" },
  precession: { label: "进动轨", kind: "precession", desc: "解开普勒方程的椭圆进动轨道，近星快、远星慢。" },
  lorenz: { label: "洛伦兹", kind: "lorenz", desc: "实时积分混沌吸引子，在蝴蝶双翼与单环间切换。" },
  circle: { label: "极简环", kind: "curve", desc: "纯圆单轨，仅靠速度、尾迹占比与导轨明度区分状态。" },
};
const FAMILY_ORDER = Object.keys(FAMILIES);

const DEMO_STEPS = [
  { state: "thinking", duration: 2100, doneText: "已拆解任务目标并排定 4 个步骤", delta: "" },
  { state: "searching", duration: 2200, doneText: "已检索 12 处关联模块与接口约束", delta: "" },
  { state: "tooling", duration: 2400, doneText: "已执行静态校验与边界检查", delta: "" },
  { state: "writing", duration: 2200, doneText: "已写入修订方案并复核格式", delta: "+18 −4" },
  { state: "waiting", duration: 2200, doneText: "已获得确认并放行收尾", delta: "" },
  { state: "done", duration: 0, doneText: "", delta: "" },
];

/* ---------- 曲线生成与等弧长重采样 ---------- */

function resampleClosed(pts, count = N_PTS) {
  const n = pts.length;
  const cum = new Float64Array(n + 1);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    cum[i + 1] = total;
  }
  if (total < 1e-6) {
    const fallback = Array.from({ length: count }, () => ({ x: 32, y: 32 }));
    return { pts: fallback, len: 1 };
  }
  const out = new Array(count);
  let idx = 0;
  for (let k = 0; k < count; k++) {
    const target = (k / count) * total;
    while (idx < n - 1 && cum[idx + 1] < target) idx++;
    const segLen = cum[idx + 1] - cum[idx] || 1;
    const f = (target - cum[idx]) / segLen;
    const a = pts[idx];
    const b = pts[(idx + 1) % n];
    out[k] = {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
    };
  }
  return { pts: out, len: total };
}

function sampleParametric(fn, tMax, steps = 480) {
  const pts = new Array(steps);
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * tMax;
    const p = fn(t);
    pts[i] = { x: 32 + p.x, y: 32 + p.y };
  }
  return resampleClosed(pts, N_PTS);
}

function makeCircle(r = 23) {
  return sampleParametric((t) => ({ x: r * Math.cos(t), y: r * Math.sin(t) }), TAU, 360);
}

function makeHypotrochoid(R, r, d, maxR = 25.5) {
  const period = TAU * (r / gcd(R, r));
  const raw = [];
  const steps = 540;
  let peak = 0;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * period;
    const x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
    const y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
    const dist = Math.hypot(x, y);
    if (dist > peak) peak = dist;
    raw.push({ x, y });
  }
  const s = peak > 0 ? maxR / peak : 1;
  return resampleClosed(
    raw.map((p) => ({ x: 32 + p.x * s, y: 32 + p.y * s })),
    N_PTS
  );
}

function makeSuperellipse(exp, R) {
  const p = 2 / exp;
  return sampleParametric(
    (t) => {
      const ct = Math.cos(t);
      const st = Math.sin(t);
      return {
        x: R * Math.sign(ct) * Math.pow(Math.abs(ct), p),
        y: R * Math.sign(st) * Math.pow(Math.abs(st), p),
      };
    },
    TAU,
    420
  );
}

function makeLemniscate(halfW = 25.5, yScale = 1) {
  return sampleParametric(
    (t) => {
      const s = Math.sin(t);
      const c = Math.cos(t);
      const denom = 1 + s * s;
      return {
        x: (halfW * c) / denom,
        y: (halfW * s * c * yScale) / denom,
      };
    },
    TAU,
    420
  );
}

function makeGerono(halfW = 25, halfH = 14) {
  return sampleParametric(
    (t) => ({
      x: halfW * Math.sin(t),
      y: halfH * Math.sin(t) * Math.cos(t) * 2,
    }),
    TAU,
    420
  );
}

const CURVE_CACHE = new Map();
function getCurve(family, stateName) {
  const st = STATES[stateName] || STATES.thinking;
  const tier = st.tier;
  const key = `${family}:${tier}`;
  if (CURVE_CACHE.has(key)) return CURVE_CACHE.get(key);

  let curve;
  if (family === "rose") {
    if (tier === 0) {
      // thinking: 3-petal rose
      curve = sampleParametric((t) => {
        const r = 25.5 * Math.cos(3 * t);
        return { x: r * Math.cos(t), y: r * Math.sin(t) };
      }, Math.PI, 420);
    } else if (tier === 1) {
      // searching: 4-lobe scanning bloom
      curve = sampleParametric((t) => {
        const r = 16.5 + 8.5 * Math.cos(4 * t);
        return { x: r * Math.cos(t), y: r * Math.sin(t) };
      }, TAU, 420);
    } else if (tier === 2) {
      // tooling: 5-petal energetic rose
      curve = sampleParametric((t) => {
        const r = 25.5 * Math.cos(5 * t);
        return { x: r * Math.cos(t), y: r * Math.sin(t) };
      }, Math.PI, 480);
    } else if (tier === 3) {
      // writing: 3-lobe smooth flowing loop
      curve = sampleParametric((t) => {
        const r = 18.5 + 6.8 * Math.cos(3 * t);
        return { x: r * Math.cos(t), y: r * Math.sin(t) };
      }, TAU, 420);
    } else {
      // waiting: 4-petal calm rose (k=2)
      curve = sampleParametric((t) => {
        const r = 25 * Math.cos(2 * t);
        return { x: r * Math.cos(t), y: r * Math.sin(t) };
      }, TAU, 420);
    }
  } else if (family === "lemniscate") {
    if (tier === 0) curve = makeLemniscate(25.5, 1.0);
    else if (tier === 1) curve = makeLemniscate(25.5, 1.28);
    else if (tier === 2) curve = makeLemniscate(25.5, 1.05);
    else if (tier === 3) curve = sampleParametric((t) => ({ x: 24.5 * Math.cos(t), y: 15.5 * Math.sin(t) }), TAU, 360);
    else curve = makeCircle(23);
  } else if (family === "spirograph") {
    if (tier === 0) curve = makeHypotrochoid(5, 3, 5, 25.5);
    else if (tier === 1) curve = makeHypotrochoid(6, 4, 4.8, 25.5);
    else if (tier === 2) curve = makeHypotrochoid(7, 4, 6, 25.5);
    else if (tier === 3) curve = makeHypotrochoid(4, 3, 3.6, 25.5);
    else curve = makeHypotrochoid(3, 1, 1.2, 24.5);
  } else if (family === "superellipse") {
    if (tier === 0) curve = makeSuperellipse(4, 21.5);
    else if (tier === 1) curve = makeSuperellipse(1.25, 24.5);
    else if (tier === 2) curve = makeSuperellipse(2 / 3, 25.5);
    else if (tier === 3) curve = makeSuperellipse(2.8, 22.5);
    else curve = makeCircle(23);
  } else if (family === "ripple") {
    const cfg = [
      [6, 3.8],
      [7, 4.1],
      [9, 4.3],
      [5, 3.2],
      [3, 2.8],
    ][tier] || [6, 3.8];
    curve = sampleParametric((t) => {
      const r = 21 + cfg[1] * Math.sin(cfg[0] * t);
      return { x: r * Math.cos(t), y: r * Math.sin(t) };
    }, TAU, 480);
  } else if (family === "three-bodies") {
    curve = tier === 4 ? makeCircle(23) : makeGerono(25, 13.5);
  } else {
    curve = makeCircle(23);
  }

  CURVE_CACHE.set(key, curve);
  return curve;
}

/* ---------- 色彩解析与不透明混色（防圆端叠加结珠） ---------- */

function parseRgb(str, fallback) {
  const s = String(str || "");
  const m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  const cm = s.match(/color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
  if (cm) return [Math.round(Number(cm[1]) * 255), Math.round(Number(cm[2]) * 255), Math.round(Number(cm[3]) * 255)];
  return fallback;
}

function mixOpaque(bg, fg, t) {
  const k = clamp(t, 0, 1);
  const r = Math.round(bg[0] + (fg[0] - bg[0]) * k);
  const g = Math.round(bg[1] + (fg[1] - bg[1]) * k);
  const b = Math.round(bg[2] + (fg[2] - bg[2]) * k);
  return `rgb(${r},${g},${b})`;
}

/* ---------- 单个画布实例状态机 ---------- */

class LoaderEngine {
  constructor(family, state) {
    this.family = family;
    this.state = state;
    const def = STATES[state] || STATES.thinking;
    this.curSpeed = def.speed;
    this.curSpin = def.spin;
    this.curTrail = def.trail;
    this.curGuide = def.guide;
    this.curRate = def.clockRate;
    this.headDist = 0;
    this.angle = 0;
    this.clock = 0;

    // 变形缓冲
    const base = getCurve(family, state);
    this.fromPts = base.pts;
    this.toPts = base.pts;
    this.fromLen = base.len;
    this.toLen = base.len;
    this.morphT = 1;

    // 终态记号（对勾 / 叉号）转场状态
    this.markKind = def.mark;
    this.markElapsed = def.mark ? 1.2 : 0;
    this.leavingMark = null;
    this.leaveElapsed = 1;

    // 月相 / 进动 / 洛伦兹专属内部状态
    this.moonPhase = 0.22;
    this.moonAngle = 0;
    this.keplerM = 0;
    this.keplerOmega = 0;
    this.keplerE = 0.45;
    this.lorenz = this.initLorenz();
  }

  initLorenz() {
    let x = -6, y = -8, z = 25;
    const sigma = 10, beta = 8 / 3, rho = 28, h = 0.0045;
    for (let i = 0; i < 800; i++) {
      const dx = sigma * (y - x);
      const dy = x * (rho - z) - y;
      const dz = x * y - beta * z;
      x += dx * h;
      y += dy * h;
      z += dz * h;
    }
    const pts = [];
    for (let i = 0; i < 280; i++) {
      const dx = sigma * (y - x);
      const dy = x * (rho - z) - y;
      const dz = x * y - beta * z;
      x += dx * h;
      y += dy * h;
      z += dz * h;
      pts.push({ x, z });
    }
    return { x, y, z, rho, pts, acc: 0, cx: 0, cz: 25, scale: 1.05 };
  }

  snapshotPts() {
    const k = easeOutCubic(this.morphT);
    const out = new Array(N_PTS);
    for (let i = 0; i < N_PTS; i++) {
      const a = this.fromPts[i];
      const b = this.toPts[i];
      out[i] = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
    const len = this.fromLen + (this.toLen - this.fromLen) * k;
    return { pts: out, len };
  }

  transitionTo(nextState, nextFamily = this.family, reduced = false) {
    const prevState = this.state;
    const prevFamily = this.family;
    const prevDef = STATES[prevState] || STATES.thinking;
    const nextDef = STATES[nextState] || STATES.thinking;

    const famChanged = nextFamily !== prevFamily;
    this.family = nextFamily;
    this.state = nextState;

    // 离开终态记号时做 160ms 淡出
    if (prevDef.mark && !nextDef.mark) {
      this.leavingMark = prevDef.mark;
      this.leaveElapsed = reduced ? 1 : 0;
    }
    // 进入终态记号
    if (nextDef.mark) {
      this.markKind = nextDef.mark;
      this.markElapsed = reduced ? 1.5 : 0;
    } else {
      this.markKind = null;
    }

    // 重算曲线变形目标
    const kind = FAMILIES[this.family].kind;
    if (kind === "curve" || kind === "three-bodies") {
      const target = getCurve(this.family, nextState);
      if (reduced || (prevState === nextState && !famChanged)) {
        this.fromPts = target.pts;
        this.toPts = target.pts;
        this.fromLen = target.len;
        this.toLen = target.len;
        this.morphT = 1;
      } else {
        const snap = this.snapshotPts();
        this.fromPts = snap.pts;
        this.fromLen = snap.len;
        this.toPts = target.pts;
        this.toLen = target.len;
        this.morphT = 0;
      }
    }

    if (reduced) {
      this.curSpeed = nextDef.speed;
      this.curSpin = nextDef.spin;
      this.curTrail = nextDef.trail;
      this.curGuide = nextDef.guide;
      this.curRate = nextDef.clockRate;
      this.angle = 0;
      this.moonAngle = 0;
    }
  }

  replayMark(reduced = false) {
    const def = STATES[this.state] || STATES.thinking;
    if (def.mark) {
      this.markKind = def.mark;
      this.markElapsed = reduced ? 1.5 : 0;
    } else {
      this.morphT = reduced ? 1 : 0.15;
    }
  }

  step(dt, pace, trailScale, reduced) {
    const def = STATES[this.state] || STATES.thinking;
    const rateK = this.state === "error" ? 16 : this.state === "done" ? 4 : 7;
    const alpha = reduced ? 1 : Math.min(1, dt * rateK);

    this.curSpeed += (def.speed - this.curSpeed) * alpha;
    this.curSpin += (def.spin - this.curSpin) * alpha;
    this.curTrail += (def.trail - this.curTrail) * alpha;
    this.curGuide += (def.guide - this.curGuide) * alpha;
    this.curRate += (def.clockRate - this.curRate) * alpha;

    if (reduced) return;

    if (this.morphT < 1) {
      this.morphT = Math.min(1, this.morphT + dt / 0.52);
    }
    if (this.markKind) {
      this.markElapsed += dt;
    }
    if (this.leavingMark) {
      this.leaveElapsed += dt;
      if (this.leaveElapsed >= 0.24) this.leavingMark = null;
    }

    const effDt = dt * pace;
    this.clock += effDt * Math.max(0.05, this.curRate);
    const curLen = this.fromLen + (this.toLen - this.fromLen) * easeOutCubic(this.morphT);
    this.headDist = (this.headDist + this.curSpeed * effDt) % Math.max(1, curLen);

    const famKind = FAMILIES[this.family].kind;
    if (famKind === "three-bodies") {
      const targetSpin = this.state === "tooling" ? 1.3 : this.state === "searching" ? 0.65 : 0;
      if (targetSpin > 0) {
        this.angle = (this.angle + targetSpin * effDt) % TAU;
      } else {
        // 无自转时平缓回正
        const rem = ((this.angle % TAU) + TAU) % TAU;
        const diff = rem > Math.PI ? rem - TAU : rem;
        this.angle -= diff * Math.min(1, dt * 4.5);
      }
    } else if (this.curSpin > 0.005) {
      this.angle = (this.angle + this.curSpin * effDt) % TAU;
    } else {
      const rem = ((this.angle % TAU) + TAU) % TAU;
      const diff = rem > Math.PI ? rem - TAU : rem;
      this.angle -= diff * Math.min(1, dt * 3.5);
    }

    // 月相更新
    if (famKind === "moon" && !this.markKind) {
      if (this.state === "waiting") {
        this.moonPhase = 0.27 + 0.1 * Math.sin(this.clock * 1.7 * 2.2);
      } else {
        const phaseSpeed = this.state === "tooling" ? 0.95 : this.state === "searching" ? 0.72 : this.state === "writing" ? 0.62 : 0.5;
        this.moonPhase = (this.moonPhase + phaseSpeed * effDt) % 1;
      }
      if (this.state === "tooling") {
        this.moonAngle = (this.moonAngle + 2.4 * effDt) % TAU;
      } else if (this.state === "searching") {
        this.moonAngle = Math.sin(this.clock * 1.4) * 0.35;
      } else {
        const rem = ((this.moonAngle % TAU) + TAU) % TAU;
        const diff = rem > Math.PI ? rem - TAU : rem;
        this.moonAngle -= diff * Math.min(1, dt * 5);
      }
    }

    // 开普勒进动轨道更新
    if (famKind === "precession" && !this.markKind) {
      const eMap = [0.45, 0.52, 0.58, 0.36, 0.25];
      const pMap = [0.42, 0.95, 1.6, 0.3, 0];
      const targetE = eMap[def.tier] ?? 0.45;
      const precPerLap = pMap[def.tier] ?? 0.42;
      this.keplerE += (targetE - this.keplerE) * Math.min(1, dt * 5);
      const dM = effDt * 2.5 * Math.max(0.25, this.curRate);
      this.keplerM = (this.keplerM + dM) % TAU;
      this.keplerOmega = (this.keplerOmega + (dM / TAU) * precPerLap) % TAU;
    }

    // 洛伦兹实时积分
    if (famKind === "lorenz" && !this.markKind) {
      const rhoMap = [28, 54, 99.96, 42, 160];
      const targetRho = rhoMap[def.tier] ?? 28;
      const lz = this.lorenz;
      lz.rho += (targetRho - lz.rho) * Math.min(1, dt * 2.4);
      const stepsFloat = effDt * 230 * Math.max(0.25, this.curRate) + lz.acc;
      const steps = Math.min(24, Math.floor(stepsFloat));
      lz.acc = stepsFloat - steps;
      const sigma = 10, beta = 8 / 3, h = 0.0045;
      for (let i = 0; i < steps; i++) {
        const dx = sigma * (lz.y - lz.x);
        const dy = lz.x * (lz.rho - lz.z) - lz.y;
        const dz = lz.x * lz.y - beta * lz.z;
        lz.x += dx * h;
        lz.y += dy * h;
        lz.z += dz * h;
        if (!Number.isFinite(lz.x) || Math.abs(lz.x) > 300) {
          this.lorenz = this.initLorenz();
          break;
        }
        lz.pts.push({ x: lz.x, z: lz.z });
        if (lz.pts.length > 290) lz.pts.shift();
      }
    }
  }

  draw(ctx, bgRgb, inkRgb, trailScale = 1, strokeScale = 1, reduced = false) {
    ctx.clearRect(0, 0, 64, 64);

    // 计算加载器主体与终态记号的显隐权重
    let loaderAlpha = 1;
    if (this.markKind) {
      loaderAlpha = reduced ? 0 : 1 - easeOutCubic(this.markElapsed / 0.24);
    } else if (this.leavingMark) {
      loaderAlpha = reduced ? 1 : easeOutCubic(this.leaveElapsed / 0.24);
    }

    if (loaderAlpha > 0.01) {
      ctx.save();
      const famKind = FAMILIES[this.family].kind;
      if (famKind === "moon") {
        this.drawMoon(ctx, bgRgb, inkRgb, loaderAlpha, strokeScale, reduced);
      } else if (famKind === "three-bodies") {
        this.drawThreeBodies(ctx, bgRgb, inkRgb, loaderAlpha, trailScale, strokeScale, reduced);
      } else if (famKind === "precession") {
        this.drawPrecession(ctx, bgRgb, inkRgb, loaderAlpha, trailScale, strokeScale, reduced);
      } else if (famKind === "lorenz") {
        this.drawLorenz(ctx, bgRgb, inkRgb, loaderAlpha, trailScale, strokeScale);
      } else {
        this.drawCurveLoader(ctx, bgRgb, inkRgb, loaderAlpha, trailScale, strokeScale, reduced);
      }
      ctx.restore();
    }

    // 绘制正在淡出的旧终态记号
    if (this.leavingMark && !reduced) {
      const fade = 1 - easeOutCubic(this.leaveElapsed / 0.16);
      if (fade > 0.01) {
        this.drawMark(ctx, this.leavingMark, 1, 0, bgRgb, inkRgb, fade, strokeScale);
      }
    }

    // 绘制当前终态记号（140ms 起手，420ms 逐笔绘出）
    if (this.markKind) {
      const writeT = reduced ? 1 : clamp((this.markElapsed - 0.14) / 0.42, 0, 1);
      let shakeX = 0;
      if (!reduced && this.markKind === "cross" && this.markElapsed > 0.56) {
        const st = this.markElapsed - 0.56;
        if (st < 0.7) {
          shakeX = 1.6 * Math.sin(TAU * 7 * st) * Math.exp(-7 * st);
        }
      }
      if (writeT > 0.005) {
        this.drawMark(ctx, this.markKind, easeOutCubic(writeT), shakeX, bgRgb, inkRgb, 1, strokeScale);
      }
    }
  }

  drawCurveLoader(ctx, bg, ink, alpha, trailScale, strokeScale, reduced) {
    const snap = this.snapshotPts();
    const pts = snap.pts;
    const len = Math.max(1, snap.len);

    ctx.translate(32, 32);
    ctx.rotate(this.angle);
    ctx.translate(-32, -32);

    const guideTone = 0.16 * this.curGuide * alpha;
    const baseW = 2.8 * strokeScale;
    const headExtra = 2.4 * strokeScale;

    // 1. 完整闭合导轨（不透明混色）
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < N_PTS; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.strokeStyle = mixOpaque(bg, ink, guideTone);
    ctx.lineWidth = baseW;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();

    // 2. 沿等弧长前进的渐宽渐深拖尾
    const trailFrac = clamp(this.curTrail * trailScale, 0.08, 0.75);
    const headIdx = reduced ? Math.floor(N_PTS * 0.12) : ((this.headDist / len) * N_PTS) % N_PTS;
    const segs = Math.max(16, Math.round(trailFrac * N_PTS));
    const stepPts = (trailFrac * N_PTS) / segs;

    ctx.lineCap = "round";
    for (let i = 0; i < segs; i++) {
      const s0 = i / segs;
      const s1 = (i + 1) / segs;
      const sMid = (s0 + s1) * 0.5;
      const idx0 = (headIdx - (1 - s0) * trailFrac * N_PTS + N_PTS * 4) % N_PTS;
      const idx1 = (headIdx - (1 - s1) * trailFrac * N_PTS + N_PTS * 4) % N_PTS;
      const p0 = this.sampleIdx(pts, idx0);
      const p1 = this.sampleIdx(pts, idx1);
      const tone = (guideTone + (alpha - guideTone) * Math.pow(sMid, 1.6));
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = mixOpaque(bg, ink, tone);
      ctx.lineWidth = baseW + headExtra * Math.pow(sMid, 1.1);
      ctx.stroke();
    }
    void stepPts;
  }

  sampleIdx(pts, fIdx) {
    const i0 = Math.floor(fIdx) % N_PTS;
    const i1 = (i0 + 1) % N_PTS;
    const f = fIdx - Math.floor(fIdx);
    return {
      x: pts[i0].x + (pts[i1].x - pts[i0].x) * f,
      y: pts[i0].y + (pts[i1].y - pts[i0].y) * f,
    };
  }

  drawThreeBodies(ctx, bg, ink, alpha, trailScale, strokeScale, reduced) {
    const snap = this.snapshotPts();
    const pts = snap.pts;
    const len = Math.max(1, snap.len);

    ctx.translate(32, 32);
    ctx.rotate(this.angle);
    ctx.translate(-32, -32);

    const guideTone = 0.16 * this.curGuide * alpha;
    const baseW = 2.6 * strokeScale;
    const headExtra = 2.4 * strokeScale;

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < N_PTS; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.strokeStyle = mixOpaque(bg, ink, guideTone);
    ctx.lineWidth = baseW;
    ctx.lineJoin = "round";
    ctx.stroke();

    const trailFrac = clamp(0.095 * trailScale, 0.05, 0.22);
    const baseHead = reduced ? 0 : ((this.headDist / len) * N_PTS) % N_PTS;
    const segs = 16;

    ctx.lineCap = "round";
    for (let b = 0; b < 3; b++) {
      const headIdx = (baseHead + (b * N_PTS) / 3) % N_PTS;
      for (let i = 0; i < segs; i++) {
        const s0 = i / segs;
        const s1 = (i + 1) / segs;
        const sMid = (s0 + s1) * 0.5;
        const p0 = this.sampleIdx(pts, (headIdx - (1 - s0) * trailFrac * N_PTS + N_PTS * 4) % N_PTS);
        const p1 = this.sampleIdx(pts, (headIdx - (1 - s1) * trailFrac * N_PTS + N_PTS * 4) % N_PTS);
        const tone = guideTone + (alpha - guideTone) * Math.pow(sMid, 1.5);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = mixOpaque(bg, ink, tone);
        ctx.lineWidth = baseW + headExtra * Math.pow(sMid, 1.1);
        ctx.stroke();
      }
    }
  }

  drawMoon(ctx, bg, ink, alpha, strokeScale, reduced) {
    const R = 23.5;
    const guideTone = 0.16 * this.curGuide * alpha;
    const phase = reduced ? 0.3 : this.moonPhase;

    ctx.translate(32, 32);
    ctx.rotate(reduced ? 0 : this.moonAngle);

    // 淡色球面外环
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.strokeStyle = mixOpaque(bg, ink, guideTone);
    ctx.lineWidth = 2.4 * strokeScale;
    ctx.stroke();

    // 球面受光区（右半弧或左半弧 + 椭圆明暗界线）
    const p = ((phase % 1) + 1) % 1;
    const waxing = p < 0.5;
    const cosPhi = Math.cos(p * TAU);
    const rx = Math.abs(cosPhi) * R;

    ctx.beginPath();
    if (waxing) {
      // 盈月：右侧受光，弧从 -PI/2 到 +PI/2
      ctx.arc(0, 0, R + 0.8, -Math.PI / 2, Math.PI / 2, false);
      // 椭圆界线从 +PI/2 回 -PI/2
      ctx.ellipse(0, 0, Math.max(0.1, rx), R + 0.8, 0, Math.PI / 2, -Math.PI / 2, cosPhi < 0);
    } else {
      // 亏月：左侧受光，弧从 +PI/2 到 3PI/2
      ctx.arc(0, 0, R + 0.8, Math.PI / 2, (3 * Math.PI) / 2, false);
      ctx.ellipse(0, 0, Math.max(0.1, rx), R + 0.8, 0, -Math.PI / 2, Math.PI / 2, cosPhi < 0);
    }
    ctx.closePath();
    ctx.fillStyle = mixOpaque(bg, ink, alpha);
    ctx.fill();
  }

  solveKepler(M, e) {
    let E = M;
    for (let i = 0; i < 5; i++) {
      E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    }
    return E;
  }

  drawPrecession(ctx, bg, ink, alpha, trailScale, strokeScale, reduced) {
    const a = 24;
    const e = this.keplerE;
    const b = a * Math.sqrt(Math.max(0.05, 1 - e * e));
    const guideTone = 0.16 * this.curGuide * alpha;
    const baseW = 2.6 * strokeScale;
    const headExtra = 2.5 * strokeScale;

    ctx.translate(32, 32);
    ctx.rotate(reduced ? 0.3 : this.keplerOmega);

    // 椭圆导轨
    ctx.beginPath();
    ctx.ellipse(0, 0, a, b, 0, 0, TAU);
    ctx.strokeStyle = mixOpaque(bg, ink, guideTone);
    ctx.lineWidth = baseW;
    ctx.stroke();

    // 焦点中心恒星
    ctx.beginPath();
    ctx.arc(-a * e, 0, 3.1 * strokeScale, 0, TAU);
    ctx.fillStyle = mixOpaque(bg, ink, 0.85 * alpha);
    ctx.fill();

    // 开普勒拖尾
    const trailSpan = clamp(0.15 * trailScale, 0.06, 0.36) * TAU;
    const MHead = reduced ? 0.85 : this.keplerM;
    const segs = 24;
    ctx.lineCap = "round";
    for (let i = 0; i < segs; i++) {
      const s0 = i / segs;
      const s1 = (i + 1) / segs;
      const sMid = (s0 + s1) * 0.5;
      const E0 = this.solveKepler(MHead - (1 - s0) * trailSpan, e);
      const E1 = this.solveKepler(MHead - (1 - s1) * trailSpan, e);
      ctx.beginPath();
      ctx.moveTo(a * Math.cos(E0), b * Math.sin(E0));
      ctx.lineTo(a * Math.cos(E1), b * Math.sin(E1));
      ctx.strokeStyle = mixOpaque(bg, ink, guideTone + (alpha - guideTone) * Math.pow(sMid, 1.5));
      ctx.lineWidth = baseW + headExtra * Math.pow(sMid, 1.1);
      ctx.stroke();
    }
  }

  drawLorenz(ctx, bg, ink, alpha, trailScale, strokeScale) {
    const lz = this.lorenz;
    const pts = lz.pts;
    if (pts.length < 4) return;

    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const targetCx = (minX + maxX) * 0.5;
    const targetCz = (minZ + maxZ) * 0.5;
    const span = Math.max(20, maxX - minX, maxZ - minZ);
    const targetScale = 48 / span;
    lz.cx += (targetCx - lz.cx) * 0.12;
    lz.cz += (targetCz - lz.cz) * 0.12;
    lz.scale += (targetScale - lz.scale) * 0.12;

    const toScreen = (p) => ({
      x: 32 + (p.x - lz.cx) * lz.scale,
      y: 32 - (p.z - lz.cz) * lz.scale,
    });

    const guideTone = 0.16 * this.curGuide * alpha;
    const baseW = 2.4 * strokeScale;
    const headExtra = 2.4 * strokeScale;

    ctx.beginPath();
    const first = toScreen(pts[0]);
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < pts.length; i++) {
      const q = toScreen(pts[i]);
      ctx.lineTo(q.x, q.y);
    }
    ctx.strokeStyle = mixOpaque(bg, ink, guideTone);
    ctx.lineWidth = baseW;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    const trailCount = Math.min(pts.length - 1, Math.max(14, Math.round(46 * trailScale)));
    const startIdx = pts.length - 1 - trailCount;
    ctx.lineCap = "round";
    for (let i = 0; i < trailCount; i++) {
      const sMid = (i + 0.5) / trailCount;
      const p0 = toScreen(pts[startIdx + i]);
      const p1 = toScreen(pts[startIdx + i + 1]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = mixOpaque(bg, ink, guideTone + (alpha - guideTone) * Math.pow(sMid, 1.6));
      ctx.lineWidth = baseW + headExtra * Math.pow(sMid, 1.1);
      ctx.stroke();
    }
  }

  drawMark(ctx, kind, progress, shakeX, bg, ink, alpha, strokeScale) {
    ctx.save();
    ctx.translate(shakeX, 0);
    ctx.strokeStyle = mixOpaque(bg, ink, alpha);
    ctx.lineWidth = 4.8 * strokeScale;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (kind === "tick") {
      // (17, 33) -> (27, 43) -> (47, 22)
      const p0 = { x: 17, y: 33 };
      const p1 = { x: 27, y: 43 };
      const p2 = { x: 47, y: 22 };
      const l1 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const l2 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const total = l1 + l2;
      const dist = progress * total;

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      if (dist <= l1) {
        const f = dist / l1;
        ctx.lineTo(p0.x + (p1.x - p0.x) * f, p0.y + (p1.y - p0.y) * f);
      } else {
        ctx.lineTo(p1.x, p1.y);
        const f = Math.min(1, (dist - l1) / l2);
        ctx.lineTo(p1.x + (p2.x - p1.x) * f, p1.y + (p2.y - p1.y) * f);
      }
      ctx.stroke();
    } else if (kind === "cross") {
      // (21,21)->(43,43), then (43,21)->(21,43)
      const pA = clamp(progress / 0.5, 0, 1);
      const pB = clamp((progress - 0.5) / 0.5, 0, 1);
      if (pA > 0) {
        ctx.beginPath();
        ctx.moveTo(21, 21);
        ctx.lineTo(21 + 22 * pA, 21 + 22 * pA);
        ctx.stroke();
      }
      if (pB > 0) {
        ctx.beginPath();
        ctx.moveTo(43, 21);
        ctx.lineTo(43 - 22 * pB, 21 + 22 * pB);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

/* ---------- 样式定义（严格消费 --dp-* 令牌与无障碍规范） ---------- */

const CSS = `
:host {
  display: block;
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  box-sizing: border-box;
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f4f2);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6f706c);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --_radius: var(--dp-radius, 16px);
  --_font: var(--dp-font, -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", system-ui, sans-serif);
  --_err: #cf2e2e;
  --_add: #1f7a4c;
  --_del: #b93838;
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
  text-align: left;
}
:host([theme="dark"]) {
  --_surface: var(--dp-surface, #191a1f);
  --_subtle: var(--dp-surface-subtle, #23252c);
  --_ink: var(--dp-ink, #f1f1ee);
  --_muted: var(--dp-muted, #969792);
  --_accent: var(--dp-accent, #6694ff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_err: #f26d6d;
  --_add: #4cc38a;
  --_del: #ef7878;
}
*, *::before, *::after { box-sizing: border-box; }
button {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
button:focus-visible, input:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.shell {
  width: 100%;
  background: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* 顶栏：视图切换与演练动作 */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.seg {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: 10px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  gap: 2px;
}
.seg button {
  padding: 5px 11px;
  border-radius: 7px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_muted);
  transition: background-color 160ms ease-out, color 160ms ease-out;
}
.seg button[aria-pressed="true"] {
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 9px;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_ink);
  font-size: 12.5px;
  font-weight: 600;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, transform 120ms ease-out;
}
.btn:active { transform: scale(0.97); }
.btn.primary {
  background: var(--_accent);
  border-color: var(--_accent);
  color: #ffffff;
}
.btn-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

/* 单态聚焦区 */
.focus-stage {
  display: grid;
  grid-template-columns: 168px minmax(0, 1fr);
  gap: 16px;
  align-items: stretch;
  padding: 16px;
  border-radius: calc(var(--_radius) - 4px);
  background: var(--_subtle);
  border: 1px solid var(--_line);
}
.hero-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 6px;
  border-radius: 12px;
  background: var(--_surface);
  border: 1px solid var(--_line);
}
.hero-canvas {
  width: 112px;
  height: 112px;
  display: block;
}
.hero-meta {
  font-size: 11.5px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.turn-pane {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}
.turn-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.state-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: var(--_ink);
}
.state-tag {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 99px;
  color: var(--_accent);
  background: color-mix(in srgb, var(--_accent) 12%, transparent);
}
.state-note {
  font-size: 12px;
  color: var(--_muted);
}

/* 回合轨迹与实寸状态条 */
.trace-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  border-radius: 11px;
  background: var(--_surface);
  border: 1px solid var(--_line);
}
.trace-history {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.trace-history:empty { display: none; }
.trace-line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--_muted);
}
.trace-line-main {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}
.trace-delta {
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.trace-delta .add { color: var(--_add); }
.trace-delta .del { color: var(--_del); margin-left: 3px; }
.trace-dur {
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  white-space: nowrap;
}

.live-status {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-top: 2px;
  min-height: 30px;
}
.inline-canvas {
  width: 24px;
  height: 24px;
  flex: none;
  display: block;
  transform: translateY(1px);
}
.live-copy {
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--_ink);
  min-width: 0;
}
.live-copy.is-shimmer {
  background: linear-gradient(
    90deg,
    var(--_ink) 0%,
    var(--_ink) 38%,
    var(--_muted) 50%,
    var(--_ink) 62%,
    var(--_ink) 100%
  );
  background-size: 240% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: dp-sheen 2.2s linear infinite;
}
.live-copy.is-error {
  color: var(--_err);
}
.live-timer {
  margin-left: auto;
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  white-space: nowrap;
}

.wait-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--_accent) 8%, var(--_surface));
  border: 1px solid color-mix(in srgb, var(--_accent) 26%, var(--_line));
  font-size: 12.5px;
}
.wait-bar[hidden] { display: none; }
.wait-bar span { color: var(--_ink); }
.wait-actions { display: flex; gap: 6px; flex: none; }
.wait-btn {
  padding: 4px 10px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_ink);
  transition: background-color 140ms ease-out, transform 120ms ease-out;
}
.wait-btn:active { transform: scale(0.96); }
.wait-btn.ok {
  background: var(--_accent);
  border-color: var(--_accent);
  color: #ffffff;
}

.metrics-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  font-size: 11.5px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}
.metrics-row b {
  color: var(--_ink);
  font-weight: 600;
}

/* 状态切换栏 */
.state-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.state-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 99px;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_muted);
  font-size: 12.5px;
  font-weight: 600;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
}
.state-tab:active { transform: scale(0.97); }
.state-tab[aria-selected="true"] {
  background: color-mix(in srgb, var(--_accent) 12%, var(--_surface));
  border-color: var(--_accent);
  color: var(--_accent);
}
.state-tab .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.45;
}
.state-tab[aria-selected="true"] .dot { opacity: 1; }

/* 全态并排对比网格 */
.compare-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(146px, 1fr));
  gap: 10px;
}
.cmp-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 12px;
  border-radius: 12px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  text-align: left;
  transition: border-color 160ms ease-out, background-color 160ms ease-out, transform 120ms ease-out;
}
.cmp-card:active { transform: scale(0.98); }
.cmp-card[aria-pressed="true"] {
  border-color: var(--_accent);
  background: color-mix(in srgb, var(--_accent) 6%, var(--_subtle));
}
.cmp-top {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.cmp-canvas {
  width: 44px;
  height: 44px;
  display: block;
}
.cmp-timer {
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
}
.cmp-name {
  font-size: 13px;
  font-weight: 700;
  color: var(--_ink);
}
.cmp-name.is-error { color: var(--_err); }
.cmp-desc {
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--_muted);
}
.cmp-spec {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
}

/* 风格与节奏控制区 */
.controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--_line);
}
.ctrl-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.ctrl-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--_ink);
}
.ctrl-hint {
  font-size: 12px;
  color: var(--_muted);
}
.family-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.fam-btn {
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_muted);
  font-size: 12px;
  font-weight: 600;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out;
}
.fam-btn[aria-pressed="true"] {
  background: var(--_ink);
  border-color: var(--_ink);
  color: var(--_surface);
}

.sliders {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px 14px;
  align-items: center;
}
.slider-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11.5px;
  color: var(--_muted);
}
.slider-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
}
.slider-top output {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--_ink);
}
input[type="range"] {
  width: 100%;
  accent-color: var(--_accent);
  cursor: pointer;
  margin: 0;
}

@keyframes dp-sheen {
  0% { background-position: 120% 0; }
  100% { background-position: -120% 0; }
}

@media (hover: hover) and (pointer: fine) {
  .seg button:hover:not([aria-pressed="true"]) { color: var(--_ink); }
  .btn:hover:not(.primary) { background: var(--_subtle); border-color: color-mix(in srgb, var(--_ink) 22%, transparent); }
  .btn.primary:hover { filter: brightness(1.06); }
  .state-tab:hover:not([aria-selected="true"]) { color: var(--_ink); border-color: color-mix(in srgb, var(--_ink) 24%, transparent); }
  .cmp-card:hover { border-color: var(--_accent); }
  .fam-btn:hover:not([aria-pressed="true"]) { color: var(--_ink); border-color: color-mix(in srgb, var(--_ink) 22%, transparent); }
  .wait-btn:hover:not(.ok) { background: var(--_subtle); }
}

@media (max-width: 560px) {
  .shell { padding: 14px; gap: 12px; }
  .focus-stage { grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 12px; }
  .hero-box { flex-direction: row; justify-content: flex-start; padding: 10px 14px; gap: 14px; }
  .hero-canvas { width: 76px; height: 76px; }
  .hero-meta { text-align: left; }
  .sliders { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .compare-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .cmp-card { padding: 10px; }
}

@media (prefers-reduced-motion: reduce) {
  .live-copy.is-shimmer { animation: none; background: none; color: var(--_ink); -webkit-background-clip: border-box; background-clip: border-box; }
  .btn, .state-tab, .cmp-card, .fam-btn, .seg button, .wait-btn { transition: none; }
}
:host([reduced-motion]) .live-copy.is-shimmer {
  animation: none;
  background: none;
  color: var(--_ink);
  -webkit-background-clip: border-box;
  background-clip: border-box;
}
:host([reduced-motion]) .btn,
:host([reduced-motion]) .state-tab,
:host([reduced-motion]) .cmp-card,
:host([reduced-motion]) .fam-btn,
:host([reduced-motion]) .seg button,
:host([reduced-motion]) .wait-btn {
  transition: none;
}
`;

class DpAgentLoaders extends HTMLElement {
  static get observedAttributes() {
    return ["state", "family", "layout", "pace", "controls", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._state = "thinking";
    this._family = "rose";
    this._layout = "single";
    this._pace = 1;
    this._trailScale = 1;
    this._strokeScale = 1;
    this._demoRunning = false;
    this._demoTimer = 0;
    this._demoIdx = 0;
    this._history = [];
    this._stepStart = performance.now();
    this._finalDur = "2.4s";
    this._compareStarts = {};
    STATE_ORDER.forEach((s, i) => {
      this._compareStarts[s] = performance.now() - (i * 1700 + 800);
    });

    this._heroEngine = new LoaderEngine(this._family, this._state);
    this._compareEngines = new Map();
    STATE_ORDER.forEach((s) => this._compareEngines.set(s, new LoaderEngine(this._family, s)));

    this._raf = 0;
    this._lastNow = 0;
    this._visible = true;
    this._media = matchMedia("(prefers-reduced-motion: reduce)");
    this._onMedia = () => {
      this._syncReducedFrame();
      this._ensureLoop();
    };
    this._onVis = () => {
      if (document.hidden) this._stopLoop();
      else this._ensureLoop();
    };

    this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
    this.shadowRoot.addEventListener("input", (e) => this._onInput(e));
    this.shadowRoot.addEventListener("keydown", (e) => this._onKeydown(e));
  }

  get reduced() {
    return this.hasAttribute("reduced-motion") || this._media.matches;
  }

  get state() {
    return this._state;
  }
  set state(v) {
    this.setState(v);
  }

  get family() {
    return this._family;
  }
  set family(v) {
    this.setFamily(v);
  }

  connectedCallback() {
    this._readAttrs();
    this._render();
    this._media.addEventListener("change", this._onMedia);
    document.addEventListener("visibilitychange", this._onVis);
    if ("IntersectionObserver" in globalThis) {
      this._io = new IntersectionObserver(
        (entries) => {
          this._visible = entries.some((en) => en.isIntersecting);
          if (this._visible) this._ensureLoop();
          else this._stopLoop();
        },
        { threshold: 0.02 }
      );
      this._io.observe(this);
    }
    this._ensureLoop();
  }

  disconnectedCallback() {
    this._stopLoop();
    this.stopDemo();
    this._io?.disconnect();
    this._media.removeEventListener("change", this._onMedia);
    document.removeEventListener("visibilitychange", this._onVis);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this.shadowRoot.firstChild) return;
    if (name === "state") {
      const normalized = newVal === "working" ? "tooling" : newVal;
      if (Object.hasOwn(STATES, normalized) && normalized !== this._state) {
        this._applyState(normalized, false);
      }
      return;
    }
    if (name === "family") {
      if (Object.hasOwn(FAMILIES, newVal) && newVal !== this._family) {
        this._applyFamily(newVal, false);
      }
      return;
    }
    if (name === "layout") {
      const next = newVal === "compare" ? "compare" : "single";
      if (next !== this._layout) {
        this._layout = next;
        this._render();
        this._ensureLoop();
      }
      return;
    }
    if (name === "pace") {
      const p = parseFloat(newVal);
      if (Number.isFinite(p) && p > 0) {
        this._pace = clamp(p, 0.4, 2.0);
        this._syncSliderDom();
      }
      return;
    }
    if (name === "controls") {
      this._render();
      this._ensureLoop();
      return;
    }
    if (name === "theme" || name === "reduced-motion") {
      this._syncReducedFrame();
      this._ensureLoop();
    }
  }

  _readAttrs() {
    const rawState = this.getAttribute("state");
    const normState = rawState === "working" ? "tooling" : rawState;
    if (Object.hasOwn(STATES, normState)) this._state = normState;

    const rawFam = this.getAttribute("family");
    if (Object.hasOwn(FAMILIES, rawFam)) this._family = rawFam;

    if (this.getAttribute("layout") === "compare") this._layout = "compare";
    const p = parseFloat(this.getAttribute("pace"));
    if (Number.isFinite(p) && p > 0) this._pace = clamp(p, 0.4, 2.0);

    this._heroEngine = new LoaderEngine(this._family, this._state);
    this._compareEngines.forEach((eng, st) => eng.transitionTo(st, this._family, this.reduced));
  }

  setState(nextState) {
    const norm = nextState === "working" ? "tooling" : nextState;
    if (!Object.hasOwn(STATES, norm)) return;
    this.stopDemo();
    this._applyState(norm, true);
  }

  setFamily(nextFamily) {
    if (!Object.hasOwn(FAMILIES, nextFamily)) return;
    this._applyFamily(nextFamily, true);
  }

  replay() {
    this._stepStart = performance.now();
    this._heroEngine.replayMark(this.reduced);
    this._compareEngines.forEach((eng) => eng.replayMark(this.reduced));
    this._drawAllOnce();
    this._ensureLoop();
  }

  runDemo() {
    this.stopDemo();
    if (this._layout === "compare") {
      this._layout = "single";
      this._render();
    }
    this._demoRunning = true;
    this._demoIdx = 0;
    this._history = [];
    this._advanceDemo();
  }

  stopDemo() {
    clearTimeout(this._demoTimer);
    this._demoTimer = 0;
    if (this._demoRunning) {
      this._demoRunning = false;
      this._updateSingleDom();
    }
  }

  _advanceDemo() {
    if (!this._demoRunning) return;
    const step = DEMO_STEPS[this._demoIdx];
    if (!step) {
      this._demoRunning = false;
      this._updateSingleDom();
      return;
    }
    this._applyState(step.state, true, true);
    if (step.duration > 0) {
      const waitMs = this.reduced ? 700 : Math.round(step.duration / Math.max(0.6, this._pace));
      this._demoTimer = setTimeout(() => {
        const elapsedSec = ((performance.now() - this._stepStart) / 1000).toFixed(1);
        if (step.doneText) {
          this._history.push({ text: step.doneText, dur: `${elapsedSec}s`, delta: step.delta });
          if (this._history.length > 3) this._history.shift();
        }
        this._demoIdx++;
        this._advanceDemo();
      }, waitMs);
    } else {
      this._demoRunning = false;
      this._updateSingleDom();
    }
  }

  _applyState(nextState, emit = true, fromDemo = false) {
    const prevElapsed = Math.max(0.4, (performance.now() - this._stepStart) / 1000);
    if (STATES[nextState]?.mark) {
      this._finalDur = `${Math.min(99, prevElapsed).toFixed(1)}s`;
    }
    if (!fromDemo && nextState !== this._state) {
      this._history = [];
    }
    this._state = nextState;
    this._stepStart = performance.now();
    this._heroEngine.transitionTo(nextState, this._family, this.reduced);
    this._updateSingleDom();
    this._drawAllOnce();
    this._ensureLoop();
    if (emit) {
      this.dispatchEvent(
        new CustomEvent("dp-state-change", {
          bubbles: true,
          composed: true,
          detail: { state: nextState },
        })
      );
    }
  }

  _applyFamily(nextFamily, emit = true) {
    this._family = nextFamily;
    this._heroEngine.transitionTo(this._state, nextFamily, this.reduced);
    this._compareEngines.forEach((eng, st) => eng.transitionTo(st, nextFamily, this.reduced));
    this._updateFamilyDom();
    this._drawAllOnce();
    this._ensureLoop();
    if (emit) {
      this.dispatchEvent(
        new CustomEvent("dp-family-change", {
          bubbles: true,
          composed: true,
          detail: { family: nextFamily },
        })
      );
    }
  }

  _syncReducedFrame() {
    this._heroEngine.transitionTo(this._state, this._family, this.reduced);
    this._compareEngines.forEach((eng, st) => eng.transitionTo(st, this._family, this.reduced));
    this._drawAllOnce();
  }

  _render() {
    const root = this.shadowRoot;
    const hideControls = this.getAttribute("controls") === "none";
    const fam = FAMILIES[this._family];
    const st = STATES[this._state];

    const topBar = hideControls
      ? ""
      : `
      <div class="topbar">
        <div class="seg" role="group" aria-label="视图模式">
          <button type="button" data-layout="single" aria-pressed="${this._layout === "single"}">单态聚焦</button>
          <button type="button" data-layout="compare" aria-pressed="${this._layout === "compare"}">全态对比</button>
        </div>
        <div class="top-actions">
          <button type="button" class="btn primary" data-act="demo">
            <span class="btn-dot" aria-hidden="true"></span>
            <span data-el="demo-label">${this._demoRunning ? "停止演练" : "演练一轮"}</span>
          </button>
          <button type="button" class="btn" data-act="replay">重播转场</button>
        </div>
      </div>`;

    const singleBody = `
      <div class="focus-stage">
        <div class="hero-box">
          <canvas class="hero-canvas" data-canvas="hero" aria-hidden="true"></canvas>
          <div class="hero-meta" data-el="hero-meta">${fam.label} · ${st.short}</div>
        </div>
        <div class="turn-pane">
          <div class="turn-head">
            <div class="state-title">
              <span data-el="state-label">${st.label}</span>
              <span class="state-tag" data-el="fam-badge">${fam.label}</span>
            </div>
            <span class="state-note" data-el="state-note">${st.note}</span>
          </div>

          <div class="trace-box">
            <div class="trace-history" data-el="trace-history"></div>
            <div class="live-status" role="status" aria-live="polite">
              <canvas class="inline-canvas" data-canvas="inline" aria-hidden="true"></canvas>
              <span class="live-copy ${st.shimmer ? "is-shimmer" : ""} ${this._state === "error" ? "is-error" : ""}" data-el="live-copy">${st.copy}</span>
              <span class="live-timer" data-el="live-timer">0.0s</span>
            </div>
            <div class="wait-bar" data-el="wait-bar" ${this._state === "waiting" ? "" : "hidden"}>
              <span>方案已准备就绪，确认后继续收尾</span>
              <div class="wait-actions">
                <button type="button" class="wait-btn" data-act="wait-reject">驳回</button>
                <button type="button" class="wait-btn ok" data-act="wait-approve">批准继续</button>
              </div>
            </div>
          </div>

          <div class="metrics-row" data-el="metrics">
            <span>速率 <b data-el="m-speed">${st.speed} u/s</b></span>
            <span>自转 <b data-el="m-spin">${st.spin.toFixed(2)} rad/s</b></span>
            <span>尾迹 <b data-el="m-trail">${Math.round(st.trail * 100)}%</b></span>
            <span>导轨 <b data-el="m-guide">${Math.round(st.guide * 100)}%</b></span>
          </div>
        </div>
      </div>

      <div class="state-tabs" role="tablist" aria-label="Agent 运行状态">
        ${STATE_ORDER.map(
          (k) => `
          <button type="button" class="state-tab" role="tab"
            data-state="${k}"
            aria-selected="${k === this._state}"
            tabindex="${k === this._state ? 0 : -1}">
            <span class="dot" aria-hidden="true"></span>${STATES[k].label}
          </button>`
        ).join("")}
      </div>`;

    const compareBody = `
      <div class="compare-grid" role="group" aria-label="全态并排对比">
        ${STATE_ORDER.map((k) => {
          const item = STATES[k];
          const spec =
            item.mark === "tick"
              ? "淡出 240ms · 绘勾 420ms"
              : item.mark === "cross"
                ? "绘叉 420ms · 阻尼抖动"
                : `${item.speed} u/s · 尾迹 ${Math.round(item.trail * 100)}%`;
          return `
            <button type="button" class="cmp-card" data-cmp="${k}" aria-pressed="${k === this._state}">
              <div class="cmp-top">
                <canvas class="cmp-canvas" data-canvas="cmp-${k}" aria-hidden="true"></canvas>
                <span class="cmp-timer" data-cmp-timer="${k}">0.0s</span>
              </div>
              <div class="cmp-name ${k === "error" ? "is-error" : ""}">${item.label}</div>
              <div class="cmp-desc">${item.copy}</div>
              <div class="cmp-spec">${spec}</div>
            </button>`;
        }).join("")}
      </div>`;

    const controlsBody = hideControls
      ? ""
      : `
      <div class="controls">
        <div class="ctrl-head">
          <span class="ctrl-label">曲线族风格（10 套原创算法）</span>
          <span class="ctrl-hint" data-el="fam-desc">${fam.desc}</span>
        </div>
        <div class="family-pills" role="group" aria-label="曲线族风格">
          ${FAMILY_ORDER.map(
            (f) => `
            <button type="button" class="fam-btn" data-family="${f}" aria-pressed="${f === this._family}">
              ${FAMILIES[f].label}
            </button>`
          ).join("")}
        </div>
        <div class="sliders">
          <label class="slider-row">
            <span class="slider-top"><span>节奏倍率</span><output data-out="pace">${this._pace.toFixed(2)}×</output></span>
            <input type="range" data-param="pace" min="0.4" max="2" step="0.05" value="${this._pace}">
          </label>
          <label class="slider-row">
            <span class="slider-top"><span>尾迹占比</span><output data-out="trail">${Math.round(this._trailScale * 100)}%</output></span>
            <input type="range" data-param="trail" min="0.5" max="1.6" step="0.05" value="${this._trailScale}">
          </label>
          <label class="slider-row">
            <span class="slider-top"><span>线宽比例</span><output data-out="stroke">${this._strokeScale.toFixed(2)}×</output></span>
            <input type="range" data-param="stroke" min="0.7" max="1.35" step="0.05" value="${this._strokeScale}">
          </label>
        </div>
      </div>`;

    root.innerHTML = `<style>${CSS}</style><div class="shell">${topBar}${this._layout === "compare" ? compareBody : singleBody}${controlsBody}</div>`;
    this._setupCanvases();
    this._updateSingleDom();
    this._drawAllOnce();
  }

  _setupCanvases() {
    this._canvases = [];
    const dpr = Math.max(2, Math.min(3, globalThis.devicePixelRatio || 1));
    const init = (el, cssSize, engine, surfaceSelector) => {
      if (!el) return;
      el.width = Math.round(cssSize * dpr);
      el.height = Math.round(cssSize * dpr);
      const ctx = el.getContext("2d");
      const scale = el.width / 64;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      this._canvases.push({ el, ctx, engine, surfaceSelector });
    };

    const root = this.shadowRoot;
    if (this._layout === "compare") {
      STATE_ORDER.forEach((s) => {
        const el = root.querySelector(`[data-canvas="cmp-${s}"]`);
        init(el, 44, this._compareEngines.get(s), `[data-cmp="${s}"]`);
      });
    } else {
      init(root.querySelector('[data-canvas="hero"]'), 112, this._heroEngine, ".hero-box");
      init(root.querySelector('[data-canvas="inline"]'), 24, this._heroEngine, ".trace-box");
    }
  }

  _updateSingleDom() {
    const root = this.shadowRoot;
    const st = STATES[this._state];
    const fam = FAMILIES[this._family];

    const demoLbl = root.querySelector('[data-el="demo-label"]');
    if (demoLbl) demoLbl.textContent = this._demoRunning ? "停止演练" : "演练一轮";

    const heroMeta = root.querySelector('[data-el="hero-meta"]');
    if (heroMeta) heroMeta.textContent = `${fam.label} · ${st.short}`;

    const stateLabel = root.querySelector('[data-el="state-label"]');
    if (stateLabel) stateLabel.textContent = st.label;

    const stateNote = root.querySelector('[data-el="state-note"]');
    if (stateNote) stateNote.textContent = st.note;

    const liveCopy = root.querySelector('[data-el="live-copy"]');
    if (liveCopy) {
      liveCopy.textContent = st.copy;
      liveCopy.classList.toggle("is-shimmer", !!st.shimmer);
      liveCopy.classList.toggle("is-error", this._state === "error");
    }

    const waitBar = root.querySelector('[data-el="wait-bar"]');
    if (waitBar) waitBar.hidden = this._state !== "waiting";

    const hist = root.querySelector('[data-el="trace-history"]');
    if (hist) {
      hist.innerHTML = this._history
        .map((item) => {
          const deltaHtml = item.delta
            ? (() => {
                const [a, d] = item.delta.split(" ");
                return `<span class="trace-delta"><span class="add">${a}</span><span class="del">${d}</span></span>`;
              })()
            : "";
          return `<div class="trace-line"><span class="trace-line-main"><span>${item.text}</span>${deltaHtml}</span><span class="trace-dur">${item.dur}</span></div>`;
        })
        .join("");
    }

    const mSpeed = root.querySelector('[data-el="m-speed"]');
    const mSpin = root.querySelector('[data-el="m-spin"]');
    const mTrail = root.querySelector('[data-el="m-trail"]');
    const mGuide = root.querySelector('[data-el="m-guide"]');
    if (mSpeed) mSpeed.textContent = `${Math.round(st.speed * this._pace)} u/s`;
    if (mSpin) mSpin.textContent = `${(st.spin * this._pace).toFixed(2)} rad/s`;
    if (mTrail) mTrail.textContent = `${Math.round(clamp(st.trail * this._trailScale, 0.08, 0.75) * 100)}%`;
    if (mGuide) mGuide.textContent = `${Math.round(st.guide * 100)}%`;

    root.querySelectorAll(".state-tab").forEach((btn) => {
      const active = btn.dataset.state === this._state;
      btn.setAttribute("aria-selected", String(active));
      btn.tabIndex = active ? 0 : -1;
    });
    root.querySelectorAll(".cmp-card").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.cmp === this._state));
    });
  }

  _updateFamilyDom() {
    const root = this.shadowRoot;
    const fam = FAMILIES[this._family];
    const badge = root.querySelector('[data-el="fam-badge"]');
    if (badge) badge.textContent = fam.label;
    const desc = root.querySelector('[data-el="fam-desc"]');
    if (desc) desc.textContent = fam.desc;
    const heroMeta = root.querySelector('[data-el="hero-meta"]');
    if (heroMeta) heroMeta.textContent = `${fam.label} · ${STATES[this._state].short}`;
    root.querySelectorAll(".fam-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.family === this._family));
    });
  }

  _syncSliderDom() {
    const root = this.shadowRoot;
    const paceIn = root.querySelector('input[data-param="pace"]');
    const paceOut = root.querySelector('output[data-out="pace"]');
    if (paceIn) paceIn.value = String(this._pace);
    if (paceOut) paceOut.textContent = `${this._pace.toFixed(2)}×`;
    this._updateSingleDom();
  }

  _onClick(e) {
    const btn = e.target.closest("button");
    if (!btn) return;
    const d = btn.dataset;
    if (d.state) {
      this.setState(d.state);
    } else if (d.family) {
      this.setFamily(d.family);
    } else if (d.layout) {
      const next = d.layout === "compare" ? "compare" : "single";
      if (next !== this._layout) {
        this._layout = next;
        this._render();
        this._ensureLoop();
        this.dispatchEvent(
          new CustomEvent("dp-layout-change", { bubbles: true, composed: true, detail: { layout: next } })
        );
      }
    } else if (d.cmp) {
      const target = d.cmp;
      this._state = target;
      const eng = this._compareEngines.get(target);
      eng?.replayMark(this.reduced);
      this._updateSingleDom();
      this._drawAllOnce();
      this.dispatchEvent(
        new CustomEvent("dp-state-change", { bubbles: true, composed: true, detail: { state: target } })
      );
    } else if (d.act === "demo") {
      if (this._demoRunning) this.stopDemo();
      else this.runDemo();
    } else if (d.act === "replay") {
      this.replay();
    } else if (d.act === "wait-approve") {
      this.stopDemo();
      this._history.push({ text: "已确认方案并放行执行", dur: `${((performance.now() - this._stepStart) / 1000).toFixed(1)}s`, delta: "" });
      this._applyState("done", true, true);
    } else if (d.act === "wait-reject") {
      this.stopDemo();
      this._history.push({ text: "已退回修改，重新规划路径", dur: `${((performance.now() - this._stepStart) / 1000).toFixed(1)}s`, delta: "" });
      this._applyState("thinking", true, true);
    }
  }

  _onInput(e) {
    const input = e.target;
    const param = input?.dataset?.param;
    if (!param) return;
    const val = parseFloat(input.value);
    if (!Number.isFinite(val)) return;
    if (param === "pace") {
      this._pace = clamp(val, 0.4, 2.0);
      const out = this.shadowRoot.querySelector('output[data-out="pace"]');
      if (out) out.textContent = `${this._pace.toFixed(2)}×`;
      this._updateSingleDom();
    } else if (param === "trail") {
      this._trailScale = clamp(val, 0.5, 1.6);
      const out = this.shadowRoot.querySelector('output[data-out="trail"]');
      if (out) out.textContent = `${Math.round(this._trailScale * 100)}%`;
      this._updateSingleDom();
    } else if (param === "stroke") {
      this._strokeScale = clamp(val, 0.7, 1.35);
      const out = this.shadowRoot.querySelector('output[data-out="stroke"]');
      if (out) out.textContent = `${this._strokeScale.toFixed(2)}×`;
    }
    this._drawAllOnce();
  }

  _onKeydown(e) {
    const tab = e.target?.dataset?.state;
    if (!tab || e.target.getAttribute("role") !== "tab") return;
    const idx = STATE_ORDER.indexOf(tab);
    const n = STATE_ORDER.length;
    const next = {
      ArrowRight: STATE_ORDER[(idx + 1) % n],
      ArrowLeft: STATE_ORDER[(idx + n - 1) % n],
      Home: STATE_ORDER[0],
      End: STATE_ORDER[n - 1],
    }[e.key];
    if (!next) return;
    e.preventDefault();
    this.setState(next);
    this.shadowRoot.querySelector(`.state-tab[data-state="${next}"]`)?.focus();
  }

  _sampleColors(surfaceSelector) {
    const root = this.shadowRoot;
    const hostCs = getComputedStyle(this);
    const ink = parseRgb(hostCs.color, [23, 24, 26]);
    const surfEl = surfaceSelector ? root.querySelector(surfaceSelector) : root.querySelector(".shell");
    const surfCs = surfEl ? getComputedStyle(surfEl) : hostCs;
    const bg = parseRgb(surfCs.backgroundColor, [255, 255, 255]);
    return { bg, ink };
  }

  _drawAllOnce() {
    if (!this._canvases?.length) return;
    const red = this.reduced;
    for (const item of this._canvases) {
      const { bg, ink } = this._sampleColors(item.surfaceSelector);
      item.engine.draw(item.ctx, bg, ink, this._trailScale, this._strokeScale, red);
    }
  }

  _ensureLoop() {
    if (this.reduced || !this._visible || document.hidden) {
      this._stopLoop();
      this._drawAllOnce();
      return;
    }
    if (this._raf) return;
    this._lastNow = performance.now();
    const tick = (now) => {
      this._raf = 0;
      if (this.reduced || !this._visible || document.hidden) return;
      const dt = clamp((now - this._lastNow) / 1000, 0, 0.05);
      this._lastNow = now;

      if (this._layout === "compare") {
        this._compareEngines.forEach((eng) => eng.step(dt, this._pace, this._trailScale, false));
        STATE_ORDER.forEach((s) => {
          const el = this.shadowRoot.querySelector(`[data-cmp-timer="${s}"]`);
          if (!el) return;
          if (STATES[s].mark) {
            el.textContent = s === "done" ? "2.4s" : "1.8s";
          } else {
            const sec = (((now - this._compareStarts[s]) / 1000) * this._pace) % 60;
            el.textContent = `${sec.toFixed(1)}s`;
          }
        });
      } else {
        this._heroEngine.step(dt, this._pace, this._trailScale, false);
        const timerEl = this.shadowRoot.querySelector('[data-el="live-timer"]');
        if (timerEl) {
          if (STATES[this._state].mark) {
            timerEl.textContent = this._finalDur;
          } else {
            const sec = Math.max(0, (now - this._stepStart) / 1000);
            timerEl.textContent = `${sec.toFixed(1)}s`;
          }
        }
      }

      this._drawAllOnce();
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
  }
}

if (!customElements.get("dp-agent-loaders")) {
  customElements.define("dp-agent-loaders", DpAgentLoaders);
}
