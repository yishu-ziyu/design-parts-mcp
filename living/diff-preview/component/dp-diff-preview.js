// Ported & adapted from deeplethe/solid-glass (https://github.com/deeplethe/solid-glass, src/components/ui/diff-view.tsx)
// Copyright (c) deeplethe/solid-glass contributors — Licensed under the MIT License (MIT)
// Modified: rewritten as a zero-dependency native Web Component (<dp-diff-preview>) with unified/split toggle, per-hunk accept/reject & --dp-* tokens.

const STYLES = `
:host {
  --dv-bg: var(--dp-surface, #ffffff);
  --dv-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --dv-ink: var(--dp-ink, #17181a);
  --dv-ink-2: var(--dp-ink-2, #3d3d3a);
  --dv-muted: var(--dp-muted, #787874);
  --dv-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --dv-radius: var(--dp-radius, 12px);
  --dv-accent: var(--dp-accent, #2558e8);
  --dv-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --dv-success: var(--dp-success, #1f7a4c);
  --dv-danger: var(--dp-danger, #c93b2b);
  --dv-add-bg: rgba(31, 122, 76, 0.10);
  --dv-del-bg: rgba(201, 59, 43, 0.10);
  --dv-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif);
  --dv-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(620px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--dv-font);
  color: var(--dv-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --dv-bg: var(--dp-surface, #1c1d21);
  --dv-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --dv-ink: var(--dp-ink, #f2f2f0);
  --dv-ink-2: var(--dp-ink-2, #c8c8c2);
  --dv-muted: var(--dp-muted, #92928c);
  --dv-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --dv-accent: var(--dp-accent, #5b8cff);
  --dv-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --dv-success: var(--dp-success, #4ec283);
  --dv-danger: var(--dp-danger, #f06a5c);
  --dv-add-bg: rgba(78, 194, 131, 0.14);
  --dv-del-bg: rgba(240, 106, 92, 0.14);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  width: 100%;
  max-width: 100%;
  background: var(--dv-bg);
  color: var(--dv-ink);
  border: 1px solid var(--dv-line);
  border-radius: var(--dv-radius);
  overflow: hidden;
  container-type: inline-size;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  background: var(--dv-subtle);
  border-bottom: 1px solid var(--dv-line);
  flex-wrap: wrap;
}

.file-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 160px;
}

.file-name {
  font-family: var(--dv-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--dv-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stats {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--dv-mono);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.st-add { color: var(--dv-success); font-weight: 600; }
.st-del { color: var(--dv-danger); font-weight: 600; }

.seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 7px;
  background: var(--dv-bg);
  border: 1px solid var(--dv-line);
  flex-shrink: 0;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dv-muted);
  font-family: var(--dv-font);
  font-size: 11.5px;
  font-weight: 500;
  padding: 4px 8px;
  border-radius: 5px;
  cursor: pointer;
  transition: background-color 140ms ease-out, color 140ms ease-out;
}

.seg-btn[aria-pressed="true"] {
  background: var(--dv-accent-soft);
  color: var(--dv-accent);
  font-weight: 600;
}

.seg-btn:focus-visible,
.hunk-btn:focus-visible {
  outline: 2px solid var(--dv-accent);
  outline-offset: 1px;
}

.body {
  max-height: 310px;
  overflow-y: auto;
  overflow-x: hidden;
}

.empty {
  padding: 22px 14px;
  text-align: center;
  font-size: 12.5px;
  color: var(--dv-muted);
}

.hunk {
  border-bottom: 1px solid var(--dv-line);
  transition: opacity 160ms ease-out;
}

.hunk:last-child { border-bottom: 0; }

.hunk[data-status="rejected"] .diff-scroll {
  opacity: 0.48;
  text-decoration: line-through;
}

.hunk-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 12px;
  background: var(--dv-subtle);
  border-bottom: 1px solid var(--dv-line);
  flex-wrap: wrap;
}

.hunk-range {
  font-family: var(--dv-mono);
  font-size: 11px;
  color: var(--dv-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.hunk-actions {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}

.hunk-btn {
  appearance: none;
  border: 1px solid var(--dv-line);
  background: var(--dv-bg);
  color: var(--dv-ink-2);
  font-family: var(--dv-font);
  font-size: 11px;
  font-weight: 550;
  line-height: 1;
  padding: 4px 8px;
  border-radius: 5px;
  cursor: pointer;
  transition: background-color 120ms ease-out, color 120ms ease-out, border-color 120ms ease-out, transform 90ms ease-out;
}

.hunk-btn:active { transform: scale(0.96); }
.hunk-btn[data-kind="accept"] { color: var(--dv-success); }
.hunk-btn[data-kind="reject"] { color: var(--dv-danger); }

.hunk-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 7px;
  border-radius: 999px;
}

.hunk-pill[data-tone="accepted"] {
  background: var(--dv-add-bg);
  color: var(--dv-success);
}

.hunk-pill[data-tone="rejected"] {
  background: var(--dv-del-bg);
  color: var(--dv-danger);
}

.diff-scroll {
  width: 100%;
  overflow-x: auto;
  font-family: var(--dv-mono);
  font-size: 11.5px;
  line-height: 1.58;
}

.u-row {
  display: grid;
  grid-template-columns: 32px 32px 16px minmax(0, 1fr);
  min-width: 100%;
  padding: 0 10px 0 6px;
}

.u-row[data-type="add"] { background: var(--dv-add-bg); color: var(--dv-success); }
.u-row[data-type="del"] { background: var(--dv-del-bg); color: var(--dv-danger); }
.u-row[data-type="ctx"] { color: var(--dv-ink-2); }

.ln {
  color: var(--dv-muted);
  text-align: right;
  padding-right: 6px;
  user-select: none;
  font-variant-numeric: tabular-nums;
  opacity: 0.72;
}

.sig {
  text-align: center;
  user-select: none;
  font-weight: 600;
}

.code {
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  min-width: 0;
}

/* 并排视图（宽容器显示两列，<=480px 自动切回单列堆栈避免撑爆 366px 窄屏） */
.s-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  width: 100%;
}

.s-cell {
  display: grid;
  grid-template-columns: 30px 14px minmax(0, 1fr);
  padding: 0 8px 0 6px;
  min-width: 0;
  border-right: 1px solid var(--dv-line);
}

.s-cell:last-child { border-right: 0; }
.s-cell[data-type="del"] { background: var(--dv-del-bg); color: var(--dv-danger); }
.s-cell[data-type="add"] { background: var(--dv-add-bg); color: var(--dv-success); }
.s-cell[data-type="ctx"] { color: var(--dv-ink-2); }
.s-cell[data-type="empty"] { background: var(--dv-subtle); opacity: 0.45; }

@container (max-width: 480px) {
  .s-row {
    grid-template-columns: minmax(0, 1fr);
  }
  .s-cell {
    border-right: 0;
  }
  .s-cell[data-type="empty"],
  .s-cell:last-child[data-type="ctx"] {
    display: none;
  }
  .u-row {
    grid-template-columns: 26px 26px 14px minmax(0, 1fr);
  }
}

@media (max-width: 480px) {
  .s-row {
    grid-template-columns: minmax(0, 1fr);
  }
  .s-cell {
    border-right: 0;
  }
  .s-cell[data-type="empty"],
  .s-cell:last-child[data-type="ctx"] {
    display: none;
  }
}

@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover { color: var(--dv-ink); }
  .hunk-btn:hover { background: var(--dv-subtle); }
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  animation-duration: 0.01ms !important;
  transition-duration: 0.01ms !important;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;

function escHtml(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parsePatchToHunks(patch) {
  if (!patch || !String(patch).trim()) return [];
  const rawLines = String(patch).replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");
  const hunks = [];
  let current = null;
  let inHunk = false;
  let oldRem = 0;
  let newRem = 0;
  let oldNo = 1;
  let newNo = 1;

  for (const line of rawLines) {
    if (line.startsWith("diff --git ")) {
      inHunk = false;
      continue;
    }
    const m = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)/.exec(line);
    if (m) {
      oldNo = Number(m[1]);
      oldRem = Number(m[2] ?? 1);
      newNo = Number(m[3]);
      newRem = Number(m[4] ?? 1);
      inHunk = oldRem > 0 || newRem > 0;
      current = { header: line, lines: [], status: "pending" };
      hunks.push(current);
      continue;
    }
    if (line.startsWith("@@")) {
      inHunk = true;
      oldRem = Infinity;
      newRem = Infinity;
      current = { header: line, lines: [], status: "pending" };
      hunks.push(current);
      continue;
    }
    if (!inHunk && /^(---|\+\+\+|index |new file|deleted file)/.test(line)) {
      continue;
    }
    if (!current) {
      current = { header: "@@ 补丁片段 @@", lines: [], status: "pending" };
      hunks.push(current);
      inHunk = true;
      oldRem = Infinity;
      newRem = Infinity;
    }
    if (line.startsWith("+")) {
      current.lines.push({ type: "add", oldNo: "", newNo: newNo++, text: line.slice(1) });
      newRem--;
    } else if (line.startsWith("-")) {
      current.lines.push({ type: "del", oldNo: oldNo++, newNo: "", text: line.slice(1) });
      oldRem--;
    } else {
      const txt = line.startsWith(" ") ? line.slice(1) : line;
      current.lines.push({ type: "ctx", oldNo: oldNo++, newNo: newNo++, text: txt });
      oldRem--;
      newRem--;
    }
    if (oldRem <= 0 && newRem <= 0) inHunk = false;
  }
  return hunks;
}

function buildSplitPairs(lines) {
  const pairs = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (l.type === "ctx") {
      pairs.push({ left: l, right: l });
      i++;
      continue;
    }
    const dels = [];
    const adds = [];
    while (i < lines.length && lines[i].type === "del") dels.push(lines[i++]);
    while (i < lines.length && lines[i].type === "add") adds.push(lines[i++]);
    const count = Math.max(dels.length, adds.length);
    for (let k = 0; k < count; k++) {
      pairs.push({
        left: dels[k] || { type: "empty", oldNo: "", text: "" },
        right: adds[k] || { type: "empty", newNo: "", text: "" },
      });
    }
  }
  return pairs;
}

export class DpDiffPreview extends HTMLElement {
  static get observedAttributes() {
    return ["layout", "filename", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._patch = "";
    this._hunks = [];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  get patch() {
    return this._patch;
  }

  set patch(val) {
    this._patch = String(val ?? "");
    this._hunks = parsePatchToHunks(this._patch);
    if (this.isConnected) this.render();
  }

  get hunks() {
    return this._hunks;
  }

  set hunks(val) {
    this._hunks = Array.isArray(val)
      ? val.map((h) => ({ header: h.header || "@@", lines: Array.isArray(h.lines) ? h.lines : [], status: h.status || "pending" }))
      : [];
    if (this.isConnected) this.render();
  }

  setHunkStatus(index, status) {
    const h = this._hunks[index];
    if (!h) return;
    h.status = ["pending", "accepted", "rejected"].includes(status) ? status : "pending";
    this.render();
    this.dispatchEvent(
      new CustomEvent("dp-hunk-decision", {
        bubbles: true,
        composed: true,
        detail: {
          index,
          status: h.status,
          filename: this.getAttribute("filename") || "",
          summary: this._summary(),
        },
      })
    );
  }

  acceptAll() {
    this._hunks.forEach((h) => (h.status = "accepted"));
    this.render();
  }

  rejectAll() {
    this._hunks.forEach((h) => (h.status = "rejected"));
    this.render();
  }

  reset() {
    this._hunks.forEach((h) => (h.status = "pending"));
    this.render();
  }

  _layout() {
    return this.getAttribute("layout") === "split" ? "split" : "unified";
  }

  _summary() {
    let added = 0;
    let removed = 0;
    let accepted = 0;
    let rejected = 0;
    for (const h of this._hunks) {
      if (h.status === "accepted") accepted++;
      else if (h.status === "rejected") rejected++;
      for (const l of h.lines) {
        if (l.type === "add") added++;
        else if (l.type === "del") removed++;
      }
    }
    return { added, removed, totalHunks: this._hunks.length, accepted, rejected };
  }

  render() {
    const layout = this._layout();
    const filename = this.getAttribute("filename") || "未指定文件";
    const stats = this._summary();

    const bodyHtml = !this._hunks.length
      ? `<div class="empty">未传入补丁内容，请通过 patch 属性注入 unified diff。</div>`
      : this._hunks
          .map((h, idx) => {
            const actionHtml =
              h.status === "pending"
                ? `<button type="button" class="hunk-btn" data-hunk="${idx}" data-kind="reject">拒绝</button>
                   <button type="button" class="hunk-btn" data-hunk="${idx}" data-kind="accept">接受</button>`
                : `<span class="hunk-pill" data-tone="${h.status}">${h.status === "accepted" ? "已接受" : "已拒绝"}</span>
                   <button type="button" class="hunk-btn" data-hunk="${idx}" data-kind="undo">撤销</button>`;

            const rowsHtml =
              layout === "split"
                ? buildSplitPairs(h.lines)
                    .map(
                      (pair) => `
                        <div class="s-row">
                          <div class="s-cell" data-type="${pair.left.type}">
                            <span class="ln">${pair.left.oldNo ?? ""}</span>
                            <span class="sig">${pair.left.type === "del" ? "−" : " "}</span>
                            <span class="code">${escHtml(pair.left.text || " ")}</span>
                          </div>
                          <div class="s-cell" data-type="${pair.right.type}">
                            <span class="ln">${pair.right.newNo ?? ""}</span>
                            <span class="sig">${pair.right.type === "add" ? "+" : " "}</span>
                            <span class="code">${escHtml(pair.right.text || " ")}</span>
                          </div>
                        </div>`
                    )
                    .join("")
                : h.lines
                    .map(
                      (l) => `
                        <div class="u-row" data-type="${l.type}">
                          <span class="ln">${l.oldNo}</span>
                          <span class="ln">${l.newNo}</span>
                          <span class="sig">${l.type === "add" ? "+" : l.type === "del" ? "−" : " "}</span>
                          <span class="code">${escHtml(l.text || " ")}</span>
                        </div>`
                    )
                    .join("");

            return `
              <section class="hunk" data-status="${h.status}" aria-label="补丁块 ${idx + 1}">
                <div class="hunk-head">
                  <span class="hunk-range">${escHtml(h.header)}</span>
                  <div class="hunk-actions">${actionHtml}</div>
                </div>
                <div class="diff-scroll">${rowsHtml}</div>
              </section>`;
          })
          .join("");

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" role="region" aria-label="代码补丁变更预览">
        <div class="topbar">
          <div class="file-meta">
            <span class="file-name" title="${escHtml(filename)}">${escHtml(filename)}</span>
            <span class="stats" aria-label="新增 ${stats.added} 行，删除 ${stats.removed} 行">
              <span class="st-add">+${stats.added}</span>
              <span class="st-del">−${stats.removed}</span>
            </span>
          </div>
          <div class="seg" role="group" aria-label="排布模式">
            <button type="button" class="seg-btn" data-layout="unified" aria-pressed="${layout === "unified"}">统一</button>
            <button type="button" class="seg-btn" data-layout="split" aria-pressed="${layout === "split"}">并排</button>
          </div>
        </div>
        <div class="body">${bodyHtml}</div>
      </div>
    `;

    this.shadowRoot.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.layout;
        if (next === this._layout()) return;
        this.setAttribute("layout", next);
        this.dispatchEvent(
          new CustomEvent("dp-layout-change", { bubbles: true, composed: true, detail: { layout: next } })
        );
      });
    });

    this.shadowRoot.querySelectorAll(".hunk-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.hunk);
        const kind = btn.dataset.kind;
        if (kind === "accept") this.setHunkStatus(idx, "accepted");
        else if (kind === "reject") this.setHunkStatus(idx, "rejected");
        else this.setHunkStatus(idx, "pending");
      });
    });
  }
}

if (!customElements.get("dp-diff-preview")) {
  customElements.define("dp-diff-preview", DpDiffPreview);
}
