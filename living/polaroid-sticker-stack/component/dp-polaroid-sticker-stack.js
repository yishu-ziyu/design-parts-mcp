// <dp-polaroid-sticker-stack> — 拍立得贴纸堆（原生零依赖 Web Component）
// 点击快门或按空格触发闪光微反馈，相纸从底部槽口匀速吐出并从模糊暗灰显影为清晰彩色矢量画面；
// 显影后可一键裁成带白边轮廓的贴纸飞落进收集堆，支持拖拽、微旋、点击置顶、清空重拍与深浅双主题。

const SCENES = Object.freeze({
  lighthouse: {
    id: "lighthouse",
    caption: "南岸灯塔",
    code: "01",
    photoSvg: `
      <svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
        <defs>
          <linearGradient id="lh-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3b82c4"/>
            <stop offset="68%" stop-color="#9ad4ec"/>
            <stop offset="100%" stop-color="#f7e3c3"/>
          </linearGradient>
          <linearGradient id="lh-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1d6a8a"/>
            <stop offset="100%" stop-color="#133d57"/>
          </linearGradient>
        </defs>
        <rect width="160" height="160" fill="url(#lh-sky)"/>
        <circle cx="122" cy="36" r="14" fill="#fff4cf" opacity="0.92"/>
        <path d="M18 42 Q28 33 40 38 Q48 31 58 38 Q66 37 68 44 L16 44 Z" fill="#ffffff" opacity="0.72"/>
        <path d="M88 60 L152 38 L152 72 Z" fill="#ffe694" opacity="0.34"/>
        <rect x="0" y="106" width="160" height="54" fill="url(#lh-sea)"/>
        <path d="M8 124 Q24 118 40 124 T72 124 T104 124 T136 124 T160 124" fill="none" stroke="#85cbe0" stroke-width="2.2" opacity="0.65"/>
        <path d="M0 140 Q18 134 36 140 T72 140 T108 140 T144 140" fill="none" stroke="#62b2cc" stroke-width="2" opacity="0.5"/>
        <path d="M26 116 L54 96 L94 98 L112 118 L112 160 L26 160 Z" fill="#2c3743"/>
        <path d="M40 105 L56 96 L88 99 L96 116 L40 116 Z" fill="#3f4e5c"/>
        <polygon points="62,102 68,48 84,48 90,102" fill="#fbf9f4"/>
        <polygon points="64.5,82 87.5,82 89,94 63,94" fill="#df4b37"/>
        <polygon points="66.5,60 85.5,60 86.7,71 65.3,71" fill="#df4b37"/>
        <rect x="65" y="42" width="22" height="7" rx="2" fill="#2b333d"/>
        <rect x="69" y="33" width="14" height="10" rx="1.5" fill="#ffe487"/>
        <path d="M66 34 L76 23 L86 34 Z" fill="#df4b37"/>
        <rect x="74" y="18" width="4" height="6" rx="1.5" fill="#2b333d"/>
        <rect x="73" y="88" width="6" height="14" rx="3" fill="#2b333d"/>
      </svg>
    `,
    stickerSvg: `
      <svg viewBox="0 0 120 120" width="106" height="106" aria-hidden="true">
        <g stroke="#ffffff" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
          <path d="M60 14 L72 28 L72 38 L77 38 L77 45 L74 45 L82 94 L94 98 L94 104 L26 104 L26 98 L38 94 L46 45 L43 45 L43 38 L48 38 L48 28 Z" fill="#ffffff"/>
        </g>
        <path d="M26 98 L40 91 L80 91 L94 98 L94 104 L26 104 Z" fill="#32414f"/>
        <polygon points="44,94 49,44 71,44 76,94" fill="#fbf9f4"/>
        <polygon points="46,75 74,75 75.5,86 44.5,86" fill="#df4b37"/>
        <polygon points="47.8,55 72.2,55 73.2,65 46.8,65" fill="#df4b37"/>
        <rect x="43" y="38" width="34" height="7" rx="2.5" fill="#29323d"/>
        <rect x="50" y="28" width="20" height="11" rx="2" fill="#ffd966"/>
        <path d="M47 29 L60 14 L73 29 Z" fill="#df4b37"/>
        <rect x="56" y="80" width="8" height="14" rx="4" fill="#29323d"/>
        <path d="M72 31 L104 20 L104 42 Z" fill="#ffd966" opacity="0.52"/>
        <path d="M24 34 L96 14 L106 32 L32 52 Z" fill="#ffffff" opacity="0.14"/>
      </svg>
    `,
  },
  vinyl: {
    id: "vinyl",
    caption: "黑胶音轨",
    code: "02",
    photoSvg: `
      <svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
        <defs>
          <linearGradient id="vn-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f3dfc8"/>
            <stop offset="100%" stop-color="#e3be99"/>
          </linearGradient>
        </defs>
        <rect width="160" height="160" fill="url(#vn-bg)"/>
        <rect x="14" y="18" width="132" height="124" rx="14" fill="#2e3545"/>
        <rect x="20" y="24" width="120" height="112" rx="10" fill="#3b4356"/>
        <circle cx="72" cy="80" r="46" fill="#181b21"/>
        <circle cx="72" cy="80" r="39" fill="none" stroke="#2c313c" stroke-width="1.5"/>
        <circle cx="72" cy="80" r="32" fill="none" stroke="#2c313c" stroke-width="1.5"/>
        <circle cx="72" cy="80" r="25" fill="none" stroke="#2c313c" stroke-width="1.5"/>
        <path d="M38 56 A42 42 0 0 1 66 39" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.16"/>
        <circle cx="72" cy="80" r="16" fill="#e8623d"/>
        <circle cx="72" cy="80" r="11" fill="#f7b955"/>
        <circle cx="72" cy="80" r="3.2" fill="#181b21"/>
        <circle cx="124" cy="40" r="8" fill="#d9dde5"/>
        <path d="M124 40 L118 86 L104 98" fill="none" stroke="#e4e8ef" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="96" y="94" width="12" height="8" rx="2.5" transform="rotate(-38 102 98)" fill="#e8623d"/>
        <circle cx="124" cy="122" r="5" fill="#4ec3a0"/>
      </svg>
    `,
    stickerSvg: `
      <svg viewBox="0 0 120 120" width="106" height="106" aria-hidden="true">
        <g stroke="#ffffff" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
          <circle cx="56" cy="64" r="39" fill="#ffffff"/>
          <path d="M84 22 L98 18 L98 44 C98 48 93 51 89 49 C85 47 85 42 90 40 L90 27 L84 29 Z" fill="#ffffff"/>
        </g>
        <circle cx="56" cy="64" r="39" fill="#1b1e25"/>
        <circle cx="56" cy="64" r="32" fill="none" stroke="#313642" stroke-width="1.6"/>
        <circle cx="56" cy="64" r="25" fill="none" stroke="#313642" stroke-width="1.6"/>
        <path d="M28 45 A35 35 0 0 1 54 29" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" opacity="0.18"/>
        <circle cx="56" cy="64" r="15" fill="#e8623d"/>
        <circle cx="56" cy="64" r="9.5" fill="#f7be56"/>
        <circle cx="56" cy="64" r="3" fill="#1b1e25"/>
        <path d="M83 22 L99 17 L99 44 C99 49 93 52 88 50 C84 48 84 42 89 40 L91 39 L91 26 L83 28 Z" fill="#3a82f6"/>
      </svg>
    `,
  },
  bonsai: {
    id: "bonsai",
    caption: "窗台松影",
    code: "03",
    photoSvg: `
      <svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
        <rect width="160" height="160" fill="#f5ede1"/>
        <rect x="0" y="114" width="160" height="46" fill="#dfd0bc"/>
        <polygon points="10,16 112,16 94,114 10,114" fill="#fffaf0" opacity="0.72"/>
        <rect x="46" y="102" width="68" height="28" rx="7" fill="#c9653f"/>
        <rect x="40" y="96" width="80" height="10" rx="4" fill="#db7a52"/>
        <ellipse cx="80" cy="133" rx="34" ry="5" fill="#b39f89" opacity="0.55"/>
        <path d="M78 98 C76 80 62 76 64 62 C66 50 86 50 92 40" fill="none" stroke="#6b4b35" stroke-width="9" stroke-linecap="round"/>
        <path d="M71 76 C58 74 48 68 42 64" fill="none" stroke="#6b4b35" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="46" cy="58" rx="22" ry="12" fill="#2f7d5b"/>
        <ellipse cx="44" cy="54" rx="16" ry="8" fill="#469b74"/>
        <ellipse cx="94" cy="38" rx="27" ry="14" fill="#256b4d"/>
        <ellipse cx="92" cy="34" rx="21" ry="10" fill="#3f916c"/>
        <ellipse cx="108" cy="64" rx="20" ry="11" fill="#2e7c5a"/>
        <ellipse cx="106" cy="61" rx="14" ry="7" fill="#4ea37d"/>
      </svg>
    `,
    stickerSvg: `
      <svg viewBox="0 0 120 120" width="106" height="106" aria-hidden="true">
        <g stroke="#ffffff" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
          <ellipse cx="38" cy="52" rx="20" ry="12" fill="#ffffff"/>
          <ellipse cx="70" cy="32" rx="24" ry="13" fill="#ffffff"/>
          <ellipse cx="84" cy="58" rx="18" ry="10" fill="#ffffff"/>
          <rect x="30" y="78" width="60" height="24" rx="6" fill="#ffffff"/>
        </g>
        <path d="M60 80 C58 64 46 62 49 50 C52 40 67 42 71 33" fill="none" stroke="#6b4b35" stroke-width="8.5" stroke-linecap="round"/>
        <path d="M54 62 C44 60 38 56 34 52" fill="none" stroke="#6b4b35" stroke-width="5.5" stroke-linecap="round"/>
        <ellipse cx="38" cy="52" rx="20" ry="12" fill="#2f7d5b"/>
        <ellipse cx="36" cy="49" rx="14" ry="7" fill="#4ba37b"/>
        <ellipse cx="70" cy="32" rx="24" ry="13" fill="#256b4d"/>
        <ellipse cx="68" cy="28" rx="18" ry="8.5" fill="#449872"/>
        <ellipse cx="84" cy="58" rx="18" ry="10" fill="#2d7a58"/>
        <ellipse cx="82" cy="55" rx="12" ry="6" fill="#52aa82"/>
        <rect x="34" y="81" width="52" height="21" rx="6" fill="#c9653f"/>
        <rect x="29" y="76" width="62" height="9" rx="3.5" fill="#dd7d55"/>
      </svg>
    `,
  },
  espresso: {
    id: "espresso",
    caption: "午后浓萃",
    code: "04",
    photoSvg: `
      <svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
        <rect width="160" height="160" fill="#f2d6a7"/>
        <rect x="0" y="114" width="160" height="46" fill="#c9884c"/>
        <path d="M0 44 H160 M0 82 H160 M44 0 V114 M116 0 V114" stroke="#e4c188" stroke-width="1.5"/>
        <path d="M74 36 C70 28 79 22 76 14" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity="0.82"/>
        <path d="M88 38 C84 30 93 25 90 17" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
        <path d="M104 62 C122 62 124 88 106 94" fill="none" stroke="#26282e" stroke-width="8" stroke-linecap="round"/>
        <polygon points="56,52 104,52 96,86 64,86" fill="#d9dfe8"/>
        <polygon points="68,52 84,52 82,86 70,86" fill="#eef2f7"/>
        <polygon points="62,86 98,86 106,126 54,126" fill="#bac3d0"/>
        <polygon points="71,86 85,86 88,126 68,126" fill="#dde3ec"/>
        <polygon points="52,52 80,41 108,52" fill="#9ea8b8"/>
        <circle cx="80" cy="39" r="5" fill="#26282e"/>
        <polygon points="56,56 46,61 58,66" fill="#cfd6e0"/>
        <rect x="61" y="83" width="38" height="5" rx="2" fill="#7d8796"/>
      </svg>
    `,
    stickerSvg: `
      <svg viewBox="0 0 120 120" width="106" height="106" aria-hidden="true">
        <g stroke="#ffffff" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
          <path d="M56 20 L64 20 L64 28 L82 36 L82 42 C96 42 98 66 84 72 L88 100 L34 100 L38 72 L34 42 L26 42 L34 36 L56 28 Z" fill="#ffffff"/>
        </g>
        <path d="M80 46 C96 46 97 68 82 73" fill="none" stroke="#252830" stroke-width="7.5" stroke-linecap="round"/>
        <polygon points="38,39 82,39 75,69 45,69" fill="#d9dfe8"/>
        <polygon points="49,39 63,39 61,69 51,69" fill="#f2f5f9"/>
        <polygon points="43,69 77,69 84,100 36,100" fill="#b8c1cf"/>
        <polygon points="52,69 65,69 67,100 49,100" fill="#dfe5ee"/>
        <polygon points="35,39 60,29 85,39" fill="#9ea8b8"/>
        <circle cx="60" cy="27" r="4.8" fill="#252830"/>
        <polygon points="38,42 28,46 39,51" fill="#d1d8e2"/>
        <rect x="42" y="66" width="36" height="5" rx="2" fill="#7c8797"/>
        <path d="M55 19 C52 14 58 10 56 6" fill="none" stroke="#e06b3c" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `,
  },
  bicycle: {
    id: "bicycle",
    caption: "晴日骑行",
    code: "05",
    photoSvg: `
      <svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
        <rect width="160" height="160" fill="#f6ece0"/>
        <rect x="0" y="114" width="160" height="46" fill="#ded7cc"/>
        <rect x="16" y="18" width="44" height="62" rx="4" fill="#d7e8eb"/>
        <line x1="38" y1="18" x2="38" y2="80" stroke="#f6ece0" stroke-width="3"/>
        <line x1="16" y1="49" x2="60" y2="49" stroke="#f6ece0" stroke-width="3"/>
        <ellipse cx="82" cy="126" rx="50" ry="6" fill="#bdb5a8" opacity="0.7"/>
        <circle cx="46" cy="104" r="22" fill="none" stroke="#242930" stroke-width="4.5"/>
        <circle cx="116" cy="104" r="22" fill="none" stroke="#242930" stroke-width="4.5"/>
        <circle cx="46" cy="104" r="4" fill="#e67e45"/>
        <circle cx="116" cy="104" r="4" fill="#e67e45"/>
        <path d="M46 104 L74 104 L98 72 L64 72 Z M74 104 L64 72 M98 72 L116 104" fill="none" stroke="#2c9f8b" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M58 66 H72" stroke="#242930" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M95 62 H108 C113 62 115 68 110 71" fill="none" stroke="#242930" stroke-width="4" stroke-linecap="round"/>
        <line x1="98" y1="72" x2="95" y2="62" stroke="#2c9f8b" stroke-width="4" stroke-linecap="round"/>
      </svg>
    `,
    stickerSvg: `
      <svg viewBox="0 0 120 120" width="106" height="106" aria-hidden="true">
        <g stroke="#ffffff" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
          <circle cx="32" cy="76" r="19" fill="#ffffff"/>
          <circle cx="88" cy="76" r="19" fill="#ffffff"/>
          <path d="M32 76 L56 76 L76 48 L46 48 Z M72 38 L86 38 L88 76" fill="#ffffff"/>
        </g>
        <circle cx="32" cy="76" r="19" fill="#f7fbfa" stroke="#232830" stroke-width="4.5"/>
        <circle cx="88" cy="76" r="19" fill="#f7fbfa" stroke="#232830" stroke-width="4.5"/>
        <path d="M32 76 L56 76 L75 48 L46 48 Z M56 76 L46 48 M75 48 L88 76" fill="none" stroke="#289e8a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M40 42 H54" stroke="#232830" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M72 38 H84 C89 38 90 44 85 47" fill="none" stroke="#232830" stroke-width="4" stroke-linecap="round"/>
        <line x1="75" y1="48" x2="72" y2="38" stroke="#289e8a" stroke-width="4" stroke-linecap="round"/>
        <circle cx="32" cy="76" r="3.8" fill="#e67e45"/>
        <circle cx="88" cy="76" r="3.8" fill="#e67e45"/>
      </svg>
    `,
  },
  prism: {
    id: "prism",
    caption: "窗边折光",
    code: "06",
    photoSvg: `
      <svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
        <rect width="160" height="160" fill="#1b202b"/>
        <line x1="0" y1="96" x2="64" y2="76" stroke="#ffffff" stroke-width="4" opacity="0.92"/>
        <polygon points="94,74 160,54 160,64 96,78" fill="#ef4e42"/>
        <polygon points="96,78 160,64 160,75 97,83" fill="#f7a436"/>
        <polygon points="97,83 160,75 160,86 98,87" fill="#f4dd4e"/>
        <polygon points="98,87 160,86 160,97 99,92" fill="#3bb273"/>
        <polygon points="99,92 160,97 160,108 100,96" fill="#4685f4"/>
        <polygon points="78,34 114,116 42,116" fill="#dff3ff" fill-opacity="0.22" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="78,34 94,116 78,116" fill="#ffffff" opacity="0.16"/>
        <line x1="64" y1="76" x2="97" y2="83" stroke="#ffffff" stroke-width="3" opacity="0.58"/>
      </svg>
    `,
    stickerSvg: `
      <svg viewBox="0 0 120 120" width="106" height="106" aria-hidden="true">
        <g stroke="#ffffff" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
          <polygon points="50,18 82,92 18,92" fill="#ffffff"/>
          <polygon points="68,54 106,42 106,78 74,72" fill="#ffffff"/>
        </g>
        <polygon points="66,54 106,42 106,50 68,58" fill="#ef4e42"/>
        <polygon points="68,58 106,50 106,58 70,63" fill="#f7a436"/>
        <polygon points="70,63 106,58 106,66 72,67" fill="#f4dd4e"/>
        <polygon points="72,67 106,66 106,74 74,72" fill="#3bb273"/>
        <polygon points="74,72 106,74 106,82 76,76" fill="#4685f4"/>
        <polygon points="50,18 82,92 18,92" fill="#232a38" stroke="#c8e6ff" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="50,18 65,92 48,92" fill="#9fd6ff" opacity="0.32"/>
        <line x1="34" y1="62" x2="69" y2="62" stroke="#ffffff" stroke-width="3" opacity="0.72"/>
      </svg>
    `,
  },
});

const SCENE_ORDER = Object.freeze([
  "lighthouse",
  "vinyl",
  "bonsai",
  "espresso",
  "bicycle",
  "prism",
]);

const FILM_STYLES = Object.freeze({
  classic: { label: "经典白边", paper: "#fcfcfa", filter: "none" },
  warm: { label: "暖纸胶片", paper: "#f6eddd", filter: "sepia(0.18) saturate(1.12) contrast(1.03)" },
  mono: { label: "黑白银盐", paper: "#f1f1ef", filter: "grayscale(1) contrast(1.16)" },
});

const DEVELOP_SPEEDS = Object.freeze({
  fast: { label: "快速", ejectMs: 360, developMs: 620 },
  normal: { label: "标准", ejectMs: 560, developMs: 1380 },
  slow: { label: "慢显", ejectMs: 720, developMs: 2250 },
});

const CSS = `
  :host {
    display: block;
    width: 100%;
    max-width: 760px;
    font-family: var(--dp-font, "Inter", -apple-system, "PingFang SC", system-ui, sans-serif);
    color: var(--dp-ink, #17181a);
    --_surface: var(--dp-surface, #ffffff);
    --_subtle: var(--dp-surface-subtle, #f3f2ee);
    --_ink: var(--dp-ink, #17181a);
    --_muted: var(--dp-muted, #6f7074);
    --_accent: var(--dp-accent, #df4b37);
    --_line: var(--dp-line, rgba(23, 24, 26, 0.11));
    --_radius: var(--dp-radius, 18px);
    --_cam-top: #f6f4ef;
    --_cam-top-edge: rgba(23, 24, 26, 0.10);
    --_cam-chin: #24262c;
    --_dot: rgba(23, 24, 26, 0.10);
    --_shadow-shell: 0 1px 2px rgba(17, 18, 20, 0.05), 0 14px 32px -16px rgba(17, 18, 20, 0.16);
    --_shadow-cam: 0 10px 22px -10px rgba(17, 18, 20, 0.28), 0 1px 2px rgba(17, 18, 20, 0.10);
    --_shadow-print: 0 10px 22px -8px rgba(17, 18, 20, 0.24), 0 1px 3px rgba(17, 18, 20, 0.12);
    --_ease-out: cubic-bezier(0.22, 1, 0.36, 1);
    --_ease-spring: cubic-bezier(0.34, 1.38, 0.64, 1);
  }

  :host([theme="dark"]) {
    --_surface: var(--dp-surface, #1a1b1f);
    --_subtle: var(--dp-surface-subtle, #23252b);
    --_ink: var(--dp-ink, #f2f2f0);
    --_muted: var(--dp-muted, #9a9ca3);
    --_accent: var(--dp-accent, #f0654e);
    --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
    --_cam-top: #2f323b;
    --_cam-top-edge: rgba(255, 255, 255, 0.12);
    --_cam-chin: #141519;
    --_dot: rgba(255, 255, 255, 0.10);
    --_shadow-shell: 0 1px 2px rgba(0, 0, 0, 0.36), 0 18px 40px -16px rgba(0, 0, 0, 0.56);
    --_shadow-cam: 0 14px 28px -10px rgba(0, 0, 0, 0.62), 0 1px 2px rgba(0, 0, 0, 0.36);
    --_shadow-print: 0 14px 26px -8px rgba(0, 0, 0, 0.58), 0 1px 3px rgba(0, 0, 0, 0.35);
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .shell {
    position: relative;
    display: grid;
    grid-template-columns: 272px minmax(0, 1fr);
    gap: 18px;
    padding: 18px;
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    box-shadow: var(--_shadow-shell);
    color: var(--_ink);
  }

  /* ---------- Left: Camera Column ---------- */
  .camera-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .col-head {
    width: 100%;
    min-height: 28px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .col-title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--_ink);
  }

  .kbd-hint {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--_muted);
    white-space: nowrap;
  }

  .kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 1px 6px;
    border-radius: 5px;
    border: 1px solid var(--_line);
    background: var(--_subtle);
    font-family: "Geist Mono", ui-monospace, monospace;
    font-size: 10px;
    color: var(--_ink);
  }

  .camera-rig {
    width: 100%;
    max-width: 244px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .camera {
    position: relative;
    width: 224px;
    border-radius: 18px 18px 12px 12px;
    box-shadow: var(--_shadow-cam);
    z-index: 3;
    user-select: none;
  }

  .cam-top {
    position: relative;
    height: 112px;
    background: var(--_cam-top);
    border: 1px solid var(--_cam-top-edge);
    border-bottom: none;
    border-radius: 18px 18px 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .cam-top::after {
    content: "";
    position: absolute;
    inset: 1px 1px auto 1px;
    height: 18px;
    border-radius: 17px 17px 0 0;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0));
    pointer-events: none;
  }

  :host([theme="dark"]) .cam-top::after {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.10), rgba(255, 255, 255, 0));
  }

  /* Viewfinder */
  .viewfinder {
    position: absolute;
    top: 16px;
    left: 16px;
    width: 28px;
    height: 22px;
    border-radius: 6px;
    background: #1a1d24;
    border: 2px solid rgba(130, 136, 148, 0.35);
    box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.65);
  }

  .viewfinder::after {
    content: "";
    position: absolute;
    top: 4px;
    left: 5px;
    width: 7px;
    height: 4px;
    border-radius: 99px;
    background: rgba(155, 210, 255, 0.45);
  }

  /* Film counter LED */
  .counter-pill {
    position: absolute;
    bottom: 14px;
    left: 16px;
    padding: 2px 6px;
    border-radius: 5px;
    background: #17191f;
    color: #9ef0c0;
    font-family: "Geist Mono", ui-monospace, monospace;
    font-variant-numeric: tabular-nums;
    font-size: 10px;
    line-height: 1.3;
    letter-spacing: 0.04em;
    border: 1px solid rgba(255, 255, 255, 0.10);
  }

  /* Electronic flash bar */
  .flash-unit {
    position: absolute;
    top: 16px;
    right: 16px;
    width: 44px;
    height: 20px;
    border-radius: 6px;
    background: linear-gradient(90deg, #dde1e8 0%, #f8fafc 45%, #d6dbe3 100%);
    border: 1.5px solid rgba(23, 24, 26, 0.18);
    overflow: hidden;
  }

  .flash-unit::before {
    content: "";
    position: absolute;
    inset: 0;
    background: repeating-linear-gradient(
      90deg,
      rgba(23, 24, 26, 0.08) 0 2px,
      transparent 2px 5px
    );
  }

  .flash-burst {
    position: absolute;
    inset: -14px;
    border-radius: 99px;
    background: radial-gradient(circle, rgba(255, 252, 236, 0.98) 0%, rgba(255, 236, 178, 0.65) 45%, rgba(255, 255, 255, 0) 75%);
    opacity: 0;
    transform: scale(0.92);
    pointer-events: none;
    z-index: 8;
  }

  .camera.is-flashing .flash-burst {
    animation: dp-flash-pop 340ms var(--_ease-out) forwards;
  }

  @keyframes dp-flash-pop {
    0% { opacity: 0.98; transform: scale(1.18); }
    45% { opacity: 0.72; transform: scale(1.36); }
    100% { opacity: 0; transform: scale(0.96); }
  }

  /* Rainbow stripe under lens */
  .rainbow {
    position: absolute;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 30px;
    height: 28px;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    pointer-events: none;
  }

  .rainbow span:nth-child(1) { background: #e84b3c; }
  .rainbow span:nth-child(2) { background: #f2962f; }
  .rainbow span:nth-child(3) { background: #f0cf3e; }
  .rainbow span:nth-child(4) { background: #2fb37c; }
  .rainbow span:nth-child(5) { background: #3b82f6; }

  /* Optical lens */
  .cam-lens {
    position: relative;
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: linear-gradient(145deg, #323640, #171920);
    border: 3px solid #d7d8dc;
    box-shadow:
      0 6px 14px -4px rgba(0, 0, 0, 0.36),
      inset 0 2px 4px rgba(255, 255, 255, 0.16);
    display: grid;
    place-items: center;
    z-index: 2;
  }

  :host([theme="dark"]) .cam-lens {
    border-color: #4b4f5c;
  }

  .lens-ring {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    background: radial-gradient(circle at 38% 34%, #2e3e58 0%, #111520 62%, #07080c 100%);
    border: 2px solid rgba(255, 255, 255, 0.14);
    display: grid;
    place-items: center;
    position: relative;
  }

  .lens-core {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 35%, #55a5df 0%, #1b2847 55%, #07090f 100%);
    transition: transform 160ms var(--_ease-out);
  }

  .camera.is-flashing .lens-core {
    transform: scale(0.84);
  }

  .lens-glint {
    position: absolute;
    top: 9px;
    left: 11px;
    width: 9px;
    height: 6px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.65);
    transform: rotate(-28deg);
  }

  .lens-glint-sm {
    position: absolute;
    bottom: 11px;
    right: 12px;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: rgba(114, 214, 255, 0.45);
  }

  /* Shutter button */
  .shutter-btn {
    position: absolute;
    bottom: 14px;
    right: 18px;
    width: 34px;
    height: 34px;
    padding: 0;
    border-radius: 50%;
    border: 3px solid rgba(255, 255, 255, 0.78);
    background: var(--_accent);
    box-shadow:
      0 0 0 1px rgba(23, 24, 26, 0.16),
      0 4px 10px -2px rgba(23, 24, 26, 0.34),
      inset 0 2px 3px rgba(255, 255, 255, 0.32);
    cursor: pointer;
    display: grid;
    place-items: center;
    transition: transform 120ms var(--_ease-out), box-shadow 120ms var(--_ease-out), filter 120ms var(--_ease-out);
    z-index: 4;
  }

  .shutter-btn::after {
    content: "";
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 1.5px solid rgba(255, 255, 255, 0.65);
  }

  .shutter-btn:active,
  .shutter-btn.is-pressed {
    transform: translateY(1px) scale(0.93);
    box-shadow:
      0 0 0 1px rgba(23, 24, 26, 0.2),
      0 1px 3px rgba(23, 24, 26, 0.3),
      inset 0 2px 4px rgba(0, 0, 0, 0.24);
  }

  .shutter-btn:focus-visible {
    outline: 2px solid var(--_ink);
    outline-offset: 3px;
  }

  .shutter-btn:disabled {
    opacity: 0.6;
    cursor: wait;
  }

  /* Camera chin & ejection slot */
  .cam-chin {
    height: 28px;
    background: var(--_cam-chin);
    border-radius: 0 0 12px 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 16px;
  }

  .eject-slot {
    width: 186px;
    height: 7px;
    border-radius: 99px;
    background: #090a0d;
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.9), 0 1px 0 rgba(255, 255, 255, 0.08);
  }

  /* Ejection stage right under camera chin */
  .eject-stage {
    position: relative;
    width: 212px;
    height: 224px;
    margin-top: -6px;
    padding-top: 12px;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    overflow: hidden;
    z-index: 2;
  }

  .slot-idle {
    position: absolute;
    inset: 20px 14px 14px;
    border: 1.5px dashed var(--_line);
    border-radius: 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 12px;
    text-align: center;
    color: var(--_muted);
    font-size: 12px;
    line-height: 1.45;
    transition: opacity 200ms var(--_ease-out);
  }

  .slot-idle[hidden] {
    display: none;
  }

  .slot-idle-icon {
    width: 24px;
    height: 24px;
    color: var(--_muted);
    opacity: 0.72;
  }

  /* Polaroid print */
  .polaroid {
    position: relative;
    width: 170px;
    padding: 9px 9px 11px;
    border-radius: 4px;
    background: #fcfcfa;
    color: #202124;
    box-shadow: var(--_shadow-print);
    border: 1px solid rgba(23, 24, 26, 0.08);
    transform: translateY(-112%);
    opacity: 0;
    transition: transform var(--_eject-ms, 560ms) var(--_ease-out), opacity 180ms var(--_ease-out);
    will-change: transform, opacity;
  }

  .polaroid.is-ejected {
    transform: translateY(0);
    opacity: 1;
  }

  .polaroid.is-leaving {
    transform: translateY(10px) scale(0.94);
    opacity: 0;
    transition: transform 240ms var(--_ease-out), opacity 220ms var(--_ease-out);
  }

  .photo-window {
    position: relative;
    width: 150px;
    height: 150px;
    background: #1b1d21;
    border-radius: 2px;
    overflow: hidden;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.14);
  }

  .photo-art {
    width: 100%;
    height: 100%;
    display: block;
    filter: blur(13px) saturate(0.06) brightness(0.30) contrast(0.76);
    transform: scale(1.04);
    transition:
      filter var(--_develop-ms, 1380ms) var(--_ease-out),
      transform var(--_develop-ms, 1380ms) var(--_ease-out);
  }

  .photo-art svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  .polaroid.is-developed .photo-art {
    filter: var(--_film-filter, none);
    transform: scale(1);
  }

  .photo-veil {
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 50% 45%, rgba(44, 48, 56, 0.56), rgba(20, 22, 26, 0.86));
    opacity: 0.88;
    transition: opacity var(--_develop-ms, 1380ms) var(--_ease-out);
    pointer-events: none;
  }

  .polaroid.is-developed .photo-veil {
    opacity: 0;
  }

  .photo-sheen {
    position: absolute;
    inset: 0;
    background: linear-gradient(125deg, rgba(255, 255, 255, 0) 28%, rgba(255, 255, 255, 0.24) 48%, rgba(255, 255, 255, 0) 68%);
    transform: translateX(-110%);
    pointer-events: none;
  }

  .polaroid.is-developing .photo-sheen {
    animation: dp-sheen var(--_develop-ms, 1380ms) var(--_ease-out) forwards;
  }

  @keyframes dp-sheen {
    0% { transform: translateX(-110%); }
    100% { transform: translateX(115%); }
  }

  .polaroid-chin {
    margin-top: 9px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    min-height: 22px;
  }

  .polaroid-caption {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.01em;
    color: #25262a;
    opacity: 0.25;
    transition: opacity 420ms var(--_ease-out);
  }

  .polaroid.is-developed .polaroid-caption {
    opacity: 1;
  }

  .polaroid-meta {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-family: "Geist Mono", ui-monospace, monospace;
    font-variant-numeric: tabular-nums;
    font-size: 10px;
    color: #6b6d72;
  }

  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #e59a24;
    transition: background-color 220ms var(--_ease-out);
  }

  .polaroid.is-developed .status-dot {
    background: #27a468;
  }

  /* Primary Cut Button */
  .camera-actions {
    width: 100%;
    max-width: 224px;
    display: flex;
    gap: 8px;
  }

  .cut-btn {
    width: 100%;
    min-height: 38px;
    padding: 8px 14px;
    border-radius: 10px;
    border: 1px solid transparent;
    background: var(--_accent);
    color: #ffffff;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    cursor: pointer;
    box-shadow: 0 4px 12px -4px color-mix(in srgb, var(--_accent) 55%, transparent);
    transition:
      transform 140ms var(--_ease-out),
      background-color 180ms var(--_ease-out),
      opacity 180ms var(--_ease-out),
      box-shadow 180ms var(--_ease-out);
  }

  .cut-btn:disabled {
    background: var(--_subtle);
    color: var(--_muted);
    border-color: var(--_line);
    box-shadow: none;
    cursor: not-allowed;
  }

  .cut-btn:not(:disabled):active {
    transform: scale(0.97);
  }

  .cut-btn:focus-visible {
    outline: 2px solid var(--_ink);
    outline-offset: 2px;
  }

  .cut-btn.is-ready-pop {
    animation: dp-ready-pop 280ms var(--_ease-spring);
  }

  @keyframes dp-ready-pop {
    0% { transform: scale(0.94); }
    100% { transform: scale(1); }
  }

  /* ---------- Right: Sticker Collection Stack ---------- */
  .board-col {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }

  .board-head {
    min-height: 28px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .board-title-wrap {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }

  .board-count {
    font-family: "Geist Mono", ui-monospace, monospace;
    font-variant-numeric: tabular-nums;
    font-size: 12px;
    color: var(--_muted);
  }

  .clear-btn {
    padding: 5px 10px;
    border-radius: 8px;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_ink);
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 140ms var(--_ease-out), transform 120ms var(--_ease-out), opacity 140ms var(--_ease-out);
  }

  .clear-btn:active {
    transform: scale(0.97);
  }

  .clear-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .clear-btn:focus-visible {
    outline: 2px solid var(--_ink);
    outline-offset: 2px;
  }

  .sticker-mat {
    position: relative;
    flex: 1 1 auto;
    min-height: 360px;
    border-radius: calc(var(--_radius) - 4px);
    background-color: var(--_subtle);
    background-image: radial-gradient(var(--_dot) 1px, transparent 1px);
    background-size: 16px 16px;
    border: 1px solid var(--_line);
    overflow: hidden;
    touch-action: none;
    user-select: none;
  }

  .mat-empty {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 20px;
    text-align: center;
    color: var(--_muted);
    font-size: 13px;
    pointer-events: none;
  }

  .mat-empty[hidden] {
    display: none;
  }

  /* Die-cut Sticker Node */
  .sticker {
    position: absolute;
    top: 0;
    left: 0;
    width: 106px;
    height: 106px;
    display: grid;
    place-items: center;
    cursor: grab;
    touch-action: none;
    transform-origin: center center;
    filter: drop-shadow(0 5px 8px rgba(17, 18, 20, 0.20)) drop-shadow(0 1px 2px rgba(17, 18, 20, 0.14));
    transition: filter 160ms var(--_ease-out);
    will-change: transform;
  }

  :host([theme="dark"]) .sticker {
    filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.56)) drop-shadow(0 1px 3px rgba(0, 0, 0, 0.42));
  }

  .sticker svg {
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .sticker.is-dragging {
    cursor: grabbing;
    filter: drop-shadow(0 16px 20px rgba(17, 18, 20, 0.28)) drop-shadow(0 4px 6px rgba(17, 18, 20, 0.18));
  }

  :host([theme="dark"]) .sticker.is-dragging {
    filter: drop-shadow(0 20px 26px rgba(0, 0, 0, 0.72)) drop-shadow(0 4px 8px rgba(0, 0, 0, 0.48));
  }

  .sticker.is-settling {
    transition: transform 220ms var(--_ease-spring), filter 180ms var(--_ease-out);
  }

  .sticker[data-selected="true"]::before {
    content: "";
    position: absolute;
    inset: -4px;
    border-radius: 18px;
    border: 1.5px dashed color-mix(in srgb, var(--_accent) 72%, transparent);
    pointer-events: none;
  }

  .sticker:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 4px;
    border-radius: 16px;
  }

  .rot-handle {
    position: absolute;
    top: -10px;
    right: -10px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 1.5px solid #ffffff;
    background: var(--_accent);
    color: #ffffff;
    display: grid;
    place-items: center;
    padding: 0;
    cursor: alias;
    box-shadow: 0 3px 8px rgba(17, 18, 20, 0.28);
    opacity: 0;
    pointer-events: none;
    transform: scale(0.92);
    transition: opacity 140ms var(--_ease-out), transform 140ms var(--_ease-out);
  }

  .sticker[data-selected="true"] .rot-handle,
  .sticker:focus-visible .rot-handle {
    opacity: 1;
    pointer-events: auto;
    transform: scale(1);
  }

  /* Board bottom bar */
  .board-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 32px;
    padding: 4px 2px 0;
    font-size: 12px;
    color: var(--_muted);
  }

  .sel-info {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .sel-controls {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .mini-btn {
    height: 28px;
    padding: 0 9px;
    border-radius: 7px;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_ink);
    font-family: inherit;
    font-size: 12px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    cursor: pointer;
    transition: background-color 140ms var(--_ease-out), transform 120ms var(--_ease-out), opacity 140ms var(--_ease-out);
  }

  .mini-btn:active {
    transform: scale(0.96);
  }

  .mini-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .mini-btn:focus-visible {
    outline: 2px solid var(--_ink);
    outline-offset: 2px;
  }

  /* Flying ghost layer */
  .fly-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 40;
    overflow: visible;
  }

  .fly-sticker {
    position: absolute;
    top: 0;
    left: 0;
    width: 106px;
    height: 106px;
    filter: drop-shadow(0 16px 22px rgba(17, 18, 20, 0.28));
    will-change: transform, opacity;
  }

  .fly-sticker svg {
    width: 100%;
    height: 100%;
    display: block;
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
    .shutter-btn:not(:disabled):hover {
      filter: brightness(1.06);
      transform: scale(1.04);
    }
    .cut-btn:not(:disabled):hover {
      filter: brightness(1.06);
    }
    .clear-btn:not(:disabled):hover,
    .mini-btn:not(:disabled):hover {
      background: var(--_subtle);
    }
    .sticker:hover {
      filter: drop-shadow(0 10px 14px rgba(17, 18, 20, 0.24)) drop-shadow(0 2px 4px rgba(17, 18, 20, 0.16));
    }
    :host([theme="dark"]) .sticker:hover {
      filter: drop-shadow(0 12px 18px rgba(0, 0, 0, 0.66)) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.44));
    }
  }

  @media (max-width: 680px) {
    .shell {
      grid-template-columns: minmax(0, 1fr);
      padding: 14px;
      gap: 14px;
    }
    .sticker-mat {
      min-height: 272px;
      height: 272px;
    }
    .sticker,
    .fly-sticker {
      width: 90px;
      height: 90px;
    }
    .board-foot {
      flex-wrap: wrap;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .polaroid,
    .photo-art,
    .photo-veil,
    .polaroid-caption,
    .sticker,
    .shutter-btn,
    .cut-btn,
    .rot-handle {
      transition-duration: 0.01ms !important;
      animation-duration: 0.01ms !important;
    }
  }

  :host([reduced-motion]) .polaroid,
  :host([reduced-motion]) .photo-art,
  :host([reduced-motion]) .photo-veil,
  :host([reduced-motion]) .polaroid-caption,
  :host([reduced-motion]) .sticker,
  :host([reduced-motion]) .shutter-btn,
  :host([reduced-motion]) .cut-btn,
  :host([reduced-motion]) .rot-handle {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
`;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

class DpPolaroidStickerStack extends HTMLElement {
  static get observedAttributes() {
    return ["film", "develop", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._initialized = false;
    this._connAbort = null;
    this._ro = null;

    this._timers = new Set();
    this._flyRafId = 0;
    this._initRafId = 0;
    this._popRafs = new Set();
    this._replayToken = 0;

    this._sceneCursor = 2; // 初始栈放 2 张贴纸，下一拍从第 3 张开始
    this._shotCount = 2;
    this._topZ = 10;
    this._nextStickerId = 1;
    this._selectedId = null;

    this._printState = "idle"; // idle | ejecting | developing | ready | cutting
    this._currentPrint = null; // { sceneId, filmKey, code }
    this._stickers = []; // [{ id, sceneId, filmKey, x, y, rotate, z, rx, ry }]
    this._drag = null;
    this._seeded = false;
  }

  connectedCallback() {
    if (!this._initialized) {
      this._buildDom();
      this._bindShadowEvents();
      this._initialized = true;
    }

    if (this._connAbort) this._connAbort.abort();
    this._connAbort = new AbortController();
    const { signal } = this._connAbort;

    window.addEventListener("keydown", (e) => this._onWindowKeydown(e), { signal });
    window.addEventListener("pointermove", (e) => this._onPointerMove(e), { signal });
    window.addEventListener("pointerup", (e) => this._onPointerUp(e), { signal });
    window.addEventListener("pointercancel", (e) => this._onPointerUp(e), { signal });

    if (typeof ResizeObserver !== "undefined" && this._els?.mat) {
      if (this._ro) this._ro.disconnect();
      this._ro = new ResizeObserver(() => this._clampAllStickers());
      this._ro.observe(this._els.mat);
    }

    this._syncFilmAndSpeed();

    if (this._initRafId) {
      cancelAnimationFrame(this._initRafId);
      this._initRafId = 0;
    }
    if (!this._seeded) {
      this._initRafId = requestAnimationFrame(() => {
        this._initRafId = 0;
        if (!this.isConnected) return;
        this._seedInitialStickers();
      });
    } else {
      this._initRafId = requestAnimationFrame(() => {
        this._initRafId = 0;
        if (!this.isConnected) return;
        this._clampAllStickers();
      });
    }
  }

  disconnectedCallback() {
    this._replayToken++;
    this._clearAllTimers();
    if (this._flyRafId) {
      cancelAnimationFrame(this._flyRafId);
      this._flyRafId = 0;
    }
    if (this._initRafId) {
      cancelAnimationFrame(this._initRafId);
      this._initRafId = 0;
      if (this._stickers.length === 0) this._seeded = false;
    }
    for (const id of this._popRafs) cancelAnimationFrame(id);
    this._popRafs.clear();
    if (this._connAbort) {
      this._connAbort.abort();
      this._connAbort = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    this._cancelDrag();
    if (this._els?.flyLayer) {
      this._els.flyLayer.replaceChildren();
    }
  }

  attributeChangedCallback(name) {
    if (!this._initialized) return;
    if (name === "film" || name === "develop") {
      this._syncFilmAndSpeed();
    }
  }

  _prefersReducedMotion() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  _getFilmKey() {
    const raw = (this.getAttribute("film") || "classic").trim();
    return Object.hasOwn(FILM_STYLES, raw) ? raw : "classic";
  }

  _getSpeedKey() {
    const raw = (this.getAttribute("develop") || "normal").trim();
    return Object.hasOwn(DEVELOP_SPEEDS, raw) ? raw : "normal";
  }

  _schedule(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      fn();
    }, ms);
    this._timers.add(id);
    return id;
  }

  _clearAllTimers() {
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
  }

  _announce(msg) {
    if (this._els?.live) {
      this._els.live.textContent = "";
      this._schedule(() => {
        if (this._els?.live) this._els.live.textContent = msg;
      }, 20);
    }
  }

  _buildDom() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = CSS;

    const shell = document.createElement("div");
    shell.className = "shell";
    shell.setAttribute("part", "shell");
    shell.innerHTML = `
      <section class="camera-col" aria-label="拍立得相机">
        <div class="col-head">
          <h2 class="col-title">拍立得相机</h2>
          <span class="kbd-hint">按 <kbd class="kbd">Space</kbd> 快门</span>
        </div>

        <div class="camera-rig">
          <div class="camera" data-role="camera">
            <div class="cam-top">
              <div class="viewfinder" aria-hidden="true"></div>
              <div class="flash-unit" aria-hidden="true"></div>
              <div class="flash-burst" aria-hidden="true"></div>
              <div class="counter-pill" data-role="counter" aria-label="已拍摄张数">02</div>
              <div class="rainbow" aria-hidden="true">
                <span></span><span></span><span></span><span></span><span></span>
              </div>
              <div class="cam-lens" aria-hidden="true">
                <div class="lens-ring">
                  <div class="lens-core"></div>
                  <span class="lens-glint"></span>
                  <span class="lens-glint-sm"></span>
                </div>
              </div>
              <button
                type="button"
                class="shutter-btn"
                data-role="shutter"
                aria-label="按下快门拍摄拍立得"
                title="按下快门（Space）"
              ></button>
            </div>
            <div class="cam-chin">
              <div class="eject-slot" aria-hidden="true"></div>
            </div>
          </div>

          <div class="eject-stage" data-role="eject-stage" data-dp-clip-ok="1">
            <div class="slot-idle" data-role="slot-idle">
              <svg class="slot-idle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="4" y="4" width="16" height="16" rx="2.5"></rect>
                <rect x="7" y="7" width="10" height="8" rx="1"></rect>
                <path d="M9 18h6"></path>
              </svg>
              <span>点击快门出片显影</span>
            </div>

            <article class="polaroid" data-role="polaroid" aria-label="拍立得相纸" hidden>
              <div class="photo-window" data-dp-clip-ok="1">
                <div class="photo-art" data-role="photo-art"></div>
                <div class="photo-veil" aria-hidden="true"></div>
                <div class="photo-sheen" aria-hidden="true"></div>
              </div>
              <div class="polaroid-chin">
                <span class="polaroid-caption" data-role="polaroid-caption"></span>
                <span class="polaroid-meta">
                  <span class="status-dot" aria-hidden="true"></span>
                  <span data-role="polaroid-code">#01</span>
                </span>
              </div>
            </article>
          </div>
        </div>

        <div class="camera-actions">
          <button type="button" class="cut-btn" data-role="cut-btn" disabled>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="6" cy="6" r="3"></circle>
              <circle cx="6" cy="18" r="3"></circle>
              <line x1="20" y1="4" x2="8.12" y2="15.88"></line>
              <line x1="14.47" y1="14.48" x2="20" y2="20"></line>
              <line x1="8.12" y1="8.12" x2="12" y2="12"></line>
            </svg>
            <span data-role="cut-label">先拍一张相纸</span>
          </button>
        </div>
      </section>

      <section class="board-col" aria-label="贴纸收集堆">
        <div class="board-head">
          <div class="board-title-wrap">
            <h2 class="col-title">贴纸收集堆</h2>
            <span class="board-count" data-role="board-count">0 张</span>
          </div>
          <button type="button" class="clear-btn" data-role="clear-btn">清空重拍</button>
        </div>

        <div class="sticker-mat" data-role="mat" data-dp-clip-ok="1" role="region" aria-label="可拖动贴纸画板">
          <div class="mat-empty" data-role="mat-empty" hidden>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M15 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V9z"></path>
              <path d="M15 3v4a2 2 0 0 0 2 2h4"></path>
            </svg>
            <span>拍一张拍立得，裁成白边贴纸放进这里</span>
          </div>
        </div>

        <div class="board-foot">
          <span class="sel-info" data-role="sel-info">拖动移位 · 点击置顶 · 按钮或 [ ] 微旋</span>
          <div class="sel-controls">
            <button type="button" class="mini-btn" data-role="rot-left" aria-label="逆时针微旋 12 度" disabled>↺</button>
            <button type="button" class="mini-btn" data-role="rot-right" aria-label="顺时针微旋 12 度" disabled>↻</button>
            <button type="button" class="mini-btn" data-role="to-front" aria-label="置顶选中贴纸" disabled>置顶</button>
          </div>
        </div>
      </section>

      <div class="fly-layer" data-role="fly-layer" aria-hidden="true"></div>
      <div class="sr-only" aria-live="polite" data-role="live"></div>
    `;

    root.replaceChildren(style, shell);
    const q = (r) => root.querySelector(`[data-role="${r}"]`);
    this._els = {
      shell,
      camera: q("camera"),
      counter: q("counter"),
      shutter: q("shutter"),
      ejectStage: q("eject-stage"),
      slotIdle: q("slot-idle"),
      polaroid: q("polaroid"),
      photoArt: q("photo-art"),
      polaroidCaption: q("polaroid-caption"),
      polaroidCode: q("polaroid-code"),
      cutBtn: q("cut-btn"),
      cutLabel: q("cut-label"),
      boardCount: q("board-count"),
      clearBtn: q("clear-btn"),
      mat: q("mat"),
      matEmpty: q("mat-empty"),
      selInfo: q("sel-info"),
      rotLeft: q("rot-left"),
      rotRight: q("rot-right"),
      toFront: q("to-front"),
      flyLayer: q("fly-layer"),
      live: q("live"),
    };
  }

  _bindShadowEvents() {
    this._els.shutter.addEventListener("click", () => this.shoot());
    this._els.cutBtn.addEventListener("click", () => this.cutSticker());
    this._els.clearBtn.addEventListener("click", () => this.clearStack());
    this._els.rotLeft.addEventListener("click", () => this._nudgeSelectedRotation(-12));
    this._els.rotRight.addEventListener("click", () => this._nudgeSelectedRotation(12));
    this._els.toFront.addEventListener("click", () => {
      if (this._selectedId) this._bringToFront(this._selectedId, true);
    });

    this._els.mat.addEventListener("pointerdown", (e) => {
      if (e.target === this._els.mat) {
        this._selectSticker(null);
      }
    });
  }

  _syncFilmAndSpeed() {
    const filmKey = this._getFilmKey();
    const speedKey = this._getSpeedKey();
    const film = FILM_STYLES[filmKey];
    const speed = DEVELOP_SPEEDS[speedKey];

    this._els.shell.style.setProperty("--_eject-ms", `${speed.ejectMs}ms`);
    this._els.shell.style.setProperty("--_develop-ms", `${speed.developMs}ms`);
    this._els.shell.style.setProperty("--_film-filter", film.filter);
    if (this._els.polaroid && this._printState === "idle") {
      this._els.polaroid.style.background = film.paper;
    }
  }

  _matMetrics() {
    const w = this._els.mat.clientWidth || 380;
    const h = this._els.mat.clientHeight || 340;
    const size = w < 360 ? 90 : 106;
    return { w, h, size, pad: 10 };
  }

  _seedInitialStickers() {
    this._seeded = true;
    if (this._stickers.length > 0) return;
    const { w, h, size } = this._matMetrics();
    const filmKey = this._getFilmKey();
    const presets = [
      { sceneId: "lighthouse", rx: 0.24, ry: 0.34, rotate: -8 },
      { sceneId: "vinyl", rx: 0.62, ry: 0.56, rotate: 9 },
    ];
    for (const p of presets) {
      const x = clamp(Math.round(p.rx * (w - size)), 10, Math.max(10, w - size - 10));
      const y = clamp(Math.round(p.ry * (h - size)), 10, Math.max(10, h - size - 10));
      this._mountSticker({ sceneId: p.sceneId, filmKey, x, y, rotate: p.rotate, animatePop: false });
    }
    this._updateBoardMeta();
  }

  _onWindowKeydown(e) {
    if (e.code !== "Space" || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const path = typeof e.composedPath === "function" ? e.composedPath() : [e.target];
    const topTarget = path[0];
    if (topTarget && topTarget instanceof HTMLElement) {
      const tag = topTarget.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        tag === "BUTTON" ||
        tag === "A" ||
        topTarget.isContentEditable ||
        topTarget.classList.contains("sticker")
      ) {
        return;
      }
    }
    e.preventDefault();
    this.shoot();
  }

  /** 触发快门：闪光微反馈 -> 相纸从槽口吐出 -> 化学显影 */
  shoot() {
    if (this._printState === "ejecting" || this._printState === "cutting") return;
    this._clearPrintTimersOnly();

    const sceneId = SCENE_ORDER[this._sceneCursor % SCENE_ORDER.length];
    this._sceneCursor++;
    this._shotCount++;

    const scene = Object.hasOwn(SCENES, sceneId) ? SCENES[sceneId] : SCENES.lighthouse;
    const filmKey = this._getFilmKey();
    const film = FILM_STYLES[filmKey];
    const speed = DEVELOP_SPEEDS[this._getSpeedKey()];
    const reduced = this._prefersReducedMotion();

    this._currentPrint = {
      sceneId: scene.id,
      filmKey,
      code: `#${String(this._shotCount).padStart(2, "0")}`,
    };

    // Counter & Shutter pulse
    this._els.counter.textContent = String(this._shotCount).padStart(2, "0");
    this._els.shutter.classList.add("is-pressed");
    this._schedule(() => this._els.shutter.classList.remove("is-pressed"), 140);

    // Flash micro-feedback
    if (!reduced) {
      this._els.camera.classList.remove("is-flashing");
      void this._els.camera.offsetWidth;
      this._els.camera.classList.add("is-flashing");
      this._schedule(() => this._els.camera.classList.remove("is-flashing"), 380);
    }

    // Prepare Polaroid paper
    const card = this._els.polaroid;
    card.hidden = false;
    card.style.background = film.paper;
    card.style.setProperty("--_film-filter", film.filter);
    card.classList.remove("is-ejected", "is-developing", "is-developed", "is-leaving");
    this._els.slotIdle.hidden = true;
    this._els.photoArt.innerHTML = scene.photoSvg;
    this._els.polaroidCaption.textContent = scene.caption;
    this._els.polaroidCode.textContent = this._currentPrint.code;

    this._printState = "ejecting";
    this._syncActionButton();

    this.dispatchEvent(
      new CustomEvent("dp-shoot", {
        bubbles: true,
        composed: true,
        detail: { index: this._shotCount, sceneId: scene.id, caption: scene.caption },
      })
    );
    this._announce(`已按下快门，正在吐出相纸：${scene.caption}`);

    // Trigger slide-out from slot
    void card.offsetWidth;
    card.classList.add("is-ejected");

    if (reduced) {
      card.classList.add("is-developed");
      this._printState = "ready";
      this._syncActionButton();
      this._emitDevelop(scene);
      return;
    }

    const devStartDelay = Math.round(speed.ejectMs * 0.55);
    this._schedule(() => {
      if (!this._currentPrint || this._printState === "cutting") return;
      this._printState = "developing";
      this._syncActionButton();
      card.classList.add("is-developing");
      // Kick off CSS transition to developed state
      void card.offsetWidth;
      card.classList.add("is-developed");

      this._schedule(() => {
        if (!this._currentPrint || this._printState === "cutting") return;
        card.classList.remove("is-developing");
        this._printState = "ready";
        this._syncActionButton(true);
        this._emitDevelop(scene);
      }, speed.developMs);
    }, devStartDelay);
  }

  _clearPrintTimersOnly() {
    this._clearAllTimers();
    if (this._flyRafId) {
      cancelAnimationFrame(this._flyRafId);
      this._flyRafId = 0;
    }
    for (const id of this._popRafs) cancelAnimationFrame(id);
    this._popRafs.clear();
    this._els.flyLayer.replaceChildren();
  }

  _emitDevelop(scene) {
    this.dispatchEvent(
      new CustomEvent("dp-develop", {
        bubbles: true,
        composed: true,
        detail: { index: this._shotCount, sceneId: scene.id, caption: scene.caption },
      })
    );
    this._announce(`${scene.caption} 显影完成，可裁成白边贴纸`);
  }

  _syncActionButton(popReady = false) {
    const btn = this._els.cutBtn;
    const label = this._els.cutLabel;
    btn.classList.remove("is-ready-pop");
    if (this._printState === "ready") {
      btn.disabled = false;
      label.textContent = "裁成白边贴纸";
      if (popReady && !this._prefersReducedMotion()) {
        void btn.offsetWidth;
        btn.classList.add("is-ready-pop");
      }
    } else if (this._printState === "ejecting") {
      btn.disabled = true;
      label.textContent = "相纸吐出中…";
    } else if (this._printState === "developing") {
      btn.disabled = true;
      label.textContent = "显影中…";
    } else if (this._printState === "cutting") {
      btn.disabled = true;
      label.textContent = "裁切入堆中…";
    } else {
      btn.disabled = true;
      label.textContent = "先拍一张相纸";
    }
    this._els.clearBtn.disabled = this._stickers.length === 0 && !this._currentPrint;
  }

  /** 将显影完成的拍立得一键裁成白边贴纸并飞落进收集堆 */
  cutSticker() {
    if (this._printState !== "ready" || !this._currentPrint) return;
    const { sceneId, filmKey } = this._currentPrint;
    const scene = Object.hasOwn(SCENES, sceneId) ? SCENES[sceneId] : SCENES.lighthouse;
    const film = Object.hasOwn(FILM_STYLES, filmKey) ? FILM_STYLES[filmKey] : FILM_STYLES.classic;

    this._printState = "cutting";
    this._syncActionButton();

    // Compute natural scattered landing spot in sticker mat
    const { w, h, size, pad } = this._matMetrics();
    const count = this._stickers.length;
    const cols = Math.max(2, Math.floor((w - pad * 2) / (size * 0.85)));
    const col = count % cols;
    const row = Math.floor(count / cols) % 3;
    const jitterX = ((count * 37) % 29) - 14;
    const jitterY = ((count * 53) % 25) - 12;
    const spanX = Math.max(1, w - size - pad * 2);
    const spanY = Math.max(1, h - size - pad * 2);
    const baseX = pad + ((col + 0.5) / cols) * spanX - size * 0.25 + jitterX;
    const baseY = pad + ((row + 0.5) / 3) * spanY - size * 0.15 + jitterY;
    const targetX = clamp(Math.round(baseX), pad, Math.max(pad, w - size - pad));
    const targetY = clamp(Math.round(baseY), pad, Math.max(pad, h - size - pad));
    const angles = [-10, 7, -5, 11, -8, 6];
    const targetRot = angles[count % angles.length];

    // Fade out spent Polaroid card
    this._els.polaroid.classList.add("is-leaving");

    const finishDrop = () => {
      this._els.polaroid.hidden = true;
      this._els.polaroid.classList.remove("is-ejected", "is-developed", "is-leaving");
      this._els.slotIdle.hidden = false;
      this._currentPrint = null;
      this._printState = "idle";

      const st = this._mountSticker({
        sceneId: scene.id,
        filmKey,
        x: targetX,
        y: targetY,
        rotate: targetRot,
        animatePop: !this._prefersReducedMotion(),
      });
      this._selectSticker(st.id);
      this._updateBoardMeta();
      this._syncActionButton();

      this.dispatchEvent(
        new CustomEvent("dp-sticker-add", {
          bubbles: true,
          composed: true,
          detail: { id: st.id, sceneId: scene.id, caption: scene.caption, count: this._stickers.length },
        })
      );
      this._announce(`已将 ${scene.caption} 裁成白边贴纸并加入收集堆，共 ${this._stickers.length} 张`);
    };

    if (this._prefersReducedMotion()) {
      finishDrop();
      return;
    }

    // Measure flight start (from Polaroid photo center) & end (target sticker in mat)
    const shellRect = this._els.shell.getBoundingClientRect();
    const photoRect = this._els.photoArt.getBoundingClientRect();
    const matRect = this._els.mat.getBoundingClientRect();

    const startX = photoRect.left - shellRect.left + (photoRect.width - size) / 2;
    const startY = photoRect.top - shellRect.top + (photoRect.height - size) / 2;
    const endX = matRect.left - shellRect.left + targetX;
    const endY = matRect.top - shellRect.top + targetY;

    const ghost = document.createElement("div");
    ghost.className = "fly-sticker";
    ghost.style.filter =
      film.filter !== "none"
        ? `${film.filter} drop-shadow(0 16px 22px rgba(17, 18, 20, 0.28))`
        : "drop-shadow(0 16px 22px rgba(17, 18, 20, 0.28))";
    ghost.innerHTML = scene.stickerSvg;
    this._els.flyLayer.replaceChildren(ghost);

    const duration = 460;
    const t0 = performance.now();
    const tick = (now) => {
      const rawT = clamp((now - t0) / duration, 0, 1);
      const p = easeOutCubic(rawT);
      const arc = -46 * Math.sin(Math.PI * rawT);
      const cx = startX + (endX - startX) * p;
      const cy = startY + (endY - startY) * p + arc;
      const rot = targetRot * p;
      const scale = 1.06 - 0.06 * p;
      ghost.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      if (rawT < 1) {
        this._flyRafId = requestAnimationFrame(tick);
      } else {
        this._flyRafId = 0;
        ghost.remove();
        finishDrop();
      }
    };
    this._flyRafId = requestAnimationFrame(tick);
  }

  _mountSticker({ sceneId, filmKey, x, y, rotate, animatePop }) {
    const scene = Object.hasOwn(SCENES, sceneId) ? SCENES[sceneId] : SCENES.lighthouse;
    const film = Object.hasOwn(FILM_STYLES, filmKey) ? FILM_STYLES[filmKey] : FILM_STYLES.classic;
    const id = `stk-${this._nextStickerId++}`;
    const z = ++this._topZ;

    const node = document.createElement("div");
    node.className = "sticker";
    node.dataset.id = id;
    node.tabIndex = 0;
    node.setAttribute("role", "group");
    node.setAttribute("aria-label", `白边贴纸：${scene.caption}，拖动移位，方向键微调，[ 或 ] 旋转，回车置顶`);
    node.style.zIndex = String(z);

    const artWrap = document.createElement("div");
    artWrap.style.width = "100%";
    artWrap.style.height = "100%";
    if (film.filter !== "none") artWrap.style.filter = film.filter;
    artWrap.innerHTML = scene.stickerSvg;

    const rotBtn = document.createElement("button");
    rotBtn.type = "button";
    rotBtn.className = "rot-handle";
    rotBtn.setAttribute("aria-label", `旋转 ${scene.caption} 贴纸`);
    rotBtn.title = "拖动或点击微旋";
    rotBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>`;

    node.append(artWrap, rotBtn);

    const rec = { id, sceneId: scene.id, filmKey, caption: scene.caption, x, y, rotate, z, node };
    this._stickers.push(rec);
    this._els.mat.appendChild(node);

    this._applyStickerTransform(rec, animatePop ? 1.07 : 1);
    if (animatePop) {
      node.classList.add("is-settling");
      const popId = requestAnimationFrame(() => {
        this._popRafs.delete(popId);
        if (!this.isConnected || !node.isConnected) return;
        this._applyStickerTransform(rec, 1);
        this._schedule(() => {
          if (node.isConnected) node.classList.remove("is-settling");
        }, 240);
      });
      this._popRafs.add(popId);
    }

    node.addEventListener("pointerdown", (e) => this._onStickerPointerDown(e, rec));
    node.addEventListener("keydown", (e) => this._onStickerKeydown(e, rec));
    rotBtn.addEventListener("pointerdown", (e) => this._onRotatePointerDown(e, rec));

    return rec;
  }

  _applyStickerTransform(rec, scale = 1, extraTilt = 0) {
    rec.node.style.transform = `translate3d(${rec.x}px, ${rec.y}px, 0) rotate(${(rec.rotate + extraTilt).toFixed(1)}deg) scale(${scale})`;
  }

  _bringToFront(id, announce = false) {
    const rec = this._stickers.find((s) => s.id === id);
    if (!rec) return;
    rec.z = ++this._topZ;
    rec.node.style.zIndex = String(rec.z);
    this._selectSticker(id);
    if (!this._prefersReducedMotion()) {
      rec.node.classList.add("is-settling");
      this._applyStickerTransform(rec, 1.05);
      this._schedule(() => {
        this._applyStickerTransform(rec, 1);
        this._schedule(() => rec.node.classList.remove("is-settling"), 220);
      }, 90);
    }
    if (announce) this._announce(`已将 ${rec.caption} 贴纸置顶`);
  }

  _selectSticker(id) {
    this._selectedId = id;
    for (const s of this._stickers) {
      s.node.dataset.selected = s.id === id ? "true" : "false";
    }
    this._updateSelectionBar();
  }

  _updateSelectionBar() {
    const rec = this._stickers.find((s) => s.id === this._selectedId);
    const has = Boolean(rec);
    this._els.rotLeft.disabled = !has;
    this._els.rotRight.disabled = !has;
    this._els.toFront.disabled = !has;
    if (rec) {
      const deg = Math.round(rec.rotate);
      this._els.selInfo.textContent = `${rec.caption} · ${deg > 0 ? `+${deg}` : deg}°`;
    } else {
      this._els.selInfo.textContent = "拖动移位 · 点击置顶 · 按钮或 [ ] 微旋";
    }
  }

  _updateBoardMeta() {
    const n = this._stickers.length;
    this._els.boardCount.textContent = `${n} 张`;
    this._els.matEmpty.hidden = n > 0;
    this._els.clearBtn.disabled = n === 0 && !this._currentPrint;
    this._updateSelectionBar();
  }

  _nudgeSelectedRotation(delta) {
    const rec = this._stickers.find((s) => s.id === this._selectedId);
    if (!rec) return;
    rec.rotate = ((rec.rotate + delta + 180) % 360 + 360) % 360 - 180;
    rec.node.classList.add("is-settling");
    this._applyStickerTransform(rec, 1);
    this._schedule(() => rec.node.classList.remove("is-settling"), 220);
    this._updateSelectionBar();
    this._emitStickerMove(rec);
  }

  _onStickerPointerDown(e, rec) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest(".rot-handle")) return;
    e.preventDefault();
    this._bringToFront(rec.id, false);
    rec.node.classList.remove("is-settling");
    rec.node.classList.add("is-dragging");
    try {
      rec.node.setPointerCapture(e.pointerId);
    } catch {}

    this._drag = {
      mode: "move",
      rec,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      origX: rec.x,
      origY: rec.y,
    };
    this._applyStickerTransform(rec, 1.06);
  }

  _onRotatePointerDown(e, rec) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    e.stopPropagation();
    this._bringToFront(rec.id, false);
    const rect = rec.node.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    this._drag = {
      mode: "rotate",
      rec,
      pointerId: e.pointerId,
      cx,
      cy,
      startAngle,
      origRot: rec.rotate,
      moved: false,
    };
  }

  _onPointerMove(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.pointerId) return;

    if (d.mode === "move") {
      const { w, h, size, pad } = this._matMetrics();
      const dx = e.clientX - d.startClientX;
      const dy = e.clientY - d.startClientY;
      const vx = e.clientX - d.lastClientX;
      d.lastClientX = e.clientX;
      d.rec.x = clamp(Math.round(d.origX + dx), pad, Math.max(pad, w - size - pad));
      d.rec.y = clamp(Math.round(d.origY + dy), pad, Math.max(pad, h - size - pad));
      const tilt = this._prefersReducedMotion() ? 0 : clamp(vx * 0.45, -7, 7);
      this._applyStickerTransform(d.rec, 1.06, tilt);
    } else if (d.mode === "rotate") {
      const curAngle = (Math.atan2(e.clientY - d.cy, e.clientX - d.cx) * 180) / Math.PI;
      const delta = curAngle - d.startAngle;
      if (Math.abs(delta) > 3) d.moved = true;
      d.rec.rotate = Math.round(((d.origRot + delta + 180) % 360 + 360) % 360 - 180);
      this._applyStickerTransform(d.rec, 1.03);
      this._updateSelectionBar();
    }
  }

  _onPointerUp(e) {
    const d = this._drag;
    if (!d || (e && e.pointerId !== d.pointerId)) return;
    this._drag = null;

    if (d.mode === "rotate" && !d.moved) {
      this._nudgeSelectedRotation(12);
      return;
    }

    d.rec.node.classList.remove("is-dragging");
    d.rec.node.classList.add("is-settling");
    this._applyStickerTransform(d.rec, 1);
    this._schedule(() => d.rec.node.classList.remove("is-settling"), 220);
    this._updateSelectionBar();
    this._emitStickerMove(d.rec);
  }

  _cancelDrag() {
    if (!this._drag) return;
    const { rec } = this._drag;
    this._drag = null;
    rec.node.classList.remove("is-dragging", "is-settling");
    this._applyStickerTransform(rec, 1);
  }

  _onStickerKeydown(e, rec) {
    const step = e.shiftKey ? 26 : 12;
    const { w, h, size, pad } = this._matMetrics();
    let handled = true;

    if (e.key === "ArrowLeft") rec.x = clamp(rec.x - step, pad, Math.max(pad, w - size - pad));
    else if (e.key === "ArrowRight") rec.x = clamp(rec.x + step, pad, Math.max(pad, w - size - pad));
    else if (e.key === "ArrowUp") rec.y = clamp(rec.y - step, pad, Math.max(pad, h - size - pad));
    else if (e.key === "ArrowDown") rec.y = clamp(rec.y + step, pad, Math.max(pad, h - size - pad));
    else if (e.key === "[" || e.key === "q" || e.key === "Q") {
      this._selectSticker(rec.id);
      this._nudgeSelectedRotation(-10);
      e.preventDefault();
      e.stopPropagation();
      return;
    } else if (e.key === "]" || e.key === "e" || e.key === "E") {
      this._selectSticker(rec.id);
      this._nudgeSelectedRotation(10);
      e.preventDefault();
      e.stopPropagation();
      return;
    } else if (e.key === "Enter" || e.key === " ") {
      this._bringToFront(rec.id, true);
      e.preventDefault();
      e.stopPropagation();
      return;
    } else {
      handled = false;
    }

    if (handled) {
      e.preventDefault();
      e.stopPropagation();
      this._selectSticker(rec.id);
      this._applyStickerTransform(rec, 1);
      this._emitStickerMove(rec);
    }
  }

  _emitStickerMove(rec) {
    this.dispatchEvent(
      new CustomEvent("dp-sticker-move", {
        bubbles: true,
        composed: true,
        detail: { id: rec.id, x: rec.x, y: rec.y, rotate: rec.rotate, z: rec.z },
      })
    );
  }

  _clampAllStickers() {
    if (!this._stickers.length) return;
    const { w, h, size, pad } = this._matMetrics();
    for (const rec of this._stickers) {
      rec.x = clamp(rec.x, pad, Math.max(pad, w - size - pad));
      rec.y = clamp(rec.y, pad, Math.max(pad, h - size - pad));
      this._applyStickerTransform(rec, 1);
    }
  }

  /** 清空贴纸收集堆与当前相纸，准备重新拍摄 */
  clearStack() {
    this._replayToken++;
    this._clearPrintTimersOnly();
    this._cancelDrag();

    for (const rec of this._stickers) rec.node.remove();
    this._stickers = [];
    this._selectedId = null;
    this._currentPrint = null;
    this._printState = "idle";
    this._sceneCursor = 0;
    this._shotCount = 0;

    this._els.counter.textContent = "00";
    this._els.polaroid.hidden = true;
    this._els.polaroid.classList.remove("is-ejected", "is-developing", "is-developed", "is-leaving");
    this._els.slotIdle.hidden = false;

    this._updateBoardMeta();
    this._syncActionButton();

    this.dispatchEvent(new CustomEvent("dp-clear", { bubbles: true, composed: true, detail: {} }));
    this._announce("已清空贴纸收集堆，可以重新拍摄");
  }

  /** 演示一次完整拍摄 -> 显影 -> 裁成白边贴纸入堆流程 */
  replay() {
    const token = ++this._replayToken;
    const speed = DEVELOP_SPEEDS[this._getSpeedKey()];
    const reduced = this._prefersReducedMotion();

    this.shoot();
    const waitMs = reduced ? 280 : Math.round(speed.ejectMs * 0.55) + speed.developMs + 340;
    this._schedule(() => {
      if (token !== this._replayToken) return;
      this.cutSticker();
    }, waitMs);
  }
}

if (!customElements.get("dp-polaroid-sticker-stack")) {
  customElements.define("dp-polaroid-sticker-stack", DpPolaroidStickerStack);
}
export default DpPolaroidStickerStack;
