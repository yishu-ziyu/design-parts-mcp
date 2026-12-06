// dp-paper-sheet.js — 零依赖原生自定义组件（纸底编辑弹层）
// 弹层延续主画面的纸底色调，仅输入框、选中图标与开关滑块落在更亮的卡片面；
// 新建与编辑共用同一弹层，标题为空自动禁用主按钮，支持 240ms iOS 抽屉曲线进场、
// 顶部把手下拉阻尼手势关闭、遮罩点击与 Escape 退出。
//
// 属性：
//   paper:         "warm" | "cool" | "pure"   （默认 warm：暖米纸）
//   theme:         "light" | "dark"           （默认 light）
//   contained:     在父容器内绝对定位展开（默认 fixed 铺满视口）
//   duration:      进场时长，默认 240ms       （同步 --sh-dur）
//   scrim:         遮罩浓度，默认 0.28        （同步 --sh-scrim）
//   create-title:  新建模式标题，默认 "添加愿望"
//   edit-title:    编辑模式标题，默认 "编辑愿望"
//   create-submit: 新建主按钮文案，默认 "添加"
//   edit-submit:   编辑主按钮文案，默认 "保存"
//   toggle-label:  开关行文案，默认 "加入本月"
//   reduced-motion: 减弱动效（布尔属性）
//
// JS 属性：
//   icons: Array<{ id: string, label: string, src?: string }>（未设置时使用内置原生 SVG 图标，零外部依赖）
//
// 方法：open(mode?, data?, options?), close(reason?)
// 事件：
//   dp-save    detail: { mode: "create" | "edit", data: { id, title, step, icon, pinned } }
//   dp-delete  detail: { data: object }
//   dp-close   detail: { reason: string }

const DEFAULT_ICONS = [];

const STYLE = `
:host {
  display: contents;
  --_dur: var(--sh-dur, 240ms);
  --_scrim: var(--sh-scrim, 0.28);
  --_drawer-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_radius: var(--dp-radius, 24px);

  /* 默认遵循统一 --dp-* 令牌体系 */
  --_paper: var(--dp-surface-subtle, #f3f3f1);
  --_card: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #767672);
  --_placeholder: color-mix(in srgb, var(--dp-muted, #767672) 72%, var(--dp-surface, #ffffff));
  --_accent: var(--dp-accent, #2558e8);
  --_accent-ring: color-mix(in srgb, var(--dp-accent, #2558e8) 30%, transparent);
  --_accent-border: color-mix(in srgb, var(--dp-accent, #2558e8) 42%, transparent);
  --_danger: var(--dp-danger, #c93b3b);
  --_grab: color-mix(in srgb, var(--dp-ink, #17181a) 18%, transparent);
  --_switch-off: color-mix(in srgb, var(--dp-ink, #17181a) 16%, transparent);
  --_icon-hover: color-mix(in srgb, var(--dp-surface, #ffffff) 62%, transparent);
  --_scrim-rgb: 20, 21, 24;
  --_rim: var(--dp-line, rgba(255, 255, 255, 0.72));
  --_card-rim: var(--dp-line, rgba(23, 24, 26, 0.08));
  --_sheet-shadow:
    0 1px 0 var(--_rim) inset,
    0 24px 60px rgba(0, 0, 0, 0.18),
    0 2px 8px rgba(23, 24, 26, 0.08);
}

/* 暖米纸预设（支持外部 --dp-* 覆写） */
:host([paper="warm"]) {
  --_paper: var(--dp-surface-subtle, #f1eadd);
  --_card: var(--dp-surface, #fffefa);
  --_ink: var(--dp-ink, #333b30);
  --_muted: var(--dp-muted, #6e7563);
  --_placeholder: #a2a598;
  --_accent: var(--dp-accent, #5e6e4f);
  --_accent-ring: color-mix(in srgb, var(--dp-accent, #5e6e4f) 34%, transparent);
  --_accent-border: color-mix(in srgb, var(--dp-accent, #5e6e4f) 42%, transparent);
  --_danger: var(--dp-danger, #b43c32);
  --_grab: color-mix(in srgb, var(--dp-ink, #333b30) 19%, transparent);
  --_switch-off: color-mix(in srgb, var(--dp-ink, #333b30) 16%, transparent);
  --_icon-hover: rgba(255, 254, 250, 0.56);
  --_scrim-rgb: 51, 59, 48;
  --_rim: var(--dp-line, rgba(255, 255, 255, 0.62));
  --_card-rim: var(--dp-line, transparent);
}

/* 素灰纸（浅色） */
:host([paper="cool"]) {
  --_paper: var(--dp-surface-subtle, #eceff4);
  --_card: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #1c232d);
  --_muted: var(--dp-muted, #667080);
  --_placeholder: #9aa3b2;
  --_accent: var(--dp-accent, #2558e8);
  --_accent-ring: color-mix(in srgb, var(--dp-accent, #2558e8) 30%, transparent);
  --_accent-border: color-mix(in srgb, var(--dp-accent, #2558e8) 40%, transparent);
  --_danger: var(--dp-danger, #c43d35);
  --_grab: rgba(28, 35, 45, 0.18);
  --_switch-off: rgba(28, 35, 45, 0.16);
  --_icon-hover: rgba(255, 255, 255, 0.62);
  --_scrim-rgb: 22, 28, 38;
  --_rim: var(--dp-line, rgba(255, 255, 255, 0.72));
}

/* 纯净面（浅色） */
:host([paper="pure"]) {
  --_paper: var(--dp-surface-subtle, #f3f3f1);
  --_card: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #767672);
  --_placeholder: #a4a4a0;
  --_accent: var(--dp-accent, #2558e8);
  --_accent-ring: color-mix(in srgb, var(--dp-accent, #2558e8) 28%, transparent);
  --_accent-border: color-mix(in srgb, var(--dp-accent, #2558e8) 40%, transparent);
  --_danger: var(--dp-danger, #c93b3b);
  --_grab: rgba(23, 24, 26, 0.18);
  --_switch-off: rgba(23, 24, 26, 0.16);
  --_icon-hover: rgba(255, 255, 255, 0.66);
  --_scrim-rgb: 20, 21, 24;
  --_rim: var(--dp-line, rgba(255, 255, 255, 0.75));
}

/* 深色默认 */
:host([theme="dark"]) {
  --_paper: var(--dp-surface-subtle, #1c1d21);
  --_card: var(--dp-surface, #26282e);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #8b8b85);
  --_placeholder: #65666c;
  --_accent: var(--dp-accent, #5b8cff);
  --_accent-ring: color-mix(in srgb, var(--dp-accent, #5b8cff) 34%, transparent);
  --_accent-border: color-mix(in srgb, var(--dp-accent, #5b8cff) 48%, transparent);
  --_danger: var(--dp-danger, #e86c6c);
  --_grab: rgba(242, 242, 240, 0.22);
  --_switch-off: rgba(242, 242, 240, 0.18);
  --_icon-hover: rgba(255, 255, 255, 0.06);
  --_scrim-rgb: 5, 6, 8;
  --_rim: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_card-rim: var(--dp-line, rgba(255, 255, 255, 0.08));
  --_sheet-shadow:
    0 0 0 0.5px var(--_rim),
    0 24px 60px rgba(0, 0, 0, 0.56),
    0 4px 14px rgba(0, 0, 0, 0.36);
}

/* 深色：warm 暖米纸 */
:host([theme="dark"][paper="warm"]) {
  --_paper: var(--dp-surface-subtle, #24221d);
  --_card: var(--dp-surface, #302d26);
  --_ink: var(--dp-ink, #efede6);
  --_muted: var(--dp-muted, #9f9c90);
  --_placeholder: #727066;
  --_accent: var(--dp-accent, #8eb076);
  --_accent-ring: color-mix(in srgb, var(--dp-accent, #8eb076) 34%, transparent);
  --_accent-border: color-mix(in srgb, var(--dp-accent, #8eb076) 48%, transparent);
  --_danger: var(--dp-danger, #eb736a);
  --_scrim-rgb: 6, 7, 6;
}

/* 深色：cool 素灰纸 */
:host([theme="dark"][paper="cool"]) {
  --_paper: var(--dp-surface-subtle, #1a1d24);
  --_card: var(--dp-surface, #252934);
  --_ink: var(--dp-ink, #eef1f6);
  --_muted: var(--dp-muted, #8e97a8);
  --_placeholder: #626b7c;
  --_accent: var(--dp-accent, #5b8cff);
  --_accent-ring: color-mix(in srgb, var(--dp-accent, #5b8cff) 34%, transparent);
  --_accent-border: color-mix(in srgb, var(--dp-accent, #5b8cff) 48%, transparent);
  --_danger: var(--dp-danger, #f0746b);
  --_scrim-rgb: 5, 7, 12;
}

/* 深色：pure 纯净面 */
:host([theme="dark"][paper="pure"]) {
  --_paper: var(--dp-surface-subtle, #1c1d21);
  --_card: var(--dp-surface, #26282e);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #8b8b85);
  --_placeholder: #65666c;
  --_accent: var(--dp-accent, #5b8cff);
  --_accent-ring: color-mix(in srgb, var(--dp-accent, #5b8cff) 32%, transparent);
  --_accent-border: color-mix(in srgb, var(--dp-accent, #5b8cff) 46%, transparent);
  --_danger: var(--dp-danger, #e86c6c);
  --_scrim-rgb: 5, 6, 8;
}

* {
  box-sizing: border-box;
}

.layer {
  position: fixed;
  inset: 0;
  z-index: 60;
  pointer-events: none;
  font-family: var(--dp-font, "SF Pro Rounded", Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([contained]) .layer {
  position: absolute;
  z-index: 20;
}

.layer.is-open {
  pointer-events: auto;
}

.scrim {
  position: absolute;
  inset: 0;
  background: rgba(var(--_scrim-rgb), var(--_scrim));
  opacity: 0;
  visibility: hidden;
  transition:
    opacity calc(var(--_dur) * 0.78) var(--_ease-out),
    visibility 0s calc(var(--_dur) * 0.78);
}

.layer.is-open .scrim {
  opacity: 1;
  visibility: visible;
  transition: opacity var(--_dur) var(--_ease-out);
}

.sheet {
  position: absolute;
  left: 50%;
  bottom: 8px;
  width: min(calc(100% - 16px), 460px);
  padding: 6px 20px 20px;
  border-radius: var(--_radius);
  background: var(--_paper);
  color: var(--_ink);
  box-shadow: var(--_sheet-shadow);
  translate: -50% calc(100% + 20px);
  visibility: hidden;
  transition:
    translate calc(var(--_dur) * 0.78) var(--_drawer-ease),
    opacity calc(var(--_dur) * 0.78) var(--_ease-out),
    visibility 0s calc(var(--_dur) * 0.78),
    background-color 180ms var(--_ease-out);
}

.layer.is-open .sheet {
  translate: -50% 0;
  visibility: visible;
  transition:
    translate var(--_dur) var(--_drawer-ease),
    opacity var(--_dur) var(--_ease-out),
    background-color 180ms var(--_ease-out);
}

.sheet.is-dragging {
  transition: none !important;
}
.layer.is-dragging .scrim {
  transition: none !important;
}

button {
  border: 0;
  background: transparent;
  cursor: pointer;
  font-family: inherit;
  color: inherit;
  padding: 0;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.grab-zone {
  display: grid;
  place-items: center;
  height: 22px;
  margin: 0 -20px 4px;
  cursor: grab;
  touch-action: none;
}
.grab-zone:active {
  cursor: grabbing;
}
.grab {
  width: 36px;
  height: 5px;
  border-radius: 99px;
  background: var(--_grab);
}

.bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  margin-bottom: 16px;
}
.bar h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--_ink);
}
.bar button {
  font-size: 15px;
  color: var(--_accent);
  height: 32px;
  padding: 0 4px;
  border-radius: 8px;
  transition: opacity 120ms var(--_ease-out);
}
.bar .cancel { justify-self: start; }
.bar .primary { justify-self: end; font-weight: 600; }
@media (hover: hover) and (pointer: fine) {
  .bar button:not(:disabled):hover { opacity: 0.74; }
}
.bar button:not(:disabled):active { opacity: 0.55; }
.bar button:disabled { opacity: 0.4; cursor: not-allowed; }

.field {
  margin-bottom: 12px;
}
.field label {
  display: block;
  font-size: 13px;
  color: var(--_muted);
  margin: 0 0 6px 4px;
}
.field input {
  width: 100%;
  height: 44px;
  padding: 0 14px;
  border: 0;
  border-radius: 14px;
  background: var(--_card);
  color: var(--_ink);
  box-shadow: inset 0 0 0 0.5px var(--_card-rim);
  font-family: inherit;
  font-size: 15px;
  line-height: 1.4;
  outline: none;
  transition: box-shadow 160ms var(--_ease-out), background-color 180ms var(--_ease-out);
}
.field input::placeholder {
  color: var(--_placeholder);
}
.field input:focus {
  box-shadow: 0 0 0 2px var(--_accent-ring);
}
.field input:focus-visible {
  outline: none;
}

.icons {
  display: flex;
  gap: 8px;
  margin: 4px 0 12px;
}
.icons:empty {
  display: none;
}
.icon {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  color: var(--_muted);
  border: 1.5px solid transparent;
  transition:
    background-color 150ms var(--_ease-out),
    border-color 150ms var(--_ease-out),
    color 150ms var(--_ease-out),
    transform 120ms var(--_ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .icon:hover {
    background: var(--_icon-hover);
    color: var(--_ink);
  }
}
.icon:active {
  transform: scale(0.95);
}
.icon[aria-checked="true"] {
  background: var(--_card);
  border-color: var(--_accent-border);
  color: var(--_accent);
}
.icon img {
  width: 24px;
  height: 24px;
  object-fit: contain;
  pointer-events: none;
}
:host([theme="dark"]) .icon img {
  filter: invert(1) brightness(1.15) opacity(.85);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 36px;
  font-size: 15px;
  padding: 0 4px;
}
.switch {
  width: 44px;
  height: 26px;
  border-radius: 99px;
  background: var(--_switch-off);
  position: relative;
  transition: background-color 200ms var(--_ease-out);
}
.switch::after {
  content: "";
  position: absolute;
  left: 2px;
  top: 2px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--_card);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  transition: translate 200ms var(--_ease-out);
}
.switch[aria-checked="true"] {
  background: var(--_accent);
}
.switch[aria-checked="true"]::after {
  translate: 18px 0;
}

.delete {
  margin-top: 6px;
  height: 32px;
  padding: 0 4px;
  font-size: 15px;
  color: var(--_danger);
  border-radius: 8px;
  transition: opacity 120ms var(--_ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .delete:hover { opacity: 0.74; }
}
.sheet:not(.is-edit) .delete {
  display: none;
}

/* 减弱动效：去位移，仅保留柔和淡入淡出 */
:host([reduced-motion]) .sheet {
  translate: -50% 0 !important;
  opacity: 0;
  transition: opacity 140ms linear, visibility 0s 140ms !important;
}
:host([reduced-motion]) .layer.is-open .sheet {
  opacity: 1;
  transition: opacity 140ms linear !important;
}
:host([reduced-motion]) .scrim,
:host([reduced-motion]) .switch,
:host([reduced-motion]) .switch::after,
:host([reduced-motion]) .icon {
  transition: opacity 140ms linear !important;
}

@media (prefers-reduced-motion: reduce) {
  .sheet {
    translate: -50% 0 !important;
    opacity: 0;
    transition: opacity 140ms linear, visibility 0s 140ms !important;
  }
  .layer.is-open .sheet {
    opacity: 1;
    transition: opacity 140ms linear !important;
  }
  .scrim,
  .switch,
  .switch::after,
  .icon {
    transition: opacity 140ms linear !important;
  }
}
`;

export class DpPaperSheet extends HTMLElement {
  static observedAttributes = [
    "paper",
    "theme",
    "contained",
    "duration",
    "scrim",
    "create-title",
    "edit-title",
    "create-submit",
    "edit-submit",
    "title-label",
    "title-placeholder",
    "step-label",
    "step-placeholder",
    "toggle-label",
    "delete-label",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._isOpen = false;
    this._mode = "create";
    this._editingData = null;
    this._icons = [];
    this._selectedIcon = "";
    this._opener = null;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    // 把手下拉手势状态
    this._drag = null;

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="layer" part="layer">
        <div class="scrim" part="scrim"></div>
        <div class="sheet" part="sheet" role="dialog" aria-modal="true" aria-labelledby="heading" inert>
          <div class="grab-zone" part="grab-zone" aria-hidden="true">
            <div class="grab" part="grabber"></div>
          </div>
          <div class="bar" part="bar">
            <button type="button" class="cancel" part="cancel">取消</button>
            <h2 id="heading" part="heading">新建项目</h2>
            <button type="button" class="primary" part="submit" disabled>保存</button>
          </div>
          <div class="field">
            <label for="title" id="title-label">名称</label>
            <input id="title" part="title-input" type="text" autocomplete="off" placeholder="输入名称" />
          </div>
          <div class="field">
            <label for="step" id="step-label">备注（选填）</label>
            <input id="step" part="step-input" type="text" autocomplete="off" placeholder="补充说明" />
          </div>
          <div class="icons" part="icons" role="radiogroup" aria-label="图标"></div>
          <div class="row">
            <span id="toggle-label">置顶</span>
            <button type="button" class="switch" part="switch" role="switch" aria-checked="true" aria-labelledby="toggle-label"></button>
          </div>
          <button type="button" class="delete" part="delete">删除</button>
        </div>
      </div>
    `;

    this._layer = root.querySelector(".layer");
    this._scrim = root.querySelector(".scrim");
    this._sheet = root.querySelector(".sheet");
    this._grabZone = root.querySelector(".grab-zone");
    this._heading = root.querySelector("#heading");
    this._cancelBtn = root.querySelector(".cancel");
    this._saveBtn = root.querySelector(".primary");
    this._titleLabelEl = root.querySelector("#title-label");
    this._stepLabelEl = root.querySelector("#step-label");
    this._titleInput = root.querySelector("#title");
    this._stepInput = root.querySelector("#step");
    this._iconsEl = root.querySelector(".icons");
    this._toggleLabel = root.querySelector("#toggle-label");
    this._switchBtn = root.querySelector(".switch");
    this._deleteBtn = root.querySelector(".delete");

    this._cancelBtn.addEventListener("click", () => this.close("cancel"));
    this._scrim.addEventListener("click", () => this.close("scrim"));
    this._saveBtn.addEventListener("click", () => this._commit());
    this._deleteBtn.addEventListener("click", () => {
      if (this._mode !== "edit") return;
      const data = this._editingData;
      this.dispatchEvent(new CustomEvent("dp-delete", { bubbles: true, composed: true, detail: { data } }));
      this.close("delete");
    });

    this._titleInput.addEventListener("input", () => this._syncSubmit());
    [this._titleInput, this._stepInput].forEach((input) => {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          this._commit();
        }
      });
    });

    this._iconsEl.addEventListener("click", (e) => {
      const btn = e.target?.closest?.(".icon[data-icon]");
      if (!btn) return;
      this._selectedIcon = btn.dataset.icon;
      this._renderIcons();
      this._iconsEl.querySelector(`[data-icon="${CSS.escape(this._selectedIcon)}"]`)?.focus();
    });

    this._iconsEl.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (!this._icons.length) return;
      e.preventDefault();
      const idx = Math.max(0, this._icons.findIndex((x) => x.id === this._selectedIcon));
      const next = (idx + (e.key === "ArrowRight" ? 1 : -1) + this._icons.length) % this._icons.length;
      this._selectedIcon = this._icons[next].id;
      this._renderIcons();
      this._iconsEl.querySelector(`[data-icon="${CSS.escape(this._selectedIcon)}"]`)?.focus();
    });

    this._switchBtn.addEventListener("click", () => {
      const on = this._switchBtn.getAttribute("aria-checked") !== "true";
      this._switchBtn.setAttribute("aria-checked", String(on));
    });

    this._onDocKeydown = (e) => {
      if (e.key === "Escape" && this._isOpen) {
        e.preventDefault();
        this.close("escape");
      }
    };

    this._setupDrag();
  }

  get icons() {
    return this._icons;
  }
  set icons(list) {
    this._icons = Array.isArray(list) ? list : DEFAULT_ICONS;
    if (this._icons.length && !this._icons.some((x) => x.id === this._selectedIcon)) {
      this._selectedIcon = this._icons[0].id;
    }
    this._renderIcons();
  }

  get isOpen() {
    return this._isOpen;
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  connectedCallback() {
    this._syncProps();
    this._renderIcons();
    document.addEventListener("keydown", this._onDocKeydown);
  }

  disconnectedCallback() {
    document.removeEventListener("keydown", this._onDocKeydown);
  }

  attributeChangedCallback() {
    this._syncProps();
  }

  _syncProps() {
    const dur = this.getAttribute("duration");
    if (dur !== null && dur !== "") {
      this.style.setProperty("--sh-dur", /^\d+(\.\d+)?$/.test(dur) ? `${dur}ms` : dur);
    } else {
      this.style.removeProperty("--sh-dur");
    }

    const scrim = this.getAttribute("scrim");
    if (scrim !== null && scrim !== "") {
      this.style.setProperty("--sh-scrim", scrim);
    } else {
      this.style.removeProperty("--sh-scrim");
    }

    this._titleLabelEl.textContent = this.getAttribute("title-label") || "名称";
    this._titleInput.placeholder = this.getAttribute("title-placeholder") || "输入名称";
    this._stepLabelEl.textContent = this.getAttribute("step-label") || "备注（选填）";
    this._stepInput.placeholder = this.getAttribute("step-placeholder") || "补充说明";
    this._toggleLabel.textContent = this.getAttribute("toggle-label") || "置顶";
    this._deleteBtn.textContent = this.getAttribute("delete-label") || "删除";
    this._syncModeLabels();
  }

  _syncModeLabels() {
    const edit = this._mode === "edit";
    this._heading.textContent = edit
      ? this.getAttribute("edit-title") || "编辑项目"
      : this.getAttribute("create-title") || "新建项目";
    this._saveBtn.textContent = edit
      ? this.getAttribute("edit-submit") || "保存"
      : this.getAttribute("create-submit") || "添加";
    this._sheet.classList.toggle("is-edit", edit);
  }

  _syncSubmit() {
    this._saveBtn.disabled = this._titleInput.value.trim().length === 0;
  }

  _renderIcons() {
    this._iconsEl.replaceChildren();
    this._icons.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "icon";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(item.id === this._selectedIcon));
      btn.setAttribute("aria-label", item.label || item.id);
      btn.tabIndex = item.id === this._selectedIcon ? 0 : -1;
      btn.dataset.icon = item.id;
      if (item.src) {
        const img = document.createElement("img");
        img.src = item.src;
        img.alt = "";
        btn.append(img);
      } else if (item.svg) {
        btn.innerHTML = item.svg;
      }
      this._iconsEl.append(btn);
    });
  }

  _setupDrag() {
    const zone = this._grabZone;
    zone.addEventListener("pointerdown", (e) => {
      if (!this._isOpen || e.button !== 0) return;
      zone.setPointerCapture(e.pointerId);
      // 读取当前实时渲染偏移，支持在回弹中途再次抓住无缝打断
      const rawT = getComputedStyle(this._sheet).translate || "";
      const parts = rawT.trim().split(/\s+/);
      const currentY = parts.length >= 2 && Number.isFinite(parseFloat(parts[1])) ? parseFloat(parts[1]) : 0;
      this._drag = {
        id: e.pointerId,
        startY: e.clientY - currentY,
        lastY: e.clientY,
        lastT: performance.now(),
        vy: 0,
        offset: currentY,
      };
      this._sheet.classList.add("is-dragging");
      this._layer.classList.add("is-dragging");
      if (!this._isReduced) {
        this._sheet.style.translate = `-50% ${currentY}px`;
      }
    });

    zone.addEventListener("pointermove", (e) => {
      if (!this._drag || e.pointerId !== this._drag.id) return;
      const now = performance.now();
      const dt = Math.max(1, now - this._drag.lastT);
      const raw = e.clientY - this._drag.startY;
      this._drag.vy = (e.clientY - this._drag.lastY) / dt;
      this._drag.lastY = e.clientY;
      this._drag.lastT = now;

      // 向上越界施加渐增阻尼，向下 1:1 跟随
      const dy = raw < 0 ? -Math.min(28, Math.pow(-raw, 0.68) * 1.4) : raw;
      this._drag.offset = dy;

      if (!this._isReduced) {
        this._sheet.style.translate = `-50% ${dy}px`;
        const h = Math.max(180, this._sheet.offsetHeight);
        const fade = dy > 0 ? Math.max(0.15, 1 - dy / (h * 1.15)) : 1;
        this._scrim.style.opacity = String(fade);
      }
    });

    const endDrag = (e) => {
      if (!this._drag || e.pointerId !== this._drag.id) return;
      const { offset, vy } = this._drag;
      this._drag = null;
      this._sheet.classList.remove("is-dragging");
      this._layer.classList.remove("is-dragging");
      this._sheet.style.translate = "";
      this._scrim.style.opacity = "";

      const h = Math.max(180, this._sheet.offsetHeight);
      const projected = offset + vy * 120;
      if (offset > h * 0.3 || (offset > 24 && projected > h * 0.36 && vy > 0.35)) {
        this.close("swipe");
      }
    };

    zone.addEventListener("pointerup", endDrag);
    zone.addEventListener("pointercancel", endDrag);
  }

  open(mode = "create", data = null, options = {}) {
    const normalized = mode === "edit" ? "edit" : "create";
    this._mode = normalized;
    this._editingData = data ? { ...data } : null;
    this._syncModeLabels();

    this._titleInput.value = data?.title ?? "";
    this._stepInput.value = data?.step ?? "";
    this._selectedIcon = data?.icon ?? (this._icons[0]?.id || "");
    this._switchBtn.setAttribute("aria-checked", String(data?.pinned !== false));
    this._renderIcons();
    this._syncSubmit();

    this._opener = document.activeElement;
    this._isOpen = true;
    this._sheet.style.translate = "";
    this._scrim.style.opacity = "";
    this._layer.classList.add("is-open");
    this._sheet.inert = false;

    if (options.focus !== false) {
      requestAnimationFrame(() => this._titleInput.focus({ preventScroll: true }));
    }
  }

  close(reason = "dismiss") {
    if (!this._isOpen) return;
    this._isOpen = false;
    this._drag = null;
    this._sheet.classList.remove("is-dragging");
    this._layer.classList.remove("is-dragging", "is-open");
    this._sheet.style.translate = "";
    this._scrim.style.opacity = "";
    this._sheet.inert = true;

    this.dispatchEvent(new CustomEvent("dp-close", { bubbles: true, composed: true, detail: { reason } }));

    if (this._opener && this._opener.isConnected) {
      this._opener.focus?.({ preventScroll: true });
    }
    this._opener = null;
  }

  _commit() {
    const title = this._titleInput.value.trim();
    if (!title) return;
    const payload = {
      id: this._editingData?.id ?? null,
      title,
      step: this._stepInput.value.trim(),
      icon: this._selectedIcon,
      pinned: this._switchBtn.getAttribute("aria-checked") === "true",
    };
    const mode = this._mode;
    this.dispatchEvent(
      new CustomEvent("dp-save", {
        bubbles: true,
        composed: true,
        detail: { mode, data: payload },
      })
    );
    this.close("save");
  }
}

if (!customElements.get("dp-paper-sheet")) {
  customElements.define("dp-paper-sheet", DpPaperSheet);
}
