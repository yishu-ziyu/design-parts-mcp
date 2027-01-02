/**
 * <dp-directory-constellation> — 目录关系星丛画布
 *
 * 交互形态灵感参考 volund.design/releases 目录可视化星丛画布（X 收藏 209：https://x.com/i/status/2128191067959042546）。
 * 全部 Web Component 源码、力导向稳态排布引擎、弹簧镜头相机、双视图联动与示例数据均为零依赖独立原创实现（MIT 许可）。
 *
 * 属性：
 *   dataset="web-engine|design-tokens|audio-synth"（默认 web-engine）
 *   mode="constellation|split"（默认 constellation；split 为目录树折叠对照 + 星丛双视图）
 *   focus="<nodeId>"（聚焦指定模块节点，清空则回到全景）
 *   theme="light|dark"
 *   reduced-motion（布尔属性）
 *
 * 事件：
 *   dp-select  { detail: { kind: "node"|"dir"|"none", id, path, imports, importedBy } }
 *   dp-mode    { detail: { mode } }
 *   dp-dataset { detail: { dataset } }
 *
 * 方法：
 *   focusNode(id), focusDirectory(dirId), resetView(), setMode(mode), setDataset(name), replay()
 */

const TYPE_META = {
  code: {
    label: "逻辑",
    light: "#3b5bdb",
    dark: "#7494ff",
    softLight: "rgba(59, 91, 219, 0.14)",
    softDark: "rgba(116, 148, 255, 0.20)",
  },
  compute: {
    label: "算法",
    light: "#d97706",
    dark: "#f59e0b",
    softLight: "rgba(217, 119, 6, 0.14)",
    softDark: "rgba(245, 158, 11, 0.20)",
  },
  style: {
    label: "样式",
    light: "#0d9488",
    dark: "#2dd4bf",
    softLight: "rgba(13, 148, 136, 0.14)",
    softDark: "rgba(45, 212, 191, 0.20)",
  },
  config: {
    label: "配置",
    light: "#7c3aed",
    dark: "#a78bfa",
    softLight: "rgba(124, 58, 237, 0.14)",
    softDark: "rgba(167, 139, 250, 0.20)",
  },
  doc: {
    label: "文档",
    light: "#e11d48",
    dark: "#fb7185",
    softLight: "rgba(225, 29, 72, 0.14)",
    softDark: "rgba(251, 113, 133, 0.20)",
  },
};

const TYPE_ORDER = ["code", "compute", "style", "config", "doc"];

const MODES = {
  constellation: "星丛视图",
  split: "树图对照",
};

const DATASETS = {
  "web-engine": {
    label: "渲染内核仓库",
    seed: 104729,
    dirs: [
      { id: "core", name: "core/", role: "场景与管线内核", hue: "code" },
      { id: "layout", name: "layout/", role: "排布与字形测算", hue: "style" },
      { id: "shaders", name: "shaders/", role: "光影着色程序", hue: "compute" },
      { id: "runtime", name: "runtime/", role: "调度与资源缓存", hue: "config" },
      { id: "docs", name: "docs/", role: "架构与协议说明", hue: "doc" },
    ],
    nodes: [
      { id: "renderer", dir: "core", name: "renderer.ts", kb: 34.2, lines: 842, type: "code", role: "主渲染循环与通道编排" },
      { id: "scene-graph", dir: "core", name: "scene-graph.ts", kb: 22.8, lines: 590, type: "code", role: "层次节点树与世界矩阵" },
      { id: "camera-rig", dir: "core", name: "camera-rig.ts", kb: 14.6, lines: 368, type: "code", role: "阻尼相机与视锥裁剪" },
      { id: "frame-clock", dir: "core", name: "frame-clock.ts", kb: 6.4, lines: 164, type: "code", role: "帧时步进与降帧保护" },
      { id: "hit-test", dir: "core", name: "hit-test.ts", kb: 11.2, lines: 288, type: "compute", role: "空间拾取与边界求交" },

      { id: "flex-solver", dir: "layout", name: "flex-solver.ts", kb: 27.5, lines: 685, type: "compute", role: "约束排布与折行求解" },
      { id: "glyph-atlas", dir: "layout", name: "glyph-atlas.ts", kb: 19.4, lines: 472, type: "compute", role: "字形图集与距离场打包" },
      { id: "bounds-tree", dir: "layout", name: "bounds-tree.ts", kb: 13.8, lines: 340, type: "code", role: "四叉边界索引加速" },
      { id: "theme-vars", dir: "layout", name: "theme-vars.css", kb: 8.6, lines: 226, type: "style", role: "语义色阶与圆角令牌" },
      { id: "surface-skin", dir: "layout", name: "surface-skin.css", kb: 12.1, lines: 312, type: "style", role: "层次表面与阴影规范" },

      { id: "pbr-surface", dir: "shaders", name: "pbr-surface.wgsl", kb: 24.0, lines: 530, type: "compute", role: "微表面反射与环境光" },
      { id: "post-bloom", dir: "shaders", name: "post-bloom.wgsl", kb: 16.5, lines: 382, type: "compute", role: "降采样辉光与色调映射" },
      { id: "shadow-map", dir: "shaders", name: "shadow-map.wgsl", kb: 18.2, lines: 416, type: "compute", role: "级联软阴影采样" },
      { id: "sdf-stroke", dir: "shaders", name: "sdf-stroke.wgsl", kb: 11.4, lines: 265, type: "compute", role: "抗锯齿矢量描边片元" },
      { id: "shader-defs", dir: "shaders", name: "shader-defs.json", kb: 5.8, lines: 144, type: "config", role: "管线绑定槽位清单" },

      { id: "event-bus", dir: "runtime", name: "event-bus.ts", kb: 9.2, lines: 230, type: "code", role: "低开销类型化派发" },
      { id: "worker-pool", dir: "runtime", name: "worker-pool.ts", kb: 17.6, lines: 428, type: "code", role: "离屏工作线程队列" },
      { id: "asset-cache", dir: "runtime", name: "asset-cache.ts", kb: 15.1, lines: 364, type: "code", role: "LRU 纹理与缓冲区池" },
      { id: "build-graph", dir: "runtime", name: "build-graph.mjs", kb: 10.4, lines: 256, type: "config", role: "静态依赖打包脚本" },
      { id: "manifest", dir: "runtime", name: "manifest.json", kb: 4.5, lines: 108, type: "config", role: "能力开关与构建元数据" },

      { id: "pipeline-md", dir: "docs", name: "pipeline.md", kb: 13.2, lines: 294, type: "doc", role: "帧生命周期与渲染阶段" },
      { id: "layout-spec", dir: "docs", name: "layout-spec.md", kb: 9.8, lines: 215, type: "doc", role: "排布边界与缩放约定" },
      { id: "shader-guide", dir: "docs", name: "shader-guide.md", kb: 11.6, lines: 248, type: "doc", role: "着色槽位与采样预算" },
      { id: "release-log", dir: "docs", name: "release-log.md", kb: 7.4, lines: 178, type: "doc", role: "版本变更与迁移摘要" },
    ],
    edges: [
      ["renderer", "scene-graph"],
      ["renderer", "camera-rig"],
      ["renderer", "frame-clock"],
      ["renderer", "pbr-surface"],
      ["renderer", "post-bloom"],
      ["renderer", "shadow-map"],
      ["renderer", "asset-cache"],
      ["scene-graph", "bounds-tree"],
      ["scene-graph", "event-bus"],
      ["camera-rig", "frame-clock"],
      ["camera-rig", "event-bus"],
      ["hit-test", "scene-graph"],
      ["hit-test", "bounds-tree"],
      ["hit-test", "camera-rig"],
      ["flex-solver", "bounds-tree"],
      ["flex-solver", "glyph-atlas"],
      ["flex-solver", "theme-vars"],
      ["glyph-atlas", "sdf-stroke"],
      ["glyph-atlas", "asset-cache"],
      ["surface-skin", "theme-vars"],
      ["pbr-surface", "shader-defs"],
      ["post-bloom", "shader-defs"],
      ["shadow-map", "shader-defs"],
      ["sdf-stroke", "shader-defs"],
      ["worker-pool", "event-bus"],
      ["worker-pool", "asset-cache"],
      ["asset-cache", "manifest"],
      ["build-graph", "manifest"],
      ["build-graph", "shader-defs"],
      ["pipeline-md", "renderer"],
      ["pipeline-md", "frame-clock"],
      ["layout-spec", "flex-solver"],
      ["layout-spec", "surface-skin"],
      ["shader-guide", "pbr-surface"],
      ["shader-guide", "post-bloom"],
      ["release-log", "manifest"],
    ],
  },

  "design-tokens": {
    label: "设计令牌库",
    seed: 208391,
    dirs: [
      { id: "tokens", name: "tokens/", role: "色彩与字阶基础", hue: "style" },
      { id: "primitives", name: "primitives/", role: "交互原子构件", hue: "code" },
      { id: "motion", name: "motion/", role: "弹簧与物理曲线", hue: "compute" },
      { id: "specs", name: "specs/", role: "验收规范与清单", hue: "doc" },
    ],
    nodes: [
      { id: "color-scale", dir: "tokens", name: "color-scale.css", kb: 18.6, lines: 448, type: "style", role: "明暗双色阶与中性灰" },
      { id: "type-ramp", dir: "tokens", name: "type-ramp.css", kb: 11.4, lines: 262, type: "style", role: "字号阶梯与等宽数字" },
      { id: "radius-grid", dir: "tokens", name: "radius-grid.css", kb: 7.2, lines: 174, type: "style", role: "同心圆角与间距模数" },
      { id: "elevation", dir: "tokens", name: "elevation.css", kb: 9.5, lines: 224, type: "style", role: "多层柔阴影与发丝边" },
      { id: "token-map", dir: "tokens", name: "token-map.json", kb: 14.2, lines: 340, type: "config", role: "跨端令牌映射词典" },

      { id: "button-core", dir: "primitives", name: "button-core.ts", kb: 15.8, lines: 382, type: "code", role: "按压态与焦点环管理" },
      { id: "popover-pos", dir: "primitives", name: "popover-pos.ts", kb: 24.4, lines: 610, type: "code", role: "锚定浮层避边定位" },
      { id: "focus-trap", dir: "primitives", name: "focus-trap.ts", kb: 12.6, lines: 310, type: "code", role: "键盘焦点闭环与返还" },
      { id: "roving-tab", dir: "primitives", name: "roving-tab.ts", kb: 10.2, lines: 244, type: "code", role: "方向键游走索引" },
      { id: "list-virtual", dir: "primitives", name: "list-virtual.ts", kb: 21.0, lines: 512, type: "code", role: "长列表可视窗口裁剪" },

      { id: "spring-rk4", dir: "motion", name: "spring-rk4.ts", kb: 19.2, lines: 468, type: "compute", role: "四阶龙格库塔弹簧求解" },
      { id: "inertia-drag", dir: "motion", name: "inertia-drag.ts", kb: 16.4, lines: 396, type: "compute", role: "橡皮筋阻尼与甩动惯性" },
      { id: "curves-json", dir: "motion", name: "curves.json", kb: 6.1, lines: 148, type: "config", role: "进退场时长与缓动预设" },
      { id: "reduce-guard", dir: "motion", name: "reduce-guard.ts", kb: 7.8, lines: 186, type: "code", role: "减弱动效统一降级守卫" },

      { id: "contrast-audit", dir: "specs", name: "contrast-audit.mjs", kb: 13.5, lines: 320, type: "config", role: "WCAG 对比度批量校验" },
      { id: "a11y-matrix", dir: "specs", name: "a11y-matrix.md", kb: 12.0, lines: 266, type: "doc", role: "键鼠与读屏验收矩阵" },
      { id: "motion-guide", dir: "specs", name: "motion-guide.md", kb: 10.4, lines: 228, type: "doc", role: "微动效节奏与打断准则" },
      { id: "migration-md", dir: "specs", name: "migration.md", kb: 8.1, lines: 182, type: "doc", role: "令牌换肤接入说明" },
    ],
    edges: [
      ["button-core", "color-scale"],
      ["button-core", "radius-grid"],
      ["button-core", "spring-rk4"],
      ["popover-pos", "elevation"],
      ["popover-pos", "focus-trap"],
      ["popover-pos", "spring-rk4"],
      ["popover-pos", "curves-json"],
      ["focus-trap", "roving-tab"],
      ["list-virtual", "roving-tab"],
      ["list-virtual", "inertia-drag"],
      ["spring-rk4", "curves-json"],
      ["spring-rk4", "reduce-guard"],
      ["inertia-drag", "spring-rk4"],
      ["inertia-drag", "reduce-guard"],
      ["color-scale", "token-map"],
      ["type-ramp", "token-map"],
      ["radius-grid", "token-map"],
      ["elevation", "color-scale"],
      ["contrast-audit", "color-scale"],
      ["contrast-audit", "token-map"],
      ["a11y-matrix", "focus-trap"],
      ["a11y-matrix", "contrast-audit"],
      ["motion-guide", "spring-rk4"],
      ["motion-guide", "curves-json"],
      ["migration-md", "token-map"],
    ],
  },

  "audio-synth": {
    label: "音频合成引擎",
    seed: 319047,
    dirs: [
      { id: "dsp", name: "dsp/", role: "信号生成与滤波", hue: "compute" },
      { id: "patch", name: "patch/", role: "调制矩阵与音序", hue: "code" },
      { id: "panel", name: "panel/", role: "旋钮与示波界面", hue: "style" },
      { id: "banks", name: "banks/", role: "音色预设与手册", hue: "config" },
    ],
    nodes: [
      { id: "oscillator", dir: "dsp", name: "oscillator.ts", kb: 23.6, lines: 576, type: "compute", role: "抗混叠多波形振荡器" },
      { id: "biquad-flt", dir: "dsp", name: "biquad-filter.ts", kb: 17.8, lines: 426, type: "compute", role: "零延迟梯形低通滤波" },
      { id: "reverb-tail", dir: "dsp", name: "reverb-tail.ts", kb: 26.2, lines: 640, type: "compute", role: "反馈延迟空间混响" },
      { id: "envelope", dir: "dsp", name: "adsr-env.ts", kb: 11.2, lines: 274, type: "compute", role: "指数包络与门控曲线" },
      { id: "limiter", dir: "dsp", name: "soft-limiter.ts", kb: 8.9, lines: 214, type: "compute", role: "母线软削波防爆音" },

      { id: "mod-matrix", dir: "patch", name: "mod-matrix.ts", kb: 21.4, lines: 520, type: "code", role: "源到目标调制路由表" },
      { id: "sequencer", dir: "patch", name: "step-seq.ts", kb: 19.0, lines: 460, type: "code", role: "16 步时钟音序器" },
      { id: "voice-alloc", dir: "patch", name: "voice-alloc.ts", kb: 14.5, lines: 352, type: "code", role: "八复音声部抢占分配" },
      { id: "midi-bridge", dir: "patch", name: "midi-bridge.ts", kb: 12.1, lines: 294, type: "code", role: "键盘与 MIDI 通道映射" },

      { id: "scope-view", dir: "panel", name: "scope-view.ts", kb: 16.8, lines: 404, type: "code", role: "实时波形与频谱示波" },
      { id: "dial-knob", dir: "panel", name: "dial-knob.css", kb: 10.6, lines: 256, type: "style", role: "精密旋钮与刻度环样式" },
      { id: "rack-theme", dir: "panel", name: "rack-theme.css", kb: 9.4, lines: 230, type: "style", role: "机架面板与指示灯令牌" },
      { id: "patch-cables", dir: "panel", name: "patch-cables.ts", kb: 15.2, lines: 368, type: "code", role: "悬链线跳线绘制与拖拽" },

      { id: "warm-pad", dir: "banks", name: "warm-pad.json", kb: 6.4, lines: 152, type: "config", role: "模拟弦乐铺底音色" },
      { id: "glass-bell", dir: "banks", name: "glass-bell.json", kb: 5.8, lines: 138, type: "config", role: "清脆泛音钟琴预设" },
      { id: "routing-doc", dir: "banks", name: "routing.md", kb: 10.9, lines: 242, type: "doc", role: "调制链路与采样率说明" },
    ],
    edges: [
      ["voice-alloc", "oscillator"],
      ["voice-alloc", "envelope"],
      ["voice-alloc", "biquad-flt"],
      ["biquad-flt", "oscillator"],
      ["reverb-tail", "biquad-flt"],
      ["limiter", "reverb-tail"],
      ["mod-matrix", "oscillator"],
      ["mod-matrix", "biquad-flt"],
      ["mod-matrix", "envelope"],
      ["sequencer", "voice-alloc"],
      ["sequencer", "mod-matrix"],
      ["midi-bridge", "voice-alloc"],
      ["scope-view", "limiter"],
      ["scope-view", "rack-theme"],
      ["patch-cables", "mod-matrix"],
      ["patch-cables", "rack-theme"],
      ["dial-knob", "rack-theme"],
      ["warm-pad", "mod-matrix"],
      ["glass-bell", "oscillator"],
      ["glass-bell", "reverb-tail"],
      ["routing-doc", "mod-matrix"],
      ["routing-doc", "voice-alloc"],
    ],
  },
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fileRadius(kb) {
  // 圆面积与模块体积正相关：r ∝ sqrt(kb)
  return clamp(5.2 + Math.sqrt(Math.max(1, kb)) * 2.75, 7.5, 22.5);
}

/**
 * 构建确定性力导向稳态目录星丛：
 * 1. 目录中心以黄金角排布并做环间斥力平衡
 * 2. 节点受目录引力、节点防碰撞斥力与跨目录引用弹簧共同作用收敛至稳态
 * 3. 反算每目录包裹环半径并做二次环间分离，保证星丛疏密匀称、零重叠
 */
function buildConstellationGraph(datasetKey) {
  const key = Object.hasOwn(DATASETS, datasetKey) ? datasetKey : "web-engine";
  const ds = DATASETS[key];
  const rand = mulberry32(ds.seed);

  const dirMap = new Map();
  const dirs = ds.dirs.map((d, idx) => {
    const angle = (idx / ds.dirs.length) * Math.PI * 2 - Math.PI / 2 + 0.22;
    const orbit = ds.dirs.length >= 5 ? 168 : 150;
    const item = {
      ...d,
      x: Math.cos(angle) * orbit + (rand() - 0.5) * 20,
      y: Math.sin(angle) * orbit * 0.74 + (rand() - 0.5) * 16,
      r: 72,
      nodes: [],
      totalKb: 0,
      alpha: 1,
      targetAlpha: 1,
    };
    dirMap.set(d.id, item);
    return item;
  });

  const nodeMap = new Map();
  const nodes = ds.nodes.map((n) => {
    const dir = dirMap.get(n.dir);
    const localIdx = dir.nodes.length;
    const gAngle = localIdx * 2.3999632 + rand() * 0.35;
    const gDist = 20 + Math.sqrt(localIdx + 0.6) * 22;
    const r = fileRadius(n.kb);
    const node = {
      ...n,
      path: `${dir.name}${n.name}`,
      r,
      x: dir.x + Math.cos(gAngle) * gDist,
      y: dir.y + Math.sin(gAngle) * gDist,
      vx: 0,
      vy: 0,
      restX: 0,
      restY: 0,
      startX: 0,
      startY: 0,
      imports: [],
      importedBy: [],
      alpha: 1,
      targetAlpha: 1,
    };
    dir.nodes.push(node);
    dir.totalKb += n.kb;
    nodeMap.set(n.id, node);
    return node;
  });

  const edges = [];
  for (const [fromId, toId] of ds.edges) {
    const from = nodeMap.get(fromId);
    const to = nodeMap.get(toId);
    if (!from || !to || from === to) continue;
    from.imports.push(to.id);
    to.importedBy.push(from.id);
    edges.push({ from, to });
  }

  // 第一阶段：根据节点数估算初始目录半径并分散目录引力中心
  for (const d of dirs) {
    d.r = 46 + Math.sqrt(d.nodes.length) * 26;
  }
  for (let iter = 0; iter < 55; iter++) {
    for (let i = 0; i < dirs.length; i++) {
      for (let j = i + 1; j < dirs.length; j++) {
        const a = dirs[i];
        const b = dirs[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy) || 0.001;
        const minDist = a.r + b.r + 48;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.24;
          dx /= dist;
          dy /= dist;
          a.x -= dx * push;
          a.y -= dy * push;
          b.x += dx * push;
          b.y += dy * push;
        }
      }
    }
    // 温和向画布中心收拢，保持横向略宽于纵向的视觉比例
    for (const d of dirs) {
      d.x *= 0.992;
      d.y *= 0.986;
    }
  }

  // 重新将子节点锚到目录中心附近
  for (const d of dirs) {
    d.nodes.forEach((n, idx) => {
      const a = idx * 2.3999632 + 0.4;
      const dist = idx === 0 ? 10 : 22 + Math.sqrt(idx) * 21;
      n.x = d.x + Math.cos(a) * dist;
      n.y = d.y + Math.sin(a) * dist;
      n.vx = 0;
      n.vy = 0;
    });
  }

  // 第二阶段：力导向稳态迭代（目录引力 + 节点防重叠斥力 + 引用弹簧）
  for (let iter = 0; iter < 160; iter++) {
    const cool = 1 - iter / 185;
    // 1. 目录中心引力
    for (const n of nodes) {
      const dir = dirMap.get(n.dir);
      const dx = dir.x - n.x;
      const dy = dir.y - n.y;
      const pull = 0.055;
      n.vx += dx * pull;
      n.vy += dy * pull;
    }
    // 2. 跨节点防重叠斥力
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy) || 0.01;
        const sameDir = a.dir === b.dir;
        const pad = sameDir ? 21 : 30;
        const minDist = a.r + b.r + pad;
        if (dist < minDist) {
          const force = ((minDist - dist) / dist) * (sameDir ? 0.34 : 0.42);
          a.vx -= dx * force;
          a.vy -= dy * force;
          b.vx += dx * force;
          b.vy += dy * force;
        } else if (sameDir && dist < 120) {
          const repel = 18 / (dist * dist);
          a.vx -= dx * repel;
          a.vy -= dy * repel;
          b.vx += dx * repel;
          b.vy += dy * repel;
        }
      }
    }
    // 3. 引用连线温和弹簧（将跨目录强关联节点牵引至各自环相向的一侧）
    for (const e of edges) {
      const dx = e.to.x - e.from.x;
      const dy = e.to.y - e.from.y;
      const dist = Math.hypot(dx, dy) || 1;
      const sameDir = e.from.dir === e.to.dir;
      const target = sameDir ? e.from.r + e.to.r + 30 : 120;
      const k = sameDir ? 0.012 : 0.0085;
      const f = ((dist - target) / dist) * k;
      e.from.vx += dx * f;
      e.from.vy += dy * f;
      e.to.vx -= dx * f;
      e.to.vy -= dy * f;
    }
    // 积分与阻尼
    for (const n of nodes) {
      n.vx *= 0.82;
      n.vy *= 0.82;
      const stepX = clamp(n.vx * cool, -12, 12);
      const stepY = clamp(n.vy * cool, -12, 12);
      n.x += stepX;
      n.y += stepY;
    }
  }

  // 第三阶段：以子节点真实质心修正目录环中心与包裹半径，再做环间洁净分离
  for (const d of dirs) {
    if (!d.nodes.length) continue;
    let cx = 0;
    let cy = 0;
    for (const n of d.nodes) {
      cx += n.x;
      cy += n.y;
    }
    d.x = cx / d.nodes.length;
    d.y = cy / d.nodes.length;
    let maxR = 44;
    for (const n of d.nodes) {
      const reach = Math.hypot(n.x - d.x, n.y - d.y) + n.r + 22;
      if (reach > maxR) maxR = reach;
    }
    d.r = maxR;
  }

  for (let iter = 0; iter < 48; iter++) {
    for (let i = 0; i < dirs.length; i++) {
      for (let j = i + 1; j < dirs.length; j++) {
        const a = dirs[i];
        const b = dirs[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy) || 0.01;
        const minDist = a.r + b.r + 34;
        if (dist < minDist) {
          const shift = (minDist - dist) * 0.35;
          const nx = (dx / dist) * shift;
          const ny = (dy / dist) * shift;
          a.x -= nx;
          a.y -= ny;
          b.x += nx;
          b.y += ny;
          for (const n of a.nodes) {
            n.x -= nx;
            n.y -= ny;
          }
          for (const n of b.nodes) {
            n.x += nx;
            n.y += ny;
          }
        }
      }
    }
  }

  // 整体居中至原点 (0, 0) 并计算全景包围盒
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const d of dirs) {
    minX = Math.min(minX, d.x - d.r);
    maxX = Math.max(maxX, d.x + d.r);
    minY = Math.min(minY, d.y - d.r - 18);
    maxY = Math.max(maxY, d.y + d.r + 12);
  }
  const midX = (minX + maxX) * 0.5;
  const midY = (minY + maxY) * 0.5;
  for (const d of dirs) {
    d.x -= midX;
    d.y -= midY;
  }
  for (const n of nodes) {
    n.x -= midX;
    n.y -= midY;
    n.restX = n.x;
    n.restY = n.y;
    // 为 replay 预留柔和扩张起势坐标
    n.startX = n.x * 1.16 + (rand() - 0.5) * 26;
    n.startY = n.y * 1.16 + (rand() - 0.5) * 26;
  }

  const bounds = {
    minX: minX - midX,
    maxX: maxX - midX,
    minY: minY - midY,
    maxY: maxY - midY,
    w: maxX - minX,
    h: maxY - minY,
  };

  // 计算热点枢纽节点（按一跳度排序）
  const hubs = [...nodes]
    .sort((a, b) => b.imports.length + b.importedBy.length - (a.imports.length + a.importedBy.length))
    .slice(0, 3);

  return { key, label: ds.label, dirs, dirMap, nodes, nodeMap, edges, bounds, hubs };
}

const STYLE = `
:host {
  display: block;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  color: var(--dp-ink, #17181a);
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f3ef);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6f7074);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --_radius: var(--dp-radius, 16px);
  --_mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --_out-color: #2558e8;
  --_in-color: #d97706;
  --_shadow: 0 1px 2px rgba(23, 24, 26, 0.05), 0 12px 30px -12px rgba(23, 24, 26, 0.12);
}

:host([theme="dark"]) {
  color: var(--dp-ink, #f2f2f0);
  --_surface: var(--dp-surface, #17181d);
  --_subtle: var(--dp-surface-subtle, #1f2128);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9497a1);
  --_accent: var(--dp-accent, #6b9bff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_out-color: #6b9bff;
  --_in-color: #f59e0b;
  --_shadow: 0 2px 4px rgba(0, 0, 0, 0.35), 0 18px 40px -14px rgba(0, 0, 0, 0.55);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  max-width: 100%;
  background: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  display: flex;
  flex-direction: column;
}

.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--_line);
}

.brand-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.brand-mark {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--_accent);
  flex-shrink: 0;
}

.brand-title {
  font-size: 13.5px;
  font-weight: 620;
  letter-spacing: -0.01em;
  color: var(--_ink);
  white-space: nowrap;
}

.stat-pill {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: 999px;
  padding: 2px 8px;
  white-space: nowrap;
}

.controls-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  justify-content: flex-end;
  min-width: 0;
}

.search-wrap {
  position: relative;
  flex: 0 1 210px;
  min-width: 130px;
  max-width: 100%;
}

.search-icon {
  position: absolute;
  left: 9px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--_muted);
  pointer-events: none;
  display: flex;
}

.search-input {
  width: 100%;
  height: 30px;
  padding: 0 26px 0 28px;
  border-radius: 8px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font-family: inherit;
  font-size: 12px;
  outline: none;
  transition: border-color 160ms ease-out, background-color 160ms ease-out;
}

.search-input::placeholder {
  color: var(--_muted);
}

.search-input:focus {
  border-color: var(--_accent);
  background: var(--_surface);
}

.search-clear {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: var(--_muted);
  cursor: pointer;
  display: none;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  line-height: 1;
  padding: 0;
}

.search-clear.visible {
  display: inline-flex;
}

.search-results {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 5px);
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: 10px;
  box-shadow: var(--_shadow);
  z-index: 30;
  max-height: 220px;
  overflow-y: auto;
  padding: 4px;
  display: none;
}

.search-results.open {
  display: block;
}

.search-opt {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--_ink);
  border-radius: 7px;
  padding: 6px 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  font-family: inherit;
  font-size: 12px;
  text-align: left;
  transition: background-color 120ms ease-out;
}

.search-opt.active {
  background: var(--_subtle);
}

.search-opt-main {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.search-opt-path {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--_mono);
  font-size: 11.5px;
}

.search-opt-kb {
  font-family: var(--_mono);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  flex-shrink: 0;
}

.search-empty {
  padding: 10px 8px;
  font-size: 11.5px;
  color: var(--_muted);
  text-align: center;
}

.mode-seg {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 9px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  flex-shrink: 0;
}

.mode-btn {
  border: none;
  background: transparent;
  color: var(--_muted);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 520;
  padding: 4px 9px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 160ms ease-out, color 160ms ease-out, transform 120ms ease-out;
}

.mode-btn[aria-selected="true"] {
  background: var(--_accent);
  color: #ffffff;
}

:host([theme="dark"]) .mode-btn[aria-selected="true"] {
  color: #0d111a;
  font-weight: 620;
}

.mode-btn:active {
  transform: scale(0.97);
}

.mode-btn:focus-visible,
.legend-pill:focus-visible,
.zoom-btn:focus-visible,
.tree-dir-btn:focus-visible,
.tree-file-btn:focus-visible,
.chip-btn:focus-visible,
.reset-link:focus-visible,
.search-clear:focus-visible,
.search-opt:focus-visible,
.constellation-canvas:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.legend-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  padding: 8px 14px;
  border-bottom: 1px solid var(--_line);
  background: var(--_surface);
}

.type-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}

.legend-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--_line);
  background: transparent;
  color: var(--_muted);
  border-radius: 999px;
  padding: 2.5px 8px;
  font-family: inherit;
  font-size: 11px;
  cursor: pointer;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
}

.legend-pill[aria-pressed="true"] {
  background: var(--_subtle);
  border-color: var(--_accent);
  color: var(--_ink);
  font-weight: 560;
}

.legend-pill:active {
  transform: scale(0.97);
}

.type-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.hop-legend {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 11px;
  color: var(--_muted);
  white-space: nowrap;
}

.hop-key {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.hop-line {
  width: 12px;
  height: 2px;
  border-radius: 2px;
}

.hop-line.out {
  background: var(--_out-color);
}

.hop-line.in {
  background: var(--_in-color);
}

.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-height: 410px;
}

.shell.is-narrow .workspace {
  min-height: 0;
}

.workspace.is-split {
  grid-template-columns: 224px minmax(0, 1fr);
}

.shell.is-narrow .workspace.is-split {
  grid-template-columns: minmax(0, 1fr);
}

.tree-panel {
  display: none;
  flex-direction: column;
  background: var(--_subtle);
  border-right: 1px solid var(--_line);
  max-height: 430px;
  overflow-y: auto;
  padding: 8px 6px;
}

.workspace.is-split .tree-panel {
  display: flex;
}

.shell.is-narrow .workspace.is-split .tree-panel {
  order: 2;
  border-right: none;
  border-top: 1px solid var(--_line);
  max-height: 210px;
}

.tree-group {
  margin-bottom: 4px;
}

.tree-dir-btn {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--_ink);
  border-radius: 7px;
  padding: 5px 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  cursor: pointer;
  font-family: inherit;
  font-size: 12px;
  font-weight: 580;
  text-align: left;
  transition: background-color 140ms ease-out, color 140ms ease-out;
}

.tree-dir-btn[aria-current="true"] {
  background: var(--_surface);
  color: var(--_accent);
}

.tree-dir-left {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.tree-chev {
  width: 12px;
  height: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--_muted);
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
  flex-shrink: 0;
}

.tree-group.collapsed .tree-chev {
  transform: rotate(-90deg);
}

.tree-dir-name {
  font-family: var(--_mono);
  font-size: 11.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-dir-meta {
  font-family: var(--_mono);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  flex-shrink: 0;
}

.tree-files {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 2px 0 4px 16px;
}

.tree-group.collapsed .tree-files {
  display: none;
}

.tree-file-btn {
  width: 100%;
  border: 1px solid transparent;
  background: transparent;
  color: var(--_ink);
  border-radius: 6px;
  padding: 4px 7px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  cursor: pointer;
  font-family: inherit;
  font-size: 11.5px;
  text-align: left;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, opacity 180ms ease-out;
}

.tree-file-btn.is-dim {
  opacity: 0.34;
}

.tree-file-btn.is-neighbor {
  background: var(--_surface);
}

.tree-file-btn[aria-current="true"] {
  background: var(--_surface);
  border-color: var(--_accent);
  font-weight: 600;
}

.tree-file-left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.tree-file-name {
  font-family: var(--_mono);
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-file-kb {
  font-family: var(--_mono);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  flex-shrink: 0;
}

.canvas-stage {
  position: relative;
  width: 100%;
  height: 430px;
  background: var(--_subtle);
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}

.shell.is-narrow .canvas-stage {
  height: 330px;
}

.constellation-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}

.constellation-canvas.is-dragging {
  cursor: grabbing;
}

.constellation-canvas.is-pointing {
  cursor: pointer;
}

.hud-top-left {
  position: absolute;
  left: 10px;
  top: 10px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 999px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  font-size: 11px;
  color: var(--_muted);
  pointer-events: none;
  max-width: calc(100% - 20px);
}

.hud-zoom {
  font-family: var(--_mono);
  font-variant-numeric: tabular-nums;
  color: var(--_ink);
  font-weight: 560;
}

.hud-tip {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.zoom-controls {
  position: absolute;
  right: 10px;
  bottom: 10px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border-radius: 10px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.zoom-btn {
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--_ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-family: var(--_mono);
  font-size: 13px;
  padding: 0;
  transition: background-color 140ms ease-out, color 140ms ease-out, transform 120ms ease-out;
}

.zoom-btn:active {
  transform: scale(0.95);
}

.inspector {
  border-top: 1px solid var(--_line);
  padding: 11px 14px;
  background: var(--_surface);
  border-radius: 0 0 var(--_radius) var(--_radius);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.insp-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
}

.insp-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.insp-path {
  font-family: var(--_mono);
  font-size: 12.5px;
  font-weight: 620;
  color: var(--_ink);
  word-break: break-all;
}

.insp-badge {
  font-family: var(--_mono);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  color: var(--_muted);
}

.insp-desc {
  font-size: 12px;
  color: var(--_muted);
  margin: 0;
  line-height: 1.45;
}

.reset-link {
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  border-radius: 7px;
  padding: 3px 9px;
  font-family: inherit;
  font-size: 11.5px;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 140ms ease-out, color 140ms ease-out, transform 120ms ease-out;
}

.reset-link:active {
  transform: scale(0.97);
}

.hop-rows {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
}

.hop-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.hop-label {
  font-size: 11px;
  font-weight: 580;
  color: var(--_muted);
  white-space: nowrap;
}

.hop-label.out {
  color: var(--_out-color);
}

.hop-label.in {
  color: var(--_in-color);
}

.chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  border-radius: 6px;
  padding: 2px 7px;
  font-family: var(--_mono);
  font-size: 11px;
  cursor: pointer;
  transition: border-color 140ms ease-out, background-color 140ms ease-out, transform 120ms ease-out;
}

.chip-btn:active {
  transform: scale(0.97);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (hover: hover) and (pointer: fine) {
  .mode-btn:not([aria-selected="true"]):hover {
    color: var(--_ink);
  }
  .legend-pill:hover {
    border-color: var(--_accent);
    color: var(--_ink);
  }
  .zoom-btn:hover {
    background: var(--_subtle);
    color: var(--_accent);
  }
  .tree-dir-btn:hover {
    background: var(--_surface);
  }
  .tree-file-btn:hover {
    background: var(--_surface);
    opacity: 1;
  }
  .chip-btn:hover {
    border-color: var(--_accent);
    background: var(--_surface);
  }
  .reset-link:hover {
    border-color: var(--_accent);
    color: var(--_accent);
  }
  .search-opt:hover {
    background: var(--_subtle);
  }
  .search-clear:hover {
    color: var(--_ink);
  }
}

@media (max-width: 600px) {
  .topbar {
    padding: 10px 11px;
  }
  .controls-group {
    width: 100%;
    justify-content: space-between;
  }
  .search-wrap {
    flex: 1 1 120px;
  }
  .legend-bar {
    padding: 7px 11px;
  }
  .hop-legend {
    display: none;
  }
  .inspector {
    padding: 10px 11px;
  }
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  transition-duration: 0.01ms !important;
  animation-duration: 0.01ms !important;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`;

const TEMPLATE = `
<style>${STYLE}</style>
<section class="shell" role="region" aria-label="目录关系星丛画布">
  <header class="topbar">
    <div class="brand-group">
      <span class="brand-mark" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.5 2"/>
          <circle cx="8" cy="8" r="2.2" fill="currentColor"/>
          <circle cx="12.5" cy="4.2" r="1.4" fill="currentColor" opacity="0.72"/>
          <circle cx="3.8" cy="11.4" r="1.2" fill="currentColor" opacity="0.56"/>
        </svg>
      </span>
      <span class="brand-title" data-el="repo-title">渲染内核仓库</span>
      <span class="stat-pill" data-el="repo-stat">24 项 · 36 引用</span>
    </div>
    <div class="controls-group">
      <div class="search-wrap">
        <span class="search-icon" aria-hidden="true">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
            <circle cx="7" cy="7" r="4.8" stroke="currentColor" stroke-width="1.4"/>
            <path d="M10.7 10.7L14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
          </svg>
        </span>
        <input class="search-input" data-el="search" type="text" autocomplete="off" spellcheck="false" placeholder="搜索模块或目录…" aria-label="搜索模块或目录" aria-autocomplete="list">
        <button class="search-clear" data-el="search-clear" type="button" aria-label="清除搜索">×</button>
        <div class="search-results" data-el="search-results" role="listbox" aria-label="搜索结果"></div>
      </div>
      <div class="mode-seg" role="tablist" aria-label="视图模式切换">
        <button class="mode-btn" data-mode="constellation" role="tab" aria-selected="true" type="button">星丛视图</button>
        <button class="mode-btn" data-mode="split" role="tab" aria-selected="false" type="button">树图对照</button>
      </div>
    </div>
  </header>

  <div class="legend-bar">
    <div class="type-pills" data-el="type-pills" role="group" aria-label="按模块类型筛选"></div>
    <div class="hop-legend" aria-hidden="true">
      <span class="hop-key"><span class="hop-line out"></span>引用(出)</span>
      <span class="hop-key"><span class="hop-line in"></span>被引用(入)</span>
    </div>
  </div>

  <div class="workspace" data-el="workspace">
    <aside class="tree-panel" data-el="tree-panel" aria-label="目录树折叠对照"></aside>
    <div class="canvas-stage" data-el="canvas-stage" data-dp-clip-ok="1">
      <canvas class="constellation-canvas" data-el="canvas" tabindex="0" role="application" aria-label="目录星丛关系画布：使用左右方向键切换模块，加减号缩放，Escape 返回全景"></canvas>
      <div class="hud-top-left" aria-hidden="true">
        <span class="hud-zoom" data-el="hud-zoom">100%</span>
        <span class="hud-tip" data-el="hud-tip">拖拽平移 · 点选聚焦一跳关系</span>
      </div>
      <div class="zoom-controls" role="group" aria-label="画布缩放与复位">
        <button class="zoom-btn" data-act="zoom-in" type="button" title="放大 (+)" aria-label="放大">+</button>
        <button class="zoom-btn" data-act="zoom-out" type="button" title="缩小 (-)" aria-label="缩小">−</button>
        <button class="zoom-btn" data-act="reset" type="button" title="全景复位 (0)" aria-label="全景复位">⌖</button>
        <button class="zoom-btn" data-act="replay" type="button" title="重排星丛" aria-label="重排星丛">↻</button>
      </div>
    </div>
  </div>

  <footer class="inspector" data-el="inspector"></footer>
  <div class="sr-only" data-el="live" aria-live="polite" aria-atomic="true"></div>
</section>
`;

class DpDirectoryConstellation extends HTMLElement {
  static get observedAttributes() {
    return ["dataset", "mode", "focus", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._ro = null;
    this._mo = null;
    this._rafId = 0;
    this._blurTimer = 0;

    this._datasetKey = "web-engine";
    this._mode = "constellation";
    this._graph = buildConstellationGraph(this._datasetKey);

    this._selectedNodeId = null;
    this._selectedDirId = null;
    this._hoverNodeId = null;
    this._hoverDirId = null;
    this._typeFilter = "all";
    this._searchQuery = "";
    this._searchMatches = [];
    this._searchActiveIdx = -1;
    this._collapsedDirs = new Set();

    // 画布尺寸与相机状态（世界坐标原点在星丛中心）
    this._viewW = 640;
    this._viewH = 430;
    this._dpr = 1;
    this._fitScale = 1;
    this._cam = { x: 0, y: 0, scale: 1 };
    this._targetCam = { x: 0, y: 0, scale: 1 };

    // 交互态
    this._dragging = false;
    this._dragMoved = false;
    this._pointerId = null;
    this._dragStartX = 0;
    this._dragStartY = 0;
    this._lastX = 0;
    this._lastY = 0;

    // 入场缓动与脉冲计时
    this._settleProgress = 1;
    this._lastFrameTime = 0;
    this._pulsePhase = 0;
    this._palette = null;
  }

  connectedCallback() {
    if (!this._built) {
      this.shadowRoot.innerHTML = TEMPLATE;
      this._cacheEls();
      this._built = true;
    }

    // 读取当前属性
    const attrDataset = this.getAttribute("dataset");
    if (attrDataset && Object.hasOwn(DATASETS, attrDataset) && attrDataset !== this._datasetKey) {
      this._datasetKey = attrDataset;
      this._graph = buildConstellationGraph(this._datasetKey);
    }
    const attrMode = this.getAttribute("mode");
    if (attrMode && Object.hasOwn(MODES, attrMode)) {
      this._mode = attrMode;
    }
    const attrFocus = this.getAttribute("focus");
    if (attrFocus && this._graph.nodeMap.has(attrFocus)) {
      this._selectedNodeId = attrFocus;
      this._selectedDirId = null;
    }

    this._ac?.abort();
    this._ac = new AbortController();
    this._bindEvents(this._ac.signal);

    // 监听尺寸变化与外部 CSS 变量换肤
    this._ro?.disconnect();
    this._ro = new ResizeObserver(() => this._handleResize());
    this._ro.observe(this._els.shell);
    this._ro.observe(this._els.canvasStage);

    this._mo?.disconnect();
    this._mo = new MutationObserver(() => {
      this._syncThemePalette();
      this._scheduleFrame();
    });
    this._mo.observe(this, { attributes: true, attributeFilter: ["style", "theme", "class"] });
    if (document.documentElement) {
      this._mo.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["style", "data-theme", "class"],
      });
    }

    this._renderChrome();
    this._syncThemePalette();
    this._handleResize(true);
    if (this._selectedNodeId) {
      this._applyFocusTarget(true);
    }
    this._scheduleFrame();
  }

  disconnectedCallback() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._blurTimer) {
      clearTimeout(this._blurTimer);
      this._blurTimer = 0;
    }
    this._ac?.abort();
    this._ac = null;
    this._ro?.disconnect();
    this._ro = null;
    this._mo?.disconnect();
    this._mo = null;
    this._dragging = false;
    this._dragMoved = false;
    this._pointerId = null;
    this._hoverNodeId = null;
    this._hoverDirId = null;
    this._lastFrameTime = 0;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "dataset") {
      if (newVal && Object.hasOwn(DATASETS, newVal)) {
        this.setDataset(newVal, false);
      }
    } else if (name === "mode") {
      if (newVal && Object.hasOwn(MODES, newVal)) {
        this.setMode(newVal, false);
      }
    } else if (name === "focus") {
      if (!newVal) {
        if (this._built) this.resetView();
        else this._selectedNodeId = null;
      } else if (this._graph.nodeMap.has(newVal)) {
        if (this._built) this.focusNode(newVal);
        else this._selectedNodeId = newVal;
      }
    } else if (name === "theme" || name === "reduced-motion") {
      if (this._built) {
        this._syncThemePalette();
        this._renderLegend();
        this._renderTree();
        this._renderInspector();
        this._scheduleFrame();
      }
    }
  }

  _cacheEls() {
    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._els = {
      shell: q(".shell"),
      repoTitle: q('[data-el="repo-title"]'),
      repoStat: q('[data-el="repo-stat"]'),
      search: q('[data-el="search"]'),
      searchClear: q('[data-el="search-clear"]'),
      searchResults: q('[data-el="search-results"]'),
      modeBtns: [...this.shadowRoot.querySelectorAll(".mode-btn")],
      typePills: q('[data-el="type-pills"]'),
      workspace: q('[data-el="workspace"]'),
      treePanel: q('[data-el="tree-panel"]'),
      canvasStage: q('[data-el="canvas-stage"]'),
      canvas: q('[data-el="canvas"]'),
      hudZoom: q('[data-el="hud-zoom"]'),
      hudTip: q('[data-el="hud-tip"]'),
      inspector: q('[data-el="inspector"]'),
      live: q('[data-el="live"]'),
      zoomBtns: [...this.shadowRoot.querySelectorAll(".zoom-btn")],
    };
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _isDark() {
    return this.getAttribute("theme") === "dark";
  }

  _syncThemePalette() {
    if (!this._built) return;
    const cs = getComputedStyle(this._els.shell);
    const stageCs = getComputedStyle(this._els.canvasStage);
    const dark = this._isDark();
    const surface = cs.backgroundColor || (dark ? "#17181d" : "#ffffff");
    const subtle = stageCs.backgroundColor || (dark ? "#1f2128" : "#f4f3ef");
    const ink = cs.color || (dark ? "#f2f2f0" : "#17181a");
    const muted = cs.getPropertyValue("--_muted").trim() || (dark ? "#9497a1" : "#6f7074");
    const accent = cs.getPropertyValue("--_accent").trim() || (dark ? "#6b9bff" : "#2558e8");
    const line = cs.borderTopColor || (dark ? "rgba(255,255,255,0.11)" : "rgba(23,24,26,0.11)");
    const outColor = cs.getPropertyValue("--_out-color").trim() || accent;
    const inColor = cs.getPropertyValue("--_in-color").trim() || (dark ? "#f59e0b" : "#d97706");
    const font = cs.fontFamily || 'Inter, -apple-system, "PingFang SC", system-ui, sans-serif';
    this._palette = { dark, surface, subtle, ink, muted, accent, line, outColor, inColor, font };
  }

  _typeColor(typeKey) {
    const meta = Object.hasOwn(TYPE_META, typeKey) ? TYPE_META[typeKey] : TYPE_META.code;
    return this._isDark() ? meta.dark : meta.light;
  }

  _typeSoft(typeKey) {
    const meta = Object.hasOwn(TYPE_META, typeKey) ? TYPE_META[typeKey] : TYPE_META.code;
    return this._isDark() ? meta.softDark : meta.softLight;
  }

  _announce(text) {
    if (this._els?.live) this._els.live.textContent = text;
  }

  _bindEvents(signal) {
    const { search, searchClear, searchResults, modeBtns, typePills, treePanel, canvas, zoomBtns, inspector } =
      this._els;

    // 视图模式切换
    for (const btn of modeBtns) {
      btn.addEventListener(
        "click",
        () => {
          const m = btn.getAttribute("data-mode");
          if (m && Object.hasOwn(MODES, m)) this.setMode(m, true);
        },
        { signal }
      );
    }

    // 搜索输入与键盘导航
    search.addEventListener(
      "input",
      () => {
        this._searchQuery = search.value.trim();
        this._searchActiveIdx = -1;
        this._updateSearchUI();
        this._updateTargetAlphas();
        this._renderTree();
        this._scheduleFrame();
      },
      { signal }
    );

    search.addEventListener(
      "focus",
      () => {
        if (this._blurTimer) {
          clearTimeout(this._blurTimer);
          this._blurTimer = 0;
        }
        if (this._searchQuery) this._updateSearchUI(true);
      },
      { signal }
    );

    search.addEventListener(
      "blur",
      () => {
        this._blurTimer = setTimeout(() => {
          this._blurTimer = 0;
          searchResults.classList.remove("open");
        }, 160);
      },
      { signal }
    );

    search.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "ArrowDown") {
          if (!this._searchMatches.length) return;
          e.preventDefault();
          this._searchActiveIdx = (this._searchActiveIdx + 1) % this._searchMatches.length;
          this._renderSearchDropdown();
        } else if (e.key === "ArrowUp") {
          if (!this._searchMatches.length) return;
          e.preventDefault();
          this._searchActiveIdx =
            (this._searchActiveIdx - 1 + this._searchMatches.length) % this._searchMatches.length;
          this._renderSearchDropdown();
        } else if (e.key === "Enter") {
          if (this._searchMatches.length) {
            e.preventDefault();
            const pick = this._searchMatches[Math.max(0, this._searchActiveIdx)];
            if (pick) {
              this.focusNode(pick.id);
              searchResults.classList.remove("open");
            }
          }
        } else if (e.key === "Escape") {
          e.preventDefault();
          this._clearSearch();
          search.blur();
        }
      },
      { signal }
    );

    searchClear.addEventListener(
      "click",
      () => {
        this._clearSearch();
        search.focus();
      },
      { signal }
    );

    searchResults.addEventListener(
      "pointerdown",
      (e) => {
        const btn = e.target.closest("[data-node-id]");
        if (!btn) return;
        e.preventDefault();
        const id = btn.getAttribute("data-node-id");
        if (id && this._graph.nodeMap.has(id)) {
          this.focusNode(id);
          searchResults.classList.remove("open");
        }
      },
      { signal }
    );

    // 类型筛选胶囊
    typePills.addEventListener(
      "click",
      (e) => {
        const pill = e.target.closest("[data-type]");
        if (!pill) return;
        const t = pill.getAttribute("data-type");
        if (!t) return;
        if (t === "all" || this._typeFilter === t) {
          this._typeFilter = "all";
        } else if (Object.hasOwn(TYPE_META, t)) {
          this._typeFilter = t;
          this._selectedNodeId = null;
          this._selectedDirId = null;
          this._fitOverviewCamera();
        }
        this._renderLegend();
        this._updateTargetAlphas();
        this._renderTree();
        this._renderInspector();
        this._scheduleFrame();
      },
      { signal }
    );

    // 左侧目录树点击联动
    treePanel.addEventListener(
      "click",
      (e) => {
        const dirBtn = e.target.closest("[data-dir-id]");
        if (dirBtn) {
          const dirId = dirBtn.getAttribute("data-dir-id");
          if (!dirId || !this._graph.dirMap.has(dirId)) return;
          if (this._collapsedDirs.has(dirId)) {
            this._collapsedDirs.delete(dirId);
          } else if (this._selectedDirId === dirId) {
            this._collapsedDirs.add(dirId);
          }
          this.focusDirectory(dirId);
          return;
        }
        const fileBtn = e.target.closest("[data-file-id]");
        if (fileBtn) {
          const fileId = fileBtn.getAttribute("data-file-id");
          if (fileId && this._graph.nodeMap.has(fileId)) {
            this.focusNode(fileId);
          }
        }
      },
      { signal }
    );

    // 底部检视器芯片点击跳转与复位
    inspector.addEventListener(
      "click",
      (e) => {
        const chip = e.target.closest("[data-jump-node]");
        if (chip) {
          const id = chip.getAttribute("data-jump-node");
          if (id && this._graph.nodeMap.has(id)) this.focusNode(id);
          return;
        }
        const resetBtn = e.target.closest('[data-act="reset-focus"]');
        if (resetBtn) {
          this.resetView();
        }
      },
      { signal }
    );

    // 缩放与重排按钮
    for (const btn of zoomBtns) {
      btn.addEventListener(
        "click",
        () => {
          const act = btn.getAttribute("data-act");
          if (act === "zoom-in") this._zoomBy(1.26);
          else if (act === "zoom-out") this._zoomBy(1 / 1.26);
          else if (act === "reset") this.resetView();
          else if (act === "replay") this.replay();
        },
        { signal }
      );
    }

    // 画布指针交互（拖拽平移、悬停高亮、点击聚焦）
    canvas.addEventListener("pointerdown", (e) => this._onPointerDown(e), { signal });
    canvas.addEventListener("pointermove", (e) => this._onPointerMove(e), { signal });
    canvas.addEventListener("pointerup", (e) => this._onPointerUp(e), { signal });
    canvas.addEventListener("pointercancel", (e) => this._onPointerCancel(e), { signal });
    canvas.addEventListener(
      "pointerleave",
      () => {
        if (!this._dragging && (this._hoverNodeId || this._hoverDirId)) {
          this._hoverNodeId = null;
          this._hoverDirId = null;
          canvas.classList.remove("is-pointing");
          this._scheduleFrame();
        }
      },
      { signal }
    );

    // 滚轮围绕指针缩放
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const factor = Math.exp(-e.deltaY * 0.0018);
        this._zoomAtScreen(sx, sy, factor);
      },
      { passive: false, signal }
    );

    // 画布键盘导航
    canvas.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" || e.key === "0") {
          e.preventDefault();
          this.resetView();
        } else if (e.key === "+" || e.key === "=") {
          e.preventDefault();
          this._zoomBy(1.22);
        } else if (e.key === "-" || e.key === "_") {
          e.preventDefault();
          this._zoomBy(1 / 1.22);
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          this._stepNode(1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          this._stepNode(-1);
        } else if (e.key === "/") {
          e.preventDefault();
          search.focus();
        }
      },
      { signal }
    );
  }

  _clearSearch() {
    this._searchQuery = "";
    this._searchMatches = [];
    this._searchActiveIdx = -1;
    if (this._els?.search) this._els.search.value = "";
    if (this._els?.searchClear) this._els.searchClear.classList.remove("visible");
    if (this._els?.searchResults) this._els.searchResults.classList.remove("open");
    this._updateTargetAlphas();
    this._renderTree();
    this._scheduleFrame();
  }

  _updateSearchUI(forceOpen = false) {
    const q = this._searchQuery.toLowerCase();
    this._els.searchClear.classList.toggle("visible", q.length > 0);
    if (!q) {
      this._searchMatches = [];
      this._els.searchResults.classList.remove("open");
      return;
    }
    this._searchMatches = this._graph.nodes.filter(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        n.path.toLowerCase().includes(q) ||
        n.role.toLowerCase().includes(q)
    );
    this._renderSearchDropdown();
    if (forceOpen || document.activeElement === this || this.shadowRoot.activeElement === this._els.search) {
      this._els.searchResults.classList.add("open");
    }
  }

  _renderSearchDropdown() {
    const box = this._els.searchResults;
    if (!this._searchMatches.length) {
      box.innerHTML = `<div class="search-empty">未找到匹配模块</div>`;
      return;
    }
    box.innerHTML = this._searchMatches
      .slice(0, 8)
      .map((n, idx) => {
        const dot = this._typeColor(n.type);
        const cls = idx === this._searchActiveIdx ? "search-opt active" : "search-opt";
        return `<button class="${cls}" type="button" role="option" data-node-id="${escapeHtml(n.id)}" aria-selected="${idx === this._searchActiveIdx}">
          <span class="search-opt-main">
            <span class="type-dot" style="background:${dot}"></span>
            <span class="search-opt-path">${escapeHtml(n.path)}</span>
          </span>
          <span class="search-opt-kb">${n.kb.toFixed(1)} KB</span>
        </button>`;
      })
      .join("");
  }

  _handleResize(snap = false) {
    if (!this._built) return;
    const shellW = this._els.shell.getBoundingClientRect().width;
    this._els.shell.classList.toggle("is-narrow", shellW > 0 && shellW < 590);

    const rect = this._els.canvasStage.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(200, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this._viewW = w;
    this._viewH = h;
    this._dpr = dpr;
    this._els.canvas.width = Math.round(w * dpr);
    this._els.canvas.height = Math.round(h * dpr);

    const b = this._graph.bounds;
    const padX = w < 420 ? 34 : 56;
    const padY = h < 340 ? 44 : 58;
    const scaleX = (w - padX * 2) / Math.max(180, b.w);
    const scaleY = (h - padY * 2) / Math.max(180, b.h);
    this._fitScale = clamp(Math.min(scaleX, scaleY), 0.36, 1.35);

    if (snap || (!this._selectedNodeId && !this._selectedDirId)) {
      this._fitOverviewCamera(snap);
    } else {
      this._applyFocusTarget(snap);
    }
    this._syncThemePalette();
    this._scheduleFrame();
  }

  _fitOverviewCamera(snap = false) {
    this._targetCam = { x: 0, y: 0, scale: this._fitScale };
    if (snap || this._isReducedMotion()) {
      this._cam = { ...this._targetCam };
    }
    this._updateZoomHud();
  }

  _applyFocusTarget(snap = false) {
    if (this._selectedNodeId) {
      const node = this._graph.nodeMap.get(this._selectedNodeId);
      if (node) {
        const focusScale = clamp(this._fitScale * 1.48, 0.78, 1.78);
        this._targetCam = { x: node.restX, y: node.restY, scale: focusScale };
        if (snap || this._isReducedMotion()) {
          this._cam = { ...this._targetCam };
        }
        this._updateZoomHud();
        return;
      }
    }
    if (this._selectedDirId) {
      const dir = this._graph.dirMap.get(this._selectedDirId);
      if (dir) {
        const desired = Math.min(this._viewW, this._viewH) / (dir.r * 2.75);
        const focusScale = clamp(desired, this._fitScale * 1.15, 1.75);
        this._targetCam = { x: dir.x, y: dir.y, scale: focusScale };
        if (snap || this._isReducedMotion()) {
          this._cam = { ...this._targetCam };
        }
        this._updateZoomHud();
        return;
      }
    }
    this._fitOverviewCamera(snap);
  }

  _zoomBy(factor) {
    this._zoomAtScreen(this._viewW * 0.5, this._viewH * 0.5, factor);
  }

  _zoomAtScreen(sx, sy, factor) {
    const minS = this._fitScale * 0.55;
    const maxS = this._fitScale * 3.1;
    const prevS = this._targetCam.scale;
    const nextS = clamp(prevS * factor, minS, maxS);
    if (Math.abs(nextS - prevS) < 0.0005) return;

    const wx = (sx - this._viewW * 0.5) / prevS + this._targetCam.x;
    const wy = (sy - this._viewH * 0.5) / prevS + this._targetCam.y;
    const nextX = wx - (sx - this._viewW * 0.5) / nextS;
    const nextY = wy - (sy - this._viewH * 0.5) / nextS;

    this._targetCam = { x: nextX, y: nextY, scale: nextS };
    if (this._isReducedMotion()) {
      this._cam = { ...this._targetCam };
    }
    this._updateZoomHud();
    this._scheduleFrame();
  }

  _updateZoomHud() {
    if (!this._els?.hudZoom) return;
    const pct = Math.round((this._targetCam.scale / Math.max(0.01, this._fitScale)) * 100);
    this._els.hudZoom.textContent = `${pct}%`;
  }

  _screenToWorld(sx, sy) {
    return {
      x: (sx - this._viewW * 0.5) / this._cam.scale + this._cam.x,
      y: (sy - this._viewH * 0.5) / this._cam.scale + this._cam.y,
    };
  }

  _worldToScreen(wx, wy) {
    return {
      x: (wx - this._cam.x) * this._cam.scale + this._viewW * 0.5,
      y: (wy - this._cam.y) * this._cam.scale + this._viewH * 0.5,
    };
  }

  _hitTest(sx, sy) {
    const w = this._screenToWorld(sx, sy);
    let bestNode = null;
    let bestDist = Infinity;
    const hitPad = 7 / Math.max(0.5, this._cam.scale);
    for (const n of this._graph.nodes) {
      const d = Math.hypot(w.x - n.x, w.y - n.y);
      if (d <= n.r + hitPad && d < bestDist) {
        bestDist = d;
        bestNode = n;
      }
    }
    if (bestNode) return { kind: "node", item: bestNode };

    // 命中目录环外缘或标题标签附近
    for (const dir of this._graph.dirs) {
      const d = Math.hypot(w.x - dir.x, w.y - dir.y);
      const nearRim = Math.abs(d - dir.r) < 12 / Math.max(0.5, this._cam.scale);
      const nearLabel = Math.abs(w.x - dir.x) < 42 && Math.abs(w.y - (dir.y - dir.r - 4)) < 14;
      if (nearRim || nearLabel) {
        return { kind: "dir", item: dir };
      }
    }
    return { kind: "none", item: null };
  }

  _onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const canvas = this._els.canvas;
    const rect = canvas.getBoundingClientRect();
    this._dragging = true;
    this._dragMoved = false;
    this._pointerId = e.pointerId;
    this._dragStartX = e.clientX - rect.left;
    this._dragStartY = e.clientY - rect.top;
    this._lastX = this._dragStartX;
    this._lastY = this._dragStartY;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // 忽略不支持指针捕获的环境
    }
    canvas.classList.add("is-dragging");
  }

  _onPointerMove(e) {
    const canvas = this._els.canvas;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (this._dragging && e.pointerId === this._pointerId) {
      const dx = sx - this._lastX;
      const dy = sy - this._lastY;
      this._lastX = sx;
      this._lastY = sy;
      if (!this._dragMoved && Math.hypot(sx - this._dragStartX, sy - this._dragStartY) > 5) {
        this._dragMoved = true;
      }
      if (this._dragMoved) {
        const moveX = dx / this._cam.scale;
        const moveY = dy / this._cam.scale;
        this._cam.x -= moveX;
        this._cam.y -= moveY;
        this._targetCam.x = this._cam.x;
        this._targetCam.y = this._cam.y;
        this._scheduleFrame();
      }
      return;
    }

    if (e.pointerType === "mouse") {
      const hit = this._hitTest(sx, sy);
      const nextNode = hit.kind === "node" ? hit.item.id : null;
      const nextDir = hit.kind === "dir" ? hit.item.id : null;
      if (nextNode !== this._hoverNodeId || nextDir !== this._hoverDirId) {
        this._hoverNodeId = nextNode;
        this._hoverDirId = nextDir;
        canvas.classList.toggle("is-pointing", Boolean(nextNode || nextDir));
        this._scheduleFrame();
      }
    }
  }

  _onPointerUp(e) {
    if (!this._dragging || e.pointerId !== this._pointerId) return;
    const canvas = this._els.canvas;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const moved = this._dragMoved;
    this._dragging = false;
    this._dragMoved = false;
    this._pointerId = null;
    canvas.classList.remove("is-dragging");
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // 忽略
    }

    if (!moved) {
      const hit = this._hitTest(sx, sy);
      if (hit.kind === "node") {
        if (this._selectedNodeId === hit.item.id) {
          this.resetView();
        } else {
          this.focusNode(hit.item.id);
        }
      } else if (hit.kind === "dir") {
        if (this._selectedDirId === hit.item.id) {
          this.resetView();
        } else {
          this.focusDirectory(hit.item.id);
        }
      } else if (this._selectedNodeId || this._selectedDirId) {
        this.resetView();
      }
    }
  }

  _onPointerCancel(e) {
    if (!this._dragging || e.pointerId !== this._pointerId) return;
    this._dragging = false;
    this._dragMoved = false;
    this._pointerId = null;
    this._els.canvas.classList.remove("is-dragging");
  }

  _stepNode(delta) {
    const list = this._graph.nodes;
    if (!list.length) return;
    const idx = this._selectedNodeId ? list.findIndex((n) => n.id === this._selectedNodeId) : -1;
    const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
    this.focusNode(list[nextIdx].id);
  }

  // ---------- 公共方法 ----------

  setDataset(name, emit = true) {
    if (!Object.hasOwn(DATASETS, name)) return;
    if (name === this._datasetKey && this._built) return;
    this._datasetKey = name;
    this._graph = buildConstellationGraph(name);
    this._selectedNodeId = null;
    this._selectedDirId = null;
    this._hoverNodeId = null;
    this._hoverDirId = null;
    this._typeFilter = "all";
    this._collapsedDirs.clear();
    if (this.getAttribute("dataset") !== name) {
      this.setAttribute("dataset", name);
    }
    if (this._built) {
      this._clearSearch();
      this._renderChrome();
      this._handleResize(true);
      this.replay();
    }
    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-dataset", { detail: { dataset: name }, bubbles: true, composed: true }));
    }
  }

  setMode(mode, emit = true) {
    if (!Object.hasOwn(MODES, mode)) return;
    this._mode = mode;
    if (this.getAttribute("mode") !== mode) {
      this.setAttribute("mode", mode);
    }
    if (this._built) {
      this._els.workspace.classList.toggle("is-split", mode === "split");
      for (const btn of this._els.modeBtns) {
        btn.setAttribute("aria-selected", String(btn.getAttribute("data-mode") === mode));
      }
      this._renderTree();
      // 等待网格布局生效后更新画布宽高
      requestAnimationFrame(() => {
        if (this._built && this.isConnected) this._handleResize(false);
      });
    }
    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-mode", { detail: { mode }, bubbles: true, composed: true }));
    }
  }

  focusNode(id) {
    const node = this._graph.nodeMap.get(id);
    if (!node) return;
    this._selectedNodeId = node.id;
    this._selectedDirId = null;
    this._typeFilter = "all";
    this._collapsedDirs.delete(node.dir);

    this._renderLegend();
    this._updateTargetAlphas();
    this._applyFocusTarget(false);
    this._renderTree();
    this._renderInspector();
    this._scheduleFrame();

    const dir = this._graph.dirMap.get(node.dir);
    this._announce(
      `已聚焦 ${node.path}，体积 ${node.kb.toFixed(1)} KB，引用 ${node.imports.length} 项，被 ${node.importedBy.length} 项引用，所在目录 ${dir ? dir.name : ""}`
    );
    this.dispatchEvent(
      new CustomEvent("dp-select", {
        detail: {
          kind: "node",
          id: node.id,
          path: node.path,
          imports: [...node.imports],
          importedBy: [...node.importedBy],
        },
        bubbles: true,
        composed: true,
      })
    );

    // 若目录树打开，温和滚入视野
    if (this._mode === "split") {
      const activeBtn = this._els.treePanel.querySelector(`[data-file-id="${CSS.escape(node.id)}"]`);
      if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
        activeBtn.scrollIntoView({ block: "nearest" });
      }
    }
  }

  focusDirectory(dirId) {
    const dir = this._graph.dirMap.get(dirId);
    if (!dir) return;
    this._selectedDirId = dir.id;
    this._selectedNodeId = null;
    this._typeFilter = "all";

    this._renderLegend();
    this._updateTargetAlphas();
    this._applyFocusTarget(false);
    this._renderTree();
    this._renderInspector();
    this._scheduleFrame();

    this._announce(`已聚焦目录 ${dir.name}，包含 ${dir.nodes.length} 个模块，共 ${dir.totalKb.toFixed(1)} KB`);
    this.dispatchEvent(
      new CustomEvent("dp-select", {
        detail: { kind: "dir", id: dir.id, path: dir.name, imports: [], importedBy: [] },
        bubbles: true,
        composed: true,
      })
    );
  }

  resetView() {
    this._selectedNodeId = null;
    this._selectedDirId = null;
    this._typeFilter = "all";
    this._clearSearch();
    this._renderLegend();
    this._updateTargetAlphas();
    this._fitOverviewCamera(false);
    this._renderTree();
    this._renderInspector();
    this._scheduleFrame();
    this._announce("已返回星丛全景视图");
    this.dispatchEvent(
      new CustomEvent("dp-select", {
        detail: { kind: "none", id: null, path: null, imports: [], importedBy: [] },
        bubbles: true,
        composed: true,
      })
    );
  }

  replay() {
    if (!this._built) return;
    this._selectedNodeId = null;
    this._selectedDirId = null;
    this._typeFilter = "all";
    this._clearSearch();
    this._renderLegend();
    this._updateTargetAlphas();
    this._fitOverviewCamera(false);
    this._renderTree();
    this._renderInspector();

    if (this._isReducedMotion()) {
      this._settleProgress = 1;
      for (const n of this._graph.nodes) {
        n.x = n.restX;
        n.y = n.restY;
        n.alpha = 1;
      }
      for (const d of this._graph.dirs) d.alpha = 1;
    } else {
      this._settleProgress = 0;
      for (const n of this._graph.nodes) {
        n.x = n.startX;
        n.y = n.startY;
      }
    }
    this._scheduleFrame();
  }

  // ---------- 视图与 DOM 渲染 ----------

  _renderChrome() {
    const g = this._graph;
    this._els.repoTitle.textContent = g.label;
    this._els.repoStat.textContent = `${g.nodes.length} 项 · ${g.edges.length} 引用`;
    this._els.workspace.classList.toggle("is-split", this._mode === "split");
    for (const btn of this._els.modeBtns) {
      btn.setAttribute("aria-selected", String(btn.getAttribute("data-mode") === this._mode));
    }
    this._renderLegend();
    this._updateTargetAlphas();
    this._renderTree();
    this._renderInspector();
  }

  _renderLegend() {
    const counts = { all: this._graph.nodes.length };
    for (const n of this._graph.nodes) {
      counts[n.type] = (counts[n.type] || 0) + 1;
    }
    const pills = [
      `<button class="legend-pill" type="button" data-type="all" aria-pressed="${this._typeFilter === "all"}">全部 ${counts.all}</button>`,
    ];
    for (const key of TYPE_ORDER) {
      if (!counts[key]) continue;
      const meta = TYPE_META[key];
      const dot = this._typeColor(key);
      pills.push(
        `<button class="legend-pill" type="button" data-type="${key}" aria-pressed="${this._typeFilter === key}">
          <span class="type-dot" style="background:${dot}"></span>
          <span>${meta.label}</span>
          <span>${counts[key]}</span>
        </button>`
      );
    }
    this._els.typePills.innerHTML = pills.join("");
  }

  _getHighlightSets() {
    const focusNode = this._selectedNodeId ? this._graph.nodeMap.get(this._selectedNodeId) : null;
    if (focusNode) {
      const outSet = new Set(focusNode.imports);
      const inSet = new Set(focusNode.importedBy);
      const activeSet = new Set([focusNode.id, ...outSet, ...inSet]);
      return { kind: "node", focusNode, outSet, inSet, activeSet };
    }
    const focusDir = this._selectedDirId ? this._graph.dirMap.get(this._selectedDirId) : null;
    if (focusDir) {
      const activeSet = new Set(focusDir.nodes.map((n) => n.id));
      return { kind: "dir", focusDir, outSet: new Set(), inSet: new Set(), activeSet };
    }
    if (this._searchQuery) {
      const activeSet = new Set(this._searchMatches.map((n) => n.id));
      return { kind: "search", outSet: new Set(), inSet: new Set(), activeSet };
    }
    if (this._typeFilter !== "all") {
      const activeSet = new Set(this._graph.nodes.filter((n) => n.type === this._typeFilter).map((n) => n.id));
      return { kind: "type", outSet: new Set(), inSet: new Set(), activeSet };
    }
    return { kind: "overview", outSet: new Set(), inSet: new Set(), activeSet: null };
  }

  _updateTargetAlphas() {
    const hl = this._getHighlightSets();
    const dimAlpha = 0.18; // 无关节点柔和退暗为 18% 星尘

    for (const n of this._graph.nodes) {
      n.targetAlpha = !hl.activeSet || hl.activeSet.has(n.id) ? 1 : dimAlpha;
      if (this._isReducedMotion()) n.alpha = n.targetAlpha;
    }

    for (const d of this._graph.dirs) {
      if (!hl.activeSet) {
        d.targetAlpha = 1;
      } else if (hl.kind === "dir") {
        d.targetAlpha = d.id === hl.focusDir.id ? 1 : dimAlpha;
      } else {
        const hasActive = d.nodes.some((n) => hl.activeSet.has(n.id));
        d.targetAlpha = hasActive ? 1 : dimAlpha;
      }
      if (this._isReducedMotion()) d.alpha = d.targetAlpha;
    }
  }

  _renderTree() {
    const hl = this._getHighlightSets();
    const html = this._graph.dirs
      .map((dir) => {
        const collapsed = this._collapsedDirs.has(dir.id);
        const dirActive = this._selectedDirId === dir.id;
        const dirDot = this._typeColor(dir.hue);
        const filesHtml = dir.nodes
          .map((n) => {
            const isSel = this._selectedNodeId === n.id;
            const isNeighbor = hl.kind === "node" && !isSel && hl.activeSet.has(n.id);
            const isDim = Boolean(hl.activeSet && !hl.activeSet.has(n.id));
            const cls = [
              "tree-file-btn",
              isDim ? "is-dim" : "",
              isNeighbor ? "is-neighbor" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return `<button class="${cls}" type="button" data-file-id="${escapeHtml(n.id)}" aria-current="${isSel ? "true" : "false"}">
              <span class="tree-file-left">
                <span class="type-dot" style="background:${this._typeColor(n.type)}"></span>
                <span class="tree-file-name">${escapeHtml(n.name)}</span>
              </span>
              <span class="tree-file-kb">${n.kb.toFixed(1)}K</span>
            </button>`;
          })
          .join("");

        return `<div class="tree-group${collapsed ? " collapsed" : ""}">
          <button class="tree-dir-btn" type="button" data-dir-id="${escapeHtml(dir.id)}" aria-expanded="${!collapsed}" aria-current="${dirActive ? "true" : "false"}">
            <span class="tree-dir-left">
              <span class="tree-chev" aria-hidden="true">
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M2.5 3.5L5 6.5L7.5 3.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </span>
              <span class="type-dot" style="background:${dirDot}"></span>
              <span class="tree-dir-name">${escapeHtml(dir.name)}</span>
            </span>
            <span class="tree-dir-meta">${dir.nodes.length} · ${dir.totalKb.toFixed(0)}K</span>
          </button>
          <div class="tree-files">${filesHtml}</div>
        </div>`;
      })
      .join("");

    this._els.treePanel.innerHTML = html;
  }

  _renderInspector() {
    const box = this._els.inspector;

    if (this._selectedNodeId) {
      const node = this._graph.nodeMap.get(this._selectedNodeId);
      if (node) {
        const meta = Object.hasOwn(TYPE_META, node.type) ? TYPE_META[node.type] : TYPE_META.code;
        const outChips = node.imports.length
          ? node.imports
              .map((id) => {
                const target = this._graph.nodeMap.get(id);
                if (!target) return "";
                return `<button class="chip-btn" type="button" data-jump-node="${escapeHtml(target.id)}">
                  <span class="type-dot" style="background:${this._typeColor(target.type)}"></span>
                  <span>${escapeHtml(target.name)}</span>
                </button>`;
              })
              .join("")
          : `<span class="insp-desc">无出向引用</span>`;

        const inChips = node.importedBy.length
          ? node.importedBy
              .map((id) => {
                const src = this._graph.nodeMap.get(id);
                if (!src) return "";
                return `<button class="chip-btn" type="button" data-jump-node="${escapeHtml(src.id)}">
                  <span class="type-dot" style="background:${this._typeColor(src.type)}"></span>
                  <span>${escapeHtml(src.name)}</span>
                </button>`;
              })
              .join("")
          : `<span class="insp-desc">无入向依赖</span>`;

        box.innerHTML = `
          <div class="insp-head">
            <div class="insp-title-row">
              <span class="type-dot" style="background:${this._typeColor(node.type)}"></span>
              <span class="insp-path">${escapeHtml(node.path)}</span>
              <span class="insp-badge">${escapeHtml(meta.label)}</span>
              <span class="insp-badge">${node.kb.toFixed(1)} KB · ${node.lines} 行</span>
            </div>
            <button class="reset-link" type="button" data-act="reset-focus">返回全景</button>
          </div>
          <p class="insp-desc">${escapeHtml(node.role)} — 其余无关节点已退暗为 18% 星尘，点选下方关联模块可继续沿引用链漫游。</p>
          <div class="hop-rows">
            <div class="hop-group">
              <span class="hop-label out">引用 (${node.imports.length})</span>
              ${outChips}
            </div>
            <div class="hop-group">
              <span class="hop-label in">被引用 (${node.importedBy.length})</span>
              ${inChips}
            </div>
          </div>`;
        return;
      }
    }

    if (this._selectedDirId) {
      const dir = this._graph.dirMap.get(this._selectedDirId);
      if (dir) {
        const chips = dir.nodes
          .map(
            (n) => `<button class="chip-btn" type="button" data-jump-node="${escapeHtml(n.id)}">
              <span class="type-dot" style="background:${this._typeColor(n.type)}"></span>
              <span>${escapeHtml(n.name)}</span>
            </button>`
          )
          .join("");

        box.innerHTML = `
          <div class="insp-head">
            <div class="insp-title-row">
              <span class="type-dot" style="background:${this._typeColor(dir.hue)}"></span>
              <span class="insp-path">${escapeHtml(dir.name)}</span>
              <span class="insp-badge">${dir.nodes.length} 项 · ${dir.totalKb.toFixed(1)} KB</span>
            </div>
            <button class="reset-link" type="button" data-act="reset-focus">返回全景</button>
          </div>
          <p class="insp-desc">${escapeHtml(dir.role)} — 点击目录内任意节点聚焦一跳引用网络。</p>
          <div class="hop-rows">
            <div class="hop-group">
              <span class="hop-label">目录成员</span>
              ${chips}
            </div>
          </div>`;
        return;
      }
    }

    const hubChips = this._graph.hubs
      .map(
        (n) => `<button class="chip-btn" type="button" data-jump-node="${escapeHtml(n.id)}">
          <span class="type-dot" style="background:${this._typeColor(n.type)}"></span>
          <span>${escapeHtml(n.name)}</span>
        </button>`
      )
      .join("");

    box.innerHTML = `
      <div class="insp-head">
        <div class="insp-title-row">
          <span class="insp-desc">圆面积映射模块体积，外环表示目录引力中心。点击节点或输入关键词即平滑聚焦并点亮一跳引用链。</span>
        </div>
      </div>
      <div class="hop-rows">
        <div class="hop-group">
          <span class="hop-label">核心枢纽</span>
          ${hubChips}
        </div>
      </div>`;
  }

  // ---------- 动画循环与 Canvas 绘制 ----------

  _scheduleFrame() {
    if (!this.isConnected || this._rafId) return;
    this._rafId = requestAnimationFrame((ts) => this._tick(ts));
  }

  _tick(ts) {
    this._rafId = 0;
    const dt = this._lastFrameTime ? Math.min(0.05, (ts - this._lastFrameTime) / 1000) : 0.016;
    this._lastFrameTime = ts;
    const reduced = this._isReducedMotion();

    let needsMore = false;

    // 1. 节点入场稳态收敛
    if (this._settleProgress < 1) {
      this._settleProgress = reduced ? 1 : Math.min(1, this._settleProgress + dt * 1.85);
      const ease = 1 - Math.pow(1 - this._settleProgress, 3);
      for (const n of this._graph.nodes) {
        n.x = n.startX + (n.restX - n.startX) * ease;
        n.y = n.startY + (n.restY - n.startY) * ease;
      }
      if (this._settleProgress < 1) needsMore = true;
    }

    // 2. 相机平滑推进
    const camLerp = reduced ? 1 : 1 - Math.exp(-dt * 11.5);
    const dx = this._targetCam.x - this._cam.x;
    const dy = this._targetCam.y - this._cam.y;
    const ds = this._targetCam.scale - this._cam.scale;
    if (Math.abs(dx) > 0.08 || Math.abs(dy) > 0.08 || Math.abs(ds) > 0.0005) {
      this._cam.x += dx * camLerp;
      this._cam.y += dy * camLerp;
      this._cam.scale += ds * camLerp;
      needsMore = true;
    } else {
      this._cam.x = this._targetCam.x;
      this._cam.y = this._targetCam.y;
      this._cam.scale = this._targetCam.scale;
    }

    // 3. 节点与目录环透明度插值（退暗至 18% 星尘）
    const alphaLerp = reduced ? 1 : 1 - Math.exp(-dt * 13);
    for (const n of this._graph.nodes) {
      const da = n.targetAlpha - n.alpha;
      if (Math.abs(da) > 0.004) {
        n.alpha += da * alphaLerp;
        needsMore = true;
      } else {
        n.alpha = n.targetAlpha;
      }
    }
    for (const d of this._graph.dirs) {
      const da = d.targetAlpha - d.alpha;
      if (Math.abs(da) > 0.004) {
        d.alpha += da * alphaLerp;
        needsMore = true;
      } else {
        d.alpha = d.targetAlpha;
      }
    }

    // 4. 聚焦一跳连线上的微光脉冲（减弱动效下静止零消耗）
    if (this._selectedNodeId && !reduced) {
      this._pulsePhase = (this._pulsePhase + dt * 0.48) % 1;
      needsMore = true;
    }

    this._draw();

    if (needsMore) {
      this._scheduleFrame();
    } else {
      this._lastFrameTime = 0;
    }
  }

  _draw() {
    const canvas = this._els.canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!this._palette) this._syncThemePalette();
    const pal = this._palette;
    const w = this._viewW;
    const h = this._viewH;
    const dpr = this._dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 1. 背景坐标微点阵（锚定在世界坐标，拖拽与缩放具真实空间感）
    this._drawStarGrid(ctx, w, h, pal);

    // 进入世界坐标系
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(this._cam.scale, this._cam.scale);
    ctx.translate(-this._cam.x, -this._cam.y);

    const hl = this._getHighlightSets();
    const focusNode = hl.kind === "node" ? hl.focusNode : null;
    const hoverNode = !focusNode && this._hoverNodeId ? this._graph.nodeMap.get(this._hoverNodeId) : null;

    // 2. 外圈星盘微弱参考弧
    this._drawOuterAstrolabe(ctx, pal);

    // 3. 目录引力中心环
    for (const dir of this._graph.dirs) {
      this._drawDirectoryRing(ctx, dir, pal, hl);
    }

    // 4. 引用连线（先绘背景暗线，再绘聚焦一跳亮线）
    this._drawEdges(ctx, pal, hl, focusNode, hoverNode);

    // 5. 模块节点圆（先绘退暗星尘，再绘高亮节点避免遮挡）
    const orderedNodes = [...this._graph.nodes].sort((a, b) => {
      const pa = a.id === this._selectedNodeId ? 3 : a.alpha > 0.5 ? 2 : 1;
      const pb = b.id === this._selectedNodeId ? 3 : b.alpha > 0.5 ? 2 : 1;
      return pa - pb;
    });
    for (const node of orderedNodes) {
      this._drawNode(ctx, node, pal, hl, focusNode, hoverNode);
    }

    ctx.restore();

    // 6. 屏幕空间绘制清晰模块标签（带简单防重叠碰撞裁切）
    this._drawLabels(ctx, pal, hl, focusNode, hoverNode);

    ctx.restore();
  }

  _drawStarGrid(ctx, w, h, pal) {
    const step = 44 * this._cam.scale;
    if (step < 14) return;
    const offsetX = ((-this._cam.x * this._cam.scale + w * 0.5) % step + step) % step;
    const offsetY = ((-this._cam.y * this._cam.scale + h * 0.5) % step + step) % step;

    ctx.fillStyle = pal.dark ? "rgba(255, 255, 255, 0.085)" : "rgba(23, 24, 26, 0.085)";
    for (let x = offsetX; x < w; x += step) {
      for (let y = offsetY; y < h; y += step) {
        ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
      }
    }
  }

  _drawOuterAstrolabe(ctx, pal) {
    const b = this._graph.bounds;
    const outerR = Math.hypot(b.w * 0.5, b.h * 0.5) * 0.92;
    ctx.save();
    ctx.strokeStyle = pal.dark ? "rgba(255, 255, 255, 0.05)" : "rgba(23, 24, 26, 0.055)";
    ctx.lineWidth = 1 / this._cam.scale;
    ctx.setLineDash([4 / this._cam.scale, 8 / this._cam.scale]);
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawDirectoryRing(ctx, dir, pal, hl) {
    const isSel = hl.kind === "dir" && hl.focusDir.id === dir.id;
    const isHov = this._hoverDirId === dir.id;
    const hue = this._typeColor(dir.hue);

    ctx.save();
    ctx.globalAlpha = dir.alpha;

    // 柔和引力星云光晕
    const grad = ctx.createRadialGradient(dir.x, dir.y, dir.r * 0.08, dir.x, dir.y, dir.r);
    grad.addColorStop(0, this._typeSoft(dir.hue));
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(dir.x, dir.y, dir.r, 0, Math.PI * 2);
    ctx.fill();

    // 内层引力微环
    ctx.strokeStyle = pal.dark ? "rgba(255, 255, 255, 0.06)" : "rgba(23, 24, 26, 0.06)";
    ctx.lineWidth = 1 / this._cam.scale;
    ctx.beginPath();
    ctx.arc(dir.x, dir.y, dir.r * 0.45, 0, Math.PI * 2);
    ctx.stroke();

    // 外层目录轨道环
    ctx.strokeStyle = isSel || isHov ? pal.accent : hue;
    ctx.globalAlpha = dir.alpha * (isSel || isHov ? 0.72 : pal.dark ? 0.36 : 0.30);
    ctx.lineWidth = (isSel || isHov ? 1.6 : 1.05) / this._cam.scale;
    ctx.setLineDash([5 / this._cam.scale, 4 / this._cam.scale]);
    ctx.beginPath();
    ctx.arc(dir.x, dir.y, dir.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 四向星盘刻度
    const tick = 5 / this._cam.scale;
    ctx.globalAlpha = dir.alpha * (pal.dark ? 0.34 : 0.28);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.moveTo(dir.x + Math.cos(a) * (dir.r - tick), dir.y + Math.sin(a) * (dir.r - tick));
      ctx.lineTo(dir.x + Math.cos(a) * (dir.r + tick), dir.y + Math.sin(a) * (dir.r + tick));
    }
    ctx.stroke();

    // 中心引力十字星点
    ctx.globalAlpha = dir.alpha * 0.42;
    ctx.fillStyle = hue;
    ctx.beginPath();
    ctx.arc(dir.x, dir.y, 2.2 / this._cam.scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _edgeControlPoint(from, to) {
    const mx = (from.x + to.x) * 0.5;
    const my = (from.y + to.y) * 0.5;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy) || 1;
    const bend = clamp(dist * 0.14, 14, 42);
    return {
      cx: mx - (dy / dist) * bend,
      cy: my + (dx / dist) * bend,
    };
  }

  _drawEdges(ctx, pal, hl, focusNode, hoverNode) {
    const invS = 1 / this._cam.scale;
    const passive = [];
    const active = [];

    for (const e of this._graph.edges) {
      if (focusNode) {
        if (e.from.id === focusNode.id) {
          active.push({ e, dir: "out" });
        } else if (e.to.id === focusNode.id) {
          active.push({ e, dir: "in" });
        } else {
          passive.push(e);
        }
      } else if (hoverNode) {
        if (e.from.id === hoverNode.id) {
          active.push({ e, dir: "out", preview: true });
        } else if (e.to.id === hoverNode.id) {
          active.push({ e, dir: "in", preview: true });
        } else {
          passive.push(e);
        }
      } else if (hl.activeSet) {
        if (hl.activeSet.has(e.from.id) && hl.activeSet.has(e.to.id)) {
          active.push({ e, dir: "neutral", preview: true });
        } else {
          passive.push(e);
        }
      } else {
        passive.push(e);
      }
    }

    // 1. 被动暗线
    ctx.save();
    const baseEdgeAlpha = focusNode ? 0.055 : hl.activeSet ? 0.06 : pal.dark ? 0.19 : 0.15;
    ctx.strokeStyle = pal.dark ? `rgba(220, 224, 240, ${baseEdgeAlpha})` : `rgba(28, 32, 44, ${baseEdgeAlpha})`;
    ctx.lineWidth = 1.05 * invS;
    for (const e of passive) {
      const cp = this._edgeControlPoint(e.from, e.to);
      ctx.beginPath();
      ctx.moveTo(e.from.x, e.from.y);
      ctx.quadraticCurveTo(cp.cx, cp.cy, e.to.x, e.to.y);
      ctx.stroke();
    }
    ctx.restore();

    // 2. 活跃一跳连线 + 方向箭头 + 流光脉冲
    for (const item of active) {
      const { e, dir, preview } = item;
      const cp = this._edgeControlPoint(e.from, e.to);
      const color = dir === "out" ? pal.outColor : dir === "in" ? pal.inColor : pal.accent;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = preview ? 0.62 : 0.92;
      ctx.lineWidth = (preview ? 1.45 : 2.05) * invS;
      ctx.beginPath();
      ctx.moveTo(e.from.x, e.from.y);
      ctx.quadraticCurveTo(cp.cx, cp.cy, e.to.x, e.to.y);
      ctx.stroke();

      // 箭头精准停靠在目标圆外缘
      const tArrow = clamp(1 - (e.to.r + 6) / Math.max(30, Math.hypot(e.to.x - e.from.x, e.to.y - e.from.y)), 0.58, 0.92);
      const ax = (1 - tArrow) * (1 - tArrow) * e.from.x + 2 * (1 - tArrow) * tArrow * cp.cx + tArrow * tArrow * e.to.x;
      const ay = (1 - tArrow) * (1 - tArrow) * e.from.y + 2 * (1 - tArrow) * tArrow * cp.cy + tArrow * tArrow * e.to.y;
      const tx = 2 * (1 - tArrow) * (cp.cx - e.from.x) + 2 * tArrow * (e.to.x - cp.cx);
      const ty = 2 * (1 - tArrow) * (cp.cy - e.from.y) + 2 * tArrow * (e.to.y - cp.cy);
      const angle = Math.atan2(ty, tx);
      const headLen = (preview ? 6.5 : 8.5) * invS;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - headLen * Math.cos(angle - 0.42), ay - headLen * Math.sin(angle - 0.42));
      ctx.lineTo(ax - headLen * Math.cos(angle + 0.42), ay - headLen * Math.sin(angle + 0.42));
      ctx.closePath();
      ctx.fill();

      // 聚焦态沿着一跳方向滑动的微光脉冲粒子
      if (!preview && !this._isReducedMotion()) {
        const pt = this._pulsePhase;
        const px = (1 - pt) * (1 - pt) * e.from.x + 2 * (1 - pt) * pt * cp.cx + pt * pt * e.to.x;
        const py = (1 - pt) * (1 - pt) * e.from.y + 2 * (1 - pt) * pt * cp.cy + pt * pt * e.to.y;
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = pal.dark ? "#ffffff" : color;
        ctx.beginPath();
        ctx.arc(px, py, 2.7 * invS, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawNode(ctx, node, pal, hl, focusNode, hoverNode) {
    const isSel = focusNode && focusNode.id === node.id;
    const isHov = hoverNode && hoverNode.id === node.id;
    const isOut = hl.outSet.has(node.id);
    const isIn = hl.inSet.has(node.id);
    const color = this._typeColor(node.type);
    const invS = 1 / this._cam.scale;

    ctx.save();
    ctx.globalAlpha = node.alpha;

    // 聚焦或搜索命中外光环
    if (isSel || isHov || (hl.kind === "search" && hl.activeSet.has(node.id))) {
      const haloR = node.r + (isSel ? 9 : 6) * invS;
      const g = ctx.createRadialGradient(node.x, node.y, node.r * 0.4, node.x, node.y, haloR);
      g.addColorStop(0, isSel ? pal.accent : color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalAlpha = node.alpha * (isSel ? 0.34 : 0.24);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(node.x, node.y, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 节点主体圆（圆面积编码体积）
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
    ctx.fill();

    // 节点内部高光核（营造星体层次）
    ctx.save();
    ctx.globalAlpha = node.alpha * (pal.dark ? 0.32 : 0.28);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(node.x - node.r * 0.28, node.y - node.r * 0.28, Math.max(2, node.r * 0.34), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 描边：聚焦用主题强调色，一跳邻居标明引用/被引用方向环
    ctx.lineWidth = (isSel ? 2.4 : isOut || isIn || isHov ? 1.8 : 1.1) * invS;
    ctx.strokeStyle = isSel
      ? pal.accent
      : isOut
        ? pal.outColor
        : isIn
          ? pal.inColor
          : pal.surface;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.r + (isSel ? 2.8 * invS : 0), 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  _drawLabels(ctx, pal, hl, focusNode, hoverNode) {
    const occupied = [];
    const overlaps = (rect) =>
      occupied.some(
        (r) =>
          rect.x < r.x + r.w + 4 &&
          rect.x + rect.w + 4 > r.x &&
          rect.y < r.y + r.h + 3 &&
          rect.y + rect.h + 3 > r.y
      );

    ctx.save();
    ctx.textBaseline = "middle";

    // 1. 目录名称胶囊（锚定在每圈引力环正上方）
    ctx.font = `600 10.5px "Geist Mono", ui-monospace, monospace`;
    for (const dir of this._graph.dirs) {
      const p = this._worldToScreen(dir.x, dir.y - dir.r);
      const label = `${dir.name} · ${dir.nodes.length}`;
      const tw = ctx.measureText(label).width;
      const bw = tw + 12;
      const bh = 18;
      const rx = clamp(p.x - bw * 0.5, 6, Math.max(6, this._viewW - bw - 6));
      const ry = clamp(p.y - bh * 0.5, 36, Math.max(36, this._viewH - bh - 44));

      if (p.x < -40 || p.x > this._viewW + 40 || p.y < -30 || p.y > this._viewH + 30) continue;

      ctx.save();
      ctx.globalAlpha = Math.max(0.18, dir.alpha);
      ctx.fillStyle = pal.surface;
      ctx.strokeStyle = this._selectedDirId === dir.id ? pal.accent : pal.line;
      ctx.lineWidth = 1;
      this._roundRect(ctx, rx, ry, bw, bh, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this._selectedDirId === dir.id ? pal.accent : pal.ink;
      ctx.textAlign = "center";
      ctx.fillText(label, rx + bw * 0.5, ry + bh * 0.5 + 0.5);
      ctx.restore();

      occupied.push({ x: rx, y: ry, w: bw, h: bh });
    }

    // 2. 节点文件名标签（优先级：聚焦/悬停 > 一跳邻居/搜索命中 > 大节点）
    const candidates = [...this._graph.nodes].sort((a, b) => {
      const score = (n) => {
        if (focusNode && n.id === focusNode.id) return 1000;
        if (hoverNode && n.id === hoverNode.id) return 900;
        if (hl.activeSet && hl.activeSet.has(n.id)) return 500 + n.kb;
        return n.kb;
      };
      return score(b) - score(a);
    });

    for (const node of candidates) {
      // 无关星尘节点隐藏文字，保持星丛呼吸感
      if (hl.activeSet && !hl.activeSet.has(node.id) && node.id !== this._hoverNodeId) continue;

      const isPrimary =
        (focusNode && node.id === focusNode.id) || (hoverNode && node.id === hoverNode.id);
      const isNeighbor = hl.activeSet && hl.activeSet.has(node.id);
      const p = this._worldToScreen(node.x, node.y);
      const sr = node.r * this._cam.scale;
      if (p.x < -60 || p.x > this._viewW + 60 || p.y < -30 || p.y > this._viewH + 30) continue;

      // 全景低缩放下仅展示空间允许的标签
      if (!isPrimary && !isNeighbor && this._cam.scale < this._fitScale * 0.85 && node.kb < 16) continue;

      const fontSize = isPrimary ? 11.5 : 10.5;
      ctx.font = `${isPrimary ? 640 : 500} ${fontSize}px "Geist Mono", ui-monospace, monospace`;
      const text = isPrimary ? `${node.name} · ${node.kb.toFixed(1)}K` : node.name;
      const tw = ctx.measureText(text).width;
      const padX = isPrimary ? 7 : 5;
      const bh = isPrimary ? 20 : 17;
      const bw = tw + padX * 2;
      const rx = clamp(p.x - bw * 0.5, 6, Math.max(6, this._viewW - bw - 6));
      const ry = clamp(p.y + sr + 5, 36, Math.max(36, this._viewH - bh - 44));
      const rect = { x: rx, y: ry, w: bw, h: bh };

      if (!isPrimary && overlaps(rect)) continue;
      occupied.push(rect);

      ctx.save();
      ctx.globalAlpha = node.alpha;
      ctx.fillStyle = pal.surface;
      ctx.strokeStyle = isPrimary
        ? pal.accent
        : hl.outSet.has(node.id)
          ? pal.outColor
          : hl.inSet.has(node.id)
            ? pal.inColor
            : pal.line;
      ctx.lineWidth = isPrimary ? 1.25 : 0.9;
      this._roundRect(ctx, rx, ry, bw, bh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.ink;
      ctx.textAlign = "center";
      ctx.fillText(text, rx + bw * 0.5, ry + bh * 0.5 + 0.5);
      ctx.restore();
    }

    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
}

if (!customElements.get("dp-directory-constellation")) {
  customElements.define("dp-directory-constellation", DpDirectoryConstellation);
}
export { DpDirectoryConstellation };
