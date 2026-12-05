(() => {
  const D = window.PARTS;
  const S = D.studio ?? { essays: [], works: [], tokens: [], promptCount: 0, audio: [], uiSounds: { items: [] }, kits: [], notes: [] };
  const ESSAYS = S.essays ?? [];
  const PROBLEM_GROUPS = D.problemGroups ?? [];
  const PARTS_BY_ID = new Map(D.parts.map((p) => [p.id, p]));
  const SFX_ITEMS = S.uiSounds?.items ?? [];
  const $ = (s) => document.querySelector(s);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const host = (u) => u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
  const hasPartialRefined = D.parts.some((p) => Boolean(p.refined)) && D.parts.some((p) => !p.refined);
  const state = {
    q: "",
    problem: null,
    readyOnly: false,
    refinedOnly: hasPartialRefined,
    kind: null,
    sitesTab: "local",
    sitesViews: { local: "grid", notes: "list", web: "list", favs: "list" },
    noteGroup: null,
    localKind: null,
    audioMode: SFX_ITEMS.length ? "sfx" : "voices",
    audioGroup: null,
    sfxVol: 0.45,
    sfxBright: "balanced",
  };

  if (location.protocol === "file:") {
    document.body.insertAdjacentHTML("afterbegin", `<p style="margin:0;padding:10px 16px;background:#fff4d6;color:#17181a;font-size:13px;text-align:center">Studio 舞台与本地创作资产需要本机服务才能运行：在终端执行 <code>design-parts open</code> 打开。</p>`);
  }

  // ---------- 常用 SVG 图标 ----------
  const ARROW_SVG = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5h7v7M12.5 3.5 3.5 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const ARROW_RIGHT_SVG = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9m-3.5-3.5L12.5 8 9 11.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const COPY_SVG = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="8" height="8" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.45"/><path d="M11 5V3.8A1.3 1.3 0 0 0 9.7 2.5H3.8A1.3 1.3 0 0 0 2.5 3.8v5.9A1.3 1.3 0 0 0 3.8 11H5" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/></svg>`;
  const CHECK_SM_SVG = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.8" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const PLAY_SVG = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6l8-4.8Z" fill="currentColor"/></svg>`;
  const PAUSE_SVG = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="3.2" width="3" height="9.6" rx="1" fill="currentColor"/><rect x="9" y="3.2" width="3" height="9.6" rx="1" fill="currentColor"/></svg>`;
  const TUNE_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="2.5" y1="4.5" x2="13.5" y2="4.5"/><circle cx="6" cy="4.5" r="1.5" fill="var(--surface)"/><line x1="2.5" y1="8" x2="13.5" y2="8"/><circle cx="10.5" cy="8" r="1.5" fill="var(--surface)"/><line x1="2.5" y1="11.5" x2="13.5" y2="11.5"/><circle cx="5.5" cy="11.5" r="1.5" fill="var(--surface)"/></svg>`;

  // ---------- 全站深浅色模式（默认浅色，切换后记入本地存储） ----------
  let siteTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  function updateThemeButton() {
    $("#themeLight")?.setAttribute("aria-pressed", String(siteTheme === "light"));
    $("#themeDark")?.setAttribute("aria-pressed", String(siteTheme === "dark"));
  }
  function syncTileTheme(iframe, supportsDark) {
    if (!supportsDark) return;
    iframe?.contentWindow?.postMessage({ type: "dp:theme", theme: siteTheme }, "*");
  }
  function setSiteTheme(next) {
    siteTheme = next === "dark" ? "dark" : "light";
    if (siteTheme === "dark") document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    try { localStorage.setItem("dp-theme", siteTheme); } catch {}
    updateThemeButton();
    for (const [p, t] of tiles) {
      if (p.supportsDark) syncTileTheme(t.querySelector("iframe"), true);
    }
    if (current) {
      if (current.supportsDark) {
        const themeCtl = current.controls.find((c) => c.name === "theme");
        if (themeCtl) {
          values.theme = siteTheme;
          renderControls();
        }
        applyStageTheme(siteTheme);
        if (activeTab === "code" && activeCodeSection === "usage") renderCodeBody();
      } else {
        applyStageTheme("light");
      }
    }
  }
  updateThemeButton();

  // ---------- 归属与出处渲染辅助 ----------
  const provPillHtml = (pv) =>
    pv ? `<span class="prov-pill prov-${esc(pv.tier || "own")}">${esc(pv.label || "自研原创")}</span>` : "";

  function provLineHtml(pv, { showBoundary = false } = {}) {
    if (!pv) return "";
    const parts = [provPillHtml(pv)];
    if (pv.author) parts.push(`<span class="prov-author">${esc(pv.author)}</span>`);
    if (pv.license) parts.push(`<span class="prov-author">· ${esc(pv.license)}</span>`);
    if (showBoundary && pv.boundary) parts.push(`<span class="prov-author">· ${esc(pv.boundary)}</span>`);
    if (pv.url) {
      parts.push(`<a class="prov-link" href="${esc(pv.url)}" target="_blank" rel="noopener">查看原出处 ↗</a>`);
    }
    return `<div class="prov-line">${parts.join("")}</div>`;
  }

  function linkifyCredit(text) {
    const raw = String(text ?? "");
    const re = /https?:\/\/[^\s，。；、）)》"']+/g;
    let out = "";
    let last = 0;
    for (const m of raw.matchAll(re)) {
      if (m.index > last) out += esc(raw.slice(last, m.index));
      const url = m[0].replace(/[.,;]+$/, "");
      const tail = m[0].slice(url.length);
      out += `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a>${esc(tail)}`;
      last = m.index + m[0].length;
    }
    if (last < raw.length) out += esc(raw.slice(last));
    return out;
  }

  function setModalProv(pv) {
    const el = $("#modalProv");
    if (!el) return;
    if (!pv) {
      el.hidden = true;
      el.innerHTML = "";
      el.classList.remove("is-replica");
      return;
    }
    el.hidden = false;
    el.classList.toggle("is-replica", pv.tier === "replica" || pv.tier === "third_party");
    const items = [provPillHtml(pv)];
    if (pv.author) items.push(`<span>出处：${esc(pv.author)}</span>`);
    if (pv.license) items.push(`<span>· ${esc(pv.license)}</span>`);
    if (pv.boundary) items.push(`<span>· ${esc(pv.boundary)}</span>`);
    if (pv.url) items.push(`<a class="prov-link" href="${esc(pv.url)}" target="_blank" rel="noopener">查看原出处 ↗</a>`);
    el.innerHTML = items.join("");
  }

  // ---------- 搜索索引 ----------
  const hay = new Map();
  for (const e of ESSAYS) hay.set(e, [e.issue, e.title, e.summary, e.topic, e.status, e.slices, ...(e.tags ?? []), ...(e.relatedParts ?? []).map((id) => `${id} ${PARTS_BY_ID.get(id)?.name ?? ""}`)].join(" ").toLowerCase());
  for (const p of D.parts) hay.set(p, [p.name, p.blurb, p.pitch, p.how, p.id, p.problemGroup, p.component?.tag, p.provenance?.label, p.provenance?.author, ...p.verbs, ...(p.aliases ?? [])].join(" ").toLowerCase());
  for (const s of D.sites) hay.set(s, [s.name, s.url, s.kind, ...(s.families ?? []), s.lookFor, s.yourNote].join(" ").toLowerCase());
  for (const w of S.works) hay.set(w, [w.title, w.kind, w.summary, w.sourceLabel, w.provenance?.label, w.provenance?.author, ...(w.tags ?? [])].join(" ").toLowerCase());
  for (const t of S.tokens) hay.set(t, [t.name, t.summary, t.provenance?.label, t.provenance?.author, ...(t.specs ?? []).flat()].join(" ").toLowerCase());
  for (const sf of SFX_ITEMS) hay.set(sf, [sf.id, sf.name, sf.group, sf.when, ...(sf.tags ?? [])].join(" ").toLowerCase());
  for (const a of S.audio) hay.set(a, [a.name, a.file, a.group, a.format, a.provenance?.label, a.provenance?.author].join(" ").toLowerCase());
  for (const k of S.kits) hay.set(k, [k.name, k.slug, k.kind, k.summary, ...(k.tags ?? [])].join(" ").toLowerCase());
  for (const n of S.notes) hay.set(n, [n.title, n.group, n.summary, n.provenance?.label, n.provenance?.author, n.provenance?.license].join(" ").toLowerCase());
  const matches = (x) => {
    const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const h = hay.get(x) ?? "";
    return words.every((w) => h.includes(w));
  };

  // ---------- 左侧固定侧栏目录树（高信息密度，支持折叠与搜索联动） ----------
  const sbCollapsedGroups = new Set();
  const CHEV_SVG = `<svg class="sb-chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5 6 7.5l3-3"/></svg>`;

  function populateSidebarCounts() {
    const curatedSites = D.sites.filter((s) => s.kind !== "待确认").length;
    if ($("#sbCompCount")) $("#sbCompCount").textContent = String(D.parts.length);
    if ($("#sbEssayCount")) $("#sbEssayCount").textContent = String(ESSAYS.length);
    if ($("#sbStyleCount")) $("#sbStyleCount").textContent = String(S.tokens.length);
    if ($("#sbAudioCount")) $("#sbAudioCount").textContent = String(SFX_ITEMS.length + S.audio.length);
    if ($("#sbMatCount")) $("#sbMatCount").textContent = String(S.notes.length + curatedSites);
    if ($("#sbTreeTotal")) $("#sbTreeTotal").textContent = String(D.parts.length);
    if ($("#tbEssayCount")) $("#tbEssayCount").textContent = String(ESSAYS.length);
  }

  function renderSidebarTree() {
    const box = $("#sidebarTree");
    if (!box) return;
    box.replaceChildren();
    const activeId = current ? current.id : null;
    const searching = Boolean(state.q.trim());

    for (const g of PROBLEM_GROUPS) {
      const items = D.parts.filter((p) => p.problemGroup === g.id && (!searching || matches(p)));
      if (!items.length) continue;
      const wrap = document.createElement("div");
      const isCollapsed = !searching && sbCollapsedGroups.has(g.id);
      wrap.className = `sb-group${isCollapsed ? " collapsed" : ""}`;
      wrap.innerHTML = `
        <button type="button" class="sb-group-btn" aria-expanded="${String(!isCollapsed)}">
          ${CHEV_SVG}
          <span>${esc(g.label)}</span>
          <span class="n">${items.length}</span>
        </button>
        <div class="sb-group-items"></div>`;
      const btn = wrap.querySelector(".sb-group-btn");
      btn.addEventListener("click", () => {
        if (sbCollapsedGroups.has(g.id)) sbCollapsedGroups.delete(g.id);
        else sbCollapsedGroups.add(g.id);
        const nowCollapsed = sbCollapsedGroups.has(g.id);
        wrap.classList.toggle("collapsed", nowCollapsed);
        btn.setAttribute("aria-expanded", String(!nowCollapsed));
      });
      const list = wrap.querySelector(".sb-group-items");
      for (const p of items) {
        const a = document.createElement("a");
        a.className = `sb-item${activeId === p.id ? " active" : ""}`;
        a.href = `#/p/${encodeURIComponent(p.note)}/${encodeURIComponent(p.anchor)}`;
        const provLabel = p.provenance?.label || "机制重写";
        const provTitle = p.provenance?.license && provLabel === "开源移植" ? `${provLabel} · ${p.provenance.license}` : provLabel;
        let mark = `<span class="sb-mark is-rebuilt" title="${esc(provTitle)}">·</span>`;
        if (p.status === "已验收") mark = `<span class="sb-mark is-verified" title="已验收">✓</span>`;
        else if (p.provenance?.tier === "own") mark = `<span class="sb-mark is-own" title="自研原创">✦</span>`;
        a.innerHTML = `<span class="sb-item-name">${esc(p.name)}</span>${mark}`;
        a.addEventListener("click", closeDrawer);
        list.append(a);
      }
      box.append(wrap);
    }
  }

  function setDrawerOpen(open) {
    const isOpen = Boolean(open);
    const drawer = $("#drawer");
    document.body.classList.toggle("drawer-open", isOpen);
    if (drawer) {
      drawer.inert = !isOpen;
      drawer.setAttribute("aria-hidden", String(!isOpen));
    }
    $("#drawerOpen")?.setAttribute("aria-expanded", String(isOpen));
    if ($("#drawerBackdrop")) $("#drawerBackdrop").hidden = !isOpen;
    if (isOpen) {
      $("#sidebarTree .sb-item.active")?.scrollIntoView({ block: "nearest" });
    }
  }
  function closeDrawer() {
    setDrawerOpen(false);
  }
  function toggleDrawer() {
    setDrawerOpen(!document.body.classList.contains("drawer-open"));
  }

  // ---------- 零件墙：Bencho 式无杂音 28px 活卡片 + 3 列最短列优先瀑布流 ----------
  const wall = $("#wall");
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting && !e.target.src) e.target.src = e.target.dataset.src;
    }
  }, { rootMargin: "700px 0px" });
  const tiles = new Map();
  let pendingSourceTile = null;
  let activeSourceTile = null;

  function triggerZoomFromTile(p, tileEl) {
    pendingSourceTile = tileEl;
    location.hash = `#/p/${encodeURIComponent(p.note)}/${encodeURIComponent(p.anchor)}`;
  }

  // 接收卡片内空白区点击消息，直接从该卡原地放大进入详情工作台
  window.addEventListener("message", (e) => {
    if (e.data?.type !== "dp:open-stage") return;
    if (!$("#detail").hidden) return;
    for (const [p, t] of tiles) {
      const ifr = t.querySelector("iframe");
      if (ifr && ifr.contentWindow === e.source) {
        triggerZoomFromTile(p, t);
        return;
      }
    }
  });

  for (const p of D.parts) {
    const t = document.createElement("article");
    t.className = "tile";
    t.dataset.partId = p.id;
    if (p.supportsDark) t.dataset.dark = "true";
    t.innerHTML = `
      <div class="tile-stage">
        <iframe title="${esc(p.name)}" data-src="${esc(p.stage)}" style="height:${p.height}px" loading="lazy"></iframe>
      </div>
      <div class="tile-hud">
        <button type="button" class="tile-name-pill press" aria-label="打开 ${esc(p.name)} 详情与参数">
          ${p.refined ? '<i aria-hidden="true"></i>' : ""}
          <span>${esc(p.name)}</span>
        </button>
        <div class="tile-hud-r">
          <button type="button" class="tile-fab tile-play-btn press" aria-label="演示 ${esc(p.name)}" title="重播演示">${PLAY_SVG}</button>
          <button type="button" class="tile-fab tile-open-btn press" aria-label="放大调参 ${esc(p.name)}" title="放大并调参">${TUNE_SVG}</button>
        </div>
      </div>`;
    const ifr = t.querySelector("iframe");
    ifr.addEventListener("load", () => {
      if (!ifr.src) return;
      ifr.classList.add("ready");
      syncTileTheme(ifr, p.supportsDark);
    });
    t.querySelector(".tile-name-pill").addEventListener("click", () => triggerZoomFromTile(p, t));
    t.querySelector(".tile-open-btn").addEventListener("click", () => triggerZoomFromTile(p, t));
    const playBtn = t.querySelector(".tile-play-btn");
    playBtn.addEventListener("click", () => {
      if (!ifr.src) ifr.src = ifr.dataset.src;
      ifr.contentWindow?.postMessage({ type: "dp:replay" }, "*");
      playBtn.classList.add("firing");
      clearTimeout(playBtn._t);
      playBtn._t = setTimeout(() => playBtn.classList.remove("firing"), 260);
    });
    io.observe(ifr);
    tiles.set(p, t);
  }

  let lastColCount = 0;
  function wallColumnCount() {
    const w = window.innerWidth;
    if (w <= 760) return 1;
    if (w <= 1220) return 2;
    return 3;
  }

  function layoutWallColumns(visibleParts) {
    const n = wallColumnCount();
    lastColCount = n;
    const cols = Array.from({ length: n }, () => {
      const c = document.createElement("div");
      c.className = "wall-col";
      return c;
    });
    const heights = new Array(n).fill(0);
    for (const p of visibleParts) {
      let best = 0;
      for (let i = 1; i < n; i++) {
        if (heights[i] < heights[best]) best = i;
      }
      const tile = tiles.get(p);
      if (tile) {
        tile.hidden = false;
        cols[best].append(tile);
        heights[best] += (p.height ?? 380) + 14;
      }
    }
    wall.replaceChildren(...cols);
  }
  populateSidebarCounts();

  // ---------- 文章首页：单源双出口前台 ----------
  function renderArticles() {
    const list = $("#articlesList");
    const empty = $("#articlesEmpty");
    const stat = $("#articlesStat");
    const flow = $("#studioFlow");
    if (!list) return;

    const readyCount = D.readyCount ?? D.parts.filter((p) => Boolean(p.component)).length;
    if (stat) stat.textContent = `${String(ESSAYS.length).padStart(2, "0")} 篇文章 · ${readyCount} 个可复用组件`;

    const matched = ESSAYS.filter(matches);
    list.replaceChildren();
    for (const e of matched) {
      const row = document.createElement("article");
      row.className = "article-item";
      const isRoute = e.kind === "route";
      const chips = (e.relatedParts ?? [])
        .map((id) => PARTS_BY_ID.get(id))
        .filter(Boolean)
        .map(
          (p) =>
            `<a class="part-chip press" href="#/p/${encodeURIComponent(p.note)}/${encodeURIComponent(p.anchor)}"><span class="comp-dot" aria-hidden="true"></span><span>${esc(p.name)}</span></a>`
        )
        .join("");
      const openLinkAttrs = isRoute ? `href="${esc(e.href)}"` : `href="${esc(e.href)}" target="_blank" rel="noopener"`;
      const issueNum = (e.issue || "").replace(/[^\d]/g, "").padStart(2, "0") || "01";
      row.innerHTML = `
        <div class="article-num-col" aria-hidden="true">${esc(issueNum)}</div>
        <div class="article-main">
          <div class="article-meta">
            <span class="article-status">${esc(e.status)}</span>
            <span>${esc(e.topic)}</span>
            ${e.readingTime ? `<span>约 ${esc(e.readingTime)}</span>` : ""}
            ${e.slices ? `<span>${esc(e.slices)}</span>` : ""}
            ${e.publicSafe ? `<span class="article-pub">可公开</span>` : ""}
          </div>
          <h2><a class="article-title-link" ${openLinkAttrs}>${esc(e.title)}</a></h2>
          <p class="article-summary">${esc(e.summary)}</p>
          ${chips ? `<div class="article-parts"><span class="article-parts-lbl">关联真组件</span>${chips}</div>` : ""}
        </div>
        <a class="article-open press" ${openLinkAttrs}>
          <span>${isRoute ? "站内阅读" : "打开全文"}</span>
          <span class="sr-arrow" aria-hidden="true">${isRoute ? ARROW_RIGHT_SVG : ARROW_SVG}</span>
        </a>`;
      list.append(row);
    }

    if (empty) {
      empty.hidden = matched.length > 0;
      empty.textContent = ESSAYS.length
        ? `没有找到匹配「${state.q}」的文章。可以换个词，或到组件与资料页搜索。`
        : "当前数据源未配置文章清单（living/essays/manifest.json）。";
    }

    if (flow) {
      const curatedSites = D.sites.filter((s) => s.kind !== "待确认").length;
      flow.innerHTML = `
        <a class="flow-card press" href="#/materials">
          <span class="flow-num">01 / 资料层</span>
          <h3>保留观察、笔记与原出处</h3>
          <p>${S.notes.length} 篇笔记与手册、${curatedSites} 个外部参考站和本机复刻归档在此，不污染文章与 AI 检索。</p>
        </a>
        <a class="flow-card press" href="#/components">
          <span class="flow-num">02 / 组件工作台</span>
          <h3>按品类归组的真组件</h3>
          <p>${D.parts.length} 个交互组件按「${esc(PROBLEM_GROUPS.map((g) => g.label).join(" / "))}」${PROBLEM_GROUPS.length} 类组织，点开可实时调参与复制代码。</p>
        </a>
        <div class="flow-card flow-card-ai">
          <span class="flow-num">03 / AI 检索底座</span>
          <h3>去噪后的严选生产池</h3>
          <p>${readyCount} 个封装件优先召回，${S.promptCount} 份风格提示词模板已移出默认搜索池，避免 AI 抄入空话。</p>
          <button type="button" class="quiet-btn press" id="copyReadyCmd">${COPY_SVG}<span>复制 design-parts search --ready</span></button>
        </div>`;
      flow.querySelector("#copyReadyCmd")?.addEventListener("click", () =>
        copy("design-parts search --ready", "已复制严选组件检索命令")
      );
    }
  }

  function renderEssayRibbon() {
    const box = $("#essayRibbon");
    if (!box) return;
    if (!ESSAYS.length || state.q || state.problem || state.readyOnly) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.innerHTML = ESSAYS.map((e) => {
      const isRoute = e.kind === "route";
      const attrs = isRoute ? `href="${esc(e.href)}"` : `href="${esc(e.href)}" target="_blank" rel="noopener"`;
      return `
        <a class="er-card press" ${attrs}>
          <div class="er-top">
            <span class="er-issue">${esc(e.issue)} · ${esc(e.topic)}</span>
            <span>${esc(e.slices || e.readingTime)} ${isRoute ? "→" : "↗"}</span>
          </div>
          <h2 class="er-title">${esc(e.title)}</h2>
          <span class="er-sub">${esc(e.summary)}</span>
        </a>`;
    }).join("");
  }

  function renderProblemGroups() {
    const box = $("#verbs");
    box.replaceChildren();
    const base = D.parts.filter((p) => matches(p) && (!state.readyOnly || Boolean(p.component)));
    const refinedAll = base.filter((p) => Boolean(p.refined));
    const chip = (label, n, on, fn, extraClass = "") => {
      const b = document.createElement("button");
      b.className = `chip press${extraClass ? ` ${extraClass}` : ""}`;
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
      b.addEventListener("click", fn);
      box.append(b);
    };
    const searching = Boolean(state.q.trim());
    const showCurated = refinedAll.length > 0 && refinedAll.length < base.length && !searching;
    if (showCurated) {
      chip("精选", refinedAll.length, state.refinedOnly && !state.problem, () => setState({ refinedOnly: true, problem: null }), "is-curated");
    }
    chip("全部", base.length, (!state.refinedOnly || !showCurated || searching) && !state.problem, () => setState({ refinedOnly: false, problem: null }));
    for (const g of PROBLEM_GROUPS) {
      const n = base.filter((p) => p.problemGroup === g.id).length;
      if (n || state.problem === g.id) {
        chip(g.label, n, state.problem === g.id, () =>
          setState(state.problem === g.id ? { problem: null, refinedOnly: hasPartialRefined } : { problem: g.id, refinedOnly: false })
        );
      }
    }
    $("#readyFilterBtn")?.setAttribute("aria-pressed", String(state.readyOnly));
    const clearBtn = $("#clearFiltersBtn");
    if (clearBtn) clearBtn.hidden = !(state.q || state.problem || state.readyOnly);
  }

  function renderKits() {
    const sec = $("#kitsSection");
    const grid = $("#kitsGrid");
    if (!sec || !grid) return;
    if (!S.kits.length || state.problem || state.readyOnly) {
      sec.hidden = true;
      return;
    }
    const items = S.kits.filter(matches);
    sec.hidden = items.length === 0;
    if (sec.hidden) return;
    $("#kitsStat").textContent = `${String(items.length).padStart(2, "0")} 项`;
    grid.replaceChildren();
    for (const k of items) {
      const row = document.createElement("article");
      row.className = "kit-row";
      const isLive = k.status === "已验证" || k.status === "已定稿";
      row.innerHTML = `
        <div class="kit-row-main">
          <div class="kit-row-top">
            ${isLive ? '<span class="kit-row-dot" title="已验证"></span>' : ""}
            <h3>${esc(k.name)}</h3>
            <span class="kit-row-kind">${esc(k.kind)}</span>
          </div>
          <p class="kit-row-desc">${esc(k.summary)}</p>
        </div>
        <button type="button" class="quiet-btn press">${COPY_SVG}<span>复制路径</span></button>`;
      row.querySelector("button").addEventListener("click", () => copy(k.entryPath, `已复制「${k.name}」的路径`));
      grid.append(row);
    }
  }

  let lastVisibleParts = [];
  function renderWall() {
    renderEssayRibbon();
    renderProblemGroups();
    const searching = Boolean(state.q.trim());
    const baseParts = D.parts.filter((p) => matches(p) && (!state.readyOnly || Boolean(p.component)));
    const allBaseRefined = baseParts.length > 0 && baseParts.every((p) => Boolean(p.refined));
    const useRefined = state.refinedOnly && !searching && !state.problem && !allBaseRefined;
    const visible = [];
    for (const p of D.parts) {
      const ok =
        matches(p) &&
        (!state.problem || p.problemGroup === state.problem) &&
        (!state.readyOnly || Boolean(p.component)) &&
        (!useRefined || Boolean(p.refined));
      if (ok) visible.push(p);
    }
    lastVisibleParts = visible;
    layoutWallColumns(visible);
    const shown = visible.length;

    const expandBox = $("#wallExpand");
    if (expandBox) {
      const totalAvail = D.parts.filter((p) => !state.readyOnly || Boolean(p.component)).length;
      if (useRefined && totalAvail > shown) {
        expandBox.hidden = false;
        expandBox.innerHTML = `<button type="button" class="wall-expand-btn press" id="expandAllPartsBtn">展开全部 ${totalAvail} 个部件<span>含其余 ${totalAvail - shown} 项参考 ↓</span></button>`;
        expandBox.querySelector("#expandAllPartsBtn")?.addEventListener("click", () => setState({ refinedOnly: false }));
      } else {
        expandBox.hidden = true;
        expandBox.replaceChildren();
      }
    }

    renderKits();
    const homeStat = $("#homeStat");
    if (homeStat) {
      const readyCount = D.readyCount ?? D.parts.filter((p) => Boolean(p.component)).length;
      homeStat.textContent = useRefined
        ? `精选 ${shown} / 共 ${D.parts.length} 个组件`
        : (state.q || state.problem || state.readyOnly)
          ? `显示 ${shown} / ${D.parts.length} 个组件`
          : allBaseRefined
            ? `共 ${D.parts.length} 个组件`
            : `${D.parts.length} 个组件 · ${readyCount} 个独立封装`;
    }
    const empty = $("#empty");
    const kitHits = !state.problem && !state.readyOnly ? S.kits.filter(matches).length : 0;
    empty.hidden = shown > 0 || kitHits > 0;
    empty.textContent = `没有名字或说明里含「${state.q}」的组件。可以换个词，或到设计手记、风格、声音、资料页找找。另有 ${D.notOnWall} 条交互参考没放上页面，AI 检索时会用到。`;
    $("#foot").textContent = `这里的 ${D.parts.length} 个组件都能直接操作和复制。另有 ${D.notOnWall} 条交互参考没放上页面，AI 检索时会用到。`;
  }
  addEventListener("resize", () => {
    if (wallColumnCount() !== lastColCount && lastVisibleParts.length) {
      layoutWallColumns(lastVisibleParts);
    }
  });

  // ---------- 详情：舞台 + 参数面板 + 四段代码区 + 复制提示词 ----------
  let current = null;
  let frame = null;
  let values = {};
  let activeTab = "preview";
  let activeCodeSection = "install";
  let activeFileIndex = 0;

  const optionLabel = (c, v) => c.options?.find((o) => String(o.value) === String(v))?.label ?? String(v);
  const fmt = (c, v) => {
    if (c.type === "toggle") return v ? "开" : "关";
    if (c.type === "select") return optionLabel(c, v);
    return `${+(+v).toFixed(3)}${c.unit ?? ""}`;
  };
  const wireValue = (c, v) => (c.type === "toggle" || c.type === "select" ? String(v) : `${v}${c.unit ?? ""}`);
  const send = (name, value) => frame?.contentWindow?.postMessage({ type: "dp:set", name, value }, "*");

  function applyStageTheme(theme) {
    const resolved = current?.supportsDark ? (theme === "dark" ? "dark" : "light") : "light";
    if (activeTab === "preview") $("#dStage").dataset.stageTheme = resolved;
    else delete $("#dStage").dataset.stageTheme;
    frame?.contentWindow?.postMessage({ type: "dp:theme", theme: resolved }, "*");
  }

  function sendAll() {
    if (!current) return;
    const stageTheme = current.supportsDark ? (values.theme ?? siteTheme) : "light";
    applyStageTheme(stageTheme);
    for (const c of current.controls) {
      if (c.name === "theme") continue;
      send(c.name, wireValue(c, values[c.name]));
    }
  }

  function buildUsageSnippet(p, vals, { withThemeComment = false } = {}) {
    const comp = p.component;
    if (!comp?.usage) {
      const fileList = (p.code ?? []).map((f) => `// - ${f.name}`).join("\n");
      return `// ${p.name}（${p.kindLabel || "多文件本地工具标本"}）\n${fileList ? `// 包含模块：\n${fileList}\n` : ""}// 运行下方命令交给 AI，按模块接入：\ndesign-parts get ${p.id}`;
    }
    const map = comp.attrMap ?? {};
    const parts = [];
    for (const c of p.controls) {
      const attr = map[c.name];
      if (!attr) continue;
      const cur = vals[c.name];
      const def = c.value;
      const changed = String(cur) !== String(def);
      if (c.type === "toggle") {
        if (cur) parts.push(attr);
      } else if (changed || (attr === "theme" && cur === "dark")) {
        const valStr = c.type === "select" ? String(cur) : `${+(+cur).toFixed(3)}${c.unit ?? ""}`;
        parts.push(`${attr}="${valStr}"`);
      }
    }
    const attrStr =
      parts.length >= 3
        ? "\n  " + parts.join("\n  ") + "\n"
        : parts.length
          ? " " + parts.join(" ")
          : "";
    const raw = comp.usage.replace("{{attrs}}", attrStr);
    if (!withThemeComment || comp.tag === "dp-collapsible-item") return raw;
    const themeHint = [
      `<!-- 无需改源码，通过 --dp-* 变量即可融入宿主产品主题：`,
      `     <${comp.tag} style="--dp-accent:#2558e8; --dp-surface:#ffffff; --dp-radius:14px">`,
      `     完整变量：--dp-surface / --dp-ink / --dp-muted / --dp-line / --dp-accent / --dp-radius -->`,
    ].join("\n");
    return `${themeHint}\n${raw}`;
  }

  function hasNonDefaultParams(p, vals) {
    return p.controls.some((c) => String(vals[c.name]) !== String(c.value));
  }

  function buildAiPrompt(p, vals) {
    const lines = [];
    lines.push(`请参考本地 Studio 组件库中的「${p.name}」（${p.id}）实现以下交互：`);
    lines.push("");
    lines.push(`作用：${p.pitch || p.blurb || p.how}`);
    if (p.controls.length) {
      lines.push("");
      lines.push("当前调定参数：");
      for (const c of p.controls) {
        const mark = String(vals[c.name]) !== String(c.value) ? "（已调整）" : "";
        lines.push(`- ${c.label}（${c.name}）：${fmt(c, vals[c.name])}${mark}`);
      }
    }
    if (p.component) {
      lines.push("");
      lines.push(`组件接入（${p.component.deps}）：`);
      lines.push(`- 标签：<${p.component.tag}>`);
      lines.push(`- 本地源文件：${p.component.path}`);
      if (p.component.tag !== "dp-collapsible-item") {
        lines.push("- 主题换肤：无需修改组件源码，在宿主容器或组件标签覆写 --dp-surface / --dp-surface-subtle / --dp-ink / --dp-ink-2 / --dp-muted / --dp-line / --dp-radius / --dp-accent / --dp-accent-soft / --dp-font / --dp-mono 即可。");
      }
      lines.push("- 用法示例：");
      lines.push("```html");
      lines.push(buildUsageSnippet(p, vals));
      lines.push("```");
    } else {
      lines.push("");
      lines.push(`类型：${p.kindLabel || "多文件本地工具标本"}（非单文件 Web Component）`);
      if (p.code?.length) lines.push(`- 模块文件：${p.code.map((f) => f.name).join("、")}`);
      lines.push(`- 接入命令：design-parts get ${p.id}`);
    }
    if (p.how) {
      lines.push("");
      lines.push(`核心机制：${p.how}`);
    }
    if (p.a11y && Object.keys(p.a11y).length) {
      lines.push("");
      lines.push("无障碍与降级要求：");
      for (const [k, v] of Object.entries(p.a11y)) lines.push(`- ${k}：${v}`);
    }
    if (p.avoid) {
      lines.push("");
      lines.push(`必须避开：${p.avoid}`);
    }
    if (p.replace) {
      lines.push(`接入时替换：${p.replace}`);
    }
    if (p.provenance) {
      lines.push("");
      const lic = p.provenance.license ? `（${p.provenance.license}）` : "";
      lines.push(`来源归属：${p.provenance.label}${lic} · ${p.provenance.author}${p.provenance.url ? `（${p.provenance.url}）` : ""}`);
      if (p.provenance.boundary) lines.push(`使用边界：${p.provenance.boundary}`);
    }
    return lines.join("\n");
  }

  function showPreview() {
    activeTab = "preview";
    $("#tPreview").setAttribute("aria-selected", "true");
    $("#tCode").setAttribute("aria-selected", "false");
    frame = document.createElement("iframe");
    frame.title = `${current.name} 运行中`;
    frame.src = current.stage;
    frame.addEventListener("load", sendAll);
    $("#dBody").replaceChildren(frame);
    $("#replay").hidden = false;
    applyStageTheme(current.supportsDark ? (values.theme ?? siteTheme) : "light");
  }

  function highlightCode(src, lang = "js") {
    const text = String(src ?? "");
    const re =
      lang === "html"
        ? /(<!--[\s\S]*?-->)|(<\/?[a-zA-Z][\w-]*)|(\s[a-zA-Z_:][\w:.-]*)(?==)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\/\/[^\n]*|^#[^\n]*)/gm
        : /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|(`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(import|export|from|const|let|var|class|extends|static|return|if|else|for|of|in|async|await|new|get|set|function|try|catch|true|false|null|undefined)\b|(\b\d+(?:\.\d+)?(?:ms|px|%|s|deg|em|rem)?\b)/g;
    let out = "";
    let last = 0;
    for (const m of text.matchAll(re)) {
      if (m.index > last) out += esc(text.slice(last, m.index));
      const raw = m[0];
      let cls = "";
      if (lang === "html") {
        if (m[1] || m[5]) cls = "hl-com";
        else if (m[2]) cls = "hl-tag";
        else if (m[3]) cls = "hl-attr";
        else if (m[4]) cls = "hl-str";
      } else {
        if (m[1]) cls = "hl-com";
        else if (m[2]) cls = "hl-str";
        else if (m[3]) cls = "hl-kw";
        else if (m[4]) cls = "hl-num";
      }
      out += cls ? `<span class="${cls}">${esc(raw)}</span>` : esc(raw);
      last = m.index + raw.length;
    }
    if (last < text.length) out += esc(text.slice(last));
    return out;
  }

  function formatSize(text) {
    const lines = String(text ?? "").split("\n").length;
    const kb = (new Blob([text ?? ""]).size / 1024).toFixed(1);
    return `${lines} 行 · ${kb} KB`;
  }

  function renderTheory(p) {
    const kv = (obj) =>
      obj && Object.keys(obj).length
        ? `<ul class="theory-list">${Object.entries(obj).map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join("")}</ul>`
        : "";
    const sec = (title, body) => (body ? `<div class="theory-sec"><h4>${esc(title)}</h4>${body}</div>` : "");
    const formulaHtml = p.formula
      ? `<div class="theory-sec">
          <div class="formula-head"><h4>核心公式与实现要点</h4><button type="button" class="formula-copy press" id="copyFormula">复制公式</button></div>
          <pre class="formula-pre">${highlightCode(p.formula, "js")}</pre>
        </div>`
      : "";
    return `<div class="theory">
      ${formulaHtml}
      ${sec("核心机制", (p.principles || p.how) && `<p>${esc(p.principles || p.how)}</p>`)}
      ${sec("关键参数", kv(p.params))}
      ${sec("状态流转", p.states?.length && `<p>${p.states.map(esc).join(" → ")}</p>`)}
      ${sec("无障碍与降级", kv(p.a11y))}
      ${sec("使用边界（避免）", p.avoid && `<p>${esc(p.avoid)}</p>`)}
      ${sec("接入时替换", p.replace && `<p>${esc(p.replace)}</p>`)}
    </div>`;
  }

  function renderCodeBody() {
    const p = current;
    const files = p.code ?? [];
    const comp = p.component;
    const sections = [
      { id: "install", label: "安装" },
      { id: "usage", label: "用法" },
      { id: "code", label: "代码" },
      { id: "how", label: "原理" },
    ];
    let copyText = "";
    let copyLabel = "复制";
    let contentHtml = "";

    if (activeCodeSection === "install") {
      const moduleLines = !comp && files.length ? `\n# 包含模块文件（共 ${files.length} 个）：\n${files.map((f) => `# - living/${p.note}/${f.name}`).join("\n")}\n` : "";
      const installText = comp
        ? `${comp.install}\n\n# 或通过本地命令行取得路径与参数说明：\ndesign-parts get ${p.id}`
        : `# ${p.kindLabel || "多文件本地工具标本"}（非单文件 Web Component）${moduleLines}\n# 使用本地命令行取出完整模块与参数说明：\ndesign-parts get ${p.id}`;
      copyText = installText;
      copyLabel = "复制安装";
      contentHtml = `
        <div class="code-subbar">
          <span class="dep-pill${comp ? "" : " plain"}">${esc(comp ? comp.deps : `${p.kindLabel || "多文件本地工具标本"} · ${files.length} 个模块文件`)}</span>
        </div>
        <pre>${highlightCode(installText, "html")}</pre>`;
    } else if (activeCodeSection === "usage") {
      const snippet = buildUsageSnippet(p, values, { withThemeComment: true });
      copyText = snippet;
      copyLabel = "复制用法";
      const synced = comp && hasNonDefaultParams(p, values);
      contentHtml = `
        <div class="code-subbar">
          <span class="dep-pill${comp ? "" : " plain"}">${esc(comp ? `<${comp.tag}>` : `${p.kindLabel || "多文件本地工具标本"} · ${p.id}`)}</span>
          ${synced ? '<span class="sync-note">已同步右侧当前参数</span>' : ""}
        </div>
        <pre>${highlightCode(snippet, "html")}</pre>`;
    } else if (activeCodeSection === "code") {
      const idx = Math.min(activeFileIndex, Math.max(0, files.length - 1));
      const curFile = files[idx];
      copyText = curFile ? curFile.content : p.how;
      copyLabel = curFile ? `复制 ${curFile.name.split("/").pop()}` : "复制";
      const lang = curFile?.name.endsWith(".html") ? "html" : "js";
      const fileBar = files.length
        ? `<div class="code-subbar">${files.map((f, j) => `<button type="button" class="file-pill press" aria-selected="${j === idx}" data-fi="${j}">${esc(f.name)}</button>`).join("")}<span class="code-meta">${esc(formatSize(copyText))}</span></div>`
        : "";
      contentHtml = `${fileBar}<pre>${highlightCode(copyText, lang)}</pre>`;
    } else {
      contentHtml = renderTheory(p);
    }

    const box = document.createElement("div");
    box.className = "code";
    box.innerHTML = `
      <div class="code-tabs" role="tablist" aria-label="代码栏目">
        ${sections.map((s) => `<button role="tab" type="button" class="press" aria-selected="${s.id === activeCodeSection}" data-sec="${s.id}">${esc(s.label)}</button>`).join("")}
        ${activeCodeSection !== "how" ? `<button class="copy-code press" type="button">${esc(copyLabel)}</button>` : ""}
      </div>
      ${contentHtml}`;

    box.querySelectorAll("[data-sec]").forEach((b) =>
      b.addEventListener("click", () => {
        activeCodeSection = b.dataset.sec;
        renderCodeBody();
      })
    );
    box.querySelectorAll("[data-fi]").forEach((b) =>
      b.addEventListener("click", () => {
        activeFileIndex = +b.dataset.fi;
        renderCodeBody();
      })
    );
    box.querySelector(".copy-code")?.addEventListener("click", () => copy(copyText, `已${copyLabel}`));
    box.querySelector("#copyFormula")?.addEventListener("click", () => p.formula && copy(p.formula, "已复制核心公式"));
    $("#dBody").replaceChildren(box);
  }

  function showCode(section) {
    activeTab = "code";
    if (section) activeCodeSection = section;
    $("#tPreview").setAttribute("aria-selected", "false");
    $("#tCode").setAttribute("aria-selected", "true");
    $("#replay").hidden = true;
    delete $("#dStage").dataset.stageTheme;
    frame = null;
    renderCodeBody();
  }

  // ---------- 自绘悬浮选项弹层（替代系统原生 <select>） ----------
  let openPickerEl = null;
  let openPickerBtn = null;

  function closePicker(restoreFocus = false) {
    if (!openPickerEl) return;
    openPickerEl.remove();
    openPickerEl = null;
    if (openPickerBtn) {
      openPickerBtn.setAttribute("aria-expanded", "false");
      if (restoreFocus) openPickerBtn.focus({ preventScroll: true });
      openPickerBtn = null;
    }
  }

  document.addEventListener("pointerdown", (e) => {
    if (!openPickerEl) return;
    if (openPickerEl.contains(e.target) || openPickerBtn?.contains(e.target)) return;
    closePicker(false);
  });

  function renderControls() {
    closePicker(false);
    const box = $("#dControls");
    box.replaceChildren();
    const CHEVRON = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const TICK_SVG = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    let prevWasSelect = false;

    for (const c of current.controls) {
      const isSelect = c.type === "select";
      if (prevWasSelect && !isSelect) {
        const sep = document.createElement("div");
        sep.className = "ctl-sep";
        sep.setAttribute("aria-hidden", "true");
        box.append(sep);
      }
      prevWasSelect = isSelect;

      if (c.type === "select") {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ctl select dp-pick-btn press";
        const id = `c-${c.name.replace(/[^a-z0-9]/gi, "")}`;
        btn.id = id;
        btn.dataset.control = c.name;
        btn.dataset.value = String(values[c.name]);
        btn.setAttribute("role", "combobox");
        btn.setAttribute("aria-haspopup", "listbox");
        btn.setAttribute("aria-expanded", "false");
        btn.innerHTML = `<label>${esc(c.label)}</label><output>${esc(fmt(c, values[c.name]))}${CHEVRON}</output>`;

        const applySelect = (nextVal) => {
          values[c.name] = nextVal;
          btn.dataset.value = String(nextVal);
          btn.querySelector("output").innerHTML = `${esc(fmt(c, nextVal))}${CHEVRON}`;
          if (c.name === "theme") applyStageTheme(nextVal);
          else send(c.name, nextVal);
          if (activeTab === "code" && activeCodeSection === "usage") renderCodeBody();
          triggerSfx("tick");
        };

        btn.addEventListener("click", () => {
          if (openPickerBtn === btn) {
            closePicker(false);
            return;
          }
          closePicker(false);
          const list = document.createElement("ul");
          list.className = "dp-pick-list";
          list.setAttribute("role", "listbox");
          list.setAttribute("aria-label", c.label);
          const opts = c.options ?? [];
          for (const o of opts) {
            const li = document.createElement("li");
            const optBtn = document.createElement("button");
            optBtn.type = "button";
            optBtn.className = "dp-pick-opt";
            optBtn.setAttribute("role", "option");
            const isSel = String(o.value) === String(values[c.name]);
            optBtn.setAttribute("aria-selected", String(isSel));
            optBtn.dataset.value = String(o.value);
            optBtn.innerHTML = `<span>${esc(o.label)}</span>${TICK_SVG}`;
            optBtn.addEventListener("click", () => {
              applySelect(o.value);
              closePicker(false);
            });
            li.append(optBtn);
            list.append(li);
          }
          document.body.append(list);
          const br = btn.getBoundingClientRect();
          const lh = list.offsetHeight;
          const spaceBelow = window.innerHeight - br.bottom - 12;
          const up = spaceBelow < lh && br.top > lh + 12;
          list.dataset.up = String(up);
          list.style.left = `${Math.round(br.left)}px`;
          list.style.width = `${Math.round(br.width)}px`;
          list.style.top = `${Math.round(up ? br.top - lh - 6 : br.bottom + 6)}px`;
          openPickerEl = list;
          openPickerBtn = btn;
          btn.setAttribute("aria-expanded", "true");
          const activeOpt = list.querySelector('[aria-selected="true"]') || list.querySelector("button");
          activeOpt?.focus({ preventScroll: true });
          list.addEventListener("keydown", (ev) => {
            const all = [...list.querySelectorAll("button")];
            const idx = all.indexOf(document.activeElement);
            if (ev.key === "ArrowDown") { ev.preventDefault(); all[(idx + 1) % all.length]?.focus(); }
            else if (ev.key === "ArrowUp") { ev.preventDefault(); all[(idx - 1 + all.length) % all.length]?.focus(); }
            else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); closePicker(true); }
          });
        });
        box.append(btn);
      } else if (c.type === "toggle") {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ctl toggle press";
        b.setAttribute("aria-pressed", String(values[c.name]));
        b.innerHTML = `<label>${esc(c.label)}</label><output>${fmt(c, values[c.name])}</output>`;
        b.addEventListener("click", () => {
          values[c.name] = !values[c.name];
          b.setAttribute("aria-pressed", String(values[c.name]));
          b.querySelector("output").textContent = fmt(c, values[c.name]);
          send(c.name, String(values[c.name]));
          if (activeTab === "code" && activeCodeSection === "usage") renderCodeBody();
          triggerSfx(values[c.name] ? "toggle-on" : "toggle-off");
        });
        box.append(b);
      } else {
        const row = document.createElement("div");
        row.className = "ctl";
        const id = `c-${c.name.replace(/[^a-z0-9]/gi, "")}`;
        row.innerHTML = `<span class="fill"></span><label for="${id}">${esc(c.label)}</label><output>${fmt(c, values[c.name])}</output>
          <input id="${id}" type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${values[c.name]}">`;
        const input = row.querySelector("input");
        const paint = () => {
          row.querySelector(".fill").style.width = `${((input.value - c.min) / (c.max - c.min)) * 100}%`;
          row.querySelector("output").textContent = fmt(c, input.value);
        };
        input.addEventListener("input", () => {
          values[c.name] = input.value;
          paint();
          send(c.name, `${input.value}${c.unit ?? ""}`);
          if (activeTab === "code" && activeCodeSection === "usage") renderCodeBody();
        });
        paint();
        box.append(row);
      }
    }
    $("#resetCtl").hidden = !current.controls.length;
  }

  const SFX_BY_ID = new Map(SFX_ITEMS.map((s) => [s.id, s]));

  function buildPropsTableHtml(p) {
    const controls = (p.controls ?? []).filter((c) => c.name !== "sound");
    if (!controls.length) return "";
    const attrMap = p.component?.attrMap ?? {};
    const rows = controls.map((c) => {
      const propName = attrMap[c.name] ?? c.name;
      let typeLabel = "string";
      let defLabel = String(c.value ?? "");
      let desc = c.label;
      if (c.type === "range") {
        typeLabel = "number";
        defLabel = `${c.value}${c.unit ?? ""}`;
        desc = `${c.label}，可调范围 ${c.min}–${c.max}${c.unit ?? ""}`;
      } else if (c.type === "toggle") {
        typeLabel = "boolean";
        defLabel = c.value ? "true" : "false";
        desc = `${c.label}（默认${c.value ? "开启" : "关闭"}）`;
      } else if (c.type === "select") {
        typeLabel = "string";
        const opts = (c.options ?? []).map((o) => `${o.label}（${o.value}）`).join(" / ");
        desc = opts ? `${c.label}，可选 ${opts}` : c.label;
      }
      return `<tr>
        <td><code class="prop-name">${esc(propName)}</code></td>
        <td><span class="prop-type">${esc(typeLabel)}</span></td>
        <td><code class="prop-def">${esc(defLabel)}</code></td>
        <td class="prop-desc">${esc(desc)}</td>
      </tr>`;
    });
    const heading = p.component ? `<${p.component.tag}> 参数与属性` : `${p.name} 可调参数`;
    return `<div class="props-sec">
      <h4>${esc(heading)}</h4>
      <div class="props-wrap">
        <table class="props-table">
          <thead><tr><th>属性</th><th>类型</th><th>默认值</th><th>说明</th></tr></thead>
          <tbody>${rows.join("")}</tbody>
        </table>
      </div>
    </div>`;
  }

  function renderAbout(p) {
    const kvList = (o) => (o ? `<ul>${Object.entries(o).map(([k, v]) => `<li><span>${esc(k)}：</span>${esc(v)}</li>`).join("")}</ul>` : "");
    const fact = (t, html) => (html ? `<div><h4>${esc(t)}</h4>${html}</div>` : "");
    const scenariosHtml = p.scenarios?.length
      ? `<ul class="bullets">${p.scenarios.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`
      : p.fit && `<p>${esc(p.fit)}</p>`;

    const metaBits = [];
    if (p.problemGroup) metaBits.push(`<span>${esc(p.problemGroup)}</span>`);
    if (p.component) metaBits.push(`<button type="button" class="tag-inline" id="copyTag" title="复制组件标签">&lt;${esc(p.component.tag)}&gt;</button>`);
    else metaBits.push(`<span class="tool-badge">${esc(p.kindLabel || "多文件本地工具标本")}</span>`);
    if (p.provenance?.label) {
      const provText =
        p.provenance.label === "开源移植" && p.provenance.license
          ? `${p.provenance.label} · ${p.provenance.license}`
          : p.provenance.label;
      metaBits.push(`<span>${esc(provText)}</span>`);
    }

    const tryHtml = p.tryIt
      ? `<div class="try-callout"><span class="try-badge">先这样试</span><p>${esc(p.tryIt)}</p></div>`
      : "";

    const contrastHtml = p.contrast
      ? `<div class="contrast-grid">
          ${p.contrast.naive ? `<div class="contrast-card is-naive"><h4>普通做法的问题</h4><p>${esc(p.contrast.naive)}</p></div>` : ""}
          ${p.contrast.better ? `<div class="contrast-card is-better"><h4>这个组件补上了</h4><p>${esc(p.contrast.better)}</p></div>` : ""}
        </div>`
      : "";

    const soundIds = (p.sounds ?? []).filter((id) => SFX_BY_ID.has(id));
    const soundsHtml = soundIds.length
      ? `<div class="about-sounds">
          <h4>配套音效（点击试听）</h4>
          <div class="sound-chips">${soundIds
            .map((id) => {
              const s = SFX_BY_ID.get(id);
              return `<button type="button" class="sound-chip press" data-play-sfx="${esc(id)}" title="${esc(s.when)}"><i aria-hidden="true"></i><span>${esc(s.name)}</span><code>${esc(id)}</code></button>`;
            })
            .join("")}</div>
        </div>`
      : "";

    const propsHtml = buildPropsTableHtml(p);

    $("#dAbout").innerHTML = `
      <div class="about-head">
        <h3>${esc(p.name)}</h3>
        ${metaBits.length ? `<div class="about-meta-line">${metaBits.join('<span class="about-meta-sep" aria-hidden="true">·</span>')}</div>` : ""}
      </div>
      <p class="lead">${esc(p.pitch || p.blurb || p.how)}</p>
      ${tryHtml}
      ${contrastHtml}
      ${soundsHtml}
      ${propsHtml}
      <div class="facts">
        ${fact("适合放在什么产品里", scenariosHtml)}
        ${fact("什么时候别用", p.avoid && `<p>${esc(p.avoid)}</p>`)}
        ${fact("无障碍与交互保障", kvList(p.a11y))}
        ${!p.component ? fact("原始参数", kvList(p.params)) : ""}
        ${!p.component ? fact("状态", p.states && `<p>${p.states.map(esc).join(" → ")}</p>`) : ""}
        ${!p.component ? fact("搬的时候要换掉", p.replace && `<p>${esc(p.replace)}</p>`) : ""}
      </div>
      ${p.aliases?.length ? `<div class="aka">${p.aliases.map((a) => `<span>${esc(a)}</span>`).join("")}</div>` : ""}
      ${p.credit ? `<p class="credit">出处与许可：${linkifyCredit(p.credit)}</p>` : ""}`;

    $("#copyTag")?.addEventListener("click", () => copy(`<${p.component.tag}>`, `已复制 <${p.component.tag}>`));
    $("#dAbout")
      .querySelectorAll("[data-play-sfx]")
      .forEach((btn) =>
        btn.addEventListener("click", () => {
          btn.classList.remove("firing");
          void btn.offsetWidth;
          btn.classList.add("firing");
          clearTimeout(btn._t);
          btn._t = setTimeout(() => btn.classList.remove("firing"), 240);
          triggerSfx(btn.dataset.playSfx);
        })
      );
  }

  function openDetail(p) {
    current = p;
    values = Object.fromEntries(p.controls.map((c) => [c.name, c.value]));
    if (p.supportsDark && "theme" in values) values.theme = siteTheme;
    activeCodeSection = p.component ? "usage" : "code";
    activeFileIndex = 0;

    $("#dName").textContent = p.name;
    const st = $("#dStatus");
    st.textContent = p.status ?? "";
    st.className = `badge ${p.status ?? ""}`;
    st.hidden = !p.status;
    $("#dCmd").textContent = `design-parts get ${p.id}`;
    $("#openPage").href = p.page;
    setPanelFolded(Boolean($("#dViewer")?.dataset.fold));
    renderControls();
    renderAbout(p);
    showPreview();
    document.title = `${p.name} · Studio`;
  }

  // ---------- 安全 Markdown 站内阅读渲染 ----------
  function renderInline(raw) {
    let s = esc(raw);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener" style="text-decoration:underline">$1</a>');
    return s;
  }

  function renderMarkdown(md) {
    const lines = String(md ?? "").replace(/\r\n/g, "\n").split("\n");
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }
      if (line.startsWith("```")) {
        const buf = [];
        i++;
        while (i < lines.length && !lines[i].startsWith("```")) { buf.push(lines[i]); i++; }
        if (i < lines.length) i++;
        out.push(`<pre><code>${esc(buf.join("\n"))}</code></pre>`);
        continue;
      }
      if (/^---+$/.test(line.trim())) { out.push("<hr>"); i++; continue; }
      const hm = line.match(/^(#{1,3})\s+(.+)$/);
      if (hm) {
        const lvl = hm[1].length;
        out.push(`<h${lvl}>${renderInline(hm[2])}</h${lvl}>`);
        i++;
        continue;
      }
      if (line.startsWith(">")) {
        const buf = [];
        while (i < lines.length && lines[i].startsWith(">")) { buf.push(lines[i].replace(/^>\s?/, "")); i++; }
        out.push(`<blockquote>${buf.map(renderInline).join("<br>")}</blockquote>`);
        continue;
      }
      if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1])) {
        const splitRow = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        const head = splitRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes("|") && lines[i].trim()) { rows.push(splitRow(lines[i])); i++; }
        out.push(`<table><thead><tr>${head.map((c) => `<th>${renderInline(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
        continue;
      }
      if (/^[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^[-*]\s+/, "")); i++; }
        out.push(`<ul>${items.map((it) => `<li>${renderInline(it)}</li>`).join("")}</ul>`);
        continue;
      }
      if (/^\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\d+\.\s+/, "")); i++; }
        out.push(`<ol>${items.map((it) => `<li>${renderInline(it)}</li>`).join("")}</ol>`);
        continue;
      }
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|>|[-*]\s|\d+\.\s|---+$)/.test(lines[i])) {
        para.push(lines[i]);
        i++;
      }
      out.push(`<p>${para.map(renderInline).join("<br>")}</p>`);
    }
    return `<div class="md-doc">${out.join("")}</div>`;
  }

  // ---------- 统一单实例大窗（作品预览 + 风格规范/笔记阅读） ----------
  function closeModal() {
    const m = $("#modal");
    if (m.hidden) return;
    m.hidden = true;
    setModalProv(null);
    $("#modalBody").replaceChildren();
    $("#modalMid").replaceChildren();
    $("#modalActions").replaceChildren();
    document.body.style.overflow = "";
  }

  function openWorkModal(w) {
    const shell = $("#modalShell");
    const body = $("#modalBody");
    const mid = $("#modalMid");
    const actions = $("#modalActions");
    shell.classList.remove("reader");
    body.classList.remove("doc-scroll");
    $("#modalTitle").textContent = w.title;
    $("#modalSub").textContent = `${w.provenance?.label ?? w.kind} · ${w.provenance?.author ?? w.sourceLabel}`;
    setModalProv(w.provenance ?? null);
    mid.replaceChildren();
    actions.replaceChildren();
    body.replaceChildren();

    let activeAbsPath = w.absPath;

    if (w.media === "html") {
      const ifr = document.createElement("iframe");
      ifr.className = "modal-stage-frame";
      ifr.title = w.title;
      ifr.src = w.url;
      body.append(ifr);

      const seg = document.createElement("div");
      seg.className = "seg";
      seg.innerHTML = `<button type="button" class="press" aria-selected="true" data-vp="desktop">桌面</button><button type="button" class="press" aria-selected="false" data-vp="mobile">移动 390px</button>`;
      seg.querySelectorAll("button").forEach((b) =>
        b.addEventListener("click", () => {
          seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
          ifr.classList.toggle("mobile", b.dataset.vp === "mobile");
        })
      );
      mid.append(seg);

      const openNew = document.createElement("a");
      openNew.className = "quiet-btn press";
      openNew.href = w.url;
      openNew.target = "_blank";
      openNew.rel = "noopener";
      openNew.innerHTML = `<span>新窗口打开</span>${ARROW_SVG}`;
      actions.append(openNew);
    } else if (w.media === "video") {
      const v = document.createElement("video");
      v.className = "modal-video";
      v.controls = true;
      v.autoplay = !reduced.matches;
      v.loop = true;
      v.playsInline = true;
      const variants = Array.isArray(w.variants) && w.variants.length ? w.variants : null;
      let curVariant = variants ? variants[0] : { url: w.url, hdUrl: w.hdUrl, absPath: w.absPath };
      let isHd = false;
      const applyVideoSrc = (keepTime = true) => {
        const t = keepTime ? v.currentTime : 0;
        const playing = !v.paused;
        activeAbsPath = curVariant.absPath || w.absPath;
        v.src = isHd && curVariant.hdUrl ? curVariant.hdUrl : curVariant.url;
        if (keepTime) {
          v.addEventListener("loadedmetadata", () => { v.currentTime = t; if (playing) v.play().catch(() => {}); }, { once: true });
        }
      };
      v.src = curVariant.url;
      body.append(v);

      if (variants && variants.length > 1) {
        const vSeg = document.createElement("div");
        vSeg.className = "seg";
        vSeg.innerHTML = variants.map((it, idx) => `<button type="button" class="press" aria-selected="${idx === 0}" data-vi="${idx}">${esc(it.label)}</button>`).join("");
        vSeg.querySelectorAll("button").forEach((b) =>
          b.addEventListener("click", () => {
            vSeg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
            curVariant = variants[Number(b.dataset.vi)] || variants[0];
            applyVideoSrc(true);
          })
        );
        mid.append(vSeg);
      }

      if (curVariant.hdUrl) {
        const seg = document.createElement("div");
        seg.className = "seg";
        seg.innerHTML = `<button type="button" class="press" aria-selected="true" data-q="sd">720p</button><button type="button" class="press" aria-selected="false" data-q="hd">1440p 高清</button>`;
        seg.querySelectorAll("button").forEach((b) =>
          b.addEventListener("click", () => {
            seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
            isHd = b.dataset.q === "hd";
            applyVideoSrc(true);
          })
        );
        mid.append(seg);
      }
    }

    const aiBtn = document.createElement("button");
    aiBtn.type = "button";
    aiBtn.className = "quiet-btn solid press";
    aiBtn.innerHTML = `${COPY_SVG}<span>复制提示词</span>`;
    aiBtn.addEventListener("click", () => copy(buildWorkAiPrompt(w), `已复制「${w.title}」提示词`));
    actions.append(aiBtn);

    const cp = document.createElement("button");
    cp.type = "button";
    cp.className = "quiet-btn press";
    cp.innerHTML = `${COPY_SVG}<span>复制路径</span>`;
    cp.addEventListener("click", () => copy(activeAbsPath, "已复制本地文件路径"));
    actions.append(cp);

    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function openDocModal({ title, sub, tabs, copyText, copyLabel, absPath, provenance }) {
    const shell = $("#modalShell");
    const body = $("#modalBody");
    const mid = $("#modalMid");
    const actions = $("#modalActions");
    shell.classList.add("reader");
    body.classList.add("doc-scroll");
    $("#modalTitle").textContent = title;
    $("#modalSub").textContent = sub;
    setModalProv(provenance ?? null);
    mid.replaceChildren();
    actions.replaceChildren();

    let activeIdx = 0;
    const renderTab = () => {
      const cur = tabs[activeIdx];
      body.innerHTML = renderMarkdown(cur.content);
      body.scrollTop = 0;
    };

    if (tabs.length > 1) {
      const seg = document.createElement("div");
      seg.className = "seg";
      tabs.forEach((t, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "press";
        b.setAttribute("aria-selected", String(idx === 0));
        b.textContent = t.label;
        b.addEventListener("click", () => {
          activeIdx = idx;
          seg.querySelectorAll("button").forEach((x, j) => x.setAttribute("aria-selected", String(j === idx)));
          renderTab();
        });
        seg.append(b);
      });
      mid.append(seg);
    }

    if (copyText) {
      const cp = document.createElement("button");
      cp.type = "button";
      cp.className = "quiet-btn solid press";
      cp.innerHTML = `${COPY_SVG}<span>${esc(copyLabel || "复制提示词")}</span>`;
      cp.addEventListener("click", () => copy(copyText, `已${copyLabel || "复制提示词"}`));
      actions.append(cp);
    }
    if (absPath) {
      const cpPath = document.createElement("button");
      cpPath.type = "button";
      cpPath.className = "quiet-btn press";
      cpPath.innerHTML = `<span>复制路径</span>`;
      cpPath.addEventListener("click", () => copy(absPath, "已复制原文件路径"));
      actions.append(cpPath);
    }

    renderTab();
    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
  }

  // ---------- 通用 AI 提示词与样板/复刻卡片 ----------
  function isDarkHex(hex) {
    const m = String(hex ?? "").match(/^#([0-9a-f]{6})$/i);
    if (!m) return false;
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.44;
  }

  function buildTokenAiPrompt(tk) {
    const pv = tk.provenance;
    const lines = [
      `请参考本机 Studio 风格「${tk.name}」（资产编号：${tk.id}）来设计界面视觉：`,
      pv ? `来源归属：${pv.label} · ${pv.author}${pv.url ? `（${pv.url}）` : ""}` : null,
      pv?.boundary ? `使用边界：${pv.boundary}` : null,
      "",
      `主要色板：${tk.swatches.map((s) => `${s.label || ""} ${s.color}`.trim()).join(" / ")}`,
    ].filter((x) => x !== null);
    if (tk.specs?.length) {
      lines.push("字体与规格：", ...tk.specs.slice(0, 6).map(([k, v]) => `- ${k}：${v}`));
    }
    if (tk.cssVars) {
      lines.push("", "基础 CSS 变量：", "```css", tk.cssVars.trim(), "```");
    }
    lines.push("", "请按以上视觉规范，帮我制作：[在这里写你要做的页面或产品主题]");
    return lines.join("\n");
  }

  function buildWorkAiPrompt(w) {
    const pv = w.provenance;
    const roleHint =
      w.kind === "产品样板"
        ? "直接复用其中组合好的 Studio 原生自定义组件与深浅色同步方式"
        : w.kind === "整页样例"
          ? "学习它的整页版式结构、留白比例、字号层级与配色克制感"
          : w.media === "video"
            ? "参考该动效成片的转场节奏与状态变化逻辑"
            : "仅学习它的关键交互机制、微动效与节奏";
    const boundaryLine = pv?.boundary
      ? `- 版权与使用边界：${pv.boundary}`
      : "- 使用要求：不要照抄原有示例文案与品牌";
    return [
      `请读取本机 Studio 参考样本「${w.title}」（可执行 design-parts asset ${w.id} 查看详情）：`,
      `- 本地文件：${w.absPath}`,
      pv ? `- 归属与出处：${pv.label} · ${pv.author}${pv.url ? `（原出处：${pv.url}）` : ""}` : null,
      pv?.license ? `- 许可说明：${pv.license}` : null,
      `- 摘要：${w.summary}`,
      w.palette?.length ? `- 配色基准：${w.palette.join(" / ")}` : null,
      boundaryLine,
      `- 改造目标：${roleHint}，请按我的需求改造成：[在这里写你要做的页面或功能]`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  function makeWorkCard(w) {
    const card = document.createElement("article");
    card.className = "work-card";
    const pal = w.palette?.length ? w.palette : ["#F5F5F3", "#17181A", "#2F6B4F"];
    const dark = isDarkHex(pal[0]);
    const fg = dark ? "#F4F4F2" : "#17181A";
    const barBg = dark ? "rgba(255,255,255,.18)" : "rgba(23,24,26,.14)";

    let thumbHtml = "";
    if (w.media === "video") {
      const posterAttr = w.thumbUrl ? ` poster="${esc(w.thumbUrl)}"` : "";
      const preloadMode = w.thumbUrl ? "none" : "metadata";
      thumbHtml = `
        <video muted loop playsinline preload="${preloadMode}"${posterAttr} src="${esc(w.url)}"></video>
        <span class="work-play-pill">${PLAY_SVG}<span>MP4</span></span>
        <span class="work-hover-hint">点击放大播放</span>`;
    } else if (w.thumbUrl) {
      thumbHtml = `
        <img class="work-shot" src="${esc(w.thumbUrl)}" alt="${esc(w.title)}" loading="lazy" decoding="async" />
        <span class="work-hover-hint">点击站内预览</span>`;
    } else {
      const subtleBox = dark ? "rgba(255,255,255,.09)" : "rgba(23,24,26,.06)";
      const accent = pal[2] ?? pal[1];
      const tagLabel = w.tags?.[0] ?? w.kind;
      thumbHtml = `
        <div class="work-matte">
          <div class="work-sheet" style="background:${esc(pal[0])};color:${fg}">
            <div class="work-spec-bar">
              <span class="work-spec-dots">
                <i style="background:${fg};opacity:.26"></i>
                <i style="background:${fg};opacity:.18"></i>
                <i style="background:${fg};opacity:.12"></i>
              </span>
              <span class="work-spec-tag">${esc(tagLabel)}</span>
            </div>
            <div class="work-wire">
              <div class="work-wire-col">
                <span class="work-wire-h" style="background:${fg};opacity:.78"></span>
                <span class="work-wire-p" style="background:${barBg}"></span>
                <span class="work-wire-cta" style="background:${esc(accent)}"></span>
              </div>
              <div class="work-wire-box" style="background:${subtleBox};border:1px solid ${barBg}"></div>
            </div>
            <div class="work-spec-foot">
              <div class="work-spec-pal">
                ${pal.map((c) => `<i style="background:${esc(c)}"></i>`).join("")}
              </div>
              <span class="work-spec-mono">HTML</span>
            </div>
          </div>
        </div>
        <span class="work-hover-hint">点击站内预览</span>`;
    }

    const extraOpen =
      w.media === "html"
        ? `<a class="icon-btn press" href="${esc(w.url)}" target="_blank" rel="noopener" aria-label="新窗口打开" title="新窗口打开">${ARROW_SVG}</a>`
        : "";
    const pv = w.provenance;
    const provBlock = pv
      ? provLineHtml(pv)
      : `<div class="work-meta"><span>${esc(w.tags?.[0] ?? w.kind)}</span><span>${esc(w.sourceLabel)}</span></div>`;

    card.innerHTML = `
      <div class="work-thumb" role="button" tabindex="0" aria-label="打开 ${esc(w.title)}">${thumbHtml}</div>
      <div class="work-body">
        ${provBlock}
        <h3>${esc(w.title)}</h3>
        <p>${esc(w.summary)}</p>
        <div class="work-actions">
          <button type="button" class="quiet-btn solid press" data-act="preview">${w.media === "video" ? "播放" : "预览"}</button>
          <button type="button" class="quiet-btn press" data-act="prompt">${COPY_SVG}<span>复制提示词</span></button>
          <span class="sp"></span>
          ${extraOpen}
        </div>
      </div>`;

    const thumb = card.querySelector(".work-thumb");
    thumb.addEventListener("click", () => openWorkModal(w));
    thumb.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openWorkModal(w); }
    });

    const vid = card.querySelector("video");
    if (vid && finePointer.matches && !reduced.matches) {
      thumb.addEventListener("pointerenter", () => vid.play().catch(() => {}));
      thumb.addEventListener("pointerleave", () => { vid.pause(); });
    }

    card.querySelector('[data-act="preview"]')?.addEventListener("click", () => openWorkModal(w));
    card.querySelector('[data-act="prompt"]')?.addEventListener("click", () => copy(buildWorkAiPrompt(w), `已复制「${w.title}」AI 参考提示词`));
    return card;
  }

  function renderShowcaseStrip() {
    const box = $("#showcaseStrip");
    if (!box) return;
    const sc = S.works.find((w) => w.kind === "产品样板");
    if (!sc || state.q || state.problem) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.innerHTML = `
      <article class="showcase-card">
        <a class="showcase-shot" href="${esc(sc.url)}" target="_blank" rel="noopener" aria-label="打开 ${esc(sc.title)}">
          ${sc.thumbUrl ? `<img src="${esc(sc.thumbUrl)}" alt="${esc(sc.title)}" decoding="async" />` : ""}
        </a>
        <div class="showcase-copy">
          <span class="showcase-kicker">用 13 个组件拼成的完整页面</span>
          <h2>${esc(sc.title)}</h2>
          <p>${esc(sc.summary)}</p>
        </div>
        <div class="showcase-actions">
          <a class="quiet-btn solid press" href="${esc(sc.url)}" target="_blank" rel="noopener">打开阅读工作台 ${ARROW_SVG}</a>
          <button type="button" class="quiet-btn press" id="copyShowcasePrompt">${COPY_SVG}<span>复制提示词</span></button>
        </div>
      </article>`;
    $("#copyShowcasePrompt")?.addEventListener("click", () => copy(buildWorkAiPrompt(sc), "已复制组合样板提示词"));
  }

  // ---------- 风格页：每套风格用自己的色板、字体与构图渲染成活标本 ----------
  function buildStyleSpecimenHtml(tk) {
    const id = tk.id || "";
    const sw = (i, fb) => tk.swatches?.[i]?.color || fb;
    if (id === "token:warm-paper-desktop") {
      return `
        <div class="spec-stage" style="background:#f5f3ef;color:#20274E;font-family:'Kaiti SC','STKaiti','Songti SC',serif">
          <div class="spec-stage-top">
            <span class="spec-stage-kicker">WARM PAPER · DESKTOP</span>
            <span class="spec-stage-pill" style="background:#fcfbf9;color:#20274E;border:1px solid rgba(32,39,78,.10)">ChillDIN + 今楷</span>
          </div>
          <div class="spec-stage-card" style="background:#fcfbf9;border:1px solid rgba(32,39,78,.09);box-shadow:0 6px 18px -10px rgba(32,39,78,.16)">
            <h4 class="spec-stage-h" style="font-weight:600;color:#20274E">纸面底色配深靛墨字</h4>
            <p class="spec-stage-p" style="color:#3e4666">长时间阅读不刺眼，浮层比背景更实一层，只在发送动作点亮陶土橙。</p>
          </div>
          <div class="spec-stage-foot">
            <span style="font-family:var(--mono);opacity:.62">#f8f6f3 / #fcfbf9</span>
            <span class="spec-stage-cta" style="background:#D97757;color:#ffffff;font-family:var(--sans)">发送消息</span>
          </div>
        </div>`;
    }
    if (id === "token:stylus-sage-paper") {
      return `
        <div class="spec-stage" style="background:#eef3eb;color:#293a2d;font-family:'Iowan Old Style','Songti SC',Georgia,serif">
          <div class="spec-stage-top">
            <span class="spec-stage-kicker">SAGE PAPER · READING</span>
            <span class="spec-stage-pill" style="background:#e6eee4;color:#31533a">16.5px / 1.8 行高</span>
          </div>
          <div class="spec-stage-card" style="background:#f8faf5;border:1px solid #cedbca">
            <h4 class="spec-stage-h" style="font-weight:600;color:#31533a">长文对话里的护眼轻绿</h4>
            <p class="spec-stage-p" style="color:#4a5f4f">用低饱和草木纸底替换刺眼纯白，标题沉入墨绿，留出慢读的呼吸节奏。</p>
          </div>
          <div class="spec-stage-foot">
            <span style="font-family:var(--mono);color:#596d5c">浅色 #eef3eb · 深色 #161e19</span>
            <span class="spec-stage-cta" style="background:#55745a;color:#f8faf5;font-family:var(--sans)">继续追问</span>
          </div>
        </div>`;
    }
    if (id === "token:botanical-cream-paper") {
      return `
        <div class="spec-stage" style="background:#fbfdf6;color:#0a1d08;font-family:var(--sans)">
          <div class="spec-stage-top">
            <span class="spec-stage-kicker" style="color:#203b14">CREAM PAPER · BOTANICAL</span>
            <span class="spec-stage-pill" style="background:#d7e8b5;color:#0a1d08">Moss Veil</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;padding:6px 0">
            <h4 class="spec-stage-h" style="font-size:22px;font-weight:600;color:#0a1d08;letter-spacing:-.03em">奶绿纸面与树皮暖棕</h4>
            <p class="spec-stage-p" style="color:#203b14">以有机浅底托起高对比深植墨绿，行动主钮沉入 Warm Loam 深暖棕。</p>
          </div>
          <div class="spec-stage-foot">
            <span style="font-family:var(--mono);color:#203b14;opacity:.75">Akkurat + Fragment Mono</span>
            <span class="spec-stage-cta" style="background:#4a3212;color:#fbfdf6">预约到访 →</span>
          </div>
        </div>`;
    }
    if (id === "token:jackiezhang") {
      return `
        <div class="spec-stage" style="background:#1a1a1a;color:#f5e1cd;font-family:Georgia,'Songti SC',serif">
          <div class="spec-stage-top">
            <span class="spec-stage-kicker" style="color:#f2e3cf">ANTI-SAAS · COLLAGE</span>
            <span class="spec-stage-pill" style="background:#e35342;color:#ffffff;transform:rotate(2deg)">蜡笔红印章</span>
          </div>
          <div class="spec-stage-card" style="background:#f2e3cf;color:#1a1a1a;transform:rotate(-1.1deg);box-shadow:0 10px 24px -10px rgba(0,0,0,.55)">
            <h4 class="spec-stage-h" style="font-weight:700;color:#1a1a1a">原料 + 用法 + 拼贴节奏</h4>
            <p class="spec-stage-p" style="color:#3a3128">炭黑底上斜贴暖米纸卡，拒绝冷白网格和对称模板，用手工偏角制造记忆点。</p>
          </div>
          <div class="spec-stage-foot">
            <span style="font-family:var(--mono);color:#f2e3cf;opacity:.72">#1a1a1a / #f2e3cf / #e35342</span>
            <span style="font-style:italic;color:#f5e1cd">Averia + Gochi</span>
          </div>
        </div>`;
    }
    if (id === "token:nothing-bento") {
      return `
        <div class="spec-stage" style="background:#000000;color:#E8E8E8;font-family:var(--mono)">
          <div class="spec-stage-top">
            <span class="spec-rec"><i aria-hidden="true"></i>REC · 00:42</span>
            <span class="spec-stage-pill" style="background:#1a1a1a;color:#E8E8E8;border:1px solid rgba(255,255,255,.12)">OLED #000</span>
          </div>
          <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:10px">
            <div class="spec-stage-card" style="background:#111111;border:1px solid rgba(255,255,255,.10)">
              <span style="font-size:10px;opacity:.55">SYS.LOAD</span>
              <span style="font-size:28px;font-weight:600;letter-spacing:-.04em;line-height:1.1">94.2<span style="font-size:13px;opacity:.5">%</span></span>
            </div>
            <div class="spec-stage-card" style="background:#1A1A1A;border:1px solid rgba(255,255,255,.10);justify-content:space-between">
              <span style="font-size:10px;color:#D71921">ACTIVE</span>
              <span style="font-size:11px;opacity:.75">点阵硬件工业风</span>
            </div>
          </div>
          <div class="spec-stage-foot" style="opacity:.6;font-size:11px">
            <span>Doto / Tabular Mono</span>
            <span>#D71921</span>
          </div>
        </div>`;
    }
    if (id === "token:warm-serif") {
      return `
        <div class="spec-stage" style="background:#f5e1cd;color:#2c2416;font-family:Georgia,'Songti SC',serif">
          <div class="spec-stage-top">
            <span class="spec-stage-kicker" style="color:#6e5638">EDITORIAL · WARM SERIF</span>
            <span style="width:24px;height:2px;background:#e35342;display:block"></span>
          </div>
          <div style="padding:8px 0">
            <h4 class="spec-stage-h" style="font-size:23px;font-weight:600;line-height:1.32;color:#2c2416">「反冷白默认，让正文先有纸的温度。」</h4>
            <p class="spec-stage-p" style="margin-top:8px;color:#52412c">暖米底与深焙棕字直接成版，不套多余卡片框，只留一根朱砂细线定锚。</p>
          </div>
          <div class="spec-stage-foot">
            <span style="font-family:var(--mono);color:#6e5638">#f5e1cd / #2c2416</span>
            <span style="color:#e35342;font-family:var(--sans);font-weight:600">阅读样张 →</span>
          </div>
        </div>`;
    }
    if (id === "token:liquid-glass") {
      return `
        <div class="spec-stage" style="background:radial-gradient(circle at 22% 18%,#263d78 0%,#0b1020 52%,#020205 100%);color:#f4f7ff">
          <div class="spec-stage-top">
            <span class="spec-stage-kicker" style="color:rgba(244,247,255,.72)">OPTICS · LIQUID GLASS</span>
            <span style="font-family:var(--mono);font-size:10.5px;opacity:.6">blur 24px</span>
          </div>
          <div class="spec-stage-card" style="background:rgba(255,255,255,.07);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 16px 32px -12px rgba(0,0,0,.6)">
            <h4 class="spec-stage-h" style="font-family:Georgia,serif;font-weight:500;color:#ffffff">1.4px 高光棱边与通透景深</h4>
            <p class="spec-stage-p" style="color:rgba(244,247,255,.78)">透明层只在有真实底图或光场变化时成立，纯平底上慎用模糊玻璃。</p>
          </div>
          <div class="spec-stage-foot" style="color:rgba(244,247,255,.62);font-family:var(--mono)">
            <span>Instrument Serif + Inter</span>
            <span>#020205</span>
          </div>
        </div>`;
    }
    if (id === "token:openclaw") {
      return `
        <div class="spec-stage" style="background:linear-gradient(180deg,#f5f6f8 0%,#eceef2 100%);color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,var(--sans)">
          <div class="spec-stage-top">
            <span class="spec-dots-mac"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></span>
            <span class="spec-stage-kicker" style="color:#6e6e73">MACOS · SWIFTUI TOKENS</span>
          </div>
          <div class="spec-stage-card" style="background:rgba(255,255,255,.86);border:1px solid rgba(0,0,0,.08);box-shadow:0 4px 12px -4px rgba(0,0,0,.08)">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <h4 class="spec-stage-h" style="font-size:16px;font-weight:600;color:#1d1d1f">原生系统层级与语义色</h4>
              <span class="spec-stage-cta" style="background:#007AFF;color:#ffffff;padding:4px 11px;border-radius:7px">应用更改</span>
            </div>
            <p class="spec-stage-p" style="color:#6e6e73">5 份 Swift 令牌文件：Palette、Typography、Spacing、Shadow、CornerRadius。</p>
          </div>
          <div class="spec-stage-foot" style="font-family:var(--mono);color:#6e6e73">
            <span>Blue #007AFF · Green #34C759 · Orange #FF9500</span>
          </div>
        </div>`;
    }
    if (id === "token:cinematic") {
      return `
        <div class="spec-stage" style="background:radial-gradient(ellipse at 72% 24%,rgba(224,163,82,.26) 0%,#0b0907 52%,#020205 100%);color:#f3ece1;font-family:Georgia,'Songti SC',serif">
          <div class="spec-stage-top">
            <span class="spec-stage-kicker" style="color:#e0a352">CINEMATIC · AMBIENT GOLD</span>
            <span style="font-family:var(--mono);font-size:10.5px;color:#e0a352;opacity:.75">01 / SCENE</span>
          </div>
          <div style="padding:10px 0">
            <h4 class="spec-stage-h" style="font-size:24px;font-weight:500;color:#faf4ea;letter-spacing:-.01em">深空暗场里的一束暖金光</h4>
            <p class="spec-stage-p" style="margin-top:6px;color:rgba(243,236,225,.72);font-family:var(--sans)">低对比环境晕光配大字号衬线标题，适合品牌叙事与发布页主视觉。</p>
          </div>
          <div class="spec-stage-foot">
            <span style="font-family:var(--mono);color:rgba(243,236,225,.58)">Playfair Display + Satoshi</span>
            <span class="spec-stage-cta" style="background:transparent;color:#e0a352;border:1px solid rgba(224,163,82,.48);font-family:var(--sans)">进入展厅</span>
          </div>
        </div>`;
    }
    const bg = sw(0, "#f5f5f3");
    const dark = isDarkHex(bg);
    const fg = dark ? "#f4f4f2" : "#17181a";
    const accent = sw(1, "#2558e8");
    return `
      <div class="spec-stage" style="background:${esc(bg)};color:${fg}">
        <div class="spec-stage-top">
          <span class="spec-stage-kicker">STYLE SPECIMEN</span>
          <span class="spec-stage-pill" style="background:${esc(accent)};color:#ffffff">${esc(tk.swatches?.[1]?.label || "Accent")}</span>
        </div>
        <div style="padding:8px 0">
          <h4 class="spec-stage-h">${esc(tk.name)}</h4>
          <p class="spec-stage-p">${esc(tk.summary || "")}</p>
        </div>
        <div class="spec-stage-foot" style="font-family:var(--mono);opacity:.68">
          <span>${esc(tk.swatches.map((x) => x.color).slice(0, 3).join(" · "))}</span>
        </div>
      </div>`;
  }

  function renderStyles() {
    const body = $("#stylesBody");
    body.replaceChildren();

    const tokens = S.tokens.filter(matches);
    const stylePages = S.works.filter((w) => w.kind === "整页样例").filter(matches);
    const stat = $("#stylesStat");
    if (stat) stat.textContent = `${tokens.length} 套活标本 · ${stylePages.length} 页版式样例`;

    if (tokens.length) {
      const sec = document.createElement("section");
      sec.innerHTML = `<div class="styles-sec-head"><div class="sec-left"><h2>视觉风格活标本</h2><span class="sec-hint">每张卡按自身底色、字体与节奏实景渲染，点下方色珠复制色值</span></div><span class="sec-count">${String(tokens.length).padStart(2, "0")}</span></div>`;
      const grid = document.createElement("div");
      grid.className = "token-grid";
      for (const tk of tokens) {
        const el = document.createElement("article");
        el.className = "style-specimen";
        el.innerHTML = `
          ${buildStyleSpecimenHtml(tk)}
          <div class="spec-meta">
            <div class="token-head">
              <h3>${esc(tk.name)}</h3>
              <div class="token-actions">
                <button type="button" class="quiet-btn press" data-act="css">${COPY_SVG}<span>复制变量</span></button>
                <button type="button" class="quiet-btn solid press" data-act="prompt">${COPY_SVG}<span>复制提示词</span></button>
              </div>
            </div>
            ${provLineHtml(tk.provenance)}
            <div class="swatches">
              ${tk.swatches.map((sw, idx) => `<button type="button" class="swatch-btn press" data-sw="${idx}" title="点击复制 ${esc(sw.color)}"><span class="swatch-chip" style="background:${esc(sw.color)}"></span><span class="swatch-label">${esc(sw.label || sw.color)}</span></button>`).join("")}
            </div>
            <dl class="token-specs">
              ${tk.specs.slice(0, 3).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}
            </dl>
          </div>`;
        el.querySelectorAll("[data-sw]").forEach((b) =>
          b.addEventListener("click", () => {
            const sw = tk.swatches[+b.dataset.sw];
            copy(sw.color, `已复制 ${sw.color}`);
          })
        );
        el.querySelector('[data-act="css"]').addEventListener("click", () => copy(tk.cssVars, `已复制「${tk.name}」CSS 变量`));
        el.querySelector('[data-act="prompt"]').addEventListener("click", () => copy(buildTokenAiPrompt(tk), `已复制「${tk.name}」AI 视觉提示词`));
        grid.append(el);
      }
      sec.append(grid);
      body.append(sec);
    }

    if (stylePages.length) {
      const sec = document.createElement("section");
      sec.innerHTML = `<div class="styles-sec-head"><div class="sec-left"><h2>整页版式样例</h2></div><span class="sec-count">${String(stylePages.length).padStart(2, "0")}</span></div>`;
      const grid = document.createElement("div");
      grid.className = "works-grid";
      for (const w of stylePages) grid.append(makeWorkCard(w));
      sec.append(grid);
      body.append(sec);
    }

    const empty = $("#stylesEmpty");
    empty.hidden = tokens.length > 0 || stylePages.length > 0;
    empty.textContent = S.tokens.length || stylePages.length ? `未找到匹配「${state.q}」的风格或版式。` : "当前未挂载本地风格库。";

    const foot = $("#stylesFoot");
    if (foot) {
      const pc = S.promptCount ?? 0;
      foot.hidden = !pc;
      if (pc) {
        foot.innerHTML = `底层另存 ${pc} 份文字风格模板，可通过 <code>design-parts studio --type prompt</code> 检索。`;
      }
    }
  }

  // ---------- 声音页：纯 Web Audio 界面音效板 + 参考音色单路试听 ----------
  let sfxModulePromise = null;
  function loadSfxModule() {
    if (!S.uiSounds?.moduleUrl) return Promise.resolve(null);
    if (!sfxModulePromise) sfxModulePromise = import(S.uiSounds.moduleUrl).catch(() => null);
    return sfxModulePromise;
  }

  const sfxPadEls = new Map();
  let visibleSfxList = [];

  async function triggerSfx(id) {
    const pad = sfxPadEls.get(id);
    if (pad) {
      pad.classList.remove("firing");
      void pad.offsetWidth;
      pad.classList.add("firing");
      clearTimeout(pad._t);
      pad._t = setTimeout(() => pad.classList.remove("firing"), 220);
    }
    const mod = await loadSfxModule();
    if (!mod?.playSound) {
      toast("音效模块需要本机服务才能运行：执行 design-parts open");
      return;
    }
    mod.playSound(id, { volume: state.sfxVol, brightness: state.sfxBright });
  }

  const SFX_PATHS = {
    tap: "M4 18 H26 Q34 18 39 7 Q44 26 50 15 Q56 20 64 18 H156",
    click: "M4 18 H24 L29 4 L34 31 L39 11 L43 22 L48 18 H156",
    tick: "M4 18 H52 L55 5 L58 30 L61 18 H156",
    thud: "M4 18 H16 C24 3 34 33 44 10 C54 27 66 13 78 21 C90 16 102 19 116 18 H156",
    "toggle-on": "M4 24 H24 Q34 24 44 18 T76 10 Q94 7 116 14 L132 18 H156",
    "toggle-off": "M4 12 H24 Q34 12 44 18 T76 26 Q94 29 116 22 L132 18 H156",
    "tab-switch": "M4 18 H28 L35 9 L42 25 L49 18 H72 L79 11 L86 24 L93 18 H156",
    select: "M4 18 H28 Q36 22 44 12 Q52 6 62 18 Q74 12 86 18 H156",
    success: "M4 22 H22 Q34 22 44 14 T74 9 Q90 6 104 14 Q118 20 136 18 H156",
    error: "M4 18 H20 L24 7 H38 L42 29 H56 L60 9 H74 L78 27 H90 L94 18 H156",
    warning: "M4 18 H24 Q32 7 40 27 Q48 11 56 23 H80 Q88 9 96 26 Q104 13 112 21 L120 18 H156",
    delete: "M4 10 H18 C32 10 42 28 58 26 C74 24 88 20 112 18 H156",
    "pop-open": "M4 18 H30 Q44 18 54 14 Q68 5 84 18 Q98 30 114 14 Q126 18 156 18",
    "pop-close": "M4 18 H22 Q36 4 50 30 Q64 10 78 24 Q92 16 108 18 H156",
    "ai-start": "M4 18 H22 Q30 10 38 18 Q48 27 58 14 Q70 5 84 18 Q98 25 112 13 Q124 18 156 18",
    "ai-done": "M4 18 H18 Q32 6 46 28 Q62 7 78 25 Q96 11 114 21 Q130 16 144 18 H156",
  };
  function buildSfxWaveSvg(s) {
    const d = SFX_PATHS[s?.id] || "M4 18 H28 Q44 5 60 28 Q78 10 96 22 Q114 16 132 18 H156";
    return `<svg class="sfx-scope" viewBox="0 0 160 36" preserveAspectRatio="none" aria-hidden="true">
      <line class="scope-axis" x1="0" y1="18" x2="160" y2="18" stroke-dasharray="2 4"/>
      <path class="scope-path" d="${d}"/>
    </svg>`;
  }

  function buildSfxAiPrompt() {
    const ids = SFX_ITEMS.map((s) => `${s.id}（${s.name}：${s.when}）`).join("\n- ");
    return [
      "请使用本地 Studio 的零依赖纯 Web Audio 界面音效模块（无音频文件）：",
      `- 本地源文件：${S.uiSounds?.modulePath || "Design note/living/_stage/dp-ui-sounds.js"}`,
      "- 命令行按需取单个音效：design-parts asset sound:click（或 sound:kit 取整包）",
      `- 当前试听参数：音量 ${Math.round(state.sfxVol * 100)}%，质感 ${state.sfxBright}`,
      "",
      "用法示例：",
      "```js",
      'import { createSoundKit } from "./dp-ui-sounds.js";',
      `const sfx = createSoundKit({ volume: ${state.sfxVol.toFixed(2)}, brightness: "${state.sfxBright}" });`,
      'button.addEventListener("click", () => sfx.play("click"));',
      "```",
      "",
      "可用音效清单：",
      `- ${ids}`,
      "",
      "克制原则：只在真实用户操作后发声（浏览器需手势解锁 AudioContext）；高频键盘移动少发声；务必保留应用静音开关。",
    ].join("\n");
  }

  function renderSfxPanel() {
    const groupsBox = $("#sfxGroups");
    groupsBox.replaceChildren();
    sfxPadEls.clear();

    const matched = SFX_ITEMS.filter(matches);
    visibleSfxList = matched;
    const orderedGroups = ["按压与轻触", "开关与切换", "状态与反馈", "AI 与流式交互"];
    const groups = [...new Set([...orderedGroups, ...matched.map((s) => s.group)])];
    let globalIdx = 0;

    for (const g of groups) {
      const items = matched.filter((s) => s.group === g);
      if (!items.length) continue;
      const sec = document.createElement("section");
      sec.innerHTML = `<div class="sfx-sec-head"><h2>${esc(g)}</h2><span>${String(items.length).padStart(2, "0")}</span></div>`;
      const grid = document.createElement("div");
      grid.className = "sfx-grid";

      for (const s of items) {
        const keyNum = ++globalIdx;
        const pad = document.createElement("article");
        pad.className = "sfx-pad";
        pad.setAttribute("role", "button");
        pad.setAttribute("tabindex", "0");
        pad.setAttribute("aria-label", `试听 ${s.name}（${s.id}）`);
        pad.dataset.soundId = s.id;
        pad.innerHTML = `
          <div class="sfx-pad-top">
            <span class="sfx-pad-name">${esc(s.name)}</span>
            <span class="sfx-pad-badges">
              ${keyNum <= 9 ? `<kbd class="sfx-key">${keyNum}</kbd>` : ""}
              <span class="sfx-dur">${s.durationMs}ms</span>
            </span>
          </div>
          ${buildSfxWaveSvg(s)}
          <p class="sfx-when">${esc(s.when)}</p>
          <div class="sfx-pad-foot">
            <span class="sfx-id">${esc(s.id)}</span>
            <span class="sfx-pad-btns">
              <button type="button" class="sfx-mini press" data-act="code">代码</button>
              <button type="button" class="sfx-mini press" data-act="call">调用</button>
            </span>
          </div>`;

        pad.addEventListener("click", () => triggerSfx(s.id));
        pad.addEventListener("keydown", (e) => {
          if (e.target !== pad) return;
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); triggerSfx(s.id); }
        });
        pad.querySelector('[data-act="code"]').addEventListener("click", (e) => {
          e.stopPropagation();
          const usageMd = [
            `### 模块引入`,
            "```js",
            `import { playSound } from "./dp-ui-sounds.js";`,
            `playSound("${s.id}", { volume: ${state.sfxVol.toFixed(2)}, brightness: "${state.sfxBright}" });`,
            "```",
            "",
            `### 或通过本地命令行获取`,
            "```bash",
            `design-parts asset sound:${s.id}`,
            "```",
            "",
            `- **适用场景**：${s.when}`,
            `- **时长**：${s.durationMs}ms（纯 Web Audio API 实时合成，无外部音频文件）`,
          ].join("\n");
          openDocModal({
            title: `${s.name}（${s.id}）`,
            sub: `${s.group} · ${s.durationMs}ms · 零依赖 Web Audio`,
            tabs: [
              { label: "单音独立代码", content: "```js\n" + (s.snippet || "") + "\n```" },
              { label: "模块用法", content: usageMd },
            ],
            copyText: s.snippet,
            copyLabel: "复制单音代码",
            absPath: S.uiSounds?.modulePath,
          });
        });
        pad.querySelector('[data-act="call"]').addEventListener("click", (e) => {
          e.stopPropagation();
          copy(`playSound("${s.id}")`, `已复制 playSound("${s.id}")`);
        });

        sfxPadEls.set(s.id, pad);
        grid.append(pad);
      }
      sec.append(grid);
      groupsBox.append(sec);
    }

    const empty = $("#sfxEmpty");
    empty.hidden = matched.length > 0;
    empty.textContent = SFX_ITEMS.length ? `没有找到匹配「${state.q}」的界面音效。` : "当前数据源未包含程序化界面音效模块。";
  }

  const player = new Audio();
  let playingId = null;
  const audioRows = new Map();

  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }
  function fmtBytes(b) {
    return b >= 1024 * 1024 ? `${(b / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`;
  }
  function syncAudioUi() {
    for (const [id, ui] of audioRows) {
      const on = id === playingId && !player.paused;
      ui.row.classList.toggle("playing", on);
      ui.btn.innerHTML = on ? PAUSE_SVG : PLAY_SVG;
      ui.btn.setAttribute("aria-label", on ? "暂停" : "播放");
      if (id === playingId) {
        const dur = player.duration || 0;
        const pct = dur ? Math.min(100, (player.currentTime / dur) * 100) : 0;
        ui.fill.style.width = `${pct}%`;
        ui.range.value = String(pct);
        ui.time.textContent = `${fmtTime(player.currentTime)} / ${fmtTime(dur)}`;
      }
    }
  }
  function stopAudio() {
    player.pause();
    playingId = null;
    syncAudioUi();
  }
  player.addEventListener("timeupdate", syncAudioUi);
  player.addEventListener("loadedmetadata", syncAudioUi);
  player.addEventListener("pause", syncAudioUi);
  player.addEventListener("play", syncAudioUi);
  player.addEventListener("ended", () => {
    playingId = null;
    syncAudioUi();
  });

  const audioGroups = ["上秋子", "自建克隆", "预设参考"];
  function renderVoicePanel() {
    const tabsBox = $("#audioTabs");
    const list = $("#audioList");
    tabsBox.replaceChildren();
    list.replaceChildren();
    audioRows.clear();

    const matched = S.audio.filter(matches);
    const chip = (label, n, on, fn) => {
      const b = document.createElement("button");
      b.className = "chip press";
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
      b.addEventListener("click", fn);
      tabsBox.append(b);
    };
    chip("全部", matched.length, !state.audioGroup, () => setState({ audioGroup: null }));
    for (const g of audioGroups) {
      const n = matched.filter((a) => a.group === g).length;
      if (n || state.audioGroup === g) chip(g, n, state.audioGroup === g, () => setState({ audioGroup: state.audioGroup === g ? null : g }));
    }

    const items = state.audioGroup ? matched.filter((a) => a.group === state.audioGroup) : matched;
    for (const a of items) {
      const row = document.createElement("div");
      row.className = "audio-row";
      row.innerHTML = `
        <button type="button" class="audio-play press" aria-label="播放 ${esc(a.name)}">${PLAY_SVG}</button>
        <div class="audio-info">
          <div class="audio-name" title="${esc(a.name)}">${esc(a.name)}</div>
          <div class="audio-meta">
            ${provPillHtml(a.provenance)}
            <span class="audio-pill">${esc(a.group)}</span>
            <span>${esc(a.format)}</span>
            <span>${esc(fmtBytes(a.sizeBytes))}</span>
          </div>
        </div>
        <div class="audio-scrub">
          <div class="audio-track">
            <div class="audio-rail"><div class="audio-fill"></div></div>
            <input type="range" min="0" max="100" step="0.2" value="0" aria-label="${esc(a.name)} 播放进度" />
          </div>
          <span class="audio-time">0:00 / --:--</span>
        </div>
        <div class="audio-actions">
          <button type="button" class="quiet-btn press" data-act="path">${COPY_SVG}<span>复制路径</span></button>
        </div>`;

      const btn = row.querySelector(".audio-play");
      const fill = row.querySelector(".audio-fill");
      const range = row.querySelector('input[type="range"]');
      const time = row.querySelector(".audio-time");
      audioRows.set(a.id, { row, btn, fill, range, time });

      btn.addEventListener("click", () => {
        if (playingId === a.id) {
          if (player.paused) player.play().catch(() => {});
          else player.pause();
        } else {
          playingId = a.id;
          player.src = a.url;
          player.play().catch(() => toast("音频加载失败，请确认本地服务正在运行"));
        }
        syncAudioUi();
      });

      range.addEventListener("input", () => {
        if (playingId !== a.id) {
          playingId = a.id;
          player.src = a.url;
          player.addEventListener("loadedmetadata", () => {
            if (player.duration) player.currentTime = (Number(range.value) / 100) * player.duration;
            player.play().catch(() => {});
          }, { once: true });
        } else if (player.duration) {
          player.currentTime = (Number(range.value) / 100) * player.duration;
        }
      });

      row.querySelector('[data-act="path"]').addEventListener("click", () => copy(a.absPath, "已复制音色文件路径"));
      list.append(row);
    }
    syncAudioUi();

    const empty = $("#audioEmpty");
    empty.hidden = items.length > 0;
    empty.textContent = S.audio.length ? `没有找到匹配「${state.q}」的音色。` : "当前数据源未挂载本地音色目录。";
  }

  function renderAudio() {
    const modeTabs = $("#audioModeTabs");
    modeTabs.replaceChildren();
    const sfxCount = SFX_ITEMS.filter(matches).length;
    const voiceCount = S.audio.filter(matches).length;

    const stat = $("#audioStat");
    if (stat) {
      stat.textContent = SFX_ITEMS.length
        ? `${SFX_ITEMS.length} 个界面音效 · ${S.audio.length} 条音色`
        : `${S.audio.length} 条参考音色`;
    }

    const mTab = (label, n, on, fn) => {
      const b = document.createElement("button");
      b.className = "stab";
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
      b.addEventListener("click", fn);
      modeTabs.append(b);
    };

    if (SFX_ITEMS.length) {
      mTab("界面音效", sfxCount, state.audioMode === "sfx", () => {
        stopAudio();
        setState({ audioMode: "sfx" });
      });
    }
    mTab("参考音色", voiceCount, state.audioMode === "voices", () => setState({ audioMode: "voices" }));

    const isSfx = SFX_ITEMS.length > 0 && state.audioMode === "sfx";
    $("#sfxPanel").hidden = !isSfx;
    $("#voicePanel").hidden = isSfx;
    if (isSfx) renderSfxPanel();
    else renderVoicePanel();
  }

  // ---------- 资料页：Designeer.xyz 策展目录（视觉精选 / 拆解与手册 / 外部参考站 / 我的收藏） ----------
  const KIND_LABELS = {
    "AI 界面零件": { tab: "AI 界面", title: "AI 界面" },
    "动效与交互组件": { tab: "动效", title: "动效与交互组件" },
    "手绘与质感": { tab: "质感", title: "手绘与质感" },
    "界面声音": { tab: "声音", title: "界面声音" },
    "灵感图库": { tab: "图库", title: "灵感图库" },
    "个人站与落地页": { tab: "落地页", title: "个人站与落地页" },
    "交互讲解": { tab: "专栏", title: "交互专栏" },
    "真实产品界面": { tab: "产品", title: "真实产品界面" },
    "设计转代码工具": { tab: "转代码", title: "设计转代码" },
    "待确认": { tab: "待整理", title: "待整理" },
  };
  const kindTab = (k) => KIND_LABELS[k]?.tab ?? k;
  const curatedKinds = [...new Set(D.sites.map((s) => s.kind))].filter((k) => k !== "待确认");
  const isLocalRefWork = (w) =>
    w.kind === "原型与复刻" || w.kind === "动效成片" || w.kind === "交互机制" || w.kind === "活标本";

  const STAR_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 2.1 1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.4l-3.6 2 .7-4.1-3-2.9 4.1-.6L8 2.1Z"/></svg>`;
  const FAV_KEY = "dp-materials-favs";
  let favSet = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
    if (Array.isArray(saved)) favSet = new Set(saved);
  } catch {}
  function toggleFav(key, label) {
    if (favSet.has(key)) {
      favSet.delete(key);
      toast(`已取消收藏「${label}」`);
    } else {
      favSet.add(key);
      toast(`已收藏「${label}」`);
    }
    try { localStorage.setItem(FAV_KEY, JSON.stringify([...favSet])); } catch {}
    renderSites();
  }

  const SITE_ACCENTS = ["#2b65f6", "#1e6f50", "#b8431c", "#6941c6", "#0e7490", "#9a5b13", "#374151"];
  const accentFor = (str) => {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return SITE_ACCENTS[h % SITE_ACCENTS.length];
  };

  function makeStarBtn(favKey, label) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dn-star press";
    const on = favSet.has(favKey);
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", on ? `取消收藏 ${label}` : `收藏 ${label}`);
    b.title = on ? "取消收藏" : "收藏";
    b.innerHTML = STAR_SVG;
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      toggleFav(favKey, label);
    });
    return b;
  }

  function makeVisualFindCard(w) {
    const favKey = `work:${w.id}`;
    const card = document.createElement("article");
    card.className = "dn-find";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `预览 ${w.title}`);

    let mediaHtml = "";
    if (w.media === "video") {
      const posterAttr = w.thumbUrl ? ` poster="${esc(w.thumbUrl)}"` : "";
      mediaHtml = `
        <video muted loop playsinline preload="${w.thumbUrl ? "none" : "metadata"}"${posterAttr} src="${esc(w.url)}"></video>
        <span class="dn-find-media-tag">${PLAY_SVG}<span>MP4</span></span>`;
    } else if (w.thumbUrl) {
      mediaHtml = `<img src="${esc(w.thumbUrl)}" alt="${esc(w.title)}" loading="lazy" decoding="async" />`;
    } else {
      const pal = w.palette?.length ? w.palette : ["#F5F5F3", "#17181A", "#2b65f6"];
      const dark = isDarkHex(pal[0]);
      const fg = dark ? "#F4F4F2" : "#17181A";
      mediaHtml = `
        <div class="work-matte">
          <div class="work-sheet" style="background:${esc(pal[0])};color:${fg}">
            <div class="work-spec-bar"><span class="work-spec-dots"><i style="background:${fg};opacity:.3"></i><i style="background:${fg};opacity:.18"></i></span><span class="work-spec-tag">${esc(w.kind)}</span></div>
            <div class="work-spec-foot"><div class="work-spec-pal">${pal.map((c) => `<i style="background:${esc(c)}"></i>`).join("")}</div><span class="work-spec-mono">HTML</span></div>
          </div>
        </div>`;
    }

    const sub = w.provenance ? `${w.provenance.label} · ${w.provenance.author}` : w.kind;
    card.innerHTML = `
      ${mediaHtml}
      <div class="dn-find-scrim" aria-hidden="true"></div>
      <div class="dn-find-foot">
        <div class="dn-find-meta">
          <div class="dn-find-title">${esc(w.title)}</div>
          <div class="dn-find-sub">${esc(sub)}</div>
        </div>
        <span class="dn-go-circle" aria-hidden="true">${ARROW_SVG}</span>
      </div>`;
    card.append(makeStarBtn(favKey, w.title));

    const vid = card.querySelector("video");
    if (vid) {
      card.addEventListener("pointerenter", () => vid.play().catch(() => {}));
      card.addEventListener("pointerleave", () => { vid.pause(); vid.currentTime = 0; });
    }
    const open = () => openWorkModal(w);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
    return card;
  }

  function makeNoteCard(n) {
    const favKey = `note:${n.id}`;
    const isPdf = n.format === "pdf" && n.pdfUrl;
    const card = document.createElement("article");
    card.className = "dn-card";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.innerHTML = `
      <div class="dn-card-body">
        <div class="dn-ed-head">
          <span class="dn-ed-fmt${isPdf ? " is-pdf" : ""}">${isPdf ? "PDF" : "MD"}</span>
          <span>${esc(n.group)}</span>
        </div>
        <h3 class="dn-card-title">${esc(n.title)}</h3>
        <p class="dn-card-desc">${esc(n.summary)}</p>
        <div class="dn-card-foot">
          <div class="dn-card-tags">
            ${provPillHtml(n.provenance)}
            <span class="dn-tag">${esc(n.provenance?.author ?? "本机笔记")}</span>
          </div>
          <span class="dn-ed-arrow" aria-hidden="true">${ARROW_SVG}</span>
        </div>
      </div>`;
    card.append(makeStarBtn(favKey, n.title));
    const open = () => {
      if (isPdf) window.open(n.pdfUrl, "_blank", "noopener");
      else {
        openDocModal({
          title: n.title,
          sub: `${n.group} · ${n.provenance?.author ?? "本地精选笔记"}`,
          tabs: [{ label: "正文", content: n.content }],
          absPath: n.absPath,
          provenance: n.provenance,
        });
      }
    };
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
    return card;
  }

  function makeNoteRow(n) {
    const favKey = `note:${n.id}`;
    const isPdf = n.format === "pdf" && n.pdfUrl;
    const row = document.createElement("div");
    row.className = "dn-ed-row";
    row.setAttribute("role", "button");
    row.setAttribute("tabindex", "0");
    row.innerHTML = `
      <span class="dn-ed-col-tag${isPdf ? " is-pdf" : ""}">${isPdf ? "PDF" : "MD"}</span>
      <div style="min-width:0">
        <div class="dn-ed-title">${esc(n.title)}</div>
        <div class="dn-ed-sub">${esc(n.group)} · ${esc(n.provenance?.author ?? "本机笔记")}</div>
      </div>
      <div class="dn-ed-desc">${esc(n.summary)}</div>
      <div class="dn-ed-acts"></div>`;
    const acts = row.querySelector(".dn-ed-acts");
    acts.append(makeStarBtn(favKey, n.title));
    acts.insertAdjacentHTML("beforeend", `<span class="dn-ed-arrow" aria-hidden="true">${ARROW_SVG}</span>`);
    const open = () => {
      if (isPdf) window.open(n.pdfUrl, "_blank", "noopener");
      else {
        openDocModal({
          title: n.title,
          sub: `${n.group} · ${n.provenance?.author ?? "本地精选笔记"}`,
          tabs: [{ label: "正文", content: n.content }],
          absPath: n.absPath,
          provenance: n.provenance,
        });
      }
    };
    row.addEventListener("click", open);
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
    return row;
  }

  function makeSiteCard(s) {
    const favKey = `site:${s.url}`;
    const h = host(s.url);
    const card = document.createElement("article");
    card.className = "dn-card";
    card.setAttribute("role", "link");
    card.setAttribute("tabindex", "0");
    card.innerHTML = `
      <div class="dn-card-body">
        <div class="dn-ed-head">
          <span class="dn-ed-domain">${esc(h)}</span>
        </div>
        <h3 class="dn-card-title">${esc(s.name)}</h3>
        ${s.yourNote ? `<p class="dn-card-note">「${esc(s.yourNote)}」</p>` : ""}
        <p class="dn-card-desc">${esc(s.lookFor)}</p>
        <div class="dn-card-foot">
          <div class="dn-card-tags">
            <span class="dn-tag">${esc(kindTab(s.kind))}</span>
            ${s.inLibrary ? `<span class="dn-tag is-in">已收录</span>` : ""}
          </div>
          <span class="dn-ed-arrow" aria-hidden="true">${ARROW_SVG}</span>
        </div>
      </div>`;
    card.append(makeStarBtn(favKey, s.name));
    const open = () => window.open(s.url, "_blank", "noopener");
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
    return card;
  }

  function makeSiteRow(s) {
    const favKey = `site:${s.url}`;
    const h = host(s.url);
    const row = document.createElement("div");
    row.className = "dn-ed-row is-site";
    row.setAttribute("role", "link");
    row.setAttribute("tabindex", "0");
    row.innerHTML = `
      <div style="min-width:0">
        <div class="dn-ed-title">${esc(s.name)}</div>
        <div class="dn-ed-sub">${esc(kindTab(s.kind))}${s.inLibrary ? " · 已收录" : ""}</div>
      </div>
      <div class="dn-ed-host">${esc(h)}</div>
      <div class="dn-ed-desc">${s.yourNote ? `<span class="dn-ed-quote">「${esc(s.yourNote)}」</span>` : ""}${esc(s.lookFor)}</div>
      <div class="dn-ed-acts"></div>`;
    const acts = row.querySelector(".dn-ed-acts");
    acts.append(makeStarBtn(favKey, s.name));
    acts.insertAdjacentHTML("beforeend", `<span class="dn-ed-arrow" aria-hidden="true">${ARROW_SVG}</span>`);
    const open = () => window.open(s.url, "_blank", "noopener");
    row.addEventListener("click", open);
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
    return row;
  }

  function makeCompactRow({ favKey, title, sub, desc, thumbUrl, mono, monoColor, onOpen }) {
    const row = document.createElement("div");
    row.className = "dn-row";
    row.setAttribute("role", "button");
    row.setAttribute("tabindex", "0");
    const thumbHtml = thumbUrl
      ? `<div class="dn-row-thumb"><img src="${esc(thumbUrl)}" alt="" loading="lazy" /></div>`
      : `<div class="dn-row-thumb" style="background:${monoColor || "#2b65f6"}">${esc(mono || "M")}</div>`;
    row.innerHTML = `
      ${thumbHtml}
      <div style="min-width:0">
        <div class="dn-row-title">${esc(title)}</div>
        <div class="dn-row-sub">${esc(sub)}</div>
      </div>
      <div class="dn-row-desc">${esc(desc)}</div>
      <div class="dn-row-acts"></div>`;
    const acts = row.querySelector(".dn-row-acts");
    acts.append(makeStarBtn(favKey, title));
    const go = document.createElement("span");
    go.className = "dn-go-circle";
    go.innerHTML = ARROW_SVG;
    acts.append(go);
    row.addEventListener("click", onOpen);
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); }
    });
    return row;
  }

  function renderSites() {
    const localPool = S.works.filter(isLocalRefWork);
    const curatedAll = D.sites.filter((s) => s.kind !== "待确认");
    const hasLocal = localPool.length > 0;
    const hasNotes = S.notes.length > 0;

    let activeTab = state.sitesTab || (hasLocal ? "local" : "notes");
    if (activeTab === "local" && !hasLocal) activeTab = hasNotes ? "notes" : "web";
    if (activeTab === "notes" && !hasNotes) activeTab = "web";

    // 更新左栏计数与激活态
    if ($("#dnCountLocal")) $("#dnCountLocal").textContent = String(localPool.length);
    if ($("#dnCountNotes")) $("#dnCountNotes").textContent = String(S.notes.length);
    if ($("#dnCountWeb")) $("#dnCountWeb").textContent = String(curatedAll.length);
    if ($("#dnCountFavs")) $("#dnCountFavs").textContent = String(favSet.size);
    if ($("#sitesStat")) $("#sitesStat").textContent = `${localPool.length} 视觉 · ${S.notes.length} 笔记 · ${curatedAll.length} 外部站`;

    for (const [id, key] of [["stLocal", "local"], ["stNotes", "notes"], ["stWeb", "web"], ["stFavs", "favs"]]) {
      const btn = $(`#${id}`);
      if (!btn) continue;
      if (key === activeTab) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    }

    const activeViewMode = state.sitesViews[activeTab] || (activeTab === "local" ? "grid" : "list");
    $("#dnViewGrid")?.setAttribute("aria-pressed", String(activeViewMode === "grid"));
    $("#dnViewList")?.setAttribute("aria-pressed", String(activeViewMode === "list"));

    const HERO_COPY = {
      local: ["本机实跑的交互原型、复刻与动效精选。", "每一项都带真实画面或视频，悬停预览、点击即交互或播放成片。"],
      notes: ["写给设计工程师的手册、拆解与品味笔记。", "涵盖字体排版、产品拆解、交互动效与设计规范，点击直接站内精读或打开 PDF。"],
      web: ["手工挑选的外部设计灵感、组件库与工具站。", "按 AI 界面、动效、质感、声音与个人站分类，附带一句真实观察。"],
      favs: ["你星标收藏的灵感、笔记与参考站。", "保存在本机浏览器中，随时跨栏目回看对照。"],
    };
    const [hTitle, hSub] = HERO_COPY[activeTab] ?? HERO_COPY.local;
    if ($("#dnHeroTitle")) $("#dnHeroTitle").textContent = hTitle;
    if ($("#dnHeroSub")) $("#dnHeroSub").textContent = hSub;

    const pillsBox = $("#dnFilterPills");
    const body = $("#dnBody");
    const notice = $("#dnNotice");
    const empty = $("#dnEmpty");
    if (!pillsBox || !body) return;
    pillsBox.replaceChildren();
    body.replaceChildren();
    if (notice) notice.hidden = true;

    const addPill = (label, n, on, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dn-pill press";
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = `${esc(label)}<span>${n}</span>`;
      b.addEventListener("click", fn);
      pillsBox.append(b);
    };

    const isList = activeViewMode === "list";
    const container = document.createElement("div");
    container.className = isList ? "dn-list" : "dn-grid";
    let shownCount = 0;

    if (activeTab === "local") {
      const matched = localPool.filter(matches);
      const buckets = [
        { id: "mech", label: "AI 交互机制", items: matched.filter((w) => w.kind === "交互机制") },
        { id: "living", label: "活标本归档", items: matched.filter((w) => w.kind === "活标本") },
        { id: "replica", label: "第三方临摹", items: matched.filter((w) => w.kind !== "交互机制" && w.kind !== "活标本" && w.provenance?.tier === "replica"), notice: "第三方临摹仅用于学习交互机制，严禁复用原站品牌与素材。" },
        { id: "third_party", label: "外部视频", items: matched.filter((w) => w.kind !== "交互机制" && w.kind !== "活标本" && w.provenance?.tier === "third_party"), notice: "外部产品宣传片与交互录像原件，版权归原作者所有。" },
        { id: "own", label: "自制实验", items: matched.filter((w) => w.kind !== "交互机制" && w.kind !== "活标本" && w.provenance?.tier !== "replica" && w.provenance?.tier !== "third_party") },
      ];
      addPill("全部", matched.length, !state.localKind, () => setState({ localKind: null }));
      for (const bk of buckets) {
        if (bk.items.length || state.localKind === bk.id) {
          addPill(bk.label, bk.items.length, state.localKind === bk.id, () => setState({ localKind: state.localKind === bk.id ? null : bk.id }));
        }
      }
      const activeBucket = buckets.find((bk) => bk.id === state.localKind);
      if (activeBucket?.notice && notice) {
        notice.textContent = activeBucket.notice;
        notice.hidden = false;
      }
      const list = activeBucket ? activeBucket.items : matched;
      // 优先展示自带高清缩略图或视频的条目
      const sorted = [...list].sort((a, b) => Number(Boolean(b.thumbUrl || b.media === "video")) - Number(Boolean(a.thumbUrl || a.media === "video")));
      shownCount = sorted.length;
      for (const w of sorted) {
        if (isList) {
          container.append(makeCompactRow({
            favKey: `work:${w.id}`,
            title: w.title,
            sub: w.provenance ? `${w.provenance.label} · ${w.provenance.author}` : w.kind,
            desc: w.summary,
            thumbUrl: w.thumbUrl,
            mono: w.media === "video" ? "▶" : "H",
            monoColor: accentFor(w.id),
            onOpen: () => openWorkModal(w),
          }));
        } else {
          container.append(makeVisualFindCard(w));
        }
      }
    } else if (activeTab === "notes") {
      const matched = S.notes.filter(matches);
      const groups = [...new Set(matched.map((n) => n.group))];
      addPill("全部", matched.length, !state.noteGroup, () => setState({ noteGroup: null }));
      for (const g of groups) {
        const cnt = matched.filter((n) => n.group === g).length;
        addPill(g, cnt, state.noteGroup === g, () => setState({ noteGroup: state.noteGroup === g ? null : g }));
      }
      const items = state.noteGroup ? matched.filter((n) => n.group === state.noteGroup) : matched;
      shownCount = items.length;
      for (const n of items) {
        container.append(isList ? makeNoteRow(n) : makeNoteCard(n));
      }
    } else if (activeTab === "web") {
      const matched = D.sites.filter(matches);
      const curated = matched.filter((s) => s.kind !== "待确认");
      const noted = curated.filter((s) => s.yourNote);
      addPill("全部", curated.length, !state.kind, () => setState({ kind: null }));
      if (noted.length || state.kind === "__noted__") {
        addPill("带点评", noted.length, state.kind === "__noted__", () => setState({ kind: state.kind === "__noted__" ? null : "__noted__" }));
      }
      for (const k of curatedKinds) {
        const cnt = curated.filter((s) => s.kind === k).length;
        if (cnt || state.kind === k) {
          addPill(kindTab(k), cnt, state.kind === k, () => setState({ kind: state.kind === k ? null : k }));
        }
      }
      let items = curated;
      if (state.kind === "__noted__") items = noted;
      else if (state.kind) items = curated.filter((s) => s.kind === state.kind);
      const sorted = [...items].sort((a, b) => Number(Boolean(b.yourNote)) - Number(Boolean(a.yourNote)));
      shownCount = sorted.length;
      for (const s of sorted) {
        container.append(isList ? makeSiteRow(s) : makeSiteCard(s));
      }
    } else {
      // 我的收藏
      const favWorks = localPool.filter((w) => favSet.has(`work:${w.id}`) && matches(w));
      const favNotes = S.notes.filter((n) => favSet.has(`note:${n.id}`) && matches(n));
      const favSites = D.sites.filter((s) => favSet.has(`site:${s.url}`) && matches(s));
      shownCount = favWorks.length + favNotes.length + favSites.length;
      addPill("全部收藏", shownCount, true, () => {});
      for (const w of favWorks) container.append(isList ? makeCompactRow({ favKey: `work:${w.id}`, title: w.title, sub: w.kind, desc: w.summary, thumbUrl: w.thumbUrl, onOpen: () => openWorkModal(w) }) : makeVisualFindCard(w));
      for (const n of favNotes) container.append(isList ? makeNoteRow(n) : makeNoteCard(n));
      for (const s of favSites) container.append(isList ? makeSiteRow(s) : makeSiteCard(s));
    }

    if ($("#dnShownCount")) $("#dnShownCount").textContent = `${shownCount} 项`;
    if (shownCount > 0) body.append(container);
    if (empty) {
      empty.hidden = shownCount > 0;
      empty.textContent =
        activeTab === "favs"
          ? "还没有星标收藏任何资料。悬停在任意视觉卡片、笔记或参考站右上角点一下星星即可加入这里。"
          : `没有找到匹配「${state.q}」的资料条目。`;
    }
  }

  // ---------- 路由 ----------
  const ALL_VIEWS = ["home", "articles", "detail", "styles", "audio", "learn", "sites"];
  let activeView = "home";
  let lastBaseView = "home";
  let lastBaseHash = "#/";
  let closeAnimTimer = 0;

  function setPanelFolded(folded) {
    const v = $("#dViewer");
    if (!v) return;
    if (folded) v.dataset.fold = "true";
    else delete v.dataset.fold;
    const unfold = $("#unfoldPanelBtn");
    if (unfold) unfold.hidden = !folded;
    const copyPrompt = $("#copyPrompt");
    if (copyPrompt) copyPrompt.hidden = !folded;
    closePicker(false);
  }

  let openAnimSeq = 0;
  let liftedTile = null;

  function restoreLiftedTile() {
    if (liftedTile) {
      liftedTile.style.visibility = "";
      liftedTile = null;
    }
  }

  function animateOpenOverlay(sourceTile) {
    const detail = $("#detail");
    const stageEl = $("#dStage");
    clearTimeout(closeAnimTimer);
    restoreLiftedTile();
    const mySeq = ++openAnimSeq;

    // 先在透明不可见态挂出目标布局，等新 iframe 完成首帧渲染（上限 140ms）再从原卡精确位置起飞，彻底避免空灰闪帧
    detail.hidden = false;
    detail.scrollTop = 0;
    detail.dataset.open = "false";
    detail.style.opacity = "0";
    detail.style.pointerEvents = "none";
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.paddingRight = sbw > 0 ? `${sbw}px` : "";
    document.body.classList.add("dtl-lock");

    const launch = () => {
      if (mySeq !== openAnimSeq || detail.hidden) return;
      detail.style.opacity = "";
      detail.style.pointerEvents = "";

      if (reduced.matches) {
        stageEl.style.transition = "";
        stageEl.style.transform = "";
        stageEl.style.transformOrigin = "";
        stageEl.style.borderRadius = "";
        stageEl.style.opacity = "";
        detail.dataset.open = "true";
        return;
      }

      const fromRect = sourceTile && sourceTile.offsetParent !== null ? sourceTile.getBoundingClientRect() : null;
      const toRect = stageEl.getBoundingClientRect();

      if (fromRect && fromRect.width > 40 && fromRect.height > 40 && toRect.width > 40 && toRect.height > 40) {
        const dx = fromRect.left - toRect.left;
        const dy = fromRect.top - toRect.top;
        const sx = Math.max(0.2, fromRect.width / toRect.width);
        const sy = Math.max(0.2, fromRect.height / toRect.height);

        // 原卡原地抬起，由 #dStage 接管同一坐标并平滑放大
        liftedTile = sourceTile;
        liftedTile.style.visibility = "hidden";

        stageEl.style.transition = "none";
        stageEl.style.transformOrigin = "0 0";
        stageEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        stageEl.style.borderRadius = `${Math.round(28 / Math.min(sx, sy))}px`;
        stageEl.style.opacity = "1";

        // 两帧 RAF 确保浏览器先真实画出一帧起点，再开启 GPU 放大过渡
        requestAnimationFrame(() => {
          if (mySeq !== openAnimSeq) return;
          requestAnimationFrame(() => {
            if (mySeq !== openAnimSeq) return;
            detail.dataset.open = "true";
            stageEl.style.transition =
              "transform 520ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 520ms cubic-bezier(0.22, 1, 0.36, 1)";
            stageEl.style.transform = "translate3d(0, 0, 0) scale(1, 1)";
            stageEl.style.borderRadius = "";
          });
        });
      } else {
        stageEl.style.transition = "none";
        stageEl.style.transformOrigin = "50% 42%";
        stageEl.style.transform = "scale(0.93)";
        stageEl.style.opacity = "0";
        requestAnimationFrame(() => {
          if (mySeq !== openAnimSeq) return;
          requestAnimationFrame(() => {
            if (mySeq !== openAnimSeq) return;
            detail.dataset.open = "true";
            stageEl.style.transition = "transform 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease";
            stageEl.style.transform = "translate3d(0, 0, 0) scale(1, 1)";
            stageEl.style.opacity = "1";
          });
        });
      }
    };

    const ifr = $("#dBody iframe");
    if (ifr) {
      let launched = false;
      const go = () => {
        if (launched) return;
        launched = true;
        // 给 iframe 内部自定义元素 1 帧绘制时间
        requestAnimationFrame(launch);
      };
      ifr.addEventListener("load", go, { once: true });
      setTimeout(go, 140);
    } else {
      launch();
    }
  }

  function animateCloseOverlay(onDone) {
    const detail = $("#detail");
    const stageEl = $("#dStage");
    openAnimSeq++;
    closePicker(false);
    if (detail.hidden) {
      restoreLiftedTile();
      onDone?.();
      return;
    }
    const finish = () => {
      detail.hidden = true;
      detail.style.opacity = "";
      detail.style.pointerEvents = "";
      delete detail.dataset.open;
      document.body.classList.remove("dtl-lock");
      document.body.style.paddingRight = "";
      stageEl.style.transition = "";
      stageEl.style.transform = "";
      stageEl.style.transformOrigin = "";
      stageEl.style.borderRadius = "";
      stageEl.style.opacity = "";
      restoreLiftedTile();
      current = null;
      frame = null;
      activeSourceTile = null;
      delete stageEl.dataset.stageTheme;
      $("#dBody").replaceChildren();
      onDone?.();
    };
    if (reduced.matches) {
      finish();
      return;
    }
    detail.dataset.open = "false";
    const targetTile = activeSourceTile && activeSourceTile.offsetParent !== null ? activeSourceTile : null;
    if (targetTile && detail.scrollTop < 120) {
      const fromRect = targetTile.getBoundingClientRect();
      const toRect = stageEl.getBoundingClientRect();
      if (fromRect.width > 40 && toRect.width > 40) {
        const dx = fromRect.left - toRect.left;
        const dy = fromRect.top - toRect.top;
        const sx = Math.max(0.2, fromRect.width / toRect.width);
        const sy = Math.max(0.2, fromRect.height / toRect.height);
        stageEl.style.transformOrigin = "0 0";
        stageEl.style.transition =
          "transform 340ms cubic-bezier(0.32, 0.72, 0, 1), border-radius 340ms cubic-bezier(0.32, 0.72, 0, 1)";
        stageEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        stageEl.style.borderRadius = `${Math.round(28 / Math.min(sx, sy))}px`;
        clearTimeout(closeAnimTimer);
        closeAnimTimer = setTimeout(finish, 345);
        return;
      }
    }
    stageEl.style.transformOrigin = "50% 42%";
    stageEl.style.transition = "transform 220ms ease, opacity 200ms ease";
    stageEl.style.transform = "scale(0.94)";
    stageEl.style.opacity = "0";
    clearTimeout(closeAnimTimer);
    closeAnimTimer = setTimeout(finish, 230);
  }

  function requestCloseDetail() {
    if ($("#detail").hidden) return;
    location.hash = lastBaseHash || "#/";
  }

  function updateNavMeta(view) {
    const el = $("#navMeta");
    if (!el) return;
    const curatedCount = D.sites.filter((s) => s.kind !== "待确认").length;
    const stylePages = S.works.filter((w) => w.kind === "整页样例").length;
    const localRefs = S.works.filter(isLocalRefWork).length;
    el.textContent =
      {
        home: `组件库 · ${D.parts.length} 个部件`,
        detail: current ? `组件库 / ${current.problemGroup} / ${current.name}` : `组件库`,
        articles: `设计手记 · ${ESSAYS.length} 篇`,
        learn: `设计手记 / NO. 02 动之前，先判断`,
        styles: `风格 · ${S.tokens.length} 套配色 · ${stylePages} 样板`,
        audio: `声音 · ${SFX_ITEMS.length + S.audio.length} 项`,
        sites: `资料 · ${S.notes.length + curatedCount + localRefs} 项`,
      }[view] ?? "";
  }

  function renderActiveView() {
    renderSidebarTree();
    if (activeView === "home") { renderWall(); renderShowcaseStrip(); }
    else if (activeView === "articles") renderArticles();
    else if (activeView === "styles") renderStyles();
    else if (activeView === "audio") renderAudio();
    else if (activeView === "learn") window.learnInit?.();
    else if (activeView === "sites") renderSites();
  }

  function route() {
    closeModal();
    closeDrawer();
    closePicker(false);
    const h = decodeURIComponent(location.hash.replace(/^#/, ""));
    const m = h.match(/^\/p\/([^/]+)\/(.+)$/);
    if (h === "/sites") state.sitesTab = "web";
    const view = m
      ? "detail"
      : h === "/articles"
        ? "articles"
        : h === "/works" || h === "/styles"
          ? "styles"
          : h === "/audio"
            ? "audio"
            : h === "/materials" || h === "/sites"
              ? "sites"
              : h === "/learn"
                ? "learn"
                : "home";
    const prevView = activeView;
    activeView = view;
    if (view !== "audio") stopAudio();

    const navKey =
      view === "detail" || view === "home"
        ? "components"
        : view === "sites"
          ? "materials"
          : view === "learn"
            ? "articles"
            : view;
    document.querySelectorAll(".links a").forEach((a) => (a.dataset.route === navKey ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));

    if (view === "detail") {
      const p = D.parts.find((x) => x.note === m[1] && x.anchor === m[2]);
      if (!p) return (location.hash = "#/");
      // 保持底层视图（默认首页墙）留在背后不重置滚动，首次直达链接时顺手渲染好底层画廊
      const base = lastBaseView || "home";
      for (const v of ALL_VIEWS) {
        if (v !== "detail") $(`#${v}`).hidden = v !== base;
      }
      if (base === "home" && wall.childElementCount === 0) {
        renderWall();
        renderShowcaseStrip();
      }
      const alreadyOpen = !$("#detail").hidden;
      const sourceTile = pendingSourceTile || tiles.get(p) || null;
      pendingSourceTile = null;
      activeSourceTile = sourceTile;
      setPanelFolded(false);
      if (current !== p || $("#dBody").childElementCount === 0) openDetail(p);
      if (!alreadyOpen) {
        animateOpenOverlay(sourceTile);
      } else {
        $("#detail").scrollTop = 0;
      }
      updateNavMeta(view);
      renderSidebarTree();
      renderDetailPager(p);
      $("#sidebarTree .sb-item.active")?.scrollIntoView({ block: "nearest" });
    } else {
      const prevBaseView = lastBaseView;
      lastBaseView = view;
      lastBaseHash = location.hash || "#/";
      const wasDetail = !$("#detail").hidden;
      const showBase = () => {
        for (const v of ALL_VIEWS) {
          if (v !== "detail") $(`#${v}`).hidden = v !== view;
        }
        document.title =
          {
            home: "Studio · 组件与设计手记",
            articles: "设计手记 · Studio",
            styles: "风格 · Studio",
            audio: "声音 · Studio",
            sites: "资料 · Studio",
            learn: "动之前，先判断 · Studio",
          }[view] ?? "Studio";
        updateNavMeta(view);
        const returningSameBase = wasDetail && view === prevBaseView;
        if (!returningSameBase || view !== "home" || wall.childElementCount === 0) {
          renderActiveView();
          if (!returningSameBase) scrollTo(0, 0);
        } else {
          renderSidebarTree();
        }
      };
      if (wasDetail) {
        animateCloseOverlay(showBase);
      } else {
        showBase();
      }
    }

    const ph =
      {
        home: "搜索组件、手势或问题...",
        articles: "搜索手记或关联组件...",
        styles: "搜索风格、配色或版式...",
        audio: "搜索音效或音色...",
        learn: "搜索资料笔记...",
        sites: "搜索笔记、参考站或复刻...",
      }[view] ?? "搜索...";
    if ($("#topQ")) $("#topQ").placeholder = ph;
  }

  function setState(patch) {
    Object.assign(state, patch);
    renderActiveView();
  }

  // ---------- 复制 ----------
  let toastTimer = 0;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
  }
  async function copy(text, ok) {
    try {
      await navigator.clipboard.writeText(text);
      toast(ok);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta);
      ta.select();
      toast(document.execCommand("copy") ? ok : "复制失败，请手动选中复制");
      ta.remove();
    }
  }

  function renderDetailPager(p) {
    const pager = $("#detailPager");
    if (!pager) return;
    const ordered = PROBLEM_GROUPS.flatMap((g) => D.parts.filter((x) => x.problemGroup === g.id));
    const idx = ordered.findIndex((x) => x.id === p.id);
    if (idx < 0) {
      pager.replaceChildren();
      return;
    }
    const prev = idx > 0 ? ordered[idx - 1] : null;
    const next = idx < ordered.length - 1 ? ordered[idx + 1] : null;
    const linkHtml = (item, dir, label) =>
      item
        ? `<a class="pager-link press" href="#/p/${encodeURIComponent(item.note)}/${encodeURIComponent(item.anchor)}">${dir === "prev" ? `<span>← ${label}</span><b>${esc(item.name)}</b>` : `<b>${esc(item.name)}</b><span>${label} →</span>`}</a>`
        : `<span></span>`;
    pager.innerHTML = `${linkHtml(prev, "prev", "上一项")}${linkHtml(next, "next", "下一项")}`;
  }

  // ---------- 事件 ----------
  try { localStorage.removeItem("dp-sb-open"); } catch {}
  $("#themeLight")?.addEventListener("click", () => setSiteTheme("light"));
  $("#themeDark")?.addEventListener("click", () => setSiteTheme("dark"));
  $("#copyTopReadyCmd")?.addEventListener("click", () =>
    copy("design-parts search --ready", "已复制给 AI 的严选组件检索命令")
  );
  $("#readyFilterBtn")?.addEventListener("click", () => setState({ readyOnly: !state.readyOnly }));
  $("#clearFiltersBtn")?.addEventListener("click", () => {
    if ($("#topQ")) $("#topQ").value = "";
    setState({ q: "", problem: null, readyOnly: false, refinedOnly: hasPartialRefined });
  });
  $("#drawerOpen")?.addEventListener("click", toggleDrawer);
  $("#drawerClose")?.addEventListener("click", closeDrawer);
  $("#drawerBackdrop")?.addEventListener("click", closeDrawer);
  document.querySelectorAll(".drawer-mobile-nav a").forEach((a) => a.addEventListener("click", closeDrawer));
  $("#dtlBackBtn")?.addEventListener("click", requestCloseDetail);
  $("#dtlScrim")?.addEventListener("click", requestCloseDetail);
  $("#foldPanelBtn")?.addEventListener("click", () => setPanelFolded(true));
  $("#unfoldPanelBtn")?.addEventListener("click", () => setPanelFolded(false));
  $("#detail")?.addEventListener("scroll", () => closePicker(false), { passive: true });
  $("#tPreview").addEventListener("click", showPreview);
  $("#tCode").addEventListener("click", () => showCode());
  $("#copyPrompt").addEventListener("click", () => {
    if (!current) return;
    copy(buildAiPrompt(current, values), "已复制给 AI 的提示词（含当前参数）");
  });
  $("#replay").addEventListener("click", () => frame?.contentWindow?.postMessage({ type: "dp:replay" }, "*"));
  $("#resetCtl").addEventListener("click", () => {
    values = Object.fromEntries(current.controls.map((c) => [c.name, c.value]));
    if (current.supportsDark && "theme" in values) values.theme = siteTheme;
    renderControls();
    sendAll();
    if (activeTab === "code" && activeCodeSection === "usage") renderCodeBody();
  });
  $("#copyGet").addEventListener("click", () => {
    if (!current) return;
    copy(buildAiPrompt(current, values), "已复制给 AI 的提示词（含当前参数与主题变量）");
  });
  $("#dCmd").addEventListener("click", () => {
    if (!current) return;
    copy(`design-parts get ${current.id}`, "已复制命令，粘给 AI 即可获取该组件");
  });
  $("#stNotes")?.addEventListener("click", () => { state.sitesTab = "notes"; renderSites(); });
  $("#stWeb")?.addEventListener("click", () => { state.sitesTab = "web"; renderSites(); });
  $("#stLocal")?.addEventListener("click", () => { state.sitesTab = "local"; renderSites(); });
  $("#stFavs")?.addEventListener("click", () => { state.sitesTab = "favs"; renderSites(); });
  $("#dnViewGrid")?.addEventListener("click", () => { state.sitesViews[state.sitesTab || "local"] = "grid"; renderSites(); });
  $("#dnViewList")?.addEventListener("click", () => { state.sitesViews[state.sitesTab || "local"] = "list"; renderSites(); });
  $("#modalClose").addEventListener("click", closeModal);
  $("#modal").addEventListener("click", (e) => { if (e.target === $("#modal")) closeModal(); });

  $("#sfxVol")?.addEventListener("input", (e) => {
    const pct = Number(e.target.value);
    state.sfxVol = pct / 100;
    $("#sfxVolFill").style.width = `${pct}%`;
    $("#sfxVolOut").textContent = `${pct}%`;
  });
  $("#sfxVol")?.addEventListener("change", () => triggerSfx("tick"));
  $("#sfxBright")?.querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => {
      state.sfxBright = b.dataset.b;
      $("#sfxBright").querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      triggerSfx("click");
    })
  );
  $("#copySfxModule")?.addEventListener("click", () => {
    if (!S.uiSounds?.source) return toast("当前未加载完整音效源码");
    copy(S.uiSounds.source, "已复制完整 dp-ui-sounds.js 源码");
  });
  $("#copySfxPrompt")?.addEventListener("click", () => copy(buildSfxAiPrompt(), "已复制给 AI 的音效接入提示词"));

  let qTimer = 0;
  function handleSearchInput(val) {
    if ($("#topQ") && $("#topQ").value !== val) $("#topQ").value = val;
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      const trimmed = val.trim();
      if (!$("#detail").hidden) location.hash = "#/";
      if (activeView === "learn" && trimmed) {
        state.sitesTab = "notes";
        state.q = trimmed;
        location.hash = "#/materials";
        return;
      }
      setState({ q: trimmed });
    }, 120);
  }
  $("#topQ")?.addEventListener("input", (e) => handleSearchInput(e.target.value));

  document.addEventListener("keydown", (e) => {
    const isSearchFocused = document.activeElement === $("#topQ");
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !isSearchFocused && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName))) {
      e.preventDefault();
      if (document.body.classList.contains("drawer-open")) closeDrawer();
      if (!$("#detail").hidden) requestCloseDetail();
      $("#topQ")?.focus();
    } else if (e.key === "\\" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      toggleDrawer();
    } else if (e.key === "Escape") {
      if (openPickerEl) {
        closePicker(true);
      } else if (document.body.classList.contains("drawer-open")) {
        closeDrawer();
      } else if (isSearchFocused && (document.activeElement.value || state.q)) {
        handleSearchInput("");
      } else if (!$("#modal").hidden) {
        closeModal();
      } else if (!$("#detail").hidden && document.activeElement?.tagName !== "INPUT") {
        requestCloseDetail();
      }
    } else if (
      activeView === "audio" &&
      state.audioMode === "sfx" &&
      $("#modal").hidden &&
      !e.metaKey && !e.ctrlKey && !e.altKey &&
      /^[1-9]$/.test(e.key) &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)
    ) {
      const target = visibleSfxList[Number(e.key) - 1];
      if (target) {
        e.preventDefault();
        triggerSfx(target.id);
      }
    }
  });
  addEventListener("hashchange", () => {
    const toDetail = /^#\/p\//.test(location.hash);
    const fromDetail = !$("#detail").hidden;
    if (toDetail || fromDetail || !document.startViewTransition || reduced.matches) {
      route();
    } else {
      document.startViewTransition(route);
    }
  });
  addEventListener("scroll", () => $(".nav").classList.toggle("scrolled", scrollY > 8), { passive: true });
  route();
})();
