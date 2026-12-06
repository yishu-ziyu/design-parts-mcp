// dp-huddle-room.js — 零依赖原生自定义组件（即时连麦卡）
// 点一下「加入连麦」，单张卡片在原地变形为正在通话的语音房：
// 你的头像以弹簧滑入队列，发言人头像叠加实时音波条，主按钮切换为静音、回应气泡与离开按钮；
// 右侧支持在「独立卡片」与「横向底栏胶囊」两种形态间实时切换。
//
// 属性：
//   layout:         "card" | "dock"                （默认 card）
//   accent:         "coral" | "cobalt" | "forest"  （默认 coral）
//   theme:          "light" | "dark"               （默认 light）
//   avatar-a:       成员 1 头像图片地址
//   avatar-b:       成员 2 头像图片地址
//   avatar-me:      当前用户头像图片地址
//   joined:         布尔属性，是否处于连麦中
//   reduced-motion: 减弱动效
//
// 方法：join()、leave()、toggleJoin()、toggleMute()、react()、replay()
// 事件：
//   dp-join   detail: { joined }
//   dp-mute   detail: { muted }
//   dp-react  detail: { kind }

const REACTION_ICONS = [
  {
    kind: "heart",
    color: "#e24d47",
    svg: `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 13.7 7.1 12.9C3.9 10 1.8 8.1 1.8 5.7A3.2 3.2 0 0 1 5 2.5c1.2 0 2.3.6 3 1.5.7-.9 1.8-1.5 3-1.5a3.2 3.2 0 0 1 3.2 3.2c0 2.4-2.1 4.3-5.3 7.2L8 13.7Z"/></svg>`,
  },
  {
    kind: "spark",
    color: "#d98a1c",
    svg: `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5 9.7 6.3 14.5 8 9.7 9.7 8 14.5 6.3 9.7 1.5 8 6.3 6.3 8 1.5Z"/></svg>`,
  },
  {
    kind: "thumb",
    color: "#2b65f6",
    svg: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 7.2 8 2.4c.7 0 1.5.6 1.5 1.8v2.2h3a1.2 1.2 0 0 1 1.2 1.4l-.8 4.4a1.3 1.3 0 0 1-1.3 1.1H5.5V7.2ZM5.5 7.2H3.2a1 1 0 0 0-1 1v4.1a1 1 0 0 0 1 1h2.3"/></svg>`,
  },
];

const STYLE = `
:host {
  display: inline-block;
  max-width: 100%;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  -webkit-font-smoothing: antialiased;
  --_bg: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #7e7e78);
  --_solid: var(--dp-ink, #141518);
  --_solid-ink: var(--dp-surface, #ffffff);
  --_btn-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.058));
  --_btn-hover: rgba(23, 24, 26, 0.105);
  --_ring: var(--dp-line, rgba(23, 24, 26, 0.08));
  --_accent: var(--dp-accent, #2558e8);
  --_leave: var(--dp-danger, #d94c45);
  --_leave-hover: #c53e37;
  --_live: var(--dp-success, #259b58);
  --_av-fallback-bg: var(--dp-surface-subtle, #ebe9e4);
  --_shadow:
    0 0 0 1px var(--dp-line, rgba(23, 24, 26, 0.05)),
    0 12px 32px -16px rgba(23, 24, 26, 0.13);
}

:host([theme="dark"]) {
  --_bg: var(--dp-surface, #1e1f24);
  --_ink: var(--dp-ink, #f4f4f2);
  --_muted: var(--dp-muted, #8f9096);
  --_solid: var(--dp-ink, #f4f4f2);
  --_solid-ink: var(--dp-surface, #141518);
  --_btn-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.09));
  --_btn-hover: rgba(255, 255, 255, 0.15);
  --_ring: var(--dp-line, rgba(255, 255, 255, 0.14));
  --_accent: var(--dp-accent, #5b8cff);
  --_live: var(--dp-success, #48c97e);
  --_av-fallback-bg: var(--dp-surface-subtle, #2c2d34);
  --_shadow:
    0 0 0 1px var(--dp-line, rgba(255, 255, 255, 0.08)),
    0 18px 40px -16px rgba(0, 0, 0, 0.62);
}

:host([accent="cobalt"]) { --_leave: var(--dp-accent, #2558e8); --_leave-hover: #1d49c8; }
:host([accent="forest"]) { --_leave: var(--dp-success, #25734d); --_leave-hover: #1d5f3f; }

* { box-sizing: border-box; }

.card {
  position: relative;
  width: min(304px, 100%);
  padding: 20px 20px 18px;
  border-radius: var(--dp-radius, 24px);
  border: 0.5px solid var(--_ring);
  background: var(--_bg);
  color: var(--_ink);
  box-shadow: var(--_shadow);
  transition: width 320ms cubic-bezier(0.22, 1, 0.36, 1), padding 320ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 320ms cubic-bezier(0.22, 1, 0.36, 1), background-color 220ms ease;
  user-select: none;
  -webkit-user-select: none;
}

/* 横向悬浮底栏模式 */
:host([layout="dock"]) .card {
  width: min(416px, calc(100vw - 32px));
  padding: 10px 12px 10px 14px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
:host([layout="dock"]) .head { display: none; }

.title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 560;
  letter-spacing: -0.015em;
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}
.status i {
  width: 6.5px;
  height: 6.5px;
  border-radius: 999px;
  background: var(--_live);
  display: block;
}
.card[data-joined="true"] .status { color: var(--_ink); font-weight: 500; }
.card[data-joined="true"] .status i {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--_live) 22%, transparent);
}

/* 头像列：高质感日光胶片头像 + 加入时弹簧滑开 */
.people {
  margin: 18px 0 20px;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 4px;
}
:host([layout="dock"]) .people {
  margin: 0;
  flex: none;
  gap: 0;
}

.person {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  width: 72px;
  transition: width 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease, transform 360ms cubic-bezier(0.22, 1, 0.36, 1), margin 360ms cubic-bezier(0.22, 1, 0.36, 1);
}
:host([layout="dock"]) .person { width: 36px; gap: 0; }
:host([layout="dock"]) .person:not(:first-child) { margin-left: -7px; }

.person.me {
  width: 0;
  opacity: 0;
  transform: scale(0.55);
  overflow: visible;
  pointer-events: none;
}
:host([layout="dock"]) .person.me { margin-left: 0; }
.card[data-joined="true"] .person.me {
  width: 72px;
  opacity: 1;
  transform: scale(1);
  pointer-events: auto;
}
:host([layout="dock"]) .card[data-joined="true"] .person.me { width: 36px; margin-left: -7px; }

.av {
  position: relative;
  width: 56px;
  height: 56px;
  border-radius: 999px;
  background: var(--_av-fallback-bg);
  display: grid;
  place-items: center;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08), inset 0 0 0 1px var(--_ring);
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 240ms ease;
}
:host([layout="dock"]) .av {
  width: 36px;
  height: 36px;
  box-shadow: 0 0 0 2px var(--_bg), inset 0 0 0 1px var(--_ring);
}

.av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 22%;
  display: block;
}
.av img[hidden] { display: none; }
.av .init {
  font-size: 16px;
  font-weight: 560;
  color: var(--_ink);
  letter-spacing: -0.02em;
}
:host([layout="dock"]) .av .init { font-size: 12px; }
.av.has-img .init { display: none; }

/* 发言音波叠加层 */
.eq {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2.5px;
  background: rgba(16, 18, 22, 0.38);
  opacity: 0;
  transition: opacity 220ms ease;
}
.eq span {
  width: 3px;
  height: 15px;
  border-radius: 999px;
  background: #ffffff;
  transform: scaleY(0.24);
  transform-origin: center center;
}
.person[data-speaking="true"] .eq { opacity: 1; }
.person[data-speaking="true"] .av {
  box-shadow: 0 0 0 2.5px var(--_bg), 0 0 0 4.5px color-mix(in srgb, var(--_live) 68%, transparent);
}
.person[data-speaking="true"] .eq span {
  animation: eq-bounce 680ms ease-in-out infinite alternate;
}
.person[data-speaking="true"] .eq span:nth-child(1) { animation-delay: 0ms; animation-duration: 540ms; }
.person[data-speaking="true"] .eq span:nth-child(2) { animation-delay: 140ms; animation-duration: 460ms; }
.person[data-speaking="true"] .eq span:nth-child(3) { animation-delay: 70ms; animation-duration: 620ms; }
.person[data-speaking="true"] .eq span:nth-child(4) { animation-delay: 210ms; animation-duration: 500ms; }
@keyframes eq-bounce {
  0% { transform: scaleY(0.22); }
  50% { transform: scaleY(0.96); }
  100% { transform: scaleY(0.40); }
}

.mute-dot {
  position: absolute;
  right: 8px;
  top: 40px;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: var(--_leave);
  color: #ffffff;
  display: grid;
  place-items: center;
  box-shadow: 0 0 0 2px var(--_bg);
  opacity: 0;
  transform: scale(0.5);
  transition: opacity 160ms ease, transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
}
.mute-dot svg { width: 10px; height: 10px; }
:host([layout="dock"]) .mute-dot { right: 0; top: 22px; width: 14px; height: 14px; }
.card[data-muted="true"] .mute-dot { opacity: 1; transform: scale(1); }

.pname {
  font-size: 12px;
  font-weight: 450;
  color: var(--_muted);
  white-space: nowrap;
}
:host([layout="dock"]) .pname { display: none; }

/* 克制悬浮微图标回应胶囊（替代系统 emoji） */
.float-pop {
  position: absolute;
  left: 50%;
  top: -12px;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: var(--_bg);
  box-shadow: 0 0 0 1px var(--_ring), 0 6px 16px -4px rgba(0, 0, 0, 0.16);
  display: grid;
  place-items: center;
  pointer-events: none;
  animation: pop-up 920ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.float-pop svg { width: 14px; height: 14px; display: block; }
@keyframes pop-up {
  0% { opacity: 0; transform: translate(-50%, 10px) scale(0.65); }
  20% { opacity: 1; transform: translate(-50%, -6px) scale(1.06); }
  100% { opacity: 0; transform: translate(-50%, -36px) scale(0.92); }
}

/* 底栏横向模式文字区 */
.dock-meta {
  display: none;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 1px;
}
:host([layout="dock"]) .dock-meta { display: flex; }
.dock-meta b { font-size: 13px; font-weight: 560; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dock-meta span { font-size: 11.5px; color: var(--_muted); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* 底部动作条 */
.bar {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
}
:host([layout="dock"]) .bar { height: 34px; flex: none; gap: 6px; }

.join-btn {
  flex: 1;
  height: 100%;
  border: 0;
  border-radius: 999px;
  padding: 0 18px;
  background: var(--_solid);
  color: var(--_solid-ink);
  font: 560 13.5px/1 inherit;
  cursor: pointer;
  white-space: nowrap;
  transition: opacity 140ms ease, transform 110ms cubic-bezier(0.22, 1, 0.36, 1);
}
:host([layout="dock"]) .join-btn { padding: 0 15px; font-size: 12.5px; }
.join-btn:active { transform: scale(0.96); }
@media (hover: hover) and (pointer: fine) {
  .join-btn:hover { opacity: 0.9; }
}
.card[data-joined="true"] .join-btn { display: none; }

.live-btns {
  display: none;
  flex: 1;
  align-items: center;
  gap: 8px;
  height: 100%;
  animation: bar-in 240ms cubic-bezier(0.22, 1, 0.36, 1);
}
:host([layout="dock"]) .live-btns { gap: 6px; }
.card[data-joined="true"] .live-btns { display: flex; }
@keyframes bar-in {
  from { opacity: 0; transform: translateY(4px) scale(0.97); }
}

.cbtn {
  flex: none;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 999px;
  background: var(--_btn-bg);
  color: var(--_ink);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, transform 100ms cubic-bezier(0.22, 1, 0.36, 1);
}
:host([layout="dock"]) .cbtn { width: 34px; height: 34px; }
.cbtn svg { width: 17px; height: 17px; }
:host([layout="dock"]) .cbtn svg { width: 15px; height: 15px; }
.cbtn:active { transform: scale(0.92); }
@media (hover: hover) and (pointer: fine) {
  .cbtn:hover { background: var(--_btn-hover); }
}
.cbtn[aria-pressed="true"] {
  background: color-mix(in srgb, var(--_leave) 15%, var(--_bg));
  color: var(--_leave);
}

.leave-btn {
  flex: 1;
  height: 100%;
  border: 0;
  border-radius: 999px;
  padding: 0 16px;
  background: var(--_leave);
  color: #ffffff;
  font: 560 13.5px/1 inherit;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms ease, transform 110ms cubic-bezier(0.22, 1, 0.36, 1);
}
:host([layout="dock"]) .leave-btn { padding: 0 14px; font-size: 12.5px; }
.leave-btn:active { transform: scale(0.96); }
@media (hover: hover) and (pointer: fine) {
  .leave-btn:hover { background: var(--_leave-hover); }
}

button:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  animation: none !important;
  transition: none !important;
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
  }
}
`;

const MIC_ON = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7.2" y="2.8" width="5.6" height="9.4" rx="2.8"/><path d="M4.5 9.8a5.5 5.5 0 0 0 11 0M10 15.3v2.3"/></svg>`;
const MIC_OFF = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.2 6.8V5.6a2.8 2.8 0 0 1 5.6 0v4.1M4.5 9.8a5.5 5.5 0 0 0 9.4 3.8M10 15.3v2.3M3.5 3.5l13 13"/></svg>`;
const SPARK_ICON = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.2 11.7 8.3 16.8 10 11.7 11.7 10 16.8 8.3 11.7 3.2 10 8.3 8.3 10 3.2Z"/></svg>`;

export class DpHuddleRoom extends HTMLElement {
  static observedAttributes = [
    "layout",
    "accent",
    "theme",
    "room-title",
    "name-a",
    "name-b",
    "name-me",
    "avatar-a",
    "avatar-b",
    "avatar-me",
    "joined",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._joined = false;
    this._muted = false;
    this._seconds = 0;
    this._clock = 0;
    this._speakerTimer = 0;
    this._reactIdx = 0;
    this._demoToken = 0;

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <section class="card" id="card" data-joined="false" data-muted="false" aria-label="语音讨论房间">
        <header class="head">
          <h2 class="title" id="roomTitle">语音讨论</h2>
          <span class="status"><i aria-hidden="true"></i><span id="statusTxt">2 人在线</span></span>
        </header>

        <div class="people">
          <div class="person" id="pA" data-speaking="false">
            <div class="av" id="avA"><img id="imgA" alt="成员 A" hidden /><span class="init" id="initA">A</span><div class="eq" aria-hidden="true"><span></span><span></span><span></span><span></span></div></div>
            <span class="pname" id="nameA">成员 A</span>
          </div>
          <div class="person" id="pB" data-speaking="false">
            <div class="av" id="avB"><img id="imgB" alt="成员 B" hidden /><span class="init" id="initB">B</span><div class="eq" aria-hidden="true"><span></span><span></span><span></span><span></span></div></div>
            <span class="pname" id="nameB">成员 B</span>
          </div>
          <div class="person me" id="pMe" data-speaking="false">
            <div class="av" id="avMe"><img id="imgMe" alt="我" hidden /><span class="init" id="initMe">我</span><div class="eq" aria-hidden="true"><span></span><span></span><span></span><span></span></div></div>
            <span class="mute-dot" aria-hidden="true">${MIC_OFF}</span>
            <span class="pname" id="nameMe">我</span>
          </div>
        </div>

        <div class="dock-meta">
          <b id="dockTitle">语音讨论</b>
          <span id="dockStatus">2 人在线</span>
        </div>

        <div class="bar">
          <button type="button" class="join-btn" id="joinBtn">加入连麦</button>
          <div class="live-btns">
            <button type="button" class="cbtn" id="muteBtn" aria-pressed="false" aria-label="静音麦克风" title="静音 / 开麦">${MIC_ON}</button>
            <button type="button" class="cbtn" id="reactBtn" aria-label="发送回应" title="发个回应">${SPARK_ICON}</button>
            <button type="button" class="leave-btn" id="leaveBtn">离开</button>
          </div>
        </div>
      </section>
    `;

    this._card = root.getElementById("card");
    this._roomTitleEl = root.getElementById("roomTitle");
    this._dockTitleEl = root.getElementById("dockTitle");
    this._statusTxt = root.getElementById("statusTxt");
    this._dockStatus = root.getElementById("dockStatus");
    this._pA = root.getElementById("pA");
    this._pB = root.getElementById("pB");
    this._pMe = root.getElementById("pMe");
    this._muteBtn = root.getElementById("muteBtn");
    this._members = {
      a: { img: root.getElementById("imgA"), init: root.getElementById("initA"), label: root.getElementById("nameA"), fallback: "成员 A" },
      b: { img: root.getElementById("imgB"), init: root.getElementById("initB"), label: root.getElementById("nameB"), fallback: "成员 B" },
      me: { img: root.getElementById("imgMe"), init: root.getElementById("initMe"), label: root.getElementById("nameMe"), fallback: "我" },
    };
    this._avatars = {
      "avatar-a": { box: root.getElementById("avA"), img: root.getElementById("imgA") },
      "avatar-b": { box: root.getElementById("avB"), img: root.getElementById("imgB") },
      "avatar-me": { box: root.getElementById("avMe"), img: root.getElementById("imgMe") },
    };

    root.getElementById("joinBtn").addEventListener("click", () => this.join());
    root.getElementById("leaveBtn").addEventListener("click", () => this.leave());
    this._muteBtn.addEventListener("click", () => this.toggleMute());
    root.getElementById("reactBtn").addEventListener("click", () => this.react());
  }

  get participants() {
    return ["a", "b", "me"].map((k) => ({
      name: this._members[k].label.textContent,
      avatar: this.getAttribute(`avatar-${k}`) || "",
    }));
  }
  set participants(list) {
    if (!Array.isArray(list)) return;
    const keys = ["a", "b", "me"];
    keys.forEach((k, idx) => {
      const item = list[idx];
      if (!item) return;
      if (item.name) this.setAttribute(`name-${k}`, String(item.name));
      if (item.avatar !== undefined) this.setAttribute(`avatar-${k}`, String(item.avatar || ""));
    });
  }

  connectedCallback() {
    this._syncMeta();
    for (const key of Object.keys(this._avatars)) this._syncAvatar(key);
    if (this.hasAttribute("joined") && this.getAttribute("joined") !== "false") {
      this._setJoined(true, false);
    }
  }

  disconnectedCallback() {
    clearInterval(this._clock);
    clearInterval(this._speakerTimer);
    this._demoToken++;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name in this._avatars) {
      this._syncAvatar(name);
      return;
    }
    if (name === "room-title" || name === "name-a" || name === "name-b" || name === "name-me") {
      this._syncMeta();
      return;
    }
    if (name === "joined") {
      const next = newVal !== null && newVal !== "false";
      if (next !== this._joined) this._setJoined(next, false);
    }
  }

  _syncMeta() {
    const title = (this.getAttribute("room-title") || "").trim() || "语音讨论";
    this._roomTitleEl.textContent = title;
    this._dockTitleEl.textContent = title;
    for (const key of ["a", "b", "me"]) {
      const m = this._members[key];
      const name = (this.getAttribute(`name-${key}`) || "").trim() || m.fallback;
      m.label.textContent = name;
      m.img.alt = name;
      m.init.textContent = [...name][0] || key.toUpperCase();
    }
  }

  _syncAvatar(attr) {
    const slot = this._avatars[attr];
    if (!slot) return;
    const src = (this.getAttribute(attr) || "").trim();
    if (src) {
      slot.img.src = src;
      slot.img.hidden = false;
      slot.box.classList.add("has-img");
    } else {
      slot.img.removeAttribute("src");
      slot.img.hidden = true;
      slot.box.classList.remove("has-img");
    }
  }

  join() {
    this._demoToken++;
    this._setJoined(true, true);
  }

  leave() {
    this._demoToken++;
    this._setJoined(false, true);
  }

  toggleJoin() {
    this._setJoined(!this._joined, true);
  }

  toggleMute() {
    if (!this._joined) return;
    this._muted = !this._muted;
    this._card.dataset.muted = String(this._muted);
    this._muteBtn.setAttribute("aria-pressed", String(this._muted));
    this._muteBtn.setAttribute("aria-label", this._muted ? "取消静音" : "静音麦克风");
    this._muteBtn.innerHTML = this._muted ? MIC_OFF : MIC_ON;
    if (this._muted) this._pMe.dataset.speaking = "false";
    this.dispatchEvent(new CustomEvent("dp-mute", { bubbles: true, composed: true, detail: { muted: this._muted } }));
  }

  react() {
    if (!this._joined) return;
    const item = REACTION_ICONS[this._reactIdx++ % REACTION_ICONS.length];
    const pop = document.createElement("span");
    pop.className = "float-pop";
    pop.style.color = item.color;
    pop.innerHTML = item.svg;
    pop.setAttribute("aria-hidden", "true");
    this._pMe.append(pop);
    setTimeout(() => pop.remove(), 960);
    this.dispatchEvent(new CustomEvent("dp-react", { bubbles: true, composed: true, detail: { kind: item.kind } }));
  }

  _fmtClock(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  _setJoined(on, emit) {
    this._joined = Boolean(on);
    this._card.dataset.joined = String(this._joined);
    this.toggleAttribute("joined", this._joined);
    clearInterval(this._clock);
    clearInterval(this._speakerTimer);

    if (this._joined) {
      this._seconds = 0;
      this._muted = false;
      this._card.dataset.muted = "false";
      this._muteBtn.setAttribute("aria-pressed", "false");
      this._muteBtn.innerHTML = MIC_ON;
      const syncText = () => {
        const t = this._fmtClock(this._seconds);
        this._statusTxt.textContent = `3 人通话中 · ${t}`;
        this._dockStatus.textContent = `通话中 · ${t}`;
      };
      syncText();
      this._clock = setInterval(() => {
        this._seconds++;
        syncText();
      }, 1000);

      let turn = 0;
      const rotateSpeaker = () => {
        const active = turn++ % 3;
        this._pA.dataset.speaking = String(active === 0);
        this._pB.dataset.speaking = String(active === 1);
        this._pMe.dataset.speaking = String(active === 2 && !this._muted);
      };
      rotateSpeaker();
      this._speakerTimer = setInterval(rotateSpeaker, 2100);
    } else {
      this._pA.dataset.speaking = "false";
      this._pB.dataset.speaking = "false";
      this._pMe.dataset.speaking = "false";
      this._statusTxt.textContent = "2 人在线";
      this._dockStatus.textContent = "2 人在线";
    }

    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-join", { bubbles: true, composed: true, detail: { joined: this._joined } }));
    }
  }

  async replay() {
    const my = ++this._demoToken;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    this._setJoined(false, false);
    await wait(300);
    if (my !== this._demoToken) return;
    this._setJoined(true, true);
    await wait(850);
    if (my !== this._demoToken) return;
    this.react();
    await wait(900);
    if (my !== this._demoToken) return;
    this.toggleMute();
    await wait(950);
    if (my !== this._demoToken) return;
    this._setJoined(false, true);
  }
}

if (!customElements.get("dp-huddle-room")) {
  customElements.define("dp-huddle-room", DpHuddleRoom);
}
