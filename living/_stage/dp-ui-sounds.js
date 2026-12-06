// dp-ui-sounds.js — 零依赖纯 Web Audio 界面音效库（Studio 通用模块）
// 无外部音频文件，纯原生 Web Audio API 实时合成；内建防爆音软包络与柔和限幅器。
// 用法：import { playSound, SOUNDS } from "./dp-ui-sounds.js"; playSound("click");

export const SOUND_GROUPS = ["按压与轻触", "开关与切换", "状态与反馈", "AI 与流式交互"];

export const SOUNDS = /*@sounds-start*/[
  {
    "id": "tap",
    "name": "轻触",
    "group": "按压与轻触",
    "durationMs": 22,
    "when": "常规按钮点击、卡片按下反馈，圆润不突兀",
    "tags": ["按钮", "轻触", "点击", "press", "tap", "button"],
    "curve": [0.15, 0.53, 1.0, 0.8, 0.47, 0.2, 0.16, 0.07, 0.04, 0.02, 0.01, 0.01, 0.01, 0, 0, 0],
    "voices": [
      { "type": "tone", "wave": "sine", "f0": 320, "f1": 115, "delay": 0, "dur": 0.022, "gain": 0.42 },
      { "type": "noise", "filter": "bandpass", "freq": 1500, "q": 2.2, "delay": 0, "dur": 0.01, "gain": 0.18 }
    ]
  },
  {
    "id": "click",
    "name": "机械微动",
    "group": "按压与轻触",
    "durationMs": 26,
    "when": "工具栏按钮、确认操作、精密控件触发",
    "tags": ["点击", "微动", "机械", "click", "switch", "tactile"],
    "curve": [0.52, 1.0, 0.65, 0.61, 0.35, 0.19, 0.1, 0.05, 0.03, 0.01, 0.01, 0, 0, 0, 0, 0],
    "voices": [
      { "type": "noise", "filter": "highpass", "freq": 2600, "q": 1.1, "delay": 0, "dur": 0.008, "gain": 0.36 },
      { "type": "tone", "wave": "triangle", "f0": 1750, "f1": 640, "delay": 0.001, "dur": 0.022, "gain": 0.26, "filterFreq": 2400 }
    ]
  },
  {
    "id": "tick",
    "name": "刻度步进",
    "group": "按压与轻触",
    "durationMs": 14,
    "when": "数字步进按钮的单次点按；拖动、滚轮这类连续操作不发声",
    "tags": ["刻度", "滑条", "滚轮", "tick", "detent", "slider", "stepper"],
    "curve": [0.3, 0.59, 0.96, 1.0, 0.59, 0.32, 0.13, 0.08, 0.04, 0.02, 0.01, 0.01, 0, 0, 0, 0],
    "voices": [
      { "type": "noise", "filter": "bandpass", "freq": 3200, "q": 4.8, "delay": 0, "dur": 0.009, "gain": 0.28 },
      { "type": "tone", "wave": "sine", "f0": 2350, "f1": 1600, "delay": 0, "dur": 0.012, "gain": 0.14 }
    ]
  },
  {
    "id": "thud",
    "name": "落底阻尼",
    "group": "按压与轻触",
    "durationMs": 48,
    "when": "抽屉回弹落位、卡片拖拽吸边停稳",
    "tags": ["落位", "阻尼", "抽屉", "拖拽", "thud", "drop", "snap"],
    "curve": [0.59, 1.0, 0.56, 0.3, 0.3, 0.15, 0.07, 0.07, 0.03, 0.02, 0.01, 0.01, 0, 0, 0, 0],
    "voices": [
      { "type": "tone", "wave": "sine", "f0": 145, "f1": 56, "delay": 0.0, "dur": 0.048, "gain": 0.56, "filterFreq": 360 },
      { "type": "noise", "filter": "lowpass", "freq": 420, "q": 0.8, "delay": 0.0, "dur": 0.0162, "gain": 0.18 }
    ]
  },
  {
    "id": "toggle-on",
    "name": "开启",
    "group": "开关与切换",
    "durationMs": 48,
    "when": "开关拨至开启、深色切入、功能启用",
    "tags": ["开关", "开启", "切换", "toggle", "on", "enable"],
    "curve": [0.21, 0.31, 0.12, 0.04, 0.01, 0.29, 1.0, 0.82, 0.38, 0.17, 0.08, 0.03, 0.01, 0.01, 0, 0],
    "voices": [
      { "type": "tone", "wave": "sine", "f0": 480, "f1": 540, "delay": 0.0, "dur": 0.0212, "gain": 0.24 },
      { "type": "tone", "wave": "sine", "f0": 680, "f1": 760, "delay": 0.0169, "dur": 0.0311, "gain": 0.32 }
    ]
  },
  {
    "id": "toggle-off",
    "name": "关闭",
    "group": "开关与切换",
    "durationMs": 48,
    "when": "开关拨至关闭、取消勾选、退出聚焦",
    "tags": ["开关", "关闭", "取消", "toggle", "off", "disable"],
    "curve": [0.27, 0.36, 0.14, 0.03, 0.01, 0.18, 1.0, 0.95, 0.39, 0.17, 0.08, 0.04, 0.01, 0.01, 0, 0],
    "voices": [
      { "type": "tone", "wave": "sine", "f0": 620, "f1": 540, "delay": 0.0, "dur": 0.0201, "gain": 0.24 },
      { "type": "tone", "wave": "sine", "f0": 440, "f1": 370, "delay": 0.017, "dur": 0.031, "gain": 0.28, "filterFreq": 1400 }
    ]
  },
  {
    "id": "tab-switch",
    "name": "切页签",
    "group": "开关与切换",
    "durationMs": 32,
    "when": "分段控件、顶栏导航与筛选胶囊切换",
    "tags": ["页签", "切换", "导航", "tab", "segment", "switch"],
    "curve": [0.56, 1.0, 0.89, 0.45, 0.3, 0.2, 0.12, 0.07, 0.04, 0.03, 0.02, 0.01, 0, 0, 0, 0],
    "voices": [
      { "type": "noise", "filter": "bandpass", "freq": 1150, "q": 2.4, "delay": 0, "dur": 0.018, "gain": 0.22 },
      { "type": "tone", "wave": "triangle", "f0": 310, "f1": 210, "delay": 0, "dur": 0.03, "gain": 0.22, "filterFreq": 950 }
    ]
  },
  {
    "id": "select",
    "name": "选中条目",
    "group": "开关与切换",
    "durationMs": 48,
    "when": "下拉菜单选中、命令面板回车确认",
    "tags": ["选中", "菜单", "列表", "select", "pick", "item"],
    "curve": [0.54, 1.0, 0.77, 0.5, 0.32, 0.2, 0.12, 0.08, 0.05, 0.03, 0.02, 0.01, 0.01, 0, 0, 0],
    "voices": [
      { "type": "tone", "wave": "triangle", "f0": 680, "f1": 660, "delay": 0, "dur": 0.046, "gain": 0.28, "filterFreq": 2100 },
      { "type": "tone", "wave": "sine", "f0": 1360, "f1": 1320, "delay": 0, "dur": 0.028, "gain": 0.1 }
    ]
  },
  {
    "id": "success",
    "name": "完成",
    "group": "状态与反馈",
    "durationMs": 48,
    "when": "保存成功、复制完成、上传结束或表单提交通过",
    "tags": ["完成", "成功", "保存", "复制", "success", "done", "chime"],
    "curve": [0.3, 0.44, 0.24, 0.09, 0.65, 1.0, 0.65, 0.32, 0.54, 0.39, 0.15, 0.05, 0.03, 0.01, 0, 0],
    "voices": [
      { "type": "tone", "wave": "sine", "f0": 523.25, "f1": 523.25, "delay": 0.0, "dur": 0.0246, "gain": 0.26, "filterFreq": 2400 },
      { "type": "tone", "wave": "sine", "f0": 659.25, "f1": 659.25, "delay": 0.0123, "dur": 0.0335, "gain": 0.28, "filterFreq": 2600 },
      { "type": "tone", "wave": "sine", "f0": 783.99, "f1": 783.99, "delay": 0.0212, "dur": 0.0268, "gain": 0.14 }
    ]
  },
  {
    "id": "error",
    "name": "拦截报错",
    "group": "状态与反馈",
    "durationMs": 48,
    "when": "表单校验未通过、权限受限或请求失败提醒",
    "tags": ["报错", "错误", "失败", "拦截", "error", "invalid", "deny"],
    "curve": [0.33, 0.33, 0.09, 0.01, 0, 0, 0, 0.4, 1.0, 0.39, 0.16, 0.07, 0.03, 0.01, 0, 0],
    "voices": [
      { "type": "tone", "wave": "triangle", "f0": 196, "f1": 182, "delay": 0.0, "dur": 0.0193, "gain": 0.34, "filterFreq": 520 },
      { "type": "tone", "wave": "triangle", "f0": 164, "f1": 146, "delay": 0.0224, "dur": 0.0256, "gain": 0.36, "filterFreq": 480 }
    ]
  },
  {
    "id": "warning",
    "name": "轻提示",
    "group": "状态与反馈",
    "durationMs": 48,
    "when": "弱警告、额度提醒、需要确认的非阻塞状态",
    "tags": ["提示", "警告", "通知", "warning", "notice", "alert"],
    "curve": [0.86, 1.0, 0.71, 0.51, 0.36, 0.22, 0.14, 0.09, 0.06, 0.04, 0.02, 0.01, 0.01, 0, 0, 0],
    "voices": [
      { "type": "tone", "wave": "sine", "f0": 440, "f1": 392, "delay": 0.0, "dur": 0.048, "gain": 0.28, "filterFreq": 1600 },
      { "type": "tone", "wave": "triangle", "f0": 880, "f1": 784, "delay": 0.0, "dur": 0.024, "gain": 0.08, "filterFreq": 1800 }
    ]
  },
  {
    "id": "delete",
    "name": "移除归档",
    "group": "状态与反馈",
    "durationMs": 48,
    "when": "条目录入归档、清除草稿或移出列表",
    "tags": ["删除", "移除", "归档", "清空", "delete", "archive", "remove"],
    "curve": [0.64, 1.0, 0.76, 0.51, 0.38, 0.24, 0.15, 0.11, 0.06, 0.04, 0.02, 0.01, 0.01, 0.01, 0, 0],
    "voices": [
      { "type": "noise", "filter": "bandpass", "freq": 2200, "freqEnd": 520, "q": 1.6, "delay": 0.0, "dur": 0.048, "gain": 0.26 },
      { "type": "tone", "wave": "sine", "f0": 380, "f1": 165, "delay": 0.0, "dur": 0.048, "gain": 0.22 }
    ]
  },
  {
    "id": "pop-open",
    "name": "面板浮现",
    "group": "AI 与流式交互",
    "durationMs": 48,
    "when": "弹出菜单、悬浮气泡、模态大窗或侧边回答展开",
    "tags": ["弹层", "展开", "气泡", "面板", "pop", "open", "popover", "modal"],
    "curve": [0.58, 1.0, 0.93, 0.56, 0.36, 0.26, 0.16, 0.11, 0.07, 0.04, 0.03, 0.02, 0.01, 0.01, 0, 0],
    "voices": [
      { "type": "tone", "wave": "sine", "f0": 330, "f1": 620, "delay": 0.0, "dur": 0.048, "gain": 0.26 },
      { "type": "noise", "filter": "bandpass", "freq": 1600, "freqEnd": 2600, "q": 2.0, "delay": 0.0, "dur": 0.03, "gain": 0.12 }
    ]
  },
  {
    "id": "pop-close",
    "name": "面板收起",
    "group": "AI 与流式交互",
    "durationMs": 48,
    "when": "关闭浮层、折回抽屉或隐藏辅助面板",
    "tags": ["收起", "关闭", "弹层", "折叠", "pop", "close", "dismiss"],
    "curve": [0.63, 1.0, 0.79, 0.54, 0.36, 0.26, 0.16, 0.11, 0.06, 0.04, 0.03, 0.02, 0.01, 0.01, 0, 0],
    "voices": [
      { "type": "tone", "wave": "sine", "f0": 540, "f1": 270, "delay": 0.0, "dur": 0.048, "gain": 0.24, "filterFreq": 1600 }
    ]
  },
  {
    "id": "ai-start",
    "name": "AI 开始思考",
    "group": "AI 与流式交互",
    "durationMs": 48,
    "when": "发送提问后 AI 接单、启动工具调用或深度检索",
    "tags": ["AI", "思考", "开始", "发送", "流式", "ai-start", "thinking", "prompt"],
    "curve": [0.75, 1.0, 0.76, 0.89, 0.64, 0.39, 0.3, 0.17, 0.13, 0.07, 0.04, 0.02, 0.02, 0.01, 0.01, 0],
    "voices": [
      { "type": "tone", "wave": "sine", "f0": 587.33, "f1": 880, "delay": 0.0, "dur": 0.048, "gain": 0.2, "filterFreq": 2400 },
      { "type": "tone", "wave": "sine", "f0": 1174.66, "f1": 1318.5, "delay": 0.0062, "dur": 0.0377, "gain": 0.07 }
    ]
  },
  {
    "id": "ai-done",
    "name": "AI 回答就绪",
    "group": "AI 与流式交互",
    "durationMs": 48,
    "when": "长任务执行完毕、流式生成结束，轻柔提醒回到界面",
    "tags": ["AI", "回答", "就绪", "结束", "长任务", "ai-done", "complete", "finish"],
    "curve": [0.27, 0.39, 0.21, 0.09, 0.19, 0.85, 1.0, 0.62, 0.3, 0.13, 0.06, 0.03, 0.01, 0.01, 0, 0],
    "voices": [
      { "type": "tone", "wave": "sine", "f0": 698.46, "f1": 698.46, "delay": 0.0, "dur": 0.0258, "gain": 0.22, "filterFreq": 2600 },
      { "type": "tone", "wave": "sine", "f0": 1046.5, "f1": 1046.5, "delay": 0.0143, "dur": 0.0337, "gain": 0.24, "filterFreq": 3000 },
      { "type": "tone", "wave": "sine", "f0": 2093, "f1": 2093, "delay": 0.0163, "dur": 0.0238, "gain": 0.06 }
    ]
  }
]/*@sounds-end*/;

const BRIGHTNESS_SCALE = { soft: 0.74, balanced: 1.0, crisp: 1.32 };

let sharedCtx = null;
let sharedOut = null;
let noiseCache = null;

function getAudioEngine() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctx();
    const comp = sharedCtx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.002;
    comp.release.value = 0.08;
    comp.connect(sharedCtx.destination);
    sharedOut = comp;
  }
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {});
  }
  return { ctx: sharedCtx, out: sharedOut };
}

function getNoiseBuffer(ctx) {
  if (noiseCache && noiseCache.sampleRate === ctx.sampleRate) return noiseCache;
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseCache = buf;
  return buf;
}

/**
 * 播放单个界面音效。
 * @param {string} id 音效 ID（见 SOUNDS）
 * @param {{ volume?: number, brightness?: "soft"|"balanced"|"crisp", muted?: boolean }} [opts]
 * @returns {boolean} 是否成功调度播放
 */
export function playSound(id, opts = {}) {
  if (opts.muted) return false;
  const sound = SOUNDS.find((s) => s.id === id);
  if (!sound) return false;
  const eng = getAudioEngine();
  if (!eng) return false;

  const { ctx, out } = eng;
  const volume = Math.max(0, Math.min(1, opts.volume ?? 0.45));
  if (volume <= 0.001) return false;
  const bScale = BRIGHTNESS_SCALE[opts.brightness] ?? 1.0;

  const bus = ctx.createGain();
  bus.gain.setValueAtTime(volume, ctx.currentTime);
  bus.connect(out);

  const now = ctx.currentTime + 0.002;

  for (const v of sound.voices) {
    const t0 = now + (v.delay ?? 0);
    const dur = Math.max(0.008, v.dur ?? 0.04);
    const t1 = t0 + dur;
    const peak = Math.max(0.001, v.gain ?? 0.25);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.004, dur * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, t1);
    env.connect(bus);

    if (v.type === "tone") {
      const osc = ctx.createOscillator();
      osc.type = v.wave ?? "sine";
      const f0 = Math.max(40, (v.f0 ?? 440) * (0.94 + 0.06 * bScale));
      const f1 = Math.max(40, (v.f1 ?? f0) * (0.94 + 0.06 * bScale));
      osc.frequency.setValueAtTime(f0, t0);
      if (Math.abs(f1 - f0) > 0.5) {
        osc.frequency.exponentialRampToValueAtTime(f1, t1);
      }

      if (v.filterFreq) {
        const flt = ctx.createBiquadFilter();
        flt.type = "lowpass";
        flt.frequency.setValueAtTime(Math.min(18000, v.filterFreq * bScale), t0);
        osc.connect(flt);
        flt.connect(env);
      } else {
        osc.connect(env);
      }
      osc.start(t0);
      osc.stop(t1 + 0.015);
    } else if (v.type === "noise") {
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const flt = ctx.createBiquadFilter();
      flt.type = v.filter ?? "bandpass";
      const f0 = Math.min(18000, Math.max(80, (v.freq ?? 1600) * bScale));
      flt.frequency.setValueAtTime(f0, t0);
      if (v.freqEnd) {
        const f1 = Math.min(18000, Math.max(80, v.freqEnd * bScale));
        flt.frequency.exponentialRampToValueAtTime(f1, t1);
      }
      if (v.q) flt.Q.setValueAtTime(v.q, t0);
      src.connect(flt);
      flt.connect(env);
      src.start(t0);
      src.stop(t1 + 0.015);
    }
  }
  return true;
}

/** 创建带预设音量与静音状态的便捷控制器 */
export function createSoundKit(defaults = {}) {
  const cfg = { volume: 0.45, brightness: "balanced", muted: false, ...defaults };
  return {
    play: (id, override) => playSound(id, { ...cfg, ...override }),
    setVolume: (v) => { cfg.volume = v; },
    setBrightness: (b) => { cfg.brightness = b; },
    setMuted: (m) => { cfg.muted = Boolean(m); },
    get config() { return { ...cfg }; },
  };
}

/** 为任意单个音效生成零依赖、可直接复制粘贴的独立 Web Audio 函数 */
export function getSoundSnippet(id) {
  const sound = SOUNDS.find((s) => s.id === id);
  if (!sound) return "";
  const fnName = "play" + sound.id.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
  const hasNoise = sound.voices.some((v) => v.type === "noise");
  const lines = [
    `// ${sound.name}（${sound.id}，${sound.durationMs}ms）— ${sound.when}`,
    `let _ctx;`,
    `export function ${fnName}(volume = 0.45) {`,
    `  const Ctx = window.AudioContext || window.webkitAudioContext;`,
    `  if (!Ctx) return;`,
    `  _ctx ||= new Ctx();`,
    `  if (_ctx.state === "suspended") _ctx.resume();`,
    `  const now = _ctx.currentTime + 0.002;`,
    `  const bus = _ctx.createGain();`,
    `  bus.gain.setValueAtTime(volume, _ctx.currentTime);`,
    `  bus.connect(_ctx.destination);`,
  ];
  if (hasNoise) {
    lines.push(
      `  const nBuf = _ctx.createBuffer(1, Math.floor(_ctx.sampleRate * 0.12), _ctx.sampleRate);`,
      `  const nData = nBuf.getChannelData(0);`,
      `  for (let i = 0; i < nData.length; i++) nData[i] = Math.random() * 2 - 1;`
    );
  }
  sound.voices.forEach((v, idx) => {
    const t0 = v.delay ? `now + ${v.delay}` : "now";
    const t1 = `${t0} + ${v.dur}`;
    lines.push(`  {`);
    lines.push(`    const g = _ctx.createGain();`);
    lines.push(`    g.gain.setValueAtTime(0.0001, ${t0});`);
    lines.push(`    g.gain.linearRampToValueAtTime(${v.gain}, ${t0} + ${Math.min(0.004, +(v.dur * 0.25).toFixed(4))});`);
    lines.push(`    g.gain.exponentialRampToValueAtTime(0.0001, ${t1});`);
    lines.push(`    g.connect(bus);`);
    if (v.type === "tone") {
      lines.push(`    const o = _ctx.createOscillator();`);
      lines.push(`    o.type = "${v.wave ?? "sine"}";`);
      lines.push(`    o.frequency.setValueAtTime(${v.f0}, ${t0});`);
      if (Math.abs((v.f1 ?? v.f0) - v.f0) > 0.5) {
        lines.push(`    o.frequency.exponentialRampToValueAtTime(${v.f1}, ${t1});`);
      }
      if (v.filterFreq) {
        lines.push(
          `    const f = _ctx.createBiquadFilter();`,
          `    f.type = "lowpass";`,
          `    f.frequency.setValueAtTime(${v.filterFreq}, ${t0});`,
          `    o.connect(f);`,
          `    f.connect(g);`
        );
      } else {
        lines.push(`    o.connect(g);`);
      }
      lines.push(`    o.start(${t0});`, `    o.stop(${t1} + 0.015);`);
    } else {
      lines.push(
        `    const s = _ctx.createBufferSource();`,
        `    s.buffer = nBuf;`,
        `    const f = _ctx.createBiquadFilter();`,
        `    f.type = "${v.filter ?? "bandpass"}";`,
        `    f.frequency.setValueAtTime(${v.freq}, ${t0});`
      );
      if (v.freqEnd) lines.push(`    f.frequency.exponentialRampToValueAtTime(${v.freqEnd}, ${t1});`);
      if (v.q) lines.push(`    f.Q.setValueAtTime(${v.q}, ${t0});`);
      lines.push(`    s.connect(f);`, `    f.connect(g);`, `    s.start(${t0});`, `    s.stop(${t1} + 0.015);`);
    }
    lines.push(`  }`);
  });
  lines.push(`}`);
  return lines.join("\n");
}
