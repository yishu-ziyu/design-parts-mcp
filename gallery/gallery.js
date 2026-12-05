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
  const state = {
    q: "",
    problem: null,
    readyOnly: false,
    kind: null,
    sitesTab: "notes",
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
        let mark = `<span class="sb-mark is-rebuilt" title="机制重写">·</span>`;
        if (p.status === "已验收") mark = `<span class="sb-mark is-verified" title="已验收">✓</span>`;
        else if (p.provenance?.tier === "own") mark = `<span class="sb-mark is-own" title="自研原创">✦</span>`;
        a.innerHTML = `<span class="sb-item-name">${esc(p.name)}</span>${mark}`;
        a.addEventListener("click", closeMobileSidebar);
        list.append(a);
      }
      box.append(wrap);
    }
  }

  function closeMobileSidebar() {
    document.body.classList.remove("sb-mobile-open");
    if ($("#sbBackdrop")) $("#sbBackdrop").hidden = true;
  }

  // ---------- 零件墙：AffectUI 3 列实景画廊卡（内嵌活舞台 + 底栏元信息与一键复制） ----------
  const wall = $("#wall");
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting && !e.target.src) e.target.src = e.target.dataset.src;
    }
  }, { rootMargin: "700px 0px" });
  const tiles = new Map();
  for (const p of D.parts) {
    const t = document.createElement("article");
    t.className = "tile";
    if (p.supportsDark) t.dataset.dark = "true";
    const detailHref = `#/p/${encodeURIComponent(p.note)}/${encodeURIComponent(p.anchor)}`;
    const pills = [];
    if (p.component) pills.push(`<span class="sp-pill">独立组件</span>`);
    if (p.status === "已验收") pills.push(`<span class="sp-pill is-verified">已验收</span>`);
    else if (p.provenance?.tier === "own") pills.push(`<span class="sp-pill is-rose">✦ 自研</span>`);
    const scale = p.height >= 500 ? 0.60 : p.height >= 440 ? 0.68 : p.height >= 360 ? 0.78 : 1;
    const iframeStyle =
      scale < 1
        ? `width:${(100 / scale).toFixed(1)}%;height:${(100 / scale).toFixed(1)}%;transform:scale(${scale});transform-origin:0 0;`
        : "";
    const shortDesc = p.blurb || p.pitch || p.how || "";
    t.innerHTML = `
      <div class="tile-stage">
        <a class="tile-open-btn press" href="${detailHref}" aria-label="打开 ${esc(p.name)} 的参数和代码" title="调参数与看源码">${ARROW_SVG}</a>
        ${pills.length ? `<div class="stage-pills">${pills.join("")}</div>` : ""}
        <iframe title="${esc(p.name)}" data-src="${esc(p.stage)}"${iframeStyle ? ` style="${iframeStyle}"` : ""} loading="lazy"></iframe>
      </div>
      <div class="tile-foot">
        <a class="tile-info" href="${detailHref}">
          <span class="tile-title">${esc(p.name)}</span>
          <span class="tile-desc">${esc(shortDesc)}</span>
        </a>
        <button type="button" class="tile-copy-btn press" aria-label="复制 ${esc(p.name)} 的 AI 检索命令" title="复制 design-parts get ${esc(p.id)}">${COPY_SVG}</button>
      </div>`;
    const ifr = t.querySelector("iframe");
    ifr.addEventListener("load", () => {
      if (!ifr.src) return;
      ifr.classList.add("ready");
      syncTileTheme(ifr, p.supportsDark);
    });
    const copyBtn = t.querySelector(".tile-copy-btn");
    let copyResetTimer = 0;
    copyBtn.addEventListener("click", () => {
      copy(`design-parts get ${p.id}`, `已复制「${p.name}」的调用命令`);
      copyBtn.classList.add("copied");
      copyBtn.innerHTML = CHECK_SM_SVG;
      clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtn.innerHTML = COPY_SVG;
      }, 1400);
    });
    io.observe(ifr);
    tiles.set(p, t);
    wall.append(t);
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
      row.innerHTML = `
        <div class="article-main">
          <div class="article-meta">
            ${e.issue ? `<span class="article-issue">${esc(e.issue)}</span>` : ""}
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
          <h3>按产品问题归组的真组件</h3>
          <p>${D.parts.length} 个交互组件按「状态 / 反悔 / 高频 / 质感」四类组织，点开可实时调参与复制代码。</p>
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
    const chip = (label, n, on, fn) => {
      const b = document.createElement("button");
      b.className = "chip press";
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
      b.addEventListener("click", fn);
      box.append(b);
    };
    chip("全部", base.length, !state.problem, () => setState({ problem: null }));
    for (const g of PROBLEM_GROUPS) {
      const n = base.filter((p) => p.problemGroup === g.id).length;
      if (n || state.problem === g.id) {
        chip(g.label, n, state.problem === g.id, () => setState({ problem: state.problem === g.id ? null : g.id }));
      }
    }
    $("#readyFilterBtn")?.setAttribute("aria-pressed", String(state.readyOnly));
    const clearBtn = $("#clearFiltersBtn");
    if (clearBtn) clearBtn.hidden = !(state.q || state.problem || state.readyOnly);
    const hint = $("#groupHint");
    if (hint) {
      const activeGroup = PROBLEM_GROUPS.find((g) => g.id === state.problem);
      hint.hidden = !activeGroup;
      hint.textContent = activeGroup ? activeGroup.summary : "";
    }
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
      const card = document.createElement("article");
      card.className = "kit-card";
      const isLive = k.status === "已验证" || k.status === "已定稿";
      card.innerHTML = `
        <div class="kit-top">
          <h3>${esc(k.name)}</h3>
          <span class="kit-status${isLive ? " live" : ""}">${esc(k.status)}</span>
        </div>
        <p class="kit-desc">${esc(k.summary)}</p>
        <div class="kit-foot">
          <span class="kit-kind">${esc(k.kind)}</span>
          <button type="button" class="quiet-btn press">${COPY_SVG}<span>复制路径给 AI</span></button>
        </div>`;
      card.querySelector("button").addEventListener("click", () => copy(k.entryPath, `已复制「${k.name}」的路径`));
      grid.append(card);
    }
  }

  function renderWall() {
    renderEssayRibbon();
    renderProblemGroups();
    let shown = 0;
    for (const [p, t] of tiles) {
      const ok = matches(p) && (!state.problem || p.problemGroup === state.problem) && (!state.readyOnly || Boolean(p.component));
      t.hidden = !ok;
      shown += ok;
    }
    renderKits();
    const homeStat = $("#homeStat");
    if (homeStat) {
      const readyCount = D.readyCount ?? D.parts.filter((p) => Boolean(p.component)).length;
      homeStat.textContent = (state.q || state.problem || state.readyOnly)
        ? `显示 ${shown} / ${D.parts.length} 个组件`
        : `${D.parts.length} 个组件 · ${readyCount} 个独立封装`;
    }
    const empty = $("#empty");
    const kitHits = !state.problem && !state.readyOnly ? S.kits.filter(matches).length : 0;
    empty.hidden = shown > 0 || kitHits > 0;
    empty.textContent = `没有名字或说明里含「${state.q}」的组件。可以换个词，或到设计手记、风格、声音、资料页找找。另有 ${D.notOnWall} 条交互参考没放上页面，AI 检索时会用到。`;
    $("#foot").textContent = `这里的 ${D.parts.length} 个组件都能直接操作和复制。另有 ${D.notOnWall} 条交互参考没放上页面，AI 检索时会用到。`;
  }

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

  function buildUsageSnippet(p, vals) {
    const comp = p.component;
    if (!comp?.usage) return `// ${p.name} 尚未封装为独立组件\n// 运行下方命令交给 AI，按源码改写接入：\ndesign-parts get ${p.id}`;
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
    return comp.usage.replace("{{attrs}}", attrStr);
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
      lines.push("- 用法示例：");
      lines.push("```html");
      lines.push(buildUsageSnippet(p, vals));
      lines.push("```");
    } else {
      lines.push("");
      lines.push(`接入命令：design-parts get ${p.id}`);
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
      lines.push(`来源归属：${p.provenance.label} · ${p.provenance.author}${p.provenance.url ? `（${p.provenance.url}）` : ""}`);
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
    return `<div class="theory">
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
      const installText = comp
        ? `${comp.install}\n\n# 或通过本地命令行取得路径与参数说明：\ndesign-parts get ${p.id}`
        : `# 该条暂未拆成独立组件文件，可用命令行取出源码与参数交给 AI：\ndesign-parts get ${p.id}`;
      copyText = installText;
      copyLabel = "复制安装";
      contentHtml = `
        <div class="code-subbar">
          <span class="dep-pill${comp ? "" : " plain"}">${esc(comp ? comp.deps : "演示原件 · 尚未封装独立组件")}</span>
        </div>
        <pre>${highlightCode(installText, "html")}</pre>`;
    } else if (activeCodeSection === "usage") {
      const snippet = buildUsageSnippet(p, values);
      copyText = snippet;
      copyLabel = "复制用法";
      const synced = comp && hasNonDefaultParams(p, values);
      contentHtml = `
        <div class="code-subbar">
          <span class="dep-pill${comp ? "" : " plain"}">${esc(comp ? `<${comp.tag}>` : p.id)}</span>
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

  function renderControls() {
    const box = $("#dControls");
    box.replaceChildren();
    const CHEVRON = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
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
        const row = document.createElement("div");
        row.className = "ctl select";
        const id = `c-${c.name.replace(/[^a-z0-9]/gi, "")}`;
        row.innerHTML = `<label for="${id}">${esc(c.label)}</label><output>${esc(fmt(c, values[c.name]))}${CHEVRON}</output>
          <select id="${id}">${(c.options ?? []).map((o) => `<option value="${esc(o.value)}"${String(o.value) === String(values[c.name]) ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`;
        const sel = row.querySelector("select");
        sel.addEventListener("change", () => {
          values[c.name] = sel.value;
          row.querySelector("output").innerHTML = `${esc(fmt(c, sel.value))}${CHEVRON}`;
          if (c.name === "theme") applyStageTheme(sel.value);
          else send(c.name, sel.value);
          if (activeTab === "code" && activeCodeSection === "usage") renderCodeBody();
        });
        box.append(row);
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

  function renderAbout(p) {
    const kvList = (o) => (o ? `<ul>${Object.entries(o).map(([k, v]) => `<li><span>${esc(k)}：</span>${esc(v)}</li>`).join("")}</ul>` : "");
    const fact = (t, html) => (html ? `<div><h4>${esc(t)}</h4>${html}</div>` : "");
    const scenariosHtml = p.scenarios?.length
      ? `<ul class="bullets">${p.scenarios.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`
      : p.fit && `<p>${esc(p.fit)}</p>`;

    const tagBtn = p.component
      ? `<button type="button" class="tag-pill press" id="copyTag" title="复制组件标签">&lt;${esc(p.component.tag)}&gt;</button>`
      : "";

    $("#dAbout").innerHTML = `
      <div class="about-head"><h3>${esc(p.name)}</h3>${p.problemGroup ? `<span class="group-pill">${esc(p.problemGroup)}</span>` : ""}${tagBtn}${provPillHtml(p.provenance)}</div>
      <p class="lead">${esc(p.pitch || p.blurb || p.how)}</p>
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

  // ---------- 风格页：配色与字体令牌 + 真实整页版式样例 ----------
  function renderStyles() {
    const body = $("#stylesBody");
    body.replaceChildren();

    const tokens = S.tokens.filter(matches);
    const stylePages = S.works.filter((w) => w.kind === "整页样例").filter(matches);
    const stat = $("#stylesStat");
    if (stat) stat.textContent = `${tokens.length} 套配色 · ${stylePages.length} 页版式样例`;

    if (tokens.length) {
      const sec = document.createElement("section");
      sec.innerHTML = `<div class="styles-sec-head"><div class="sec-left"><h2>配色与字体令牌</h2><span class="sec-hint">点色块复制色值</span></div><span class="sec-count">${String(tokens.length).padStart(2, "0")}</span></div>`;
      const grid = document.createElement("div");
      grid.className = "token-grid";
      for (const tk of tokens) {
        const el = document.createElement("article");
        el.className = "token-card";
        el.innerHTML = `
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
            ${tk.specs.slice(0, 6).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}
          </dl>`;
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

  function buildSfxWaveSvg(curve) {
    const pts = Array.isArray(curve) && curve.length ? curve : [0.1, 0.8, 1, 0.6, 0.3, 0.15, 0.06, 0.02];
    const n = pts.length;
    const step = 160 / n;
    const bars = pts
      .map((v, i) => {
        const h = Math.max(2.5, Math.round(v * 24));
        const y = ((28 - h) / 2).toFixed(1);
        const x = (i * step + step * 0.25).toFixed(1);
        const w = Math.max(2, step * 0.48).toFixed(1);
        return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="currentColor"/>`;
      })
      .join("");
    return `<svg class="sfx-wave" viewBox="0 0 160 28" preserveAspectRatio="none" aria-hidden="true">${bars}</svg>`;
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
          ${buildSfxWaveSvg(s.curve)}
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

  // ---------- 资料页中的拆解笔记与手册 ----------
  function renderLearnNotes() {
    const dir = $("#notesDir");
    if (!dir) return;
    dir.replaceChildren();
    const matched = S.notes.filter(matches);

    const groups = [...new Set(matched.map((n) => n.group))];
    for (const g of groups) {
      const items = matched.filter((n) => n.group === g);
      const sec = document.createElement("section");
      sec.className = "site-sec";
      sec.innerHTML = `<div class="site-sec-head"><h2>${esc(g)}</h2><span>${String(items.length).padStart(2, "0")}</span></div>`;
      const list = document.createElement("div");
      list.className = "site-list";
      for (const n of items) {
        if (n.format === "pdf" && n.pdfUrl) {
          const a = document.createElement("a");
          a.className = "site-row";
          a.href = n.pdfUrl;
          a.target = "_blank";
          a.rel = "noopener";
          a.innerHTML = `
            <div class="sr-id">
              <div class="sr-name">${esc(n.title)}</div>
              <div class="sr-host">${provPillHtml(n.provenance)} <span>${esc(n.provenance?.author ?? `${n.id.replace(/^note:/, "")}.pdf`)}</span></div>
            </div>
            <div class="sr-desc">
              <div class="sr-look">${esc(n.summary)}</div>
              ${n.provenance?.license ? `<p class="sr-note">${esc(n.provenance.license)}</p>` : ""}
            </div>
            <div class="sr-meta">
              <span class="sr-lib">打开 PDF</span>
              <span class="sr-arrow" aria-hidden="true">${ARROW_SVG}</span>
            </div>`;
          list.append(a);
          continue;
        }
        const b = document.createElement("button");
        b.type = "button";
        b.className = "site-row";
        b.innerHTML = `
          <div class="sr-id">
            <div class="sr-name">${esc(n.title)}</div>
            <div class="sr-host">${provPillHtml(n.provenance)} <span>${esc(n.provenance?.author ?? `${n.id.replace(/^note:/, "")}.md`)}</span></div>
          </div>
          <div class="sr-desc">
            <div class="sr-look">${esc(n.summary)}</div>
            ${n.provenance?.license ? `<p class="${/非商用|NC/i.test(n.provenance.license) ? "sr-warn" : "sr-note"}">${esc(n.provenance.license)}</p>` : ""}
          </div>
          <div class="sr-meta">
            <span class="sr-lib">站内阅读</span>
            <span class="sr-arrow" aria-hidden="true">${ARROW_SVG}</span>
          </div>`;
        b.addEventListener("click", () =>
          openDocModal({
            title: n.title,
            sub: `${n.group} · ${n.provenance?.author ?? "本地精选笔记"}`,
            tabs: [{ label: "正文", content: n.content }],
            absPath: n.absPath,
            provenance: n.provenance,
          })
        );
        list.append(b);
      }
      sec.append(list);
      dir.append(sec);
    }
    const empty = $("#notesEmpty");
    if (empty) {
      empty.hidden = matched.length > 0;
      empty.textContent = S.notes.length ? `没有找到匹配「${state.q}」的笔记。` : "当前数据源未挂载本地笔记目录。";
    }
  }

  // ---------- 参考：瑞士编辑风双栏目录 ----------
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
  const kindTitle = (k) => KIND_LABELS[k]?.title ?? k;
  const siteGrid = $("#siteGrid");
  const curatedKinds = [...new Set(D.sites.map((s) => s.kind))].filter((k) => k !== "待确认");
  const hasInbox = D.sites.some((s) => s.kind === "待确认");

  function makeSiteRow(s) {
    const a = document.createElement("a");
    a.className = "site-row";
    a.href = s.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.innerHTML = `
      <div class="sr-id">
        <div class="sr-name">${esc(s.name)}</div>
        <div class="sr-host">${esc(host(s.url))}</div>
      </div>
      <div class="sr-desc">
        <div class="sr-look">${esc(s.lookFor)}</div>
        ${s.yourNote ? `<p class="sr-note">「${esc(s.yourNote)}」</p>` : ""}
      </div>
      <div class="sr-meta">
        ${s.inLibrary ? `<span class="sr-lib">已收录</span>` : ""}
        <span class="sr-arrow" aria-hidden="true">${ARROW_SVG}</span>
      </div>`;
    return a;
  }

  const isLocalRefWork = (w) =>
    w.kind === "原型与复刻" || w.kind === "动效成片" || w.kind === "交互机制" || w.kind === "活标本";

  function renderLocalRefs() {
    const tabsBox = $("#localTabs");
    const box = $("#localSections");
    if (!tabsBox || !box) return;
    tabsBox.replaceChildren();
    box.replaceChildren();

    const pool = S.works.filter(isLocalRefWork);
    const matched = pool.filter(matches);
    const mechanisms = matched.filter((w) => w.kind === "交互机制");
    const livingArchive = matched.filter((w) => w.kind === "活标本");
    const rest = matched.filter((w) => w.kind !== "交互机制" && w.kind !== "活标本");
    const replicas = rest.filter((w) => w.provenance?.tier === "replica");
    const thirdPartyRefs = rest.filter((w) => w.provenance?.tier === "third_party");
    const ownExperiments = rest.filter((w) => w.provenance?.tier !== "replica" && w.provenance?.tier !== "third_party");

    const tab = (label, n, on, fn) => {
      const b = document.createElement("button");
      b.className = "stab";
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
      b.addEventListener("click", fn);
      tabsBox.append(b);
    };
    tab("全部", matched.length, !state.localKind, () => setState({ localKind: null }));
    if (mechanisms.length || state.localKind === "mech") {
      tab("AI 交互机制", mechanisms.length, state.localKind === "mech", () => setState({ localKind: state.localKind === "mech" ? null : "mech" }));
    }
    if (livingArchive.length || state.localKind === "living") {
      tab("活标本归档", livingArchive.length, state.localKind === "living", () => setState({ localKind: state.localKind === "living" ? null : "living" }));
    }
    tab("第三方作品临摹", replicas.length, state.localKind === "replica", () => setState({ localKind: state.localKind === "replica" ? null : "replica" }));
    if (thirdPartyRefs.length || state.localKind === "third_party") {
      tab("外部视频参考", thirdPartyRefs.length, state.localKind === "third_party", () => setState({ localKind: state.localKind === "third_party" ? null : "third_party" }));
    }
    tab("自制原型与动效实验", ownExperiments.length, state.localKind === "own", () => setState({ localKind: state.localKind === "own" ? null : "own" }));

    const appendSection = ({ title, hint, banner, items }) => {
      if (!items.length) return;
      const sec = document.createElement("section");
      sec.innerHTML = `
        <div class="styles-sec-head">
          <div class="sec-left"><h2>${esc(title)}</h2><span class="sec-hint">${esc(hint)}</span></div>
          <span class="sec-count">${String(items.length).padStart(2, "0")}</span>
        </div>
        ${banner ? `<div class="prov-banner">${esc(banner)}</div>` : ""}`;
      const grid = document.createElement("div");
      grid.className = "works-grid";
      for (const w of items) grid.append(makeWorkCard(w));
      sec.append(grid);
      box.append(sec);
    };

    if (!state.localKind || state.localKind === "mech") {
      appendSection({
        title: "已验证交互机制（A 档）",
        hint: "16 个 AI 交互模式与 1 个大气渲染演示，全部自带可操作页面与验证契约",
        banner: "",
        items: mechanisms,
      });
    }
    if (!state.localKind || state.localKind === "living") {
      appendSection({
        title: "已验收与可参考活标本",
        hint: "来自 living/ 目录的独立整页标本（未拆单控件舞台页但已验收或标注可参考）",
        banner: "",
        items: livingArchive,
      });
    }
    if (!state.localKind || state.localKind === "replica") {
      appendSection({
        title: "第三方作品临摹",
        hint: "均已核实原作者与出处链接",
        banner: "他人网站与作品的本地临摹，仅用于学习交互机制。严禁复用原站品牌、文案与素材。",
        items: replicas,
      });
    }
    if (!state.localKind || state.localKind === "third_party") {
      appendSection({
        title: "外部视频与案例参考",
        hint: "外部产品发布片与交互演示原件",
        banner: "收集的外部产品宣传片与交互录像原件，仅作节奏与体验学习，版权归原作者所有。",
        items: thirdPartyRefs,
      });
    }
    if (!state.localKind || state.localKind === "own") {
      appendSection({
        title: "自制原型与动效实验",
        hint: "本机自制 HTML 原型、研究海报墙与动效样片",
        banner: "",
        items: ownExperiments,
      });
    }

    const empty = $("#localEmpty");
    const countsByKind = {
      mech: mechanisms.length,
      living: livingArchive.length,
      replica: replicas.length,
      third_party: thirdPartyRefs.length,
      own: ownExperiments.length,
    };
    const totalShown = !state.localKind ? matched.length : (countsByKind[state.localKind] ?? 0);
    if (empty) {
      empty.hidden = totalShown > 0;
      empty.textContent = pool.length ? `没有找到匹配「${state.q}」的本机参考。` : "当前数据源未挂载本机复刻或动效成片目录。";
    }
  }

  function renderSites() {
    const localPool = S.works.filter(isLocalRefWork);
    const hasNotes = S.notes.length > 0;
    const hasLocal = localPool.length > 0;
    const activeMaterialsTab =
      state.sitesTab === "notes" && hasNotes
        ? "notes"
        : state.sitesTab === "local" && hasLocal
          ? "local"
          : "web";

    $("#stNotes").hidden = !hasNotes;
    $("#stLocal").hidden = !hasLocal;
    $("#stNotes")?.setAttribute("aria-selected", String(activeMaterialsTab === "notes"));
    $("#stWeb")?.setAttribute("aria-selected", String(activeMaterialsTab === "web"));
    $("#stLocal")?.setAttribute("aria-selected", String(activeMaterialsTab === "local"));
    $("#sitesNotesWrap").hidden = activeMaterialsTab !== "notes";
    $("#sitesWebWrap").hidden = activeMaterialsTab !== "web";
    $("#sitesLocalWrap").hidden = activeMaterialsTab !== "local";

    const curatedAll = D.sites.filter((s) => s.kind !== "待确认");
    const stat = $("#sitesStat");
    if (stat) stat.textContent = `${S.notes.length} 篇笔记与手册 · ${curatedAll.length} 个外部站 · ${localPool.length} 项本机参考`;

    if (activeMaterialsTab === "notes") {
      renderLearnNotes();
      return;
    }
    if (activeMaterialsTab === "local") {
      renderLocalRefs();
      return;
    }

    const box = $("#kinds");
    box.replaceChildren();
    const matched = D.sites.filter(matches);
    const curated = matched.filter((s) => s.kind !== "待确认");
    const noted = curated.filter((s) => s.yourNote);
    const inbox = matched.filter((s) => s.kind === "待确认");

    const tab = (label, n, on, fn, extra = "") => {
      const b = document.createElement("button");
      b.className = `stab${extra ? ` ${extra}` : ""}`;
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
      b.addEventListener("click", fn);
      box.append(b);
    };

    tab("已整理", curated.length, !state.kind, () => setState({ kind: null }));
    if (noted.length || state.kind === "__noted__") {
      tab("精选", noted.length, state.kind === "__noted__", () => setState({ kind: state.kind === "__noted__" ? null : "__noted__" }));
    }
    for (const k of curatedKinds) {
      const n = curated.filter((s) => s.kind === k).length;
      if (n || state.kind === k) tab(kindTab(k), n, state.kind === k, () => setState({ kind: state.kind === k ? null : k }));
    }
    if (hasInbox && (inbox.length || state.kind === "待确认")) {
      tab("待整理", inbox.length, state.kind === "待确认", () => setState({ kind: state.kind === "待确认" ? null : "待确认" }), "inbox");
    }

    siteGrid.replaceChildren();
    const groups = [];
    if (state.kind === "__noted__") {
      if (noted.length) groups.push({ title: "带点评的精选站", items: noted });
    } else if (state.kind === "待确认") {
      if (inbox.length) groups.push({ title: "待整理", items: inbox });
    } else if (state.kind) {
      const items = curated.filter((s) => s.kind === state.kind);
      if (items.length) groups.push({ title: kindTitle(state.kind), items });
    } else {
      for (const k of curatedKinds) {
        const items = curated.filter((s) => s.kind === k);
        if (items.length) groups.push({ title: kindTitle(k), items });
      }
    }

    for (const g of groups) {
      const sec = document.createElement("section");
      sec.className = "site-sec";
      const sorted = [...g.items].sort((a, b) => Number(Boolean(b.yourNote)) - Number(Boolean(a.yourNote)));
      sec.innerHTML = `<div class="site-sec-head"><h2>${esc(g.title)}</h2><span>${String(sorted.length).padStart(2, "0")}</span></div>`;
      const list = document.createElement("div");
      list.className = "site-list";
      for (const s of sorted) list.append(makeSiteRow(s));
      sec.append(list);
      siteGrid.append(sec);
    }

    const empty = $("#siteEmpty");
    if (empty) {
      empty.hidden = groups.length > 0;
      empty.textContent = `没有找到匹配「${state.q}」的参考网站。`;
    }
  }

  // ---------- 路由 ----------
  const ALL_VIEWS = ["home", "articles", "detail", "styles", "audio", "learn", "sites"];
  let activeView = "home";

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
    closeMobileSidebar();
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
    activeView = view;
    if (view !== "audio") stopAudio();

    for (const v of ALL_VIEWS) $(`#${v}`).hidden = v !== view;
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
      if (current !== p || $("#dBody").childElementCount === 0) openDetail(p);
      updateNavMeta(view);
      renderSidebarTree();
      renderDetailPager(p);
      $("#sidebarTree .sb-item.active")?.scrollIntoView({ block: "nearest" });
      scrollTo(0, 0);
    } else {
      current = null;
      frame = null;
      delete $("#dStage").dataset.stageTheme;
      $("#dBody").replaceChildren();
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
      renderActiveView();
      scrollTo(0, 0);
    }

    $("#q").placeholder =
      {
        home: "搜索组件、手势或问题...",
        articles: "搜索手记或关联组件...",
        styles: "搜索风格、配色或版式...",
        audio: "搜索音效或音色...",
        learn: "搜索资料笔记...",
        sites: "搜索笔记、参考站或复刻...",
      }[view] ?? "搜索...";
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
  try {
    if (localStorage.getItem("dp-sb-collapsed") === "1" && window.innerWidth > 960) {
      document.body.classList.add("sb-collapsed");
    }
  } catch {}
  $("#themeLight")?.addEventListener("click", () => setSiteTheme("light"));
  $("#themeDark")?.addEventListener("click", () => setSiteTheme("dark"));
  $("#copyTopReadyCmd")?.addEventListener("click", () =>
    copy("design-parts search --ready", "已复制给 AI 的严选组件检索命令")
  );
  $("#readyFilterBtn")?.addEventListener("click", () => setState({ readyOnly: !state.readyOnly }));
  $("#clearFiltersBtn")?.addEventListener("click", () => {
    if ($("#q")) $("#q").value = "";
    setState({ q: "", problem: null, readyOnly: false });
  });
  const toggleSidebar = () => {
    if (window.innerWidth <= 960) {
      const open = document.body.classList.toggle("sb-mobile-open");
      if ($("#sbBackdrop")) $("#sbBackdrop").hidden = !open;
    } else {
      const collapsed = document.body.classList.toggle("sb-collapsed");
      try { localStorage.setItem("dp-sb-collapsed", collapsed ? "1" : "0"); } catch {}
    }
  };
  $("#sidebarToggle")?.addEventListener("click", toggleSidebar);
  $("#canvasSidebarOpen")?.addEventListener("click", toggleSidebar);
  $("#sbBackdrop")?.addEventListener("click", closeMobileSidebar);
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
  $("#copyGet").addEventListener("click", () => copy(`design-parts get ${current.id}`, "已复制命令，粘给 AI 即可获取该组件"));
  $("#stNotes")?.addEventListener("click", () => { state.sitesTab = "notes"; renderSites(); });
  $("#stWeb")?.addEventListener("click", () => { state.sitesTab = "web"; renderSites(); });
  $("#stLocal")?.addEventListener("click", () => { state.sitesTab = "local"; renderSites(); });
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
  $("#q").addEventListener("input", (e) => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      const val = e.target.value.trim();
      if (!$("#detail").hidden) location.hash = "#/";
      if (activeView === "learn" && val) {
        state.sitesTab = "notes";
        state.q = val;
        location.hash = "#/materials";
        return;
      }
      setState({ q: val });
    }, 120);
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && document.activeElement !== $("#q"))) {
      e.preventDefault();
      if (document.body.classList.contains("sb-collapsed")) {
        document.body.classList.remove("sb-collapsed");
        try { localStorage.setItem("dp-sb-collapsed", "0"); } catch {}
      }
      $("#q").focus();
    } else if (e.key === "\\" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      toggleSidebar();
    } else if (e.key === "Escape") {
      if (document.activeElement === $("#q") && $("#q").value) {
        $("#q").value = "";
        setState({ q: "" });
      } else if (!$("#modal").hidden) {
        closeModal();
      } else if (document.body.classList.contains("sb-mobile-open")) {
        closeMobileSidebar();
      } else if (!$("#detail").hidden && document.activeElement?.tagName !== "INPUT") {
        location.hash = "#/";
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
  addEventListener("hashchange", () => (document.startViewTransition && !reduced.matches ? document.startViewTransition(route) : route()));
  addEventListener("scroll", () => $(".nav").classList.toggle("scrolled", scrollY > 8), { passive: true });
  route();
})();
