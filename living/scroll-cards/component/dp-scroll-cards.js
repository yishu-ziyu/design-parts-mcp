// <dp-scroll-cards> — 滚动驱动的五种卡片交互（零依赖原生 Web Component）
// 交互机制整理自 Vibe Design Tips 019（@Kubai087），代码、视觉图形与示例文案全部原创自写。

const MODES = [
  { id: "stack", label: "叠卡" },
  { id: "deck", label: "飞牌堆" },
  { id: "gallery", label: "定格横廊" },
  { id: "coverflow", label: "封面流" },
  { id: "expand", label: "画幅展开" },
];

const PACE_MULT = {
  short: 0.72,
  standard: 1.0,
  long: 1.35,
};

const STACK_CARDS = [
  {
    tone: "stone",
    title: "石材肌理",
    line: "粗凿花岗岩在斜射光里显出颗粒与明暗，转角保持克制。",
    art: "stone",
  },
  {
    tone: "sage",
    title: "苔色釉面",
    line: "低温窑变留住灰绿过渡，触感温润且不抢主内容层次。",
    art: "sage",
  },
  {
    tone: "clay",
    title: "赤陶弧拱",
    line: "烧制陶土自带暖调透气感，让连续大块版面轻盈稳重。",
    art: "clay",
  },
  {
    tone: "ink",
    title: "墨石中庭",
    line: "收暗环境亮度，只留一束天光落到台面与水波纹路上。",
    art: "ink",
  },
];

const DECK_CARDS = [
  {
    title: "跟手即反馈",
    line: "每一像素滚动都直接映射位移，停在中途就稳稳停在中途。",
    art: "deck-0",
  },
  {
    title: "方向可逆转",
    line: "向上回拉沿完全相同的抛物线退回，不跳帧也不重播。",
    art: "deck-1",
  },
  {
    title: "一次看一张",
    line: "后排最多露出三层边角与微暗层级，视线集中不分散。",
    art: "deck-2",
  },
  {
    title: "留白给呼吸",
    line: "末张落定后保留一段缓冲行程，避免一滑即过头。",
    art: "deck-3",
  },
  {
    title: "零滚轮劫持",
    line: "不接管滚轮速度、不做强制吸附，阅读节奏始终归读者。",
    art: "deck-4",
  },
];

const GALLERY_ITEMS = [
  { title: "等距栅格", meta: "排版标本 01", art: "gal-0" },
  { title: "折纸折痕", meta: "结构标本 02", art: "gal-1" },
  { title: "灰阶明度", meta: "色彩标本 03", art: "gal-2" },
  { title: "留白比例", meta: "空间标本 04", art: "gal-3" },
  { title: "字阶节奏", meta: "字体标本 05", art: "gal-4" },
  { title: "几何倒角", meta: "边界标本 06", art: "gal-5" },
  { title: "光学景深", meta: "层次标本 07", art: "gal-6" },
];

const COVERS = [
  { label: "同心圆弧", art: "cov-0" },
  { label: "对角构图", art: "cov-1" },
  { label: "栅格地平", art: "cov-2" },
  { label: "棱镜折射", art: "cov-3" },
  { label: "赤陶波纹", art: "cov-4" },
  { label: "格栅叶脉", art: "cov-5" },
  { label: "经纬球面", art: "cov-6" },
];

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(x) {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
}

// 精确求解 cubic-bezier(x1, y1, x2, y2)
function makeCubicBezier(x1, y1, x2, y2) {
  const sampleX = (t) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
  const sampleY = (t) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
  const slopeX = (t) => 3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1;
  return (x) => {
    const cx = clamp(x, 0, 1);
    if (cx === 0 || cx === 1) return cx;
    let t = cx;
    for (let i = 0; i < 6; i++) {
      const dx = sampleX(t) - cx;
      const d = slopeX(t);
      if (Math.abs(dx) < 1e-5) break;
      if (Math.abs(d) < 1e-5) break;
      t = clamp(t - dx / d, 0, 1);
    }
    return sampleY(t);
  };
}

const EXPAND_EASE = makeCubicBezier(0.45, 0, 0.25, 1);

function renderArtwork(key) {
  switch (key) {
    case "stone":
      return `<svg viewBox="0 0 280 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
        <rect width="280" height="200" fill="#DDD8CE"/>
        <rect x="26" y="28" width="108" height="144" rx="54" fill="#BFB8AA"/>
        <rect x="116" y="48" width="134" height="124" rx="14" fill="#9A9385"/>
        <circle cx="182" cy="110" r="34" fill="#EDEAE3" opacity="0.82"/>
        <path d="M26 172H254" stroke="#686258" stroke-width="1.5" opacity="0.5"/>
      </svg>`;
    case "sage":
      return `<svg viewBox="0 0 280 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
        <rect width="280" height="200" fill="#D4DDD3"/>
        <circle cx="140" cy="108" r="66" fill="#9EB09C"/>
        <path d="M74 108 A66 66 0 0 1 206 108 Z" fill="#6F866D"/>
        <path d="M140 42 V174" stroke="#EDF2EC" stroke-width="2" opacity="0.78"/>
        <circle cx="140" cy="108" r="20" fill="#EDF2EC"/>
      </svg>`;
    case "clay":
      return `<svg viewBox="0 0 280 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
        <rect width="280" height="200" fill="#E6D2C5"/>
        <path d="M40 176 V92 A56 56 0 0 1 152 92 V176 Z" fill="#C48668"/>
        <path d="M128 176 V108 A46 46 0 0 1 220 108 V176 Z" fill="#9F5F43"/>
        <circle cx="96" cy="92" r="22" fill="#F4EAE3" opacity="0.88"/>
        <rect x="28" y="172" width="224" height="4" rx="2" fill="#7D4933" opacity="0.4"/>
      </svg>`;
    case "ink":
      return `<svg viewBox="0 0 280 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
        <rect width="280" height="200" fill="#1F2227"/>
        <polygon points="108,14 172,14 236,186 44,186" fill="#FFFFFF" opacity="0.09"/>
        <ellipse cx="140" cy="144" rx="76" ry="18" fill="none" stroke="#EAECEF" stroke-width="1.4" opacity="0.42"/>
        <ellipse cx="140" cy="144" rx="46" ry="10" fill="none" stroke="#EAECEF" stroke-width="1.2" opacity="0.65"/>
        <circle cx="140" cy="74" r="22" fill="#F2F0EA" opacity="0.9"/>
      </svg>`;
    case "deck-0":
      return `<svg viewBox="0 0 280 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
        <rect width="280" height="156" fill="#E5E1D8"/>
        <circle cx="88" cy="78" r="44" fill="#3B556D"/>
        <circle cx="164" cy="78" r="44" fill="#C57B57" opacity="0.88"/>
        <path d="M40 78 H240" stroke="#1E1E1C" stroke-width="1.2" opacity="0.22"/>
      </svg>`;
    case "deck-1":
      return `<svg viewBox="0 0 280 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
        <rect width="280" height="156" fill="#D8E1DD"/>
        <path d="M36 124 Q140 16 244 124" fill="none" stroke="#365A51" stroke-width="14" stroke-linecap="round"/>
        <path d="M64 124 Q140 48 216 124" fill="none" stroke="#85A49B" stroke-width="8" stroke-linecap="round"/>
        <circle cx="140" cy="54" r="10" fill="#1F3630"/>
      </svg>`;
    case "deck-2":
      return `<svg viewBox="0 0 280 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
        <rect width="280" height="156" fill="#E8DDD3"/>
        <rect x="64" y="42" width="152" height="90" rx="10" fill="#C8B19D"/>
        <rect x="78" y="30" width="124" height="84" rx="10" fill="#A5866C"/>
        <rect x="92" y="18" width="96" height="78" rx="10" fill="#5D4838"/>
      </svg>`;
    case "deck-3":
      return `<svg viewBox="0 0 280 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
        <rect width="280" height="156" fill="#D9DDE8"/>
        <rect x="34" y="34" width="212" height="88" rx="44" fill="#586A94"/>
        <circle cx="188" cy="78" r="28" fill="#EEF1F8"/>
        <circle cx="96" cy="78" r="12" fill="#EEF1F8" opacity="0.5"/>
      </svg>`;
    case "deck-4":
      return `<svg viewBox="0 0 280 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
        <rect width="280" height="156" fill="#24272D"/>
        <rect x="44" y="38" width="192" height="80" rx="14" fill="none" stroke="#E8E7E3" stroke-width="1.5" opacity="0.35"/>
        <line x1="76" y1="78" x2="204" y2="78" stroke="#E8E7E3" stroke-width="2" stroke-linecap="round"/>
        <circle cx="140" cy="78" r="16" fill="#D68C58"/>
      </svg>`;
    case "gal-0":
      return `<svg viewBox="0 0 220 150" aria-hidden="true" class="art-svg">
        <rect width="220" height="150" fill="#EAE6DE"/>
        <g stroke="#8A8275" stroke-width="1" opacity="0.55">
          <line x1="44" y1="16" x2="44" y2="134"/><line x1="88" y1="16" x2="88" y2="134"/>
          <line x1="132" y1="16" x2="132" y2="134"/><line x1="176" y1="16" x2="176" y2="134"/>
          <line x1="20" y1="45" x2="200" y2="45"/><line x1="20" y1="75" x2="200" y2="75"/><line x1="20" y1="105" x2="200" y2="105"/>
        </g>
        <rect x="44" y="45" width="88" height="60" fill="#324B5C" opacity="0.86"/>
      </svg>`;
    case "gal-1":
      return `<svg viewBox="0 0 220 150" aria-hidden="true" class="art-svg">
        <rect width="220" height="150" fill="#DFE4DC"/>
        <polygon points="34,124 110,24 110,124" fill="#6D8669"/>
        <polygon points="110,24 186,124 110,124" fill="#465D45"/>
        <polygon points="110,74 186,124 110,124" fill="#2F402F" opacity="0.45"/>
      </svg>`;
    case "gal-2":
      return `<svg viewBox="0 0 220 150" aria-hidden="true" class="art-svg">
        <rect width="220" height="150" fill="#E4E4E2"/>
        <rect x="26" y="24" width="32" height="102" rx="4" fill="#CFCFCC"/>
        <rect x="66" y="24" width="32" height="102" rx="4" fill="#A0A09B"/>
        <rect x="106" y="24" width="32" height="102" rx="4" fill="#6A6A66"/>
        <rect x="146" y="24" width="48" height="102" rx="4" fill="#262624"/>
      </svg>`;
    case "gal-3":
      return `<svg viewBox="0 0 220 150" aria-hidden="true" class="art-svg">
        <rect width="220" height="150" fill="#EDE1D7"/>
        <rect x="34" y="26" width="152" height="98" rx="8" fill="#FAF7F4"/>
        <circle cx="136" cy="75" r="24" fill="#BF6A46"/>
        <rect x="52" y="65" width="42" height="6" rx="3" fill="#4B3E36"/>
        <rect x="52" y="79" width="28" height="6" rx="3" fill="#9B8B80"/>
      </svg>`;
    case "gal-4":
      return `<svg viewBox="0 0 220 150" aria-hidden="true" class="art-svg">
        <rect width="220" height="150" fill="#D9E0E9"/>
        <rect x="32" y="34" width="156" height="18" rx="9" fill="#2E3F5B"/>
        <rect x="32" y="66" width="118" height="14" rx="7" fill="#5B7093"/>
        <rect x="32" y="94" width="84" height="10" rx="5" fill="#8C9EBA"/>
        <rect x="32" y="114" width="56" height="6" rx="3" fill="#AEBCD2"/>
      </svg>`;
    case "gal-5":
      return `<svg viewBox="0 0 220 150" aria-hidden="true" class="art-svg">
        <rect width="220" height="150" fill="#E9DFD3"/>
        <rect x="28" y="28" width="74" height="94" rx="4" fill="#B57B52"/>
        <rect x="114" y="28" width="78" height="94" rx="39" fill="#6F4C36"/>
      </svg>`;
    case "gal-6":
      return `<svg viewBox="0 0 220 150" aria-hidden="true" class="art-svg">
        <rect width="220" height="150" fill="#20252C"/>
        <circle cx="110" cy="75" r="52" fill="#3B495C"/>
        <circle cx="110" cy="75" r="34" fill="#6A7E97"/>
        <circle cx="110" cy="75" r="16" fill="#E6ECF2"/>
      </svg>`;
    case "cov-0":
      return `<svg viewBox="0 0 220 220" aria-hidden="true" class="art-svg">
        <rect width="220" height="220" fill="#1E2833"/>
        <circle cx="110" cy="110" r="82" fill="none" stroke="#E8C69D" stroke-width="14"/>
        <circle cx="110" cy="110" r="50" fill="none" stroke="#9BB6C9" stroke-width="12"/>
        <circle cx="110" cy="110" r="22" fill="#E07A53"/>
      </svg>`;
    case "cov-1":
      return `<svg viewBox="0 0 220 220" aria-hidden="true" class="art-svg">
        <rect width="220" height="220" fill="#E9E2D5"/>
        <polygon points="0,220 220,0 220,220" fill="#2D4A43"/>
        <circle cx="78" cy="78" r="38" fill="#C96B48"/>
        <rect x="122" y="122" width="54" height="54" fill="#F2ECE1"/>
      </svg>`;
    case "cov-2":
      return `<svg viewBox="0 0 220 220" aria-hidden="true" class="art-svg">
        <rect width="220" height="220" fill="#33435A"/>
        <rect x="0" y="116" width="220" height="104" fill="#1C2533"/>
        <circle cx="110" cy="116" r="54" fill="#E4B57B"/>
        <rect x="0" y="116" width="220" height="104" fill="#1C2533" opacity="0.58"/>
        <line x1="20" y1="142" x2="200" y2="142" stroke="#DCE5F0" stroke-width="2" opacity="0.45"/>
        <line x1="42" y1="168" x2="178" y2="168" stroke="#DCE5F0" stroke-width="2" opacity="0.32"/>
      </svg>`;
    case "cov-3":
      return `<svg viewBox="0 0 220 220" aria-hidden="true" class="art-svg">
        <rect width="220" height="220" fill="#232226"/>
        <polygon points="110,32 184,174 36,174" fill="#E9E6DF"/>
        <polygon points="110,32 184,174 110,148" fill="#A9A49A"/>
        <polygon points="110,32 36,174 110,148" fill="#6F6B64"/>
      </svg>`;
    case "cov-4":
      return `<svg viewBox="0 0 220 220" aria-hidden="true" class="art-svg">
        <rect width="220" height="220" fill="#D59A7C"/>
        <path d="M0 78 Q55 44 110 78 T220 78 V220 H0 Z" fill="#B16949"/>
        <path d="M0 130 Q55 96 110 130 T220 130 V220 H0 Z" fill="#7D422A"/>
        <circle cx="158" cy="48" r="18" fill="#F5E9DF"/>
      </svg>`;
    case "cov-5":
      return `<svg viewBox="0 0 220 220" aria-hidden="true" class="art-svg">
        <rect width="220" height="220" fill="#D7E0D5"/>
        <path d="M110 26 C162 56 176 128 110 194 C44 128 58 56 110 26 Z" fill="#4E6F56"/>
        <line x1="110" y1="30" x2="110" y2="190" stroke="#D7E0D5" stroke-width="4"/>
        <line x1="110" y1="84" x2="148" y2="66" stroke="#D7E0D5" stroke-width="3"/>
        <line x1="110" y1="122" x2="72" y2="104" stroke="#D7E0D5" stroke-width="3"/>
        <line x1="110" y1="146" x2="146" y2="128" stroke="#D7E0D5" stroke-width="3"/>
      </svg>`;
    case "cov-6":
    default:
      return `<svg viewBox="0 0 220 220" aria-hidden="true" class="art-svg">
        <rect width="220" height="220" fill="#2A333E"/>
        <circle cx="110" cy="110" r="70" fill="#4B627A"/>
        <ellipse cx="110" cy="110" rx="34" ry="70" fill="none" stroke="#E4EBF2" stroke-width="2" opacity="0.72"/>
        <ellipse cx="110" cy="110" rx="70" ry="26" fill="none" stroke="#E4EBF2" stroke-width="2" opacity="0.72"/>
        <line x1="40" y1="110" x2="180" y2="110" stroke="#E4EBF2" stroke-width="2" opacity="0.5"/>
      </svg>`;
  }
}

const STYLE = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_surface-subtle: var(--dp-surface-subtle, #f3f2ee);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --_radius: var(--dp-radius, 16px);
  --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_vp-h: 416px;
  --_card-bg: var(--_surface);
  --_stone-bg: #ebe7df;
  --_sage-bg: #e1e8df;
  --_clay-bg: #efe2d9;
  --_ink-bg: #1e2126;
  --_ink-fg: #f4f3ef;
  --_ink-sub: rgba(244, 243, 239, 0.72);
  display: block;
  width: 100%;
  max-width: 780px;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1a1b1f);
  --_surface-subtle: var(--dp-surface-subtle, #121316);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9a9a94);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_stone-bg: #2a2926;
  --_sage-bg: #222923;
  --_clay-bg: #2d241f;
  --_ink-bg: #14171d;
  --_ink-fg: #f4f3ef;
  --_ink-sub: rgba(244, 243, 239, 0.74);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  min-width: 0;
  background: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--_line);
  background: var(--_surface);
  flex-wrap: wrap;
}

:host([controls="none"]) .topbar,
:host([controls="none"]) .bottombar {
  display: none;
}

.tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  min-width: 0;
}

.tab {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--_muted);
  font: 500 12px/1.2 var(--_font);
  padding: 6px 10px;
  border-radius: calc(var(--_radius) * 0.55);
  cursor: pointer;
  transition: background-color 160ms ease-out, color 160ms ease-out, border-color 160ms ease-out;
  white-space: nowrap;
}

.tab[aria-selected="true"] {
  background: var(--_accent);
  color: #ffffff;
}

.tab:focus-visible,
.ctrl-btn:focus-visible,
.cf-dot:focus-visible,
.scrubber:focus-visible,
.viewport:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.meta-pill {
  font-size: 11px;
  line-height: 1.2;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  padding: 4px 8px;
  border-radius: 999px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  white-space: nowrap;
}

/* 可滚舞台视口 */
.viewport {
  position: relative;
  width: 100%;
  height: var(--_vp-h);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  background: var(--_surface-subtle);
  scrollbar-width: thin;
  scrollbar-color: var(--_line) transparent;
}

.scroll-hint {
  position: sticky;
  top: 10px;
  float: right;
  margin: 0 12px -28px 0;
  z-index: 40;
  pointer-events: none;
  font-size: 11px;
  line-height: 1.2;
  color: var(--_muted);
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: 999px;
  padding: 4px 9px;
  transition: opacity 220ms ease-out;
}

.scroll-hint.is-hidden {
  opacity: 0;
}

.runway {
  position: relative;
  width: 100%;
  min-width: 0;
}

.sticky-frame {
  position: sticky;
  top: 0;
  width: 100%;
  height: var(--_vp-h);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.sec-title {
  margin: 0;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--_ink);
  font-size: clamp(19px, 3vw, 25px);
  line-height: 1.2;
  text-align: center;
}

.art-svg {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* ---------- 模式 1：叠卡（stack） ---------- */
.stack-wrap {
  width: 100%;
  padding: 0 18px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stack-opening {
  width: 100%;
  max-width: 660px;
  padding: 26px 4px 18px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  will-change: transform, opacity;
}

.stack-opening .sec-title {
  text-align: left;
}

.stack-opening-sub {
  margin: 0;
  font-size: 13px;
  color: var(--_muted);
}

.stack-card {
  position: sticky;
  width: 100%;
  max-width: 660px;
  border-radius: calc(var(--_radius) + 4px);
  border: 1px solid var(--_line);
  overflow: hidden;
  transform-origin: center top;
  will-change: transform;
  margin-bottom: 28px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
  gap: 16px;
  padding: 20px;
  min-height: 272px;
  align-items: stretch;
}

.stack-card[data-tone="stone"] { background: var(--_stone-bg); color: var(--_ink); }
.stack-card[data-tone="sage"] { background: var(--_sage-bg); color: var(--_ink); }
.stack-card[data-tone="clay"] { background: var(--_clay-bg); color: var(--_ink); }
.stack-card[data-tone="ink"] { background: var(--_ink-bg); color: var(--_ink-fg); }

.stack-copy {
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  padding-top: 12px;
  min-width: 0;
  position: relative;
  z-index: 1;
}

.stack-name {
  margin: 0;
  font-size: clamp(18px, 3vw, 24px);
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.25;
}

.stack-line {
  margin: 12px 0 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--_muted);
}

.stack-card[data-tone="ink"] .stack-line {
  color: var(--_ink-sub);
}

.stack-media {
  border-radius: calc(var(--_radius) * 0.72);
  overflow: hidden;
  min-height: 168px;
  position: relative;
  z-index: 1;
}

.card-shade {
  position: absolute;
  inset: 0;
  background: #000000;
  opacity: 0;
  pointer-events: none;
  z-index: 3;
}

.stack-hold {
  width: 100%;
  flex-shrink: 0;
}

/* ---------- 模式 2：飞牌堆（deck） ---------- */
.deck-stage {
  gap: 12px;
  padding: 14px 16px 12px;
}

.deck-pile {
  position: relative;
  width: min(296px, calc(100% - 24px));
  height: 244px;
  margin-bottom: 24px;
  flex-shrink: 0;
}

.deck-card {
  position: absolute;
  inset: 0;
  background: var(--_card-bg);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) + 2px);
  padding: 8px;
  display: flex;
  flex-direction: column;
  transform-origin: center bottom;
  will-change: transform, opacity;
  overflow: hidden;
}

.deck-media {
  width: 100%;
  height: 126px;
  border-radius: calc(var(--_radius) * 0.6);
  overflow: hidden;
  flex-shrink: 0;
}

.deck-body {
  padding: 12px 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.deck-name {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: var(--_ink);
}

.deck-line {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.48;
  color: var(--_muted);
}

.quiet-dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.quiet-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--_muted);
  opacity: 0.28;
  transform: scale(0.85);
}

/* ---------- 模式 3：定格横廊（gallery） ---------- */
.gallery-stage {
  align-items: flex-start;
  justify-content: center;
  padding: 20px 20px 18px;
  gap: 20px;
}

.gallery-stage .sec-title {
  text-align: left;
}

.gallery-window {
  width: 100%;
  overflow: hidden;
}

.gallery-track {
  display: flex;
  flex-direction: row;
  gap: 16px;
  will-change: transform;
  padding: 2px 0;
}

.gallery-card {
  flex: 0 0 210px;
  background: var(--_card-bg);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.gallery-media {
  width: 100%;
  height: 142px;
  border-radius: calc(var(--_radius) * 0.6);
  overflow: hidden;
}

.gallery-info {
  padding: 0 6px 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.gallery-name {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--_ink);
  line-height: 1.3;
}

.gallery-meta {
  margin: 0;
  font-size: 12px;
  color: var(--_muted);
  line-height: 1.3;
}

.gallery-rail {
  width: 100%;
  height: 2px;
  background: var(--_line);
  border-radius: 999px;
  overflow: hidden;
}

.gallery-fill {
  height: 100%;
  width: 100%;
  background: var(--_accent);
  transform-origin: left center;
  transform: scaleX(0);
}

/* ---------- 模式 4：封面流（coverflow） ---------- */
.cf-stage {
  gap: 18px;
  padding: 18px 12px;
}

.cf-track {
  position: relative;
  width: 100%;
  height: 236px;
  perspective: 1400px;
  transform-style: preserve-3d;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.cf-item {
  position: absolute;
  width: 204px;
  height: 204px;
  border-radius: calc(var(--_radius) * 0.85);
  overflow: hidden;
  border: 1px solid var(--_line);
  background: var(--_card-bg);
  cursor: pointer;
  padding: 0;
  will-change: transform, opacity;
  transform-style: preserve-3d;
}

.cf-dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.cf-dot {
  appearance: none;
  border: 0;
  padding: 0;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--_muted);
  opacity: 0.25;
  cursor: pointer;
}

/* ---------- 模式 5：画幅展开（expand） ---------- */
.expand-stage {
  position: sticky;
  top: 0;
  width: 100%;
  height: var(--_vp-h);
  overflow: hidden;
}

.expand-open-title {
  position: absolute;
  left: 20px;
  right: 20px;
  top: 26px;
  z-index: 8;
  text-align: center;
  pointer-events: none;
  will-change: transform, opacity;
}

.expand-frame {
  position: absolute;
  inset: 0;
  overflow: hidden;
  z-index: 2;
  will-change: clip-path;
}

.expand-bg-layer,
.expand-hills-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  will-change: transform;
  transform-origin: center center;
}

.expand-bg-layer { z-index: 1; }
.expand-depth-title {
  position: absolute;
  left: 0;
  right: 0;
  top: 38%;
  z-index: 2;
  text-align: center;
  margin: 0;
  font-size: clamp(46px, 9vw, 86px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #f7f1e6;
  pointer-events: none;
  will-change: transform;
}

.expand-hills-layer { z-index: 3; pointer-events: none; }

.expand-front-line {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 42px;
  z-index: 4;
  margin: 0;
  text-align: center;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.02em;
  color: #f5f2eb;
  pointer-events: none;
  will-change: transform, opacity;
}

.expand-darken {
  position: absolute;
  inset: 0;
  z-index: 5;
  background: #000000;
  opacity: 0;
  pointer-events: none;
}

.expand-sheet {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 64%;
  z-index: 6;
  background: var(--_surface);
  border-top: 1px solid var(--_line);
  padding: 26px 24px 20px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  will-change: transform, border-radius;
}

.expand-sheet-eyebrow {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--_accent);
  font-weight: 600;
}

.expand-sheet-title {
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  color: var(--_ink);
}

.expand-sheet-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--_muted);
  max-width: 500px;
}

/* ---------- 底部进度条与控制栏 ---------- */
.bottombar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-top: 1px solid var(--_line);
  background: var(--_surface);
}

.ctrl-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 1px solid var(--_line);
  background: var(--_surface-subtle);
  color: var(--_ink);
  font: 500 12px/1 var(--_font);
  padding: 7px 11px;
  border-radius: calc(var(--_radius) * 0.55);
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 120ms ease-out;
}

.ctrl-btn:active {
  transform: scale(0.97);
}

.ctrl-btn svg {
  width: 12px;
  height: 12px;
  fill: currentColor;
}

.scrubber {
  flex: 1 1 auto;
  min-width: 60px;
  accent-color: var(--_accent);
  height: 4px;
  cursor: pointer;
  margin: 0;
}

.readout {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  min-width: 38px;
  text-align: right;
  flex-shrink: 0;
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

/* ---------- 悬停态严格隔离在精细指针设备 ---------- */
@media (hover: hover) and (pointer: fine) {
  .tab:not([aria-selected="true"]):hover {
    color: var(--_ink);
    background: var(--_surface-subtle);
  }
  .ctrl-btn:hover {
    border-color: var(--_accent);
  }
  .cf-dot:hover {
    opacity: 0.72;
  }
}

/* ---------- 窄屏适配（含 366×800 移动视口） ---------- */
@media (max-width: 540px) {
  :host {
    --_vp-h: 376px;
  }
  .topbar {
    padding: 8px 10px;
  }
  .tab {
    padding: 5px 8px;
    font-size: 11.5px;
  }
  .meta-pill {
    display: none;
  }
  .stack-wrap {
    padding: 0 12px 16px;
  }
  .stack-card {
    grid-template-columns: minmax(0, 1fr);
    min-height: 256px;
    padding: 16px;
    gap: 12px;
  }
  .stack-copy {
    padding-top: 2px;
  }
  .stack-media {
    min-height: 126px;
    height: 126px;
  }
  .gallery-stage {
    padding: 16px 14px;
    gap: 14px;
  }
  .gallery-card {
    flex: 0 0 182px;
  }
  .gallery-media {
    height: 120px;
  }
  .bottombar {
    padding: 8px 10px;
    gap: 8px;
  }
  .ctrl-btn {
    padding: 6px 9px;
  }
}

/* ---------- 减弱动效：全部退化为无吸顶、无 3D/飞出的可读静态流 ---------- */
:host([reduced-motion]) .scroll-hint,
:host([reduced-motion]) .quiet-dots,
:host([reduced-motion]) .gallery-rail,
:host([reduced-motion]) .cf-dots {
  display: none;
}

:host([reduced-motion]) .runway {
  height: auto !important;
}

:host([reduced-motion]) .sticky-frame,
:host([reduced-motion]) .expand-stage {
  position: static;
  height: auto;
  overflow: visible;
}

:host([reduced-motion]) .stack-card {
  position: static;
  margin-bottom: 14px;
  transform: none !important;
}

:host([reduced-motion]) .stack-hold {
  display: none;
}

:host([reduced-motion]) .deck-stage {
  padding: 16px;
}

:host([reduced-motion]) .deck-pile {
  width: 100%;
  max-width: 520px;
  height: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

:host([reduced-motion]) .deck-card {
  position: static;
  transform: none !important;
  opacity: 1 !important;
}

:host([reduced-motion]) .gallery-window {
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding-bottom: 6px;
}

:host([reduced-motion]) .gallery-track {
  transform: none !important;
}

:host([reduced-motion]) .gallery-card {
  scroll-snap-align: start;
}

:host([reduced-motion]) .cf-track {
  height: auto;
  perspective: none;
  justify-content: flex-start;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  gap: 12px;
  padding: 4px 8px 8px;
}

:host([reduced-motion]) .cf-item {
  position: static;
  flex: 0 0 156px;
  width: 156px;
  height: 156px;
  transform: none !important;
  opacity: 1 !important;
  scroll-snap-align: center;
}

:host([reduced-motion]) .card-shade,
:host([reduced-motion]) .expand-darken {
  opacity: 0 !important;
}

:host([reduced-motion]) .expand-open-title {
  position: static;
  padding: 16px 16px 10px;
  opacity: 1 !important;
  transform: none !important;
}

:host([reduced-motion]) .expand-frame {
  position: relative;
  height: 228px;
  clip-path: none !important;
}

:host([reduced-motion]) .expand-bg-layer,
:host([reduced-motion]) .expand-hills-layer,
:host([reduced-motion]) .expand-depth-title,
:host([reduced-motion]) .expand-front-line {
  transform: none !important;
  opacity: 1 !important;
}

:host([reduced-motion]) .expand-sheet {
  position: static;
  height: auto;
  transform: none !important;
  border-radius: 0 !important;
}

@media (prefers-reduced-motion: reduce) {
  .tab, .ctrl-btn, .scroll-hint {
    transition: none;
  }
}
`;

export class DpScrollCards extends HTMLElement {
  static get observedAttributes() {
    return ["mode", "pace", "theme", "reduced-motion", "controls", "progress"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._mode = "stack";
    this._pace = "standard";
    this._progress = 0;
    this._playing = false;
    this._rafScroll = 0;
    this._rafPlay = 0;
    this._rafInit = 0;
    this._lastFrameTime = 0;
    this._lastMeasuredWidth = 0;
    this._lastMeasuredHeight = 0;
    this._galleryOverflow = 0;
    this._stackStuckOffsets = [];
    this._stackStep = 280;
    this._mediaReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;

    this._onScroll = this._onScroll.bind(this);
    this._onUserInterrupt = this._onUserInterrupt.bind(this);
    this._onMediaReduceChange = this._onMediaReduceChange.bind(this);
  }

  connectedCallback() {
    if (this._rafInit) {
      cancelAnimationFrame(this._rafInit);
      this._rafInit = 0;
    }
    if (this._rafScroll) {
      cancelAnimationFrame(this._rafScroll);
      this._rafScroll = 0;
    }
    this._ro?.disconnect();
    this._lastMeasuredWidth = 0;
    this._lastMeasuredHeight = 0;

    this._syncAttrs();
    this._buildShell();
    this._renderMode();

    this._ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const dw = Math.abs(rect.width - this._lastMeasuredWidth);
      const dh = Math.abs(rect.height - this._lastMeasuredHeight);
      // 019 规范第 8 节：宽度变化必重测，仅高度轻微波动（< 120px）不打断滚动
      if (dw > 1 || dh >= 120 || this._lastMeasuredWidth === 0) {
        this._lastMeasuredWidth = rect.width;
        this._lastMeasuredHeight = rect.height;
        this._measureLayout();
        this._applyProgress();
      }
    });
    this._ro.observe(this._viewport);

    this._mediaReduce?.addEventListener?.("change", this._onMediaReduceChange);
    this._rafInit = requestAnimationFrame(() => {
      this._rafInit = 0;
      if (!this.isConnected) return;
      this._measureLayout();
      if (this.hasAttribute("progress")) {
        const p = parseFloat(this.getAttribute("progress"));
        if (Number.isFinite(p)) this.progress = p;
      } else {
        this._applyProgress();
      }
    });
  }

  disconnectedCallback() {
    this.pause();
    if (this._rafScroll) {
      cancelAnimationFrame(this._rafScroll);
      this._rafScroll = 0;
    }
    if (this._rafInit) {
      cancelAnimationFrame(this._rafInit);
      this._rafInit = 0;
    }
    this._ro?.disconnect();
    this._ro = null;
    this._viewport?.removeEventListener("scroll", this._onScroll);
    this._viewport?.removeEventListener("wheel", this._onUserInterrupt);
    this._viewport?.removeEventListener("touchstart", this._onUserInterrupt);
    this._viewport?.removeEventListener("pointerdown", this._onUserInterrupt);
    this._mediaReduce?.removeEventListener?.("change", this._onMediaReduceChange);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "mode") {
      const next = MODES.some((m) => m.id === newVal) ? newVal : "stack";
      if (next !== this._mode) {
        this._mode = next;
        if (this._viewport) {
          this.pause();
          this._renderMode();
        }
      }
    } else if (name === "pace") {
      this._pace = PACE_MULT[newVal] ? newVal : "standard";
      if (this._viewport) {
        this._measureLayout();
        this._applyProgress();
      }
    } else if (name === "reduced-motion") {
      if (this._viewport) {
        if (this._isReduced()) this.pause();
        this._measureLayout();
        this._applyProgress();
      }
    } else if (name === "progress") {
      const p = parseFloat(newVal);
      if (Number.isFinite(p) && this._viewport) {
        this.progress = p;
      }
    }
  }

  get mode() {
    return this._mode;
  }

  set mode(val) {
    if (MODES.some((m) => m.id === val)) {
      this.setAttribute("mode", val);
    }
  }

  get pace() {
    return this._pace;
  }

  set pace(val) {
    if (PACE_MULT[val]) {
      this.setAttribute("pace", val);
    }
  }

  get progress() {
    return this._progress;
  }

  set progress(val) {
    const p = clamp(Number(val) || 0, 0, 1);
    this._progress = p;
    if (!this._viewport) return;
    const maxScroll = Math.max(0, this._viewport.scrollHeight - this._viewport.clientHeight);
    this._viewport.scrollTop = p * maxScroll;
    this._applyProgress();
  }

  _isReduced() {
    return this.hasAttribute("reduced-motion") || Boolean(this._mediaReduce?.matches);
  }

  _onMediaReduceChange() {
    if (this._isReduced()) this.pause();
    this._measureLayout();
    this._applyProgress();
  }

  _syncAttrs() {
    const m = this.getAttribute("mode");
    this._mode = MODES.some((item) => item.id === m) ? m : "stack";
    const p = this.getAttribute("pace");
    this._pace = PACE_MULT[p] ? p : "standard";
  }

  _buildShell() {
    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <div class="shell" part="shell">
        <div class="topbar">
          <div class="tabs" role="tablist" aria-label="滚动卡片交互模式">
            ${MODES.map(
              (m, i) => `
              <button
                type="button"
                class="tab"
                role="tab"
                id="tab-${m.id}"
                data-mode="${m.id}"
                aria-selected="${m.id === this._mode ? "true" : "false"}"
                tabindex="${m.id === this._mode ? "0" : "-1"}"
                data-index="${i}"
              >${m.label}</button>`
            ).join("")}
          </div>
          <span class="meta-pill" aria-hidden="true">p = 0.00</span>
        </div>

        <div class="viewport" tabindex="0" role="region" aria-label="滚动演示舞台" data-dp-clip-ok="1">
          <div class="scroll-hint" aria-hidden="true">↕ 上下滚动舞台</div>
          <div class="runway" data-dp-clip-ok="1"></div>
        </div>

        <div class="bottombar">
          <button type="button" class="ctrl-btn" data-action="play" aria-label="自动滚动演示">
            <svg viewBox="0 0 12 12" aria-hidden="true"><polygon points="2.5,1.5 10.5,6 2.5,10.5"/></svg>
            <span>自动滚</span>
          </button>
          <button type="button" class="ctrl-btn" data-action="reset" aria-label="回到顶部">复原</button>
          <input class="scrubber" type="range" min="0" max="1000" value="0" aria-label="滚动进度">
          <span class="readout" aria-hidden="true">0%</span>
        </div>
        <div class="sr-only" aria-live="polite"></div>
      </div>
    `;

    this._tabs = [...this.shadowRoot.querySelectorAll(".tab")];
    this._metaPill = this.shadowRoot.querySelector(".meta-pill");
    this._viewport = this.shadowRoot.querySelector(".viewport");
    this._scrollHint = this.shadowRoot.querySelector(".scroll-hint");
    this._runway = this.shadowRoot.querySelector(".runway");
    this._playBtn = this.shadowRoot.querySelector('[data-action="play"]');
    this._resetBtn = this.shadowRoot.querySelector('[data-action="reset"]');
    this._scrubber = this.shadowRoot.querySelector(".scrubber");
    this._readout = this.shadowRoot.querySelector(".readout");
    this._live = this.shadowRoot.querySelector(".sr-only");

    this._tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.mode;
        if (mode && mode !== this._mode) {
          this.setAttribute("mode", mode);
          this._announce(`已切换为${btn.textContent}模式`);
          this.dispatchEvent(new CustomEvent("dp-mode-change", { detail: { mode }, bubbles: true, composed: true }));
        }
      });
      btn.addEventListener("keydown", (e) => {
        const idx = Number(btn.dataset.index);
        let next = -1;
        if (e.key === "ArrowRight") next = (idx + 1) % this._tabs.length;
        else if (e.key === "ArrowLeft") next = (idx - 1 + this._tabs.length) % this._tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = this._tabs.length - 1;
        if (next >= 0) {
          e.preventDefault();
          this._tabs[next].focus();
          this._tabs[next].click();
        }
      });
    });

    this._playBtn.addEventListener("click", () => {
      if (this._playing) this.pause();
      else this.play();
    });

    this._resetBtn.addEventListener("click", () => {
      this.pause();
      this.progress = 0;
    });

    this._scrubber.addEventListener("input", () => {
      this.pause();
      const val = Number(this._scrubber.value) / 1000;
      this.progress = val;
    });

    this._viewport.addEventListener("scroll", this._onScroll, { passive: true });
    this._viewport.addEventListener("wheel", this._onUserInterrupt, { passive: true });
    this._viewport.addEventListener("touchstart", this._onUserInterrupt, { passive: true });
    this._viewport.addEventListener("pointerdown", this._onUserInterrupt, { passive: true });
  }

  _announce(text) {
    if (this._live) this._live.textContent = text;
  }

  _updateTabs() {
    this._tabs.forEach((btn) => {
      const selected = btn.dataset.mode === this._mode;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.setAttribute("tabindex", selected ? "0" : "-1");
    });
  }

  _renderMode() {
    this._updateTabs();
    this._viewport.scrollTop = 0;
    this._progress = 0;
    this._scrollHint.classList.remove("is-hidden");

    if (this._mode === "stack") {
      this._runway.innerHTML = `
        <div class="stack-wrap">
          <div class="stack-opening">
            <h2 class="sec-title">四层材质叠卡</h2>
            <p class="stack-opening-sub">新卡自下而上覆写前卡，保留 14px 顶边并逐层微缩压暗</p>
          </div>
          ${STACK_CARDS.map(
            (card, i) => `
            <article class="stack-card" data-tone="${card.tone}" data-idx="${i}" data-dp-clip-ok="1">
              <div class="stack-copy">
                <h3 class="stack-name">${card.title}</h3>
                <p class="stack-line">${card.line}</p>
              </div>
              <div class="stack-media" data-dp-clip-ok="1">${renderArtwork(card.art)}</div>
              <div class="card-shade" aria-hidden="true"></div>
            </article>`
          ).join("")}
          <div class="stack-hold" aria-hidden="true"></div>
        </div>
      `;
    } else if (this._mode === "deck") {
      this._runway.innerHTML = `
        <div class="sticky-frame deck-stage" data-dp-clip-ok="1">
          <h2 class="sec-title">逐张抛出的卡片堆</h2>
          <div class="deck-pile">
            ${DECK_CARDS.map(
              (card, i) => `
              <article class="deck-card" data-idx="${i}" style="z-index:${DECK_CARDS.length - i}" data-dp-clip-ok="1">
                <div class="deck-media" data-dp-clip-ok="1">${renderArtwork(card.art)}</div>
                <div class="deck-body">
                  <h3 class="deck-name">${card.title}</h3>
                  <p class="deck-line">${card.line}</p>
                </div>
                <div class="card-shade" aria-hidden="true"></div>
              </article>`
            ).join("")}
          </div>
          <div class="quiet-dots" aria-hidden="true">
            ${DECK_CARDS.map((_, i) => `<span class="quiet-dot" data-dot="${i}"></span>`).join("")}
          </div>
        </div>
      `;
    } else if (this._mode === "gallery") {
      this._runway.innerHTML = `
        <div class="sticky-frame gallery-stage" data-dp-clip-ok="1">
          <h2 class="sec-title">定格横向标本廊</h2>
          <div class="gallery-window" data-dp-clip-ok="1">
            <div class="gallery-track">
              ${GALLERY_ITEMS.map(
                (item) => `
                <article class="gallery-card">
                  <div class="gallery-media" data-dp-clip-ok="1">${renderArtwork(item.art)}</div>
                  <div class="gallery-info">
                    <h3 class="gallery-name">${item.title}</h3>
                    <p class="gallery-meta">${item.meta}</p>
                  </div>
                </article>`
              ).join("")}
            </div>
          </div>
          <div class="gallery-rail" aria-hidden="true">
            <div class="gallery-fill"></div>
          </div>
        </div>
      `;
    } else if (this._mode === "coverflow") {
      this._runway.innerHTML = `
        <div class="sticky-frame cf-stage" data-dp-clip-ok="1">
          <h2 class="sec-title">透视封面流</h2>
          <div class="cf-track" data-dp-clip-ok="1">
            ${COVERS.map(
              (c, i) => `
              <button type="button" class="cf-item" data-idx="${i}" aria-label="封面 ${i + 1}：${c.label}" data-dp-clip-ok="1">
                ${renderArtwork(c.art)}
                <div class="card-shade" aria-hidden="true"></div>
              </button>`
            ).join("")}
          </div>
          <div class="cf-dots" role="group" aria-label="切换封面">
            ${COVERS.map(
              (c, i) => `<button type="button" class="cf-dot" data-idx="${i}" aria-label="跳到第 ${i + 1} 张：${c.label}"></button>`
            ).join("")}
          </div>
        </div>
      `;
      const jumpTo = (index) => {
        if (this._isReduced()) {
          const item = this._runway.querySelector(`.cf-item[data-idx="${index}"]`);
          item?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          return;
        }
        this.pause();
        const targetP = index / (COVERS.length - 1);
        const maxScroll = Math.max(0, this._viewport.scrollHeight - this._viewport.clientHeight);
        this._viewport.scrollTo({ top: targetP * maxScroll, behavior: "smooth" });
      };
      this._runway.querySelectorAll(".cf-item, .cf-dot").forEach((el) => {
        el.addEventListener("click", () => jumpTo(Number(el.dataset.idx)));
      });
    } else if (this._mode === "expand") {
      this._runway.innerHTML = `
        <div class="expand-stage" data-dp-clip-ok="1">
          <div class="expand-open-title">
            <h2 class="sec-title">从框内铺满视口</h2>
          </div>
          <div class="expand-frame" data-dp-clip-ok="1">
            <div class="expand-bg-layer">
              <svg viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
                <defs>
                  <linearGradient id="dp-sc-sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#22354B"/>
                    <stop offset="52%" stop-color="#587085"/>
                    <stop offset="100%" stop-color="#C9A27E"/>
                  </linearGradient>
                </defs>
                <rect width="800" height="480" fill="url(#dp-sc-sky)"/>
                <circle cx="400" cy="126" r="44" fill="#F6E5C8" opacity="0.88"/>
                <path d="M0 318 Q180 250 380 296 T800 278 V480 H0 Z" fill="#46596A" opacity="0.82"/>
              </svg>
            </div>
            <p class="expand-depth-title" aria-hidden="true">远 岭</p>
            <div class="expand-hills-layer">
              <svg viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="art-svg">
                <path d="M0 310 Q175 236 355 278 T672 252 Q748 242 800 264 V480 H0 Z" fill="#2A3A47"/>
                <path d="M0 364 Q215 304 425 344 T800 322 V480 H0 Z" fill="#18222B"/>
              </svg>
            </div>
            <p class="expand-front-line">前景山脊遮住大字下缘，满屏后按不同倍率产生景深</p>
            <div class="expand-darken" aria-hidden="true"></div>
          </div>
          <div class="expand-sheet" data-dp-clip-ok="1">
            <p class="expand-sheet-eyebrow">CHAPTER NEXT</p>
            <h3 class="expand-sheet-title">下一章接管画面</h3>
            <p class="expand-sheet-desc">顶边圆角随末段滚动从 24px 展平为 0px，同时背景画面压暗 35%，顺滑回到普通阅读流。</p>
          </div>
        </div>
      `;
    }

    this._measureLayout();
    this._applyProgress();
  }

  _measureLayout() {
    if (!this._viewport || !this._runway) return;
    const vpH = this._viewport.clientHeight || 416;
    const vpW = this._viewport.clientWidth || 640;
    const mult = PACE_MULT[this._pace] || 1.0;

    if (this._isReduced()) {
      this._runway.style.height = "";
      return;
    }

    if (this._mode === "stack") {
      this._runway.style.height = "";
      const cards = [...this._runway.querySelectorAll(".stack-card")];
      const baseTop = vpW < 500 ? 14 : 20;
      const strip = vpW < 500 ? 12 : 14;
      const cardMargin = Math.round(32 * mult);
      cards.forEach((c, i) => {
        c.style.top = `${baseTop + i * strip}px`;
        c.style.marginBottom = i === cards.length - 1 ? "0px" : `${cardMargin}px`;
      });
      const holdEl = this._runway.querySelector(".stack-hold");
      if (holdEl) {
        holdEl.style.height = `${Math.round(140 * mult)}px`;
      }
      // 读取每张卡在文档流中的初始顶部位置，推导吸顶触发点
      this._stackStuckOffsets = cards.map((c, i) => {
        const stickyTop = baseTop + i * strip;
        return Math.max(0, c.offsetTop - stickyTop);
      });
      const firstH = cards[0]?.offsetHeight || 260;
      this._stackStep = Math.max(180, (firstH + cardMargin) * 0.92);
    } else if (this._mode === "deck") {
      const step = Math.round(250 * mult);
      const hold = Math.round(140 * mult);
      this._runway.style.height = `${vpH + (DECK_CARDS.length - 1) * step + hold}px`;
    } else if (this._mode === "gallery") {
      const win = this._runway.querySelector(".gallery-window");
      const track = this._runway.querySelector(".gallery-track");
      if (win && track) {
        this._galleryOverflow = Math.max(0, track.scrollWidth - win.clientWidth);
        const dist = Math.max(320, Math.round(this._galleryOverflow * mult));
        this._runway.style.height = `${vpH + dist}px`;
      }
    } else if (this._mode === "coverflow") {
      const step = Math.round(210 * mult);
      this._runway.style.height = `${vpH + (COVERS.length - 1) * step}px`;
      const size = Math.round(Math.min(206, vpH * 0.52, vpW * 0.56));
      this._runway.querySelectorAll(".cf-item").forEach((el) => {
        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
      });
    } else if (this._mode === "expand") {
      const dist = Math.round(1080 * mult);
      this._runway.style.height = `${vpH + dist}px`;
    }
  }

  _onScroll() {
    if (this._rafScroll) return;
    this._rafScroll = requestAnimationFrame(() => {
      this._rafScroll = 0;
      this._applyProgress();
    });
  }

  _onUserInterrupt() {
    if (this._playing) this.pause();
  }

  _applyProgress() {
    if (!this._viewport || !this._runway) return;
    const maxScroll = Math.max(0, this._viewport.scrollHeight - this._viewport.clientHeight);
    const scrollTop = this._viewport.scrollTop;
    const p = maxScroll > 0 ? clamp(scrollTop / maxScroll, 0, 1) : 0;
    this._progress = p;

    this._scrubber.value = String(Math.round(p * 1000));
    this._readout.textContent = `${Math.round(p * 100)}%`;
    this._metaPill.textContent = `p = ${p.toFixed(2)}`;
    if (p > 0.025) this._scrollHint.classList.add("is-hidden");

    if (this._isReduced()) {
      this.dispatchEvent(
        new CustomEvent("dp-progress", { detail: { mode: this._mode, progress: p, activeIndex: 0 }, bubbles: true, composed: true })
      );
      return;
    }

    let activeIndex = 0;
    if (this._mode === "stack") activeIndex = this._updateStack(scrollTop);
    else if (this._mode === "deck") activeIndex = this._updateDeck(p);
    else if (this._mode === "gallery") activeIndex = this._updateGallery(p);
    else if (this._mode === "coverflow") activeIndex = this._updateCoverflow(p);
    else if (this._mode === "expand") activeIndex = this._updateExpand(p);

    this.dispatchEvent(
      new CustomEvent("dp-progress", { detail: { mode: this._mode, progress: p, activeIndex }, bubbles: true, composed: true })
    );
  }

  _updateStack(scrollTop) {
    const opening = this._runway.querySelector(".stack-opening");
    if (opening) {
      const fadeDist = Math.max(80, this._stackStuckOffsets[0] || 110);
      const op = clamp(1 - scrollTop / fadeDist, 0, 1);
      opening.style.opacity = String(op);
      opening.style.transform = `translate3d(0, ${Math.round(scrollTop * 0.42)}px, 0)`;
    }

    const cards = [...this._runway.querySelectorAll(".stack-card")];
    let active = 0;
    cards.forEach((card, i) => {
      const stuckAt = this._stackStuckOffsets[i] ?? 0;
      const cardsAfter = cards.length - 1 - i;
      const k = cardsAfter > 0 ? clamp((scrollTop - stuckAt) / this._stackStep, 0, cardsAfter) : 0;
      const sc = 1 - k * 0.05;
      card.style.transform = `scale(${sc.toFixed(4)})`;
      const shade = card.querySelector(".card-shade");
      if (shade) shade.style.opacity = (k * 0.12).toFixed(3);
      if (scrollTop >= stuckAt - 40) active = i;
    });
    return active;
  }

  _updateDeck(p) {
    const cards = [...this._runway.querySelectorAll(".deck-card")];
    const dots = [...this._runway.querySelectorAll(".quiet-dot")];
    const vpW = this._viewport.clientWidth || 640;
    const throwX = Math.max(360, vpW * 0.85);
    const count = cards.length;
    const throwCount = count - 1;
    // 前 86% 进度抛出前四张，末 14% 给最后一张停驻留白
    const raw = clamp((p / 0.86) * throwCount, 0, throwCount);

    cards.forEach((card, i) => {
      const shade = card.querySelector(".card-shade");
      if (i < throwCount) {
        const t = clamp(raw - i, 0, 1);
        if (t > 0.0001) {
          const side = i % 2 === 0 ? 1 : -1;
          const x = side * t * t * throwX;
          const y = t * (120 * t - 34);
          const rot = side * t * 16;
          card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
          card.style.opacity = t >= 0.995 ? "0" : "1";
          card.style.pointerEvents = t >= 0.995 ? "none" : "auto";
          if (shade) shade.style.opacity = "0";
          return;
        }
      }
      const rank = Math.max(0, i - raw);
      const y = Math.min(rank, 3.2) * 14;
      const sc = Math.max(0.84, 1 - Math.min(rank, 3.2) * 0.05);
      const op = rank > 3 ? clamp(1 - (rank - 3) * 3.5, 0, 1) : 1;
      card.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      card.style.opacity = op.toFixed(3);
      card.style.pointerEvents = rank < 0.5 ? "auto" : "none";
      if (shade) shade.style.opacity = (Math.min(rank, 3) * 0.04).toFixed(3);
    });

    const active = Math.min(count - 1, Math.round(raw));
    dots.forEach((dot, i) => {
      const near = 1 - clamp(Math.abs(i - raw), 0, 1);
      dot.style.opacity = (0.24 + near * 0.76).toFixed(3);
      dot.style.transform = `scale(${(0.82 + near * 0.36).toFixed(3)})`;
      dot.style.background = near > 0.5 ? "var(--_accent)" : "var(--_muted)";
    });
    return active;
  }

  _updateGallery(p) {
    const track = this._runway.querySelector(".gallery-track");
    const fill = this._runway.querySelector(".gallery-fill");
    if (track) {
      const tx = -p * this._galleryOverflow;
      track.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
    }
    if (fill) {
      fill.style.transform = `scaleX(${Math.max(0.04, p).toFixed(4)})`;
    }
    return Math.min(GALLERY_ITEMS.length - 1, Math.round(p * (GALLERY_ITEMS.length - 1)));
  }

  _updateCoverflow(p) {
    const items = [...this._runway.querySelectorAll(".cf-item")];
    const dots = [...this._runway.querySelectorAll(".cf-dot")];
    const count = items.length;
    const vpW = this._viewport.clientWidth || 640;
    const coverSize = items[0]?.offsetWidth || 200;
    const spread = Math.min(168, Math.max(88, Math.round(coverSize * 0.76), Math.round(vpW * 0.24)));

    const r = clamp(p * (count - 1), 0, count - 1);
    const base = Math.floor(r);
    const c = base >= count - 1 ? count - 1 : base + smoothstep(r - base);

    items.forEach((item, i) => {
      const d = i - c;
      const absD = Math.abs(d);
      const shade = item.querySelector(".card-shade");
      if (absD > 3.5) {
        item.style.opacity = "0";
        item.style.pointerEvents = "none";
        return;
      }
      const tx = d * spread;
      const ry = clamp(d, -1, 1) * -30;
      const sc = Math.max(0.6, 1 - absD * 0.2);
      const z = Math.round(60 - absD * 12);
      item.style.zIndex = String(z);
      item.style.opacity = absD > 2.8 ? clamp(1 - (absD - 2.8) / 0.7, 0, 1).toFixed(3) : "1";
      item.style.pointerEvents = "auto";
      item.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      if (shade) shade.style.opacity = (Math.min(absD, 3) * 0.15).toFixed(3);
    });

    dots.forEach((dot, i) => {
      const lit = 1 - clamp(Math.abs(i - c), 0, 1);
      dot.style.opacity = (0.22 + lit * 0.78).toFixed(3);
      dot.style.transform = `scale(${(0.84 + lit * 0.34).toFixed(3)})`;
      dot.style.background = lit > 0.5 ? "var(--_accent)" : "var(--_muted)";
    });

    return Math.round(c);
  }

  _updateExpand(p) {
    const stage = this._runway.querySelector(".expand-stage");
    const openTitle = this._runway.querySelector(".expand-open-title");
    const frame = this._runway.querySelector(".expand-frame");
    const bgLayer = this._runway.querySelector(".expand-bg-layer");
    const depthTitle = this._runway.querySelector(".expand-depth-title");
    const hillsLayer = this._runway.querySelector(".expand-hills-layer");
    const frontLine = this._runway.querySelector(".expand-front-line");
    const darken = this._runway.querySelector(".expand-darken");
    const sheet = this._runway.querySelector(".expand-sheet");
    if (!stage || !frame) return 0;

    const w = stage.clientWidth || 640;
    const h = stage.clientHeight || 416;

    // 0..0.60 展开，0.60..0.82 停驻视差，0.80..1.00 下一章上盖
    const growP = clamp(p / 0.6, 0, 1);
    const e = EXPAND_EASE(growP);
    const holdP = clamp((p - 0.6) / 0.24, 0, 1);
    const sheetP = clamp((p - 0.78) / 0.22, 0, 1);

    // 5:3 初始画框居中落在标题下方
    const frameW = Math.min(360, Math.max(210, w - 48));
    const frameH = Math.min(Math.round(frameW * 0.6), h - 118);
    const sideInset = Math.max(12, (w - frameW) / 2);
    const topInset = Math.max(76, Math.round((h - frameH) / 2 + 18));
    const bottomInset = Math.max(16, h - topInset - frameH);

    const curTop = topInset * (1 - e);
    const curSide = sideInset * (1 - e);
    const curBottom = bottomInset * (1 - e);
    const curRad = 8 * (1 - e);

    frame.style.clipPath = `inset(${curTop.toFixed(1)}px ${curSide.toFixed(1)}px ${curBottom.toFixed(1)}px ${curSide.toFixed(1)}px round ${curRad.toFixed(1)}px)`;

    if (openTitle) {
      const titleOp = clamp(1 - growP * 2, 0, 1);
      openTitle.style.opacity = titleOp.toFixed(3);
      openTitle.style.transform = `translate3d(0, ${(-42 * growP).toFixed(1)}px, 0)`;
    }

    const baseScale = 1.2 - 0.2 * e;
    const titleScale = 1.25 - 0.25 * e;
    const lineScale = 1.4 - 0.4 * e;

    if (bgLayer) bgLayer.style.transform = `scale(${baseScale.toFixed(4)})`;
    if (hillsLayer) hillsLayer.style.transform = `scale(${baseScale.toFixed(4)})`;
    if (depthTitle) {
      const dy = -26 * holdP;
      depthTitle.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0) scale(${titleScale.toFixed(4)})`;
    }
    if (frontLine) {
      const dy = -52 * holdP;
      const op = clamp((e - 0.25) / 0.55, 0, 1);
      frontLine.style.opacity = op.toFixed(3);
      frontLine.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0) scale(${lineScale.toFixed(4)})`;
    }
    if (darken) {
      darken.style.opacity = (sheetP * 0.35).toFixed(3);
    }
    if (sheet) {
      const ty = (1 - sheetP) * 104;
      const flat = clamp((sheetP - 0.45) / 0.55, 0, 1);
      const rad = 24 * (1 - flat);
      sheet.style.transform = `translate3d(0, ${ty.toFixed(2)}%, 0)`;
      sheet.style.borderRadius = `${rad.toFixed(1)}px ${rad.toFixed(1)}px 0 0`;
    }
    return sheetP > 0.3 ? 2 : holdP > 0.1 ? 1 : 0;
  }

  play() {
    if (this._isReduced()) return;
    if (this._playing) return;
    const maxScroll = Math.max(0, this._viewport.scrollHeight - this._viewport.clientHeight);
    if (maxScroll <= 0) return;
    if (this._progress >= 0.995) {
      this._viewport.scrollTop = 0;
      this._progress = 0;
    }
    this._playing = true;
    this._syncPlayButton();
    this._lastFrameTime = performance.now();
    const durationMs = 4600 * (PACE_MULT[this._pace] || 1.0);

    const step = (now) => {
      if (!this._playing) return;
      const dt = Math.min(64, Math.max(0, now - this._lastFrameTime));
      this._lastFrameTime = now;
      const curMax = Math.max(0, this._viewport.scrollHeight - this._viewport.clientHeight);
      const nextTop = this._viewport.scrollTop + (dt / durationMs) * curMax;
      if (nextTop >= curMax) {
        this._viewport.scrollTop = curMax;
        this._applyProgress();
        this.pause();
        return;
      }
      this._viewport.scrollTop = nextTop;
      this._applyProgress();
      this._rafPlay = requestAnimationFrame(step);
    };
    this._rafPlay = requestAnimationFrame(step);
  }

  pause() {
    this._playing = false;
    if (this._rafPlay) {
      cancelAnimationFrame(this._rafPlay);
      this._rafPlay = 0;
    }
    this._syncPlayButton();
  }

  replay() {
    this.pause();
    this.progress = 0;
    if (!this._isReduced()) {
      this.play();
    }
  }

  _syncPlayButton() {
    if (!this._playBtn) return;
    if (this._playing) {
      this._playBtn.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2.2" y="1.8" width="2.6" height="8.4" rx="0.6"/><rect x="7.2" y="1.8" width="2.6" height="8.4" rx="0.6"/></svg><span>暂停</span>`;
      this._playBtn.setAttribute("aria-label", "暂停自动滚动");
    } else {
      this._playBtn.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true"><polygon points="2.5,1.5 10.5,6 2.5,10.5"/></svg><span>自动滚</span>`;
      this._playBtn.setAttribute("aria-label", "自动滚动演示");
    }
  }
}

if (!customElements.get("dp-scroll-cards")) {
  customElements.define("dp-scroll-cards", DpScrollCards);
}
