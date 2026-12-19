/**
 * <dp-conflict-radar> — 多分支冲突解决对照表
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/conflict-radar）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 文件 × 分支代理二维重叠对照表，点击冲突文件并排查看各方一句话改法并择一保留，全部解决后解锁合并。
 * 文件行改用原生 button、重绘后焦点保留与自动跳转、:focus-visible/:active、纯 textContent 安全渲染。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --cr-bg: var(--dp-surface, #ffffff);
  --cr-subtle: var(--dp-surface-subtle, #f4f5f7);
  --cr-ink: var(--dp-ink, #171717);
  --cr-ink-2: var(--dp-ink-2, #404040);
  --cr-muted: var(--dp-muted, #737373);
  --cr-accent: var(--dp-accent, #2558e8);
  --cr-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --cr-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --cr-radius: var(--dp-radius, 14px);
  --cr-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --cr-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --cr-warn: #b45309;
  --cr-warn-soft: rgba(217, 119, 6, 0.15);
  --cr-ok: #15803d;
  --cr-ok-soft: rgba(22, 163, 74, 0.14);
  --cr-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--cr-font);
  color: var(--cr-ink);
}

:host([theme="dark"]) {
  --cr-bg: var(--dp-surface, #1d1f24);
  --cr-subtle: var(--dp-surface-subtle, #262930);
  --cr-ink: var(--dp-ink, #f1f3f5);
  --cr-ink-2: var(--dp-ink-2, #cbd5e1);
  --cr-muted: var(--dp-muted, #94a3b8);
  --cr-accent: var(--dp-accent, #60a5fa);
  --cr-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --cr-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --cr-warn: #fbbf24;
  --cr-warn-soft: rgba(251, 191, 36, 0.18);
  --cr-ok: #4ade80;
  --cr-ok-soft: rgba(74, 222, 128, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--cr-bg);
  border: 1px solid var(--cr-line);
  border-radius: var(--cr-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--cr-line);
}

.h-left { display: flex; flex-direction: column; gap: 3px; }
.title { font-size: 13.5px; font-weight: 650; }
.legend { display: inline-flex; gap: 10px; font-size: 11px; color: var(--cr-muted); }
.lg { display: inline-flex; align-items: center; gap: 4px; }
.sw { width: 8px; height: 4px; border-radius: 99px; display: inline-block; }

.merge-btn {
  appearance: none;
  border: 1px solid var(--cr-ink);
  background: var(--cr-ink);
  color: var(--cr-bg);
  font-family: var(--cr-font);
  font-size: 12px;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: opacity 120ms var(--cr-ease), transform 100ms var(--cr-ease);
}

.merge-btn:disabled {
  background: var(--cr-subtle);
  border-color: var(--cr-line);
  color: var(--cr-muted);
  cursor: not-allowed;
}

.tbl-wrap { overflow-x: auto; }

table {
  width: 100%;
  min-width: 440px;
  border-collapse: collapse;
  font-size: 12px;
}

th, td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--cr-line);
  text-align: center;
}

th:first-child, td:first-child { text-align: left; }

thead th {
  font-weight: 600;
  color: var(--cr-ink);
  background: var(--cr-subtle);
  font-size: 11.5px;
}

tbody th.path {
  background: transparent;
  font-weight: 400;
  font-family: var(--cr-mono);
  font-size: 11.5px;
  color: var(--cr-ink);
}

.sub-br { display: block; font-family: var(--cr-mono); font-size: 10px; color: var(--cr-muted); font-weight: 400; }

.f-row { cursor: pointer; transition: background-color 140ms var(--cr-ease); }
.f-row.active { background: var(--cr-subtle); }

/* 表格首列内置原生 button，兼顾表语义与键盘操作 */
.path-btn {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 2px 3px;
  margin: -2px -3px;
  border-radius: 5px;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  max-width: 100%;
}

.dir { color: var(--cr-muted); }

.pill {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  font-family: var(--cr-mono);
  white-space: nowrap;
}

.pill.changed { background: var(--cr-accent-soft); color: var(--cr-accent); }
.pill.conflict { background: var(--cr-warn-soft); color: var(--cr-warn); }
.pill.kept { background: var(--cr-ok-soft); color: var(--cr-ok); }
.dot-none { color: var(--cr-muted); opacity: 0.45; }

.resolve-box {
  padding: 12px 14px;
  background: var(--cr-subtle);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.r-head { font-size: 12px; font-weight: 600; color: var(--cr-ink); display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }

.choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 480px) {
  .choices { grid-template-columns: 1fr; }
}

.choice {
  appearance: none;
  border: 1px solid var(--cr-line);
  background: var(--cr-bg);
  color: var(--cr-ink);
  font-family: var(--cr-font);
  padding: 9px 10px;
  border-radius: 9px;
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 140ms var(--cr-ease), transform 100ms var(--cr-ease);
}

.choice.selected { border-color: var(--cr-ok); background: var(--cr-ok-soft); }
.c-top { display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 650; }
.c-way { font-size: 11.5px; color: var(--cr-ink-2); line-height: 1.45; }

.merged-msg {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--cr-ok);
}

.path-btn:focus-visible,
.choice:focus-visible,
.merge-btn:focus-visible {
  outline: 2px solid var(--cr-accent);
  outline-offset: 2px;
}

.merge-btn:not(:disabled):active,
.choice:active { transform: scale(0.985); }

@media (hover: hover) and (pointer: fine) {
  .f-row:hover { background: var(--cr-subtle); }
  .choice:hover { border-color: var(--cr-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .f-row, .choice, .merge-btn { transition-duration: 1ms !important; }
  .merge-btn:not(:disabled):active, .choice:active { transform: none; }
}

:host([reduced-motion]) .f-row,
:host([reduced-motion]) .choice,
:host([reduced-motion]) .merge-btn { transition-duration: 1ms !important; }
:host([reduced-motion]) .merge-btn:not(:disabled):active,
:host([reduced-motion]) .choice:active { transform: none; }
`;

export class DpConflictRadar extends HTMLElement {
  static observedAttributes = ["title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._agents = [];
    this._files = [];
    this._activePath = null;
    this._merged = false;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set radarData(obj) {
    if (!obj) return;
    this._agents = structuredClone(obj.agents || []);
    this._files = structuredClone(obj.files || []);
    this._merged = false;
    const firstConflict = this._files.find((f) => this._isConflict(f));
    this._activePath = firstConflict?.path ?? this._files[0]?.path ?? null;
    this._render(null);
  }

  _isConflict(f) {
    return Object.keys(f.edits || {}).length > 1 && !f.keptAgent;
  }

  get unresolvedCount() {
    return this._files.filter((f) => this._isConflict(f)).length;
  }

  _captureFocus() {
    const ae = this.shadowRoot.activeElement;
    if (!ae || !ae.dataset?.focusKind) return null;
    return {
      kind: ae.dataset.focusKind,
      path: ae.dataset.filePath || "",
      agent: ae.dataset.agentId || "",
    };
  }

  _restoreFocus(target) {
    if (!target) return;
    let el = null;
    if (target.kind === "merge") {
      el = this._card.querySelector(".merge-btn:not(:disabled)");
    } else if (target.kind === "first-choice") {
      el = this._card.querySelector(".choice");
    } else if (target.kind === "path") {
      el = this._card.querySelector(`[data-focus-kind="path"][data-file-path="${CSS.escape(target.path)}"]`);
    } else if (target.kind === "choice") {
      el = this._card.querySelector(
        `[data-focus-kind="choice"][data-file-path="${CSS.escape(target.path)}"][data-agent-id="${CSS.escape(target.agent)}"]`
      );
    }
    if (el) el.focus();
  }

  pickKeep(filePath, agentId) {
    const f = this._files.find((x) => x.path === filePath);
    if (!f) return;
    const hadFocus = Boolean(this._captureFocus());
    f.keptAgent = agentId;
    this._merged = false;
    const next = this._files.find((x) => this._isConflict(x));
    let focusTarget = undefined;
    if (next) {
      this._activePath = next.path;
      if (hadFocus) focusTarget = { kind: "first-choice" };
    } else if (hadFocus) {
      focusTarget = { kind: "merge" };
    }
    this._render(focusTarget);
    this.dispatchEvent(new CustomEvent("dp-resolve", { bubbles: true, composed: true, detail: { path: filePath, keptAgent: agentId, remaining: this.unresolvedCount } }));
  }

  mergeAll() {
    if (this.unresolvedCount > 0) return;
    this._merged = true;
    this._render(null);
    this.dispatchEvent(new CustomEvent("dp-merge", { bubbles: true, composed: true, detail: { files: this._files.length } }));
  }

  _render(focusOverride = undefined) {
    const focusTarget = focusOverride === undefined ? this._captureFocus() : focusOverride;
    this._card.replaceChildren();
    const unresolved = this.unresolvedCount;

    const head = document.createElement("div");
    head.className = "head";

    const hLeft = document.createElement("div");
    hLeft.className = "h-left";
    const titleEl = document.createElement("span");
    titleEl.className = "title";
    titleEl.textContent = this.getAttribute("title") || "并行分支冲突对照";

    const legend = document.createElement("span");
    legend.className = "legend";
    for (const [colorVar, label] of [
      ["var(--cr-accent)", "单方改动"],
      ["var(--cr-warn)", "重叠冲突"],
      ["var(--cr-ok)", "已保留"],
    ]) {
      const lg = document.createElement("span");
      lg.className = "lg";
      const sw = document.createElement("span");
      sw.className = "sw";
      sw.style.background = colorVar;
      lg.append(sw, document.createTextNode(label));
      legend.appendChild(lg);
    }
    hLeft.append(titleEl, legend);

    const mergeBtn = document.createElement("button");
    mergeBtn.className = "merge-btn";
    mergeBtn.type = "button";
    mergeBtn.dataset.focusKind = "merge";
    mergeBtn.disabled = unresolved > 0 || this._merged;
    mergeBtn.textContent = this._merged
      ? "✓ 已合并全部改动"
      : unresolved > 0
        ? `剩余 ${unresolved} 处冲突`
        : "合并全部改动";
    mergeBtn.addEventListener("click", () => this.mergeAll());

    head.append(hLeft, mergeBtn);
    this._card.appendChild(head);

    const wrap = document.createElement("div");
    wrap.className = "tbl-wrap";
    const tbl = document.createElement("table");
    tbl.setAttribute("aria-label", titleEl.textContent);

    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    const fileTh = document.createElement("th");
    fileTh.scope = "col";
    fileTh.textContent = "文件";
    hr.appendChild(fileTh);
    for (const a of this._agents) {
      const th = document.createElement("th");
      th.scope = "col";
      th.appendChild(document.createTextNode(String(a.name ?? "")));
      const br = document.createElement("span");
      br.className = "sub-br";
      br.textContent = String(a.branch ?? "");
      th.appendChild(br);
      hr.appendChild(th);
    }
    thead.appendChild(hr);
    tbl.appendChild(thead);

    const tbody = document.createElement("tbody");
    this._files.forEach((f, rowIdx) => {
      const fPath = String(f.path ?? "");
      const isActive = this._activePath === f.path;
      const tr = document.createElement("tr");
      tr.className = "f-row" + (isActive ? " active" : "");

      const idx = fPath.lastIndexOf("/");
      const dir = idx >= 0 ? fPath.slice(0, idx + 1) : "";
      const name = idx >= 0 ? fPath.slice(idx + 1) : fPath;
      const multi = Object.keys(f.edits || {}).length > 1;
      const rowState = multi ? (f.keptAgent ? "已裁决" : "重叠冲突") : "单方改动";

      const pathTh = document.createElement("th");
      pathTh.scope = "row";
      pathTh.className = "path";
      const pathBtn = document.createElement("button");
      pathBtn.type = "button";
      pathBtn.className = "path-btn";
      pathBtn.dataset.focusKind = "path";
      pathBtn.dataset.filePath = fPath;
      pathBtn.setAttribute("aria-pressed", String(isActive));
      pathBtn.setAttribute("aria-label", `${fPath}（${rowState}）`);
      if (dir) {
        const dirEl = document.createElement("span");
        dirEl.className = "dir";
        dirEl.textContent = dir;
        pathBtn.appendChild(dirEl);
      }
      pathBtn.appendChild(document.createTextNode(name));
      pathBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this._activePath = f.path;
        this._render({ kind: "path", path: fPath });
      });
      pathBtn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const nextIdx = (rowIdx + (e.key === "ArrowDown" ? 1 : -1) + this._files.length) % this._files.length;
          const nextPath = this._files[nextIdx].path;
          this._activePath = nextPath;
          this._render({ kind: "path", path: String(nextPath) });
        }
      });
      pathTh.appendChild(pathBtn);
      tr.appendChild(pathTh);

      for (const a of this._agents) {
        const td = document.createElement("td");
        const ed = f.edits?.[a.id];
        if (!ed) {
          const sp = document.createElement("span");
          sp.className = "dot-none";
          sp.textContent = "·";
          td.appendChild(sp);
        } else if (f.keptAgent === a.id) {
          const sp = document.createElement("span");
          sp.className = "pill kept";
          sp.textContent = "已保留";
          td.appendChild(sp);
        } else if (multi && !f.keptAgent) {
          const sp = document.createElement("span");
          sp.className = "pill conflict";
          sp.textContent = `冲突 ${String(ed.lines ?? "")}`;
          td.appendChild(sp);
        } else if (multi && f.keptAgent && f.keptAgent !== a.id) {
          const sp = document.createElement("span");
          sp.className = "dot-none";
          sp.textContent = "略过";
          td.appendChild(sp);
        } else {
          const sp = document.createElement("span");
          sp.className = "pill changed";
          sp.textContent = String(ed.lines ?? "");
          td.appendChild(sp);
        }
        tr.appendChild(td);
      }

      tr.addEventListener("click", () => {
        this._activePath = f.path;
        this._render({ kind: "path", path: fPath });
      });
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    wrap.appendChild(tbl);
    this._card.appendChild(wrap);

    const box = document.createElement("div");
    box.className = "resolve-box";
    box.setAttribute("aria-live", "polite");
    const active = this._files.find((x) => x.path === this._activePath);
    if (this._merged) {
      const msg = document.createElement("span");
      msg.className = "merged-msg";
      msg.textContent = "✓ 全部文件冲突已裁决并合入目标分支";
      box.appendChild(msg);
    } else if (active && Object.keys(active.edits || {}).length > 1) {
      const rHead = document.createElement("div");
      rHead.className = "r-head";
      const rTitle = document.createElement("span");
      rTitle.textContent = `裁决冲突：${String(active.path ?? "")}`;
      const rHint = document.createElement("span");
      rHint.style.color = "var(--cr-muted)";
      rHint.style.fontWeight = "400";
      rHint.textContent = "点选要保留的分支改法";
      rHead.append(rTitle, rHint);
      box.appendChild(rHead);

      const ch = document.createElement("div");
      ch.className = "choices";
      for (const a of this._agents) {
        const ed = active.edits?.[a.id];
        if (!ed) continue;
        const isSelected = active.keptAgent === a.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice" + (isSelected ? " selected" : "");
        btn.dataset.focusKind = "choice";
        btn.dataset.filePath = String(active.path ?? "");
        btn.dataset.agentId = String(a.id ?? "");
        btn.setAttribute("aria-pressed", String(isSelected));
        btn.setAttribute("aria-label", `保留 ${String(a.name ?? "")} 的改法（${String(ed.lines ?? "")}）：${String(ed.way ?? "")}`);

        const top = document.createElement("span");
        top.className = "c-top";
        const nm = document.createElement("span");
        nm.textContent = String(a.name ?? "");
        const ln = document.createElement("span");
        ln.style.fontFamily = "var(--cr-mono)";
        ln.style.color = "var(--cr-muted)";
        ln.textContent = String(ed.lines ?? "");
        top.append(nm, ln);

        const way = document.createElement("span");
        way.className = "c-way";
        way.textContent = String(ed.way ?? "");

        btn.append(top, way);
        btn.addEventListener("click", () => this.pickKeep(active.path, a.id));
        ch.appendChild(btn);
      }
      box.appendChild(ch);
    } else {
      const hint = document.createElement("span");
      hint.style.fontSize = "12px";
      hint.style.color = "var(--cr-muted)";
      hint.textContent = active
        ? `${String(active.path ?? "")} 仅单方改动，无冲突；点击标橙文件进行裁决`
        : "点击标橙冲突文件查看各方改法";
      box.appendChild(hint);
    }
    this._card.appendChild(box);
    this._restoreFocus(focusTarget);
  }
}

if (!customElements.get("dp-conflict-radar")) {
  customElements.define("dp-conflict-radar", DpConflictRadar);
}
