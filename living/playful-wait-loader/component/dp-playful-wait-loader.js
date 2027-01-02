/**
 * <dp-playful-wait-loader> · 温暖趣味等待动画
 * 原创原生 Web Component（零外部依赖、零外置素材）。
 * 体验灵感参考 X 收藏「把无聊界面做有趣 05：温暖趣味等待动画」（https://x.com/i/status/2119920469394506155），
 * 全部矢量图形、动画数学、阶段节奏与示例文案均为独立原创。
 *
 * 属性：
 *   variant        — pages | hourglass | origami | orbit（默认 pages）
 *   layout         — single | compare（默认 single）
 *   size           — standard | compact（默认 standard）
 *   phase          — waiting | finishing | done（默认 waiting）
 *   controls       — 默认显示交互选型栏；设 "none" 仅保留纯净可嵌入加载器
 *   label          — 可选自定义等待主文案（覆盖默认微叙事轮换文案）
 *   theme          — light | dark
 *   reduced-motion — 布尔属性，切为静帧轻脉冲并关闭位移/旋转动效
 *
 * 事件：dp-variant-change、dp-phase-change、dp-layout-change、dp-size-change、dp-cycle-done
 * 方法：setVariant(v)、setPhase(p)、setLayout(l)、setSize(s)、playCycle()、stopCycle()、replay()
 */

const TAU = Math.PI * 2;
const SVG_NS = "http://www.w3.org/2000/svg";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smoothstep = (t) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
const quintic = (t) => {
  const x = clamp(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);

const VARIANT_ORDER = ["pages", "hourglass", "origami", "orbit"];
const PHASE_ORDER = ["waiting", "finishing", "done"];

const VARIANTS = {
  pages: {
    name: "书页轻翻",
    tag: "阅读 · 梳理",
    desc: "微缩书页在柔和弧线里交替翻落，像有人在桌边轻声帮你找资料。",
    waitCopy: ["翻找相关线索…", "整理上下文脉络…", "核对细节段落…"],
    finishingCopy: "即将整理完毕…",
    doneCopy: "已整理妥当",
    staticTime: 0.42,
  },
  hourglass: {
    name: "沙漏微粒",
    tag: "沉淀 · 计时",
    desc: "细沙穿过收腰缓慢堆积，落尽后从容翻转半圈，让等待有真实的进度感。",
    waitCopy: ["正在耐心处理中…", "沉淀关键结果…", "马上就绪，请稍候…"],
    finishingCopy: "最后一粒即将落定…",
    doneCopy: "处理已完成",
    staticTime: 0.36,
  },
  origami: {
    name: "折纸呼吸",
    tag: "手作 · 轻盈",
    desc: "四瓣折纸沿折痕起伏舒展，纸面明暗随呼吸微变，克制而不冷冰冰。",
    waitCopy: ["折叠拼合细节…", "理顺结构层次…", "打磨呈现效果…"],
    finishingCopy: "收口对齐中…",
    doneCopy: "已舒展就绪",
    staticTime: 0.25,
  },
  orbit: {
    name: "星轨跃点",
    tag: "同步 · 汇聚",
    desc: "三枚微光沿着双倾角椭圆轻快追逐，临近完成时顺势收拢归心。",
    waitCopy: ["同步远端节点…", "汇聚多方信号…", "校准最新状态…"],
    finishingCopy: "即将汇合完成…",
    doneCopy: "已同步到位",
    staticTime: 0.35,
  },
};

const PHASES = {
  waiting: { label: "等待中", short: "等待", step: 0, pct: 46 },
  finishing: { label: "即将完成", short: "收尾", step: 1, pct: 88 },
  done: { label: "落定打钩", short: "落定", step: 2, pct: 100 },
};

/* ---------- SVG 矢量构造与逐帧更新（纯 DOM 矢量，自动继承 --dp-* 主题令牌） ---------- */

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function buildDoneOverlay() {
  const g = createSvgEl("g", { class: "done-group" });
  const halo = createSvgEl("circle", {
    class: "done-halo",
    cx: "40",
    cy: "40",
    r: "22",
    fill: "none",
    stroke: "var(--_accent)",
    "stroke-width": "1.6",
  });
  const disc = createSvgEl("circle", {
    class: "done-disc",
    cx: "40",
    cy: "40",
    r: "20.5",
    fill: "var(--_accent-soft)",
    stroke: "var(--_accent)",
    "stroke-width": "1.8",
  });
  const tick = createSvgEl("path", {
    class: "done-tick",
    d: "M 30.2 40.6 L 36.9 47.2 L 50.4 33.4",
    fill: "none",
    stroke: "var(--_accent)",
    "stroke-width": "2.9",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });
  const spark = createSvgEl("path", {
    class: "done-spark",
    d: "M 57 20.5 L 58.1 23.4 L 61 24.5 L 58.1 25.6 L 57 28.5 L 55.9 25.6 L 53 24.5 L 55.9 23.4 Z",
    fill: "var(--_accent)",
  });
  g.append(halo, disc, tick, spark);
  return g;
}

function buildPagesRig() {
  const svg = createSvgEl("svg", {
    class: "glyph-svg",
    viewBox: "0 0 80 80",
    "aria-hidden": "true",
    focusable: "false",
  });
  const art = createSvgEl("g", { class: "art-group" });

  const shadow = createSvgEl("ellipse", {
    cx: "40",
    cy: "62.5",
    rx: "22",
    ry: "3.2",
    fill: "var(--_ink)",
    opacity: "0.08",
  });

  // 底部暖色书签带
  const ribbon = createSvgEl("path", {
    d: "M 43.5 52 L 48.2 52 L 48.2 63.2 L 45.85 60.8 L 43.5 63.2 Z",
    fill: "var(--_accent)",
  });

  // 封面底托
  const cover = createSvgEl("path", {
    d: "M 14.5 30 Q 27 27.5 40 30 Q 53 27.5 65.5 30 L 65.5 55.5 Q 53 53 40 55.5 Q 27 53 14.5 55.5 Z",
    fill: "var(--_subtle)",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.24",
    "stroke-width": "1.35",
    "stroke-linejoin": "round",
  });

  // 左页与右页静态页叠
  const leftPage = createSvgEl("path", {
    d: "M 40 28.5 Q 28.5 25.5 17.5 28.5 L 17.5 52.5 Q 28.5 49.8 40 52.5 Z",
    fill: "var(--_surface)",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.26",
    "stroke-width": "1.25",
    "stroke-linejoin": "round",
  });
  const rightPage = createSvgEl("path", {
    d: "M 40 28.5 Q 51.5 25.5 62.5 28.5 L 62.5 52.5 Q 51.5 49.8 40 52.5 Z",
    fill: "var(--_surface)",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.26",
    "stroke-width": "1.25",
    "stroke-linejoin": "round",
  });

  // 页内细横行
  const lines = createSvgEl("g", {
    stroke: "var(--_ink)",
    "stroke-opacity": "0.14",
    "stroke-width": "1.15",
    "stroke-linecap": "round",
    fill: "none",
  });
  lines.append(
    createSvgEl("path", { d: "M 22 34.5 Q 29 33.2 35.5 34.8" }),
    createSvgEl("path", { d: "M 22 39.8 Q 29 38.6 35.5 40.1" }),
    createSvgEl("path", { d: "M 22 45.1 Q 28 44.1 33 45.3" }),
    createSvgEl("path", { d: "M 44.5 34.8 Q 51 33.2 58 34.5" }),
    createSvgEl("path", { d: "M 44.5 40.1 Q 51 38.6 58 39.8" }),
    createSvgEl("path", { d: "M 44.5 45.3 Q 50 44.3 55 45.1" })
  );

  // 落页柔影
  const pageShadow = createSvgEl("path", {
    d: "M 40 28.5 L 40 52.5 Z",
    fill: "var(--_ink)",
    opacity: "0.06",
  });

  // 两片交替轻翻的活页
  const leafA = createSvgEl("path", {
    fill: "var(--_surface)",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.34",
    "stroke-width": "1.25",
    "stroke-linejoin": "round",
  });
  const leafB = createSvgEl("path", {
    fill: "var(--_surface)",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.34",
    "stroke-width": "1.25",
    "stroke-linejoin": "round",
  });
  const leafLineA = createSvgEl("path", {
    fill: "none",
    stroke: "var(--_accent)",
    "stroke-opacity": "0.42",
    "stroke-width": "1.1",
    "stroke-linecap": "round",
  });

  // 书脊中线
  const spine = createSvgEl("line", {
    x1: "40",
    y1: "28.5",
    x2: "40",
    y2: "53.2",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.28",
    "stroke-width": "1.2",
    "stroke-linecap": "round",
  });

  art.append(shadow, ribbon, cover, leftPage, rightPage, lines, pageShadow, leafA, leafLineA, leafB, spine);
  svg.append(art, buildDoneOverlay());

  const updateLeaf = (pathEl, accentLineEl, u) => {
    const s = smoothstep(u);
    const angle = s * Math.PI;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const tipX = 40 + cosA * 22;
    const liftTop = sinA * 12.5;
    const liftBot = sinA * 6.5;
    const topCtrlX = 40 + Math.cos(angle - 0.25) * 12.5;
    const topCtrlY = 26 - liftTop * 0.92;
    const botCtrlX = 40 + Math.cos(angle - 0.2) * 12;
    const botCtrlY = 50.8 - liftBot * 0.85;
    const tipTopY = 28.5 - liftTop;
    const tipBotY = 52.5 - liftBot;

    pathEl.setAttribute(
      "d",
      `M 40 28.5 Q ${topCtrlX.toFixed(2)} ${topCtrlY.toFixed(2)} ${tipX.toFixed(2)} ${tipTopY.toFixed(2)} ` +
        `L ${tipX.toFixed(2)} ${tipBotY.toFixed(2)} Q ${botCtrlX.toFixed(2)} ${botCtrlY.toFixed(2)} 40 52.5 Z`
    );

    const edgeFade = Math.min(clamp(u / 0.1), clamp((1 - u) / 0.1));
    pathEl.setAttribute("opacity", (edgeFade * 0.98).toFixed(3));
    pathEl.setAttribute("fill", angle > Math.PI * 0.52 ? "var(--_subtle)" : "var(--_surface)");

    if (accentLineEl) {
      const lx1 = 40 + cosA * 5;
      const ly1 = 36 - sinA * 3.5;
      const lx2 = 40 + cosA * 16.5;
      const ly2 = 36 - sinA * 9.2;
      accentLineEl.setAttribute("d", `M ${lx1.toFixed(2)} ${ly1.toFixed(2)} L ${lx2.toFixed(2)} ${ly2.toFixed(2)}`);
      accentLineEl.setAttribute("opacity", (edgeFade * 0.55).toFixed(3));
    }
    return { tipX, sinA };
  };

  const update = (timeSec, finishProg) => {
    // finishProg ∈ [0, 1]：进入「即将完成」时翻页自然收口落平
    const speed = 0.56;
    const rawU = (timeSec * speed) % 1;
    const uA = finishProg > 0 ? clamp(rawU + finishProg * (1 - rawU) * 0.92) : rawU;
    const uB = (rawU + 0.5) % 1;

    const aInfo = updateLeaf(leafA, leafLineA, uA);
    if (finishProg > 0.35) {
      leafB.setAttribute("opacity", "0");
    } else {
      updateLeaf(leafB, null, uB);
      if (finishProg > 0) {
        const curOp = parseFloat(leafB.getAttribute("opacity") || "1");
        leafB.setAttribute("opacity", (curOp * (1 - finishProg / 0.35)).toFixed(3));
      }
    }

    // 柔和页影随主翻页滑动
    const shX = 40 + (aInfo.tipX - 40) * 0.52;
    pageShadow.setAttribute(
      "d",
      `M 40 28.5 L ${shX.toFixed(2)} 28.8 L ${shX.toFixed(2)} 52.2 L 40 52.5 Z`
    );
    pageShadow.setAttribute("opacity", (0.04 + aInfo.sinA * 0.065 * (1 - finishProg)).toFixed(3));

    // 书签带轻摆
    const sway = Math.sin(timeSec * 2.4) * 1.15 * (1 - finishProg * 0.7);
    ribbon.setAttribute(
      "d",
      `M 43.4 52.2 L 48.1 52.2 L ${(48.1 + sway).toFixed(2)} 63.1 L ${(45.75 + sway * 0.8).toFixed(2)} 60.8 L ${(43.4 + sway).toFixed(2)} 63.1 Z`
    );

    shadow.setAttribute("rx", (22 + aInfo.sinA * 1.4 * (1 - finishProg)).toFixed(2));
  };

  return { svg, update };
}

function buildHourglassRig() {
  const svg = createSvgEl("svg", {
    class: "glyph-svg",
    viewBox: "0 0 80 80",
    "aria-hidden": "true",
    focusable: "false",
  });
  const art = createSvgEl("g", { class: "art-group" });

  const shadow = createSvgEl("ellipse", {
    cx: "40",
    cy: "67.5",
    rx: "15",
    ry: "2.8",
    fill: "var(--_ink)",
    opacity: "0.08",
  });

  const body = createSvgEl("g", { class: "hg-body" });

  // 玻璃双球轮廓
  const bulbD =
    "M 27.5 19.5 C 27.5 30.8 36.6 36.3 38.4 40 C 36.6 43.7 27.5 49.2 27.5 60.5 " +
    "L 52.5 60.5 C 52.5 49.2 43.4 43.7 41.6 40 C 43.4 36.3 52.5 30.8 52.5 19.5 Z";

  const glassFill = createSvgEl("path", {
    d: bulbD,
    fill: "var(--_surface)",
  });

  // 上下沙堆（动态路径）
  const topSand = createSvgEl("path", { fill: "var(--_accent)", opacity: "0.9" });
  const botSand = createSvgEl("path", { fill: "var(--_accent)", opacity: "0.94" });
  const botSandLight = createSvgEl("path", { fill: "var(--_surface)", opacity: "0.18" });

  // 中央细沙流与 5 粒微光落沙
  const stream = createSvgEl("line", {
    x1: "40",
    y1: "39.8",
    x2: "40",
    y2: "58",
    stroke: "var(--_accent)",
    "stroke-width": "1.35",
    "stroke-linecap": "round",
    opacity: "0.72",
  });
  const grains = Array.from({ length: 5 }, (_, i) =>
    createSvgEl("circle", {
      cx: "40",
      cy: "42",
      r: (1.05 + (i % 2) * 0.35).toFixed(2),
      fill: "var(--_accent)",
    })
  );

  // 玻璃描边与轻高光
  const glassStroke = createSvgEl("path", {
    d: bulbD,
    fill: "none",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.34",
    "stroke-width": "1.45",
    "stroke-linejoin": "round",
  });
  const glintTop = createSvgEl("path", {
    d: "M 31 22.8 C 31.3 28.4 34.4 32.5 36.6 34.8",
    fill: "none",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.12",
    "stroke-width": "1.3",
    "stroke-linecap": "round",
  });
  const glintBot = createSvgEl("path", {
    d: "M 31 57.2 C 31.3 51.6 34.4 47.5 36.6 45.2",
    fill: "none",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.12",
    "stroke-width": "1.3",
    "stroke-linecap": "round",
  });

  // 上下木陶顶盖
  const capTop = createSvgEl("rect", {
    x: "23.5",
    y: "15.2",
    width: "33",
    height: "4.6",
    rx: "2.3",
    fill: "var(--_ink)",
    opacity: "0.78",
  });
  const capBot = createSvgEl("rect", {
    x: "23.5",
    y: "60.2",
    width: "33",
    height: "4.6",
    rx: "2.3",
    fill: "var(--_ink)",
    opacity: "0.78",
  });
  const trimTop = createSvgEl("line", {
    x1: "28",
    y1: "17.5",
    x2: "52",
    y2: "17.5",
    stroke: "var(--_surface)",
    "stroke-opacity": "0.28",
    "stroke-width": "1",
    "stroke-linecap": "round",
  });

  body.append(glassFill, topSand, botSand, botSandLight, stream, ...grains, glassStroke, glintTop, glintBot, capTop, capBot, trimTop);
  art.append(shadow, body);
  svg.append(art, buildDoneOverlay());

  // 近似玻璃球在 y ∈ [20, 39] 处的半宽
  const halfWidthAt = (y) => {
    const t = clamp((y - 19.5) / 20.5);
    return 11.4 * Math.pow(1 - t, 0.72) + 1.1;
  };

  const update = (timeSec, finishProg) => {
    const period = 4.0;
    const cyc = (timeSec % period) / period;
    let sandP;
    let deg = 0;
    let liftY = 0;

    if (finishProg > 0) {
      // 即将完成：不再翻转，平稳排空最后一点细沙
      sandP = clamp(0.84 + finishProg * 0.16);
      deg = 0;
      liftY = 0;
    } else if (cyc < 0.76) {
      sandP = clamp(cyc / 0.76);
      deg = 0;
      liftY = 0;
    } else {
      sandP = 1;
      const f = (cyc - 0.76) / 0.24;
      deg = 180 * quintic(f);
      liftY = -2.6 * Math.sin(f * Math.PI);
    }

    body.setAttribute("transform", `translate(0 ${liftY.toFixed(2)}) rotate(${deg.toFixed(2)} 40 40)`);
    shadow.setAttribute("rx", (15 - Math.abs(liftY) * 1.1).toFixed(2));
    shadow.setAttribute("opacity", (0.085 - Math.abs(liftY) * 0.012).toFixed(3));

    // 上部余沙：随 sandP 从 y=23.2 降至 y=38.6
    const remain = 1 - sandP;
    if (remain > 0.025) {
      const topY = 38.6 - remain * 14.8;
      const hw = halfWidthAt(topY);
      const dip = 1.6 * Math.min(1, remain * 2.2);
      topSand.setAttribute(
        "d",
        `M ${(40 - hw).toFixed(2)} ${topY.toFixed(2)} ` +
          `Q 40 ${(topY + dip).toFixed(2)} ${(40 + hw).toFixed(2)} ${topY.toFixed(2)} ` +
          `Q ${(40 + hw * 0.48).toFixed(2)} 35.8 40 39.2 ` +
          `Q ${(40 - hw * 0.48).toFixed(2)} 35.8 ${(40 - hw).toFixed(2)} ${topY.toFixed(2)} Z`
      );
      topSand.setAttribute("opacity", "0.88");
    } else {
      topSand.setAttribute("opacity", "0");
    }

    // 下部沙丘：从 y=59.6 堆高至 y=47.2
    const moundH = sandP * 12.2;
    const apexY = 59.6 - moundH;
    const baseHW = 3.5 + Math.pow(sandP, 0.52) * 8.2;
    if (sandP > 0.015) {
      botSand.setAttribute(
        "d",
        `M ${(40 - baseHW).toFixed(2)} 59.6 ` +
          `Q ${(40 - baseHW * 0.42).toFixed(2)} ${(apexY + moundH * 0.36).toFixed(2)} 40 ${apexY.toFixed(2)} ` +
          `Q ${(40 + baseHW * 0.42).toFixed(2)} ${(apexY + moundH * 0.36).toFixed(2)} ${(40 + baseHW).toFixed(2)} 59.6 Z`
      );
      botSand.setAttribute("opacity", "0.94");
      botSandLight.setAttribute(
        "d",
        `M ${(40 - baseHW * 0.45).toFixed(2)} 59.6 Q ${(40 - baseHW * 0.15).toFixed(2)} ${(apexY + moundH * 0.45).toFixed(2)} 40 ${apexY.toFixed(2)} L 40 59.6 Z`
      );
      botSandLight.setAttribute("opacity", "0.2");
    } else {
      botSand.setAttribute("opacity", "0");
      botSandLight.setAttribute("opacity", "0");
    }

    // 落沙流与微粒
    const trickling = sandP < 0.96 && deg === 0;
    if (trickling) {
      stream.setAttribute("y2", (apexY + 0.8).toFixed(2));
      stream.setAttribute("opacity", (0.58 * clamp((0.96 - sandP) * 8)).toFixed(3));
      const span = Math.max(4, apexY - 40.2);
      grains.forEach((g, idx) => {
        const gp = (timeSec * 1.85 + idx * 0.2) % 1;
        const gy = 40.2 + gp * gp * span;
        const gx = 40 + Math.sin(gp * TAU * 1.5 + idx * 1.9) * 1.05 * gp;
        const op = Math.min(clamp(gp * 6), clamp((1 - gp) * 5)) * clamp((0.96 - sandP) * 7);
        g.setAttribute("cx", gx.toFixed(2));
        g.setAttribute("cy", gy.toFixed(2));
        g.setAttribute("opacity", op.toFixed(3));
      });
    } else {
      stream.setAttribute("opacity", "0");
      grains.forEach((g) => g.setAttribute("opacity", "0"));
    }
  };

  return { svg, update };
}

function buildOrigamiRig() {
  const svg = createSvgEl("svg", {
    class: "glyph-svg",
    viewBox: "0 0 80 80",
    "aria-hidden": "true",
    focusable: "false",
  });
  const art = createSvgEl("g", { class: "art-group" });

  const shadow = createSvgEl("ellipse", {
    cx: "40",
    cy: "65.5",
    rx: "16.5",
    ry: "2.9",
    fill: "var(--_ink)",
    opacity: "0.08",
  });

  const body = createSvgEl("g", { class: "ori-body" });

  // 4 片双面折纸花瓣（每片分亮面与折影面）
  const petals = Array.from({ length: 4 }, (_, i) => {
    const lit = createSvgEl("polygon", {
      fill: "var(--_surface)",
      stroke: "var(--_ink)",
      "stroke-opacity": "0.26",
      "stroke-width": "1.15",
      "stroke-linejoin": "round",
    });
    const shade = createSvgEl("polygon", {
      fill: i % 2 === 0 ? "var(--_subtle)" : "var(--_accent-soft)",
      stroke: "var(--_ink)",
      "stroke-opacity": "0.22",
      "stroke-width": "1.15",
      "stroke-linejoin": "round",
    });
    body.append(lit, shade);
    return { lit, shade, baseAngle: (i * Math.PI) / 2 + Math.PI / 4 };
  });

  // 中心折纸菱心
  const core = createSvgEl("polygon", {
    fill: "var(--_accent)",
    stroke: "var(--_surface)",
    "stroke-width": "1.2",
    "stroke-linejoin": "round",
  });
  body.append(core);

  art.append(shadow, body);
  svg.append(art, buildDoneOverlay());

  const update = (timeSec, finishProg) => {
    const phase = timeSec * 1.95;
    const floatY = -2.2 * Math.sin(phase * 0.72) * (1 - finishProg);
    const rotDeg = Math.sin(phase * 0.5) * 11 * (1 - finishProg) + finishProg * 45;
    body.setAttribute("transform", `translate(0 ${floatY.toFixed(2)}) rotate(${rotDeg.toFixed(2)} 40 39)`);

    shadow.setAttribute("rx", (16.5 - floatY * 0.9).toFixed(2));
    shadow.setAttribute("opacity", (0.08 + floatY * 0.008).toFixed(3));

    const cx = 40;
    const cy = 39;

    petals.forEach((p, idx) => {
      const wave = 0.5 + 0.5 * Math.sin(phase - idx * 0.65);
      // 即将完成时四瓣同步收拢成利落菱花
      const breath = wave * (1 - finishProg) + 0.28 * finishProg;
      const tipR = 20.5 + breath * 7.2;
      const midR = 10.8 + breath * 2.6;
      const wingHalfAngle = 0.46 - breath * 0.09;

      const a = p.baseAngle;
      const tipX = cx + Math.cos(a) * tipR;
      const tipY = cy + Math.sin(a) * tipR;
      const leftX = cx + Math.cos(a - wingHalfAngle) * midR;
      const leftY = cy + Math.sin(a - wingHalfAngle) * midR;
      const rightX = cx + Math.cos(a + wingHalfAngle) * midR;
      const rightY = cy + Math.sin(a + wingHalfAngle) * midR;

      p.lit.setAttribute(
        "points",
        `${cx},${cy} ${leftX.toFixed(2)},${leftY.toFixed(2)} ${tipX.toFixed(2)},${tipY.toFixed(2)}`
      );
      p.shade.setAttribute(
        "points",
        `${cx},${cy} ${tipX.toFixed(2)},${tipY.toFixed(2)} ${rightX.toFixed(2)},${rightY.toFixed(2)}`
      );
    });

    const coreR = 5.2 + Math.sin(phase) * 0.9 * (1 - finishProg) + finishProg * 1.4;
    const pts = [];
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      pts.push(`${(cx + Math.cos(a) * coreR).toFixed(2)},${(cy + Math.sin(a) * coreR).toFixed(2)}`);
    }
    core.setAttribute("points", pts.join(" "));
  };

  return { svg, update };
}

function buildOrbitRig() {
  const svg = createSvgEl("svg", {
    class: "glyph-svg",
    viewBox: "0 0 80 80",
    "aria-hidden": "true",
    focusable: "false",
  });
  const art = createSvgEl("g", { class: "art-group" });

  // 双倾角椭圆星轨
  const trackA = createSvgEl("ellipse", {
    cx: "40",
    cy: "40",
    rx: "25",
    ry: "10.6",
    fill: "none",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.14",
    "stroke-width": "1.25",
    transform: "rotate(-28 40 40)",
  });
  const trackB = createSvgEl("ellipse", {
    cx: "40",
    cy: "40",
    rx: "25",
    ry: "10.6",
    fill: "none",
    stroke: "var(--_ink)",
    "stroke-opacity": "0.14",
    "stroke-width": "1.25",
    transform: "rotate(28 40 40)",
  });

  // 中心微光核
  const coreHalo = createSvgEl("circle", {
    cx: "40",
    cy: "40",
    r: "9.5",
    fill: "var(--_accent)",
    opacity: "0.14",
  });
  const coreDot = createSvgEl("circle", {
    cx: "40",
    cy: "40",
    r: "4.4",
    fill: "var(--_accent)",
  });

  // 两颗微闪星芒
  const glintA = createSvgEl("path", {
    d: "M 61 23 L 61.9 25.3 L 64.2 26.2 L 61.9 27.1 L 61 29.4 L 60.1 27.1 L 57.8 26.2 L 60.1 25.3 Z",
    fill: "var(--_accent)",
    opacity: "0.55",
  });
  const glintB = createSvgEl("path", {
    d: "M 18 51 L 18.7 52.8 L 20.5 53.5 L 18.7 54.2 L 18 56 L 17.3 54.2 L 15.5 53.5 L 17.3 52.8 Z",
    fill: "var(--_ink)",
    opacity: "0.26",
  });

  // 3 枚跃动星点，每枚配 3 点渐隐尾迹
  const satellites = [
    { tilt: -28 * (Math.PI / 180), speed: 1.9, offset: 0.2, color: "var(--_accent)", baseR: 3.45 },
    { tilt: -28 * (Math.PI / 180), speed: 1.9, offset: Math.PI + 0.5, color: "var(--_ink)", baseR: 2.75 },
    { tilt: 28 * (Math.PI / 180), speed: -1.65, offset: 1.15, color: "var(--_accent)", baseR: 3.1 },
  ].map((cfg) => {
    const trails = Array.from({ length: 3 }, () =>
      createSvgEl("circle", { fill: cfg.color, opacity: "0.2" })
    );
    const dot = createSvgEl("circle", { fill: cfg.color });
    art.append(...trails, dot);
    return { ...cfg, trails, dot };
  });

  art.prepend(trackA, trackB, coreHalo, coreDot, glintA, glintB);
  svg.append(art, buildDoneOverlay());

  const ellipsePt = (theta, rx, ry, tilt) => {
    const ex = Math.cos(theta) * rx;
    const ey = Math.sin(theta) * ry;
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    return {
      x: 40 + ex * ct - ey * st,
      y: 40 + ex * st + ey * ct,
    };
  };

  const update = (timeSec, finishProg) => {
    const shrink = 1 - easeOutCubic(finishProg) * 0.78;
    const rx = 25 * shrink;
    const ry = 10.6 * shrink;

    trackA.setAttribute("rx", rx.toFixed(2));
    trackA.setAttribute("ry", ry.toFixed(2));
    trackB.setAttribute("rx", rx.toFixed(2));
    trackB.setAttribute("ry", ry.toFixed(2));
    const trOp = (0.14 * (1 - finishProg * 0.65)).toFixed(3);
    trackA.setAttribute("stroke-opacity", trOp);
    trackB.setAttribute("stroke-opacity", trOp);

    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.5);
    coreDot.setAttribute("r", (4.1 + pulse * 0.65 + finishProg * 1.4).toFixed(2));
    coreHalo.setAttribute("r", (8.8 + pulse * 2.4 + finishProg * 2.2).toFixed(2));
    coreHalo.setAttribute("opacity", (0.12 + pulse * 0.08 + finishProg * 0.1).toFixed(3));

    glintA.setAttribute("opacity", ((0.22 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 3.1))) * (1 - finishProg)).toFixed(3));
    glintB.setAttribute("opacity", ((0.14 + 0.3 * (0.5 + 0.5 * Math.cos(timeSec * 2.4))) * (1 - finishProg)).toFixed(3));

    satellites.forEach((sat) => {
      const base = timeSec * sat.speed + sat.offset;
      // 开普勒感微调：近交点轻快跃过，远端点从容悬停
      const theta = base + 0.26 * Math.sin(base);
      const depth = (Math.sin(theta) + 1) * 0.5;
      const pt = ellipsePt(theta, rx, ry, sat.tilt);
      const r = sat.baseR * (0.76 + depth * 0.36);

      sat.dot.setAttribute("cx", pt.x.toFixed(2));
      sat.dot.setAttribute("cy", pt.y.toFixed(2));
      sat.dot.setAttribute("r", r.toFixed(2));
      sat.dot.setAttribute("opacity", (0.52 + depth * 0.48).toFixed(3));

      sat.trails.forEach((tr, ti) => {
        const lag = (ti + 1) * 0.19 * Math.sign(sat.speed);
        const tt = theta - lag;
        const tp = ellipsePt(tt, rx, ry, sat.tilt);
        tr.setAttribute("cx", tp.x.toFixed(2));
        tr.setAttribute("cy", tp.y.toFixed(2));
        tr.setAttribute("r", (r * (0.74 - ti * 0.18)).toFixed(2));
        tr.setAttribute("opacity", ((0.3 - ti * 0.09) * (1 - finishProg * 0.7)).toFixed(3));
      });
    });
  };

  return { svg, update };
}

function createRig(variant) {
  switch (variant) {
    case "hourglass":
      return buildHourglassRig();
    case "origami":
      return buildOrigamiRig();
    case "orbit":
      return buildOrbitRig();
    case "pages":
    default:
      return buildPagesRig();
  }
}

/* ---------- 组件样式（严格消费 --dp-* 令牌与无障碍/动效红线） ---------- */

const CSS = `
:host {
  display: block;
  width: 100%;
  max-width: 680px;
  margin: 0 auto;
  box-sizing: border-box;
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f6f3ee);
  --_ink: var(--dp-ink, #1f1c18);
  --_muted: var(--dp-muted, #736b62);
  --_accent: var(--dp-accent, #c2652b);
  --_accent-soft: color-mix(in srgb, var(--_accent) 13%, var(--_surface));
  --_line: var(--dp-line, rgba(31, 28, 24, 0.11));
  --_radius: var(--dp-radius, 18px);
  --_font: var(--dp-font, -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", system-ui, sans-serif);
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
  text-align: left;
}
:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1a1918);
  --_subtle: var(--dp-surface-subtle, #242220);
  --_ink: var(--dp-ink, #f3f0eb);
  --_muted: var(--dp-muted, #a1998f);
  --_accent: var(--dp-accent, #e38b52);
  --_accent-soft: color-mix(in srgb, var(--_accent) 18%, var(--_surface));
  --_line: var(--dp-line, rgba(243, 240, 235, 0.12));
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
button:focus-visible {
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
.shell.bare {
  padding: 0;
  border: 0;
  background: transparent;
  gap: 0;
}

/* 顶部工具条 */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.bar-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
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
.seg-btn {
  padding: 5px 10px;
  border-radius: 7px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_muted);
  white-space: nowrap;
  transition: background-color 160ms ease-out, color 160ms ease-out, transform 120ms ease-out;
}
.seg-btn:active { transform: scale(0.97); }
.seg-btn[aria-pressed="true"] {
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 9px;
  font-size: 12.5px;
  font-weight: 600;
  background: var(--_accent);
  color: #ffffff;
  white-space: nowrap;
  transition: opacity 150ms ease-out, transform 120ms ease-out;
}
.action-btn:active { transform: scale(0.96); }
.action-btn.is-running {
  background: var(--_subtle);
  color: var(--_ink);
  border: 1px solid var(--_line);
}

/* 单态居中展示舞台 */
.single-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 14px;
  padding: 28px 20px 22px;
  min-height: 236px;
  border-radius: calc(max(var(--_radius) - 4px, 6px));
  background:
    radial-gradient(260px 150px at 50% 34%, color-mix(in srgb, var(--_accent) 9%, transparent), transparent 72%),
    var(--_subtle);
  border: 1px solid var(--_line);
}

.single-stage.size-compact {
  min-height: 152px;
  padding: 24px 18px 18px;
}

.loader-unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-width: 100%;
}

/* 紧凑模式：行内微叙事胶囊，直观预览嵌在按钮/底栏/提示条里的真实体积 */
.loader-unit.size-compact {
  flex-direction: row;
  align-items: center;
  text-align: left;
  gap: 10px;
  padding: 8px 14px 8px 10px;
  border-radius: 999px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: 0 2px 10px -4px rgba(0, 0, 0, 0.08);
}

.glyph-wrap {
  position: relative;
  width: 84px;
  height: 84px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 22px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: 0 6px 18px -10px rgba(0, 0, 0, 0.12);
}
.loader-unit.size-compact .glyph-wrap {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: 0;
  box-shadow: none;
  background: var(--_subtle);
}

.glyph-svg {
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
}

/* 等待态与落定打钩态之间的顺滑过渡 */
.art-group {
  transform-box: fill-box;
  transform-origin: center;
  transition: opacity 240ms cubic-bezier(0.23, 1, 0.32, 1), transform 260ms cubic-bezier(0.23, 1, 0.32, 1);
}
.done-group {
  opacity: 0;
  transform: scale(0.92);
  transform-box: fill-box;
  transform-origin: center;
  pointer-events: none;
  transition: opacity 260ms cubic-bezier(0.23, 1, 0.32, 1), transform 320ms cubic-bezier(0.23, 1, 0.32, 1);
}
.done-tick {
  stroke-dasharray: 38;
  stroke-dashoffset: 38;
  transition: stroke-dashoffset 360ms cubic-bezier(0.22, 1, 0.36, 1) 70ms;
}
.done-halo {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  transform: scale(0.92);
}
.done-spark {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  transform: scale(0.92);
  transition: opacity 240ms ease-out 220ms, transform 280ms cubic-bezier(0.34, 1.36, 0.64, 1) 220ms;
}

[data-phase="done"] .art-group {
  opacity: 0;
  transform: scale(0.92);
}
[data-phase="done"] .done-group {
  opacity: 1;
  transform: scale(1);
}
[data-phase="done"] .done-tick {
  stroke-dashoffset: 0;
}
[data-phase="done"] .done-halo {
  animation: dp-done-ring 620ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
[data-phase="done"] .done-spark {
  opacity: 0.9;
  transform: scale(1);
}

@keyframes dp-done-ring {
  0% { opacity: 0.42; transform: scale(0.94); }
  100% { opacity: 0; transform: scale(1.32); }
}

/* 文案渐换容器（定高防跳动） */
.copy-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.loader-unit.size-compact .copy-block {
  align-items: flex-start;
  gap: 1px;
}

.copy-viewport {
  position: relative;
  min-height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.loader-unit.size-compact .copy-viewport {
  min-height: 20px;
  justify-content: flex-start;
}

.copy-text {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.45;
  color: var(--_ink);
  transition: opacity 220ms ease-out, transform 260ms cubic-bezier(0.23, 1, 0.32, 1), filter 220ms ease-out;
}
.loader-unit.size-compact .copy-text {
  font-size: 13.5px;
}
.copy-text.is-swapping {
  opacity: 0;
  transform: translateY(-5px);
  filter: blur(2px);
}
.copy-text.is-done {
  color: var(--_accent);
}

.copy-sub {
  font-size: 12.5px;
  line-height: 1.48;
  color: var(--_muted);
  max-width: 52ch;
  text-wrap: balance;
}
.loader-unit.size-compact .copy-sub {
  display: none;
}
.single-stage.size-compact .stage-timer {
  display: none;
}

.compact-timer {
  display: none;
  margin-left: 4px;
  padding-left: 10px;
  border-left: 1px solid var(--_line);
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  white-space: nowrap;
}
.loader-unit.size-compact .compact-timer {
  display: inline-block;
}

/* 阶段节奏轨（等待 → 即将完成 → 落定打钩） */
.rhythm-bar {
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 6px;
}
.rhythm-track {
  width: 100%;
  height: 4px;
  border-radius: 99px;
  background: var(--_line);
  overflow: hidden;
}
.rhythm-fill {
  height: 100%;
  border-radius: 99px;
  background: var(--_accent);
  width: 46%;
  transition: width 420ms cubic-bezier(0.23, 1, 0.32, 1);
}
.rhythm-steps {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}
.phase-pills {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.phase-btn {
  padding: 3px 9px;
  border-radius: 99px;
  font-size: 12px;
  font-weight: 600;
  color: var(--_muted);
  border: 1px solid transparent;
  transition: background-color 150ms ease-out, color 150ms ease-out, border-color 150ms ease-out, transform 120ms ease-out;
}
.phase-btn:active { transform: scale(0.96); }
.phase-btn[aria-pressed="true"] {
  background: var(--_surface);
  border-color: var(--_accent);
  color: var(--_accent);
}
.stage-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}
.reduced-chip {
  display: none;
  padding: 2px 7px;
  border-radius: 99px;
  font-size: 11px;
  font-weight: 600;
  background: var(--_accent-soft);
  color: var(--_accent);
}

/* 底部 4 风格选型标签栏 */
.variant-tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.variant-tab {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--_line);
  background: var(--_surface);
  text-align: left;
  min-width: 0;
  transition: border-color 160ms ease-out, background-color 160ms ease-out, transform 120ms ease-out;
}
.variant-tab:active { transform: scale(0.98); }
.variant-tab[aria-selected="true"] {
  border-color: var(--_accent);
  background: var(--_accent-soft);
}
.vt-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--_ink);
  white-space: nowrap;
}
.variant-tab[aria-selected="true"] .vt-title {
  color: var(--_accent);
}
.vt-tag {
  font-size: 11.5px;
  color: var(--_muted);
  white-space: nowrap;
}

/* 四态并排选型网格 */
.compare-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.cmp-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: calc(max(var(--_radius) - 4px, 6px));
  background: var(--_subtle);
  border: 1px solid var(--_line);
  text-align: left;
  min-width: 0;
  transition: border-color 160ms ease-out, background-color 160ms ease-out, transform 120ms ease-out;
}
.cmp-card:active { transform: scale(0.985); }
.cmp-card[aria-pressed="true"] {
  border-color: var(--_accent);
  background: color-mix(in srgb, var(--_accent) 6%, var(--_subtle));
}
.cmp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.cmp-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--_ink);
}
.cmp-tag {
  font-size: 11.5px;
  color: var(--_muted);
  white-space: nowrap;
}
.cmp-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 10px;
  border-radius: 12px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  min-height: 118px;
}
.cmp-preview.size-compact {
  flex-direction: row;
  justify-content: flex-start;
  min-height: 62px;
  padding: 10px 12px;
  gap: 10px;
}
.cmp-glyph {
  width: 60px;
  height: 60px;
  flex: none;
  display: grid;
  place-items: center;
}
.cmp-preview.size-compact .cmp-glyph {
  width: 34px;
  height: 34px;
}
.cmp-copy {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_ink);
  transition: opacity 200ms ease-out, transform 240ms cubic-bezier(0.23, 1, 0.32, 1);
}
.cmp-copy.is-swapping {
  opacity: 0;
  transform: translateY(-4px);
}
.cmp-copy.is-done {
  color: var(--_accent);
}
.cmp-desc {
  font-size: 12px;
  line-height: 1.48;
  color: var(--_muted);
}

.compare-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 2px;
}

/* 静态无障碍与减弱动效：静帧轻脉冲，零位移/零旋转/零弹跳 */
@keyframes dp-calm-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.66; }
}

@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover:not([aria-pressed="true"]) { color: var(--_ink); }
  .action-btn:hover { opacity: 0.9; }
  .phase-btn:hover:not([aria-pressed="true"]) {
    color: var(--_ink);
    background: var(--_surface);
  }
  .variant-tab:hover:not([aria-selected="true"]) {
    border-color: color-mix(in srgb, var(--_ink) 26%, transparent);
    background: var(--_subtle);
  }
  .cmp-card:hover:not([aria-pressed="true"]) {
    border-color: color-mix(in srgb, var(--_ink) 26%, transparent);
  }
}

@media (max-width: 560px) {
  .shell { padding: 14px; gap: 12px; }
  .topbar { gap: 8px; }
  .single-stage { padding: 22px 14px 18px; min-height: 214px; }
  .variant-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .compare-grid { grid-template-columns: minmax(0, 1fr); }
  .rhythm-steps { flex-wrap: wrap; justify-content: center; }
}

@media (prefers-reduced-motion: reduce) {
  .art-group,
  .done-group,
  .done-tick,
  .done-spark,
  .copy-text,
  .cmp-copy,
  .rhythm-fill,
  .seg-btn,
  .action-btn,
  .phase-btn,
  .variant-tab,
  .cmp-card {
    transition: none;
  }
  [data-phase="done"] .done-halo {
    animation: none;
    opacity: 0;
  }
  [data-phase="waiting"] .art-group,
  [data-phase="finishing"] .art-group {
    animation: dp-calm-pulse 2.6s cubic-bezier(0.45, 0, 0.55, 1) infinite;
  }
  .reduced-chip { display: inline-block; }
}

:host([reduced-motion]) .art-group,
:host([reduced-motion]) .done-group,
:host([reduced-motion]) .done-tick,
:host([reduced-motion]) .done-spark,
:host([reduced-motion]) .copy-text,
:host([reduced-motion]) .cmp-copy,
:host([reduced-motion]) .rhythm-fill,
:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .action-btn,
:host([reduced-motion]) .phase-btn,
:host([reduced-motion]) .variant-tab,
:host([reduced-motion]) .cmp-card {
  transition: none;
}
:host([reduced-motion]) [data-phase="done"] .done-halo {
  animation: none;
  opacity: 0;
}
:host([reduced-motion]) [data-phase="waiting"] .art-group,
:host([reduced-motion]) [data-phase="finishing"] .art-group {
  animation: dp-calm-pulse 2.6s cubic-bezier(0.45, 0, 0.55, 1) infinite;
}
:host([reduced-motion]) .reduced-chip {
  display: inline-block;
}
`;

class DpPlayfulWaitLoader extends HTMLElement {
  static get observedAttributes() {
    return ["variant", "layout", "size", "phase", "controls", "label", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._variant = "pages";
    this._layout = "single";
    this._size = "standard";
    this._phase = "waiting";
    this._customLabel = "";

    this._simTime = 0;
    this._finishProg = 0;
    this._copyIdx = 0;
    this._phaseStart = 0;
    this._doneDuration = "4.8s";
    this._cycleRunning = false;

    this._raf = 0;
    this._lastNow = 0;
    this._copyTimer = 0;
    this._swapTimer = 0;
    this._demoTimer = 0;
    this._visible = true;

    this._ac = null;
    this._io = null;
    this._media = matchMedia("(prefers-reduced-motion: reduce)");

    this._singleRig = null;
    this._compareRigs = new Map();
    this._dom = {};
  }

  get reduced() {
    return this.hasAttribute("reduced-motion") || this._media.matches;
  }

  get variant() {
    return this._variant;
  }
  set variant(v) {
    this.setVariant(v);
  }

  get phase() {
    return this._phase;
  }
  set phase(v) {
    this.setPhase(v);
  }

  get layout() {
    return this._layout;
  }
  set layout(v) {
    this.setLayout(v);
  }

  get size() {
    return this._size;
  }
  set size(v) {
    this.setSize(v);
  }

  connectedCallback() {
    this._readAttrs();
    this._render();
    this._bindRuntime();
    this._phaseStart = performance.now();
    this._drawStaticOrCurrent();
    this._scheduleCopyRotation();
    this._ensureLoop();
  }

  disconnectedCallback() {
    this._stopLoop();
    this._clearTimers();
    this._cycleRunning = false;
    if (this._io) {
      this._io.disconnect();
      this._io = null;
    }
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this.isConnected || !this.shadowRoot.firstChild) return;

    if (name === "variant") {
      if (Object.hasOwn(VARIANTS, newVal) && newVal !== this._variant) {
        this._applyVariant(newVal, false);
      }
      return;
    }
    if (name === "layout") {
      const next = newVal === "compare" ? "compare" : "single";
      if (next !== this._layout) {
        this._layout = next;
        this._render();
        this._drawStaticOrCurrent();
        this._ensureLoop();
      }
      return;
    }
    if (name === "size") {
      const next = newVal === "compact" ? "compact" : "standard";
      if (next !== this._size) {
        this._size = next;
        this._syncSizeDom();
      }
      return;
    }
    if (name === "phase") {
      if (Object.hasOwn(PHASES, newVal) && newVal !== this._phase) {
        this.stopCycle();
        this._applyPhase(newVal, false);
      }
      return;
    }
    if (name === "controls") {
      this._render();
      this._drawStaticOrCurrent();
      this._ensureLoop();
      return;
    }
    if (name === "label") {
      this._customLabel = typeof newVal === "string" ? newVal.trim() : "";
      this._updateCopyText(false);
      return;
    }
    if (name === "reduced-motion") {
      this._drawStaticOrCurrent();
      this._ensureLoop();
    }
  }

  _readAttrs() {
    const v = this.getAttribute("variant");
    if (Object.hasOwn(VARIANTS, v)) this._variant = v;
    const l = this.getAttribute("layout");
    this._layout = l === "compare" ? "compare" : "single";
    const s = this.getAttribute("size");
    this._size = s === "compact" ? "compact" : "standard";
    const p = this.getAttribute("phase");
    if (Object.hasOwn(PHASES, p)) this._phase = p;
    this._customLabel = (this.getAttribute("label") || "").trim();
  }

  _bindRuntime() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    this.shadowRoot.addEventListener("click", (e) => this._onClick(e), { signal });
    this.shadowRoot.addEventListener("keydown", (e) => this._onKeydown(e), { signal });
    this._media.addEventListener(
      "change",
      () => {
        this._drawStaticOrCurrent();
        this._ensureLoop();
      },
      { signal }
    );
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) {
          this._stopLoop();
        } else {
          this._lastNow = 0;
          this._ensureLoop();
        }
      },
      { signal }
    );

    if (this._io) this._io.disconnect();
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
  }

  /* ---------- 公共控制 API ---------- */

  setVariant(next) {
    if (!Object.hasOwn(VARIANTS, next)) return;
    this._applyVariant(next, true);
  }

  setLayout(next) {
    const val = next === "compare" ? "compare" : "single";
    if (val === this._layout) return;
    this._layout = val;
    this._render();
    this._drawStaticOrCurrent();
    this._ensureLoop();
    this.dispatchEvent(new CustomEvent("dp-layout-change", { detail: { layout: val }, bubbles: true }));
  }

  setSize(next) {
    const val = next === "compact" ? "compact" : "standard";
    if (val === this._size) return;
    this._size = val;
    this._syncSizeDom();
    this.dispatchEvent(new CustomEvent("dp-size-change", { detail: { size: val }, bubbles: true }));
  }

  setPhase(next) {
    if (!Object.hasOwn(PHASES, next)) return;
    this.stopCycle();
    this._applyPhase(next, true);
  }

  playCycle() {
    this.stopCycle();
    this._cycleRunning = true;
    this._copyIdx = 0;
    this._phaseStart = performance.now();
    this._applyPhase("waiting", true);
    this._syncActionBtn();

    this._demoTimer = setTimeout(() => {
      if (!this._cycleRunning) return;
      this._applyPhase("finishing", true);
      this._demoTimer = setTimeout(() => {
        if (!this._cycleRunning) return;
        this._cycleRunning = false;
        this._applyPhase("done", true);
        this._syncActionBtn();
        this.dispatchEvent(
          new CustomEvent("dp-cycle-done", {
            detail: { variant: this._variant, duration: this._doneDuration },
            bubbles: true,
          })
        );
      }, 1350);
    }, 3600);
  }

  stopCycle() {
    if (this._demoTimer) {
      clearTimeout(this._demoTimer);
      this._demoTimer = 0;
    }
    if (this._cycleRunning) {
      this._cycleRunning = false;
      this._syncActionBtn();
    }
  }

  replay() {
    this.playCycle();
  }

  /* ---------- 状态更新 ---------- */

  _applyVariant(next, emit) {
    this._variant = next;
    this._copyIdx = 0;
    if (this._layout === "single") {
      this._mountSingleGlyph();
      this._syncVariantTabs();
      this._updateCopyText(true);
    } else {
      this._syncCompareCards();
    }
    this._drawStaticOrCurrent();
    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-variant-change", { detail: { variant: next }, bubbles: true }));
    }
  }

  _applyPhase(next, emit) {
    const prev = this._phase;
    this._phase = next;
    if (next === "waiting") {
      this._finishProg = 0;
      this._phaseStart = performance.now();
      this._copyIdx = 0;
    } else if (next === "finishing") {
      this._finishProg = this.reduced ? 1 : 0.05;
    } else if (next === "done") {
      const sec = clamp((performance.now() - this._phaseStart) / 1000, 0.8, 99.9);
      this._doneDuration = `${sec.toFixed(1)}s`;
      this._finishProg = 1;
    }

    this._syncPhaseDom();
    this._updateCopyText(prev !== next);
    this._scheduleCopyRotation();
    this._drawStaticOrCurrent();
    this._ensureLoop();

    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-phase-change", { detail: { phase: next }, bubbles: true }));
    }
  }

  /* ---------- 渲染 DOM ---------- */

  _render() {
    const bare = this.getAttribute("controls") === "none";
    this.shadowRoot.textContent = "";
    this._singleRig = null;
    this._compareRigs.clear();
    this._dom = {};

    const style = document.createElement("style");
    style.textContent = CSS;

    const shell = document.createElement("div");
    shell.className = bare ? "shell bare" : "shell";
    shell.dataset.phase = this._phase;
    this._dom.shell = shell;

    if (!bare) {
      shell.append(this._buildTopbar());
    }

    if (this._layout === "compare" && !bare) {
      shell.append(this._buildCompareView());
    } else {
      shell.append(this._buildSingleView(bare));
    }

    this.shadowRoot.append(style, shell);
    this._syncPhaseDom();
    this._syncSizeDom();
    this._updateCopyText(false);
  }

  _buildTopbar() {
    const top = document.createElement("div");
    top.className = "topbar";

    const left = document.createElement("div");
    left.className = "bar-group";

    // 版式分段：单态展示 / 四态选型
    const layoutSeg = document.createElement("div");
    layoutSeg.className = "seg";
    layoutSeg.setAttribute("role", "group");
    layoutSeg.setAttribute("aria-label", "展示版式");
    const layoutBtns = [
      { value: "single", label: "单态展示" },
      { value: "compare", label: "四态选型" },
    ];
    for (const item of layoutBtns) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn";
      btn.dataset.action = "layout";
      btn.dataset.value = item.value;
      btn.setAttribute("aria-pressed", String(this._layout === item.value));
      btn.textContent = item.label;
      layoutSeg.append(btn);
    }

    // 尺寸分段：标准 / 紧凑
    const sizeSeg = document.createElement("div");
    sizeSeg.className = "seg";
    sizeSeg.setAttribute("role", "group");
    sizeSeg.setAttribute("aria-label", "尺寸规格");
    const sizeBtns = [
      { value: "standard", label: "标准" },
      { value: "compact", label: "紧凑" },
    ];
    for (const item of sizeBtns) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn";
      btn.dataset.action = "size";
      btn.dataset.value = item.value;
      btn.setAttribute("aria-pressed", String(this._size === item.value));
      btn.textContent = item.label;
      sizeSeg.append(btn);
    }

    left.append(layoutSeg, sizeSeg);

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "action-btn";
    playBtn.dataset.action = "cycle";
    this._dom.actionBtn = playBtn;
    this._syncActionBtn();

    top.append(left, playBtn);
    return top;
  }

  _buildSingleView(bare) {
    const frag = document.createDocumentFragment();

    const stage = document.createElement("div");
    stage.className = "single-stage";
    this._dom.singleStage = stage;

    const unit = document.createElement("div");
    unit.className = "loader-unit";
    unit.setAttribute("role", "status");
    unit.setAttribute("aria-live", "polite");
    this._dom.loaderUnit = unit;

    const glyphWrap = document.createElement("div");
    glyphWrap.className = "glyph-wrap";
    this._dom.glyphWrap = glyphWrap;
    this._mountSingleGlyph();

    const copyBlock = document.createElement("div");
    copyBlock.className = "copy-block";

    const viewport = document.createElement("div");
    viewport.className = "copy-viewport";
    viewport.setAttribute("data-dp-clip-ok", "1");

    const copyText = document.createElement("span");
    copyText.className = "copy-text";
    this._dom.copyText = copyText;
    viewport.append(copyText);

    const copySub = document.createElement("div");
    copySub.className = "copy-sub";
    this._dom.copySub = copySub;

    copyBlock.append(viewport, copySub);

    const compactTimer = document.createElement("span");
    compactTimer.className = "compact-timer";
    compactTimer.textContent = "0.0s";
    this._dom.compactTimer = compactTimer;

    unit.append(glyphWrap, copyBlock, compactTimer);
    stage.append(unit);

    if (!bare) {
      const rhythm = document.createElement("div");
      rhythm.className = "rhythm-bar";

      const track = document.createElement("div");
      track.className = "rhythm-track";
      const fill = document.createElement("div");
      fill.className = "rhythm-fill";
      this._dom.rhythmFill = fill;
      track.append(fill);

      const stepsRow = document.createElement("div");
      stepsRow.className = "rhythm-steps";

      const pills = document.createElement("div");
      pills.className = "phase-pills";
      pills.setAttribute("role", "group");
      pills.setAttribute("aria-label", "等待阶段");
      this._dom.phaseBtns = [];
      for (const pKey of PHASE_ORDER) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "phase-btn";
        b.dataset.action = "phase";
        b.dataset.value = pKey;
        b.textContent = PHASES[pKey].label;
        pills.append(b);
        this._dom.phaseBtns.push(b);
      }

      const meta = document.createElement("div");
      meta.className = "stage-meta";
      const reducedChip = document.createElement("span");
      reducedChip.className = "reduced-chip";
      reducedChip.textContent = "静帧脉冲";
      const timer = document.createElement("span");
      timer.className = "stage-timer";
      timer.textContent = "0.0s";
      this._dom.stageTimer = timer;
      meta.append(reducedChip, timer);

      stepsRow.append(pills, meta);
      rhythm.append(track, stepsRow);
      stage.append(rhythm);
    }

    frag.append(stage);

    if (!bare) {
      const tabs = document.createElement("div");
      tabs.className = "variant-tabs";
      tabs.setAttribute("role", "tablist");
      tabs.setAttribute("aria-label", "选择微叙事动画");
      this._dom.variantTabs = [];

      for (const vKey of VARIANT_ORDER) {
        const cfg = VARIANTS[vKey];
        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = "variant-tab";
        tab.setAttribute("role", "tab");
        tab.dataset.action = "variant";
        tab.dataset.value = vKey;
        tab.setAttribute("aria-selected", String(vKey === this._variant));
        tab.tabIndex = vKey === this._variant ? 0 : -1;

        const title = document.createElement("span");
        title.className = "vt-title";
        title.textContent = cfg.name;
        const tag = document.createElement("span");
        tag.className = "vt-tag";
        tag.textContent = cfg.tag;

        tab.append(title, tag);
        tabs.append(tab);
        this._dom.variantTabs.push(tab);
      }
      frag.append(tabs);
    }

    return frag;
  }

  _buildCompareView() {
    const frag = document.createDocumentFragment();
    const grid = document.createElement("div");
    grid.className = "compare-grid";
    this._dom.compareCards = [];
    this._dom.comparePreviews = [];
    this._dom.compareCopies = new Map();

    for (const vKey of VARIANT_ORDER) {
      const cfg = VARIANTS[vKey];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "cmp-card";
      card.dataset.action = "pick-card";
      card.dataset.value = vKey;
      card.setAttribute("aria-pressed", String(vKey === this._variant));

      const head = document.createElement("div");
      head.className = "cmp-head";
      const title = document.createElement("span");
      title.className = "cmp-title";
      title.textContent = cfg.name;
      const tag = document.createElement("span");
      tag.className = "cmp-tag";
      tag.textContent = cfg.tag;
      head.append(title, tag);

      const preview = document.createElement("div");
      preview.className = "cmp-preview";
      const glyph = document.createElement("div");
      glyph.className = "cmp-glyph";
      const rig = createRig(vKey);
      this._compareRigs.set(vKey, rig);
      glyph.append(rig.svg);

      const copy = document.createElement("span");
      copy.className = "cmp-copy";
      this._dom.compareCopies.set(vKey, copy);

      preview.append(glyph, copy);

      const desc = document.createElement("div");
      desc.className = "cmp-desc";
      desc.textContent = cfg.desc;

      card.append(head, preview, desc);
      grid.append(card);
      this._dom.compareCards.push(card);
      this._dom.comparePreviews.push(preview);
    }

    const footer = document.createElement("div");
    footer.className = "compare-footer";

    const pills = document.createElement("div");
    pills.className = "phase-pills";
    pills.setAttribute("role", "group");
    pills.setAttribute("aria-label", "统一预览阶段");
    this._dom.phaseBtns = [];
    for (const pKey of PHASE_ORDER) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "phase-btn";
      b.dataset.action = "phase";
      b.dataset.value = pKey;
      b.textContent = PHASES[pKey].label;
      pills.append(b);
      this._dom.phaseBtns.push(b);
    }

    const meta = document.createElement("div");
    meta.className = "stage-meta";
    const reducedChip = document.createElement("span");
    reducedChip.className = "reduced-chip";
    reducedChip.textContent = "静帧脉冲";
    const timer = document.createElement("span");
    timer.style.fontSize = "12px";
    timer.style.color = "var(--_muted)";
    timer.style.fontVariantNumeric = "tabular-nums";
    timer.textContent = "0.0s";
    this._dom.stageTimer = timer;
    meta.append(reducedChip, timer);

    footer.append(pills, meta);
    frag.append(grid, footer);
    return frag;
  }

  _mountSingleGlyph() {
    if (!this._dom.glyphWrap) return;
    this._dom.glyphWrap.textContent = "";
    this._singleRig = createRig(this._variant);
    this._dom.glyphWrap.append(this._singleRig.svg);
  }

  /* ---------- DOM 同步 ---------- */

  _syncActionBtn() {
    const btn = this._dom.actionBtn;
    if (!btn) return;
    if (this._cycleRunning) {
      btn.classList.add("is-running");
      btn.textContent = "停止演练";
    } else {
      btn.classList.remove("is-running");
      btn.textContent = this._phase === "done" ? "重新演练" : "演练完整节奏";
    }
  }

  _syncSizeDom() {
    const isCompact = this._size === "compact";
    if (this._dom.singleStage) {
      this._dom.singleStage.classList.toggle("size-compact", isCompact);
    }
    if (this._dom.loaderUnit) {
      this._dom.loaderUnit.classList.toggle("size-compact", isCompact);
    }
    if (this._dom.comparePreviews) {
      this._dom.comparePreviews.forEach((p) => p.classList.toggle("size-compact", isCompact));
    }
    this.shadowRoot.querySelectorAll('button[data-action="size"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.value === this._size));
    });
  }

  _syncPhaseDom() {
    if (this._dom.shell) {
      this._dom.shell.dataset.phase = this._phase;
    }
    if (this._dom.rhythmFill) {
      const pct = PHASES[this._phase].pct;
      this._dom.rhythmFill.style.width = `${pct}%`;
    }
    if (this._dom.phaseBtns) {
      this._dom.phaseBtns.forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.value === this._phase));
      });
    }
    this._syncActionBtn();
    this._updateTimersText();
  }

  _syncVariantTabs() {
    if (!this._dom.variantTabs) return;
    this._dom.variantTabs.forEach((tab) => {
      const active = tab.dataset.value === this._variant;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
  }

  _syncCompareCards() {
    if (!this._dom.compareCards) return;
    this._dom.compareCards.forEach((c) => {
      c.setAttribute("aria-pressed", String(c.dataset.value === this._variant));
    });
  }

  _copyFor(vKey) {
    const cfg = VARIANTS[vKey];
    if (this._phase === "done") return cfg.doneCopy;
    if (this._phase === "finishing") return cfg.finishingCopy;
    if (vKey === this._variant && this._customLabel) return this._customLabel;
    return cfg.waitCopy[this._copyIdx % cfg.waitCopy.length];
  }

  _updateCopyText(animate) {
    const applyNow = () => {
      if (this._dom.copyText) {
        this._dom.copyText.textContent = this._copyFor(this._variant);
        this._dom.copyText.classList.toggle("is-done", this._phase === "done");
        this._dom.copyText.classList.remove("is-swapping");
      }
      if (this._dom.copySub) {
        const cfg = VARIANTS[this._variant];
        this._dom.copySub.textContent =
          this._phase === "done"
            ? `${cfg.name} · 本轮耗时 ${this._doneDuration}`
            : cfg.desc;
      }
      if (this._dom.compareCopies) {
        this._dom.compareCopies.forEach((el, vKey) => {
          el.textContent = this._copyFor(vKey);
          el.classList.toggle("is-done", this._phase === "done");
          el.classList.remove("is-swapping");
        });
      }
    };

    if (!animate || this.reduced) {
      applyNow();
      return;
    }

    if (this._swapTimer) {
      clearTimeout(this._swapTimer);
      this._swapTimer = 0;
    }
    if (this._dom.copyText) this._dom.copyText.classList.add("is-swapping");
    if (this._dom.compareCopies) {
      this._dom.compareCopies.forEach((el) => el.classList.add("is-swapping"));
    }
    this._swapTimer = setTimeout(() => {
      this._swapTimer = 0;
      applyNow();
    }, 150);
  }

  _updateTimersText() {
    const txt =
      this._phase === "done"
        ? this._doneDuration
        : `${Math.max(0, (performance.now() - this._phaseStart) / 1000).toFixed(1)}s`;
    if (this._dom.stageTimer) this._dom.stageTimer.textContent = txt;
    if (this._dom.compactTimer) this._dom.compactTimer.textContent = txt;
  }

  /* ---------- 文案轮换与动画循环 ---------- */

  _clearTimers() {
    if (this._copyTimer) {
      clearTimeout(this._copyTimer);
      this._copyTimer = 0;
    }
    if (this._swapTimer) {
      clearTimeout(this._swapTimer);
      this._swapTimer = 0;
    }
    if (this._demoTimer) {
      clearTimeout(this._demoTimer);
      this._demoTimer = 0;
    }
  }

  _scheduleCopyRotation() {
    if (this._copyTimer) {
      clearTimeout(this._copyTimer);
      this._copyTimer = 0;
    }
    if (!this.isConnected || this._phase !== "waiting" || this._customLabel) return;
    this._copyTimer = setTimeout(() => {
      this._copyTimer = 0;
      if (!this.isConnected || this._phase !== "waiting") return;
      this._copyIdx = (this._copyIdx + 1) % 3;
      this._updateCopyText(true);
      this._scheduleCopyRotation();
    }, 2400);
  }

  _drawStaticOrCurrent() {
    if (this.reduced) {
      const fp = this._phase === "waiting" ? 0 : 1;
      if (this._singleRig) {
        this._singleRig.update(VARIANTS[this._variant].staticTime, fp);
      }
      this._compareRigs.forEach((rig, vKey) => {
        rig.update(VARIANTS[vKey].staticTime, fp);
      });
      return;
    }
    if (this._singleRig) {
      this._singleRig.update(this._simTime, this._finishProg);
    }
    this._compareRigs.forEach((rig) => {
      rig.update(this._simTime, this._finishProg);
    });
  }

  _ensureLoop() {
    if (!this.isConnected || !this._visible || document.hidden || this.reduced || this._phase === "done") {
      this._stopLoop();
      return;
    }
    if (this._raf) return;
    this._lastNow = performance.now();
    const tick = (now) => {
      this._raf = 0;
      if (!this.isConnected || !this._visible || document.hidden || this.reduced || this._phase === "done") {
        return;
      }
      const dt = Math.min(0.06, Math.max(0, (now - this._lastNow) / 1000));
      this._lastNow = now;
      this._simTime += dt;

      if (this._phase === "finishing") {
        this._finishProg = clamp(this._finishProg + dt * 1.15);
      } else {
        this._finishProg = 0;
      }

      if (this._singleRig) {
        this._singleRig.update(this._simTime, this._finishProg);
      }
      this._compareRigs.forEach((rig) => {
        rig.update(this._simTime, this._finishProg);
      });
      this._updateTimersText();

      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this._lastNow = 0;
  }

  /* ---------- 交互处理 ---------- */

  _onClick(e) {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const val = btn.dataset.value;

    if (action === "layout") {
      this.setLayout(val);
    } else if (action === "size") {
      this.setSize(val);
    } else if (action === "variant") {
      this.setVariant(val);
    } else if (action === "pick-card") {
      if (Object.hasOwn(VARIANTS, val)) {
        this._applyVariant(val, true);
      }
    } else if (action === "phase") {
      this.setPhase(val);
    } else if (action === "cycle") {
      if (this._cycleRunning) this.stopCycle();
      else this.playCycle();
    }
  }

  _onKeydown(e) {
    const tab = e.target.closest('button[role="tab"]');
    if (!tab || !this._dom.variantTabs) return;
    const idx = this._dom.variantTabs.indexOf(tab);
    if (idx < 0) return;

    let nextIdx = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (idx + 1) % VARIANT_ORDER.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (idx - 1 + VARIANT_ORDER.length) % VARIANT_ORDER.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = VARIANT_ORDER.length - 1;
    }

    if (nextIdx >= 0) {
      e.preventDefault();
      const targetTab = this._dom.variantTabs[nextIdx];
      this.setVariant(VARIANT_ORDER[nextIdx]);
      targetTab.focus();
    }
  }
}

if (!customElements.get("dp-playful-wait-loader")) {
  customElements.define("dp-playful-wait-loader", DpPlayfulWaitLoader);
}

export { DpPlayfulWaitLoader };
