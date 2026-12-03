(() => {
  const D = window.PARTS;
  const $ = (s) => document.querySelector(s);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const host = (u) => u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
  const state = { q: "", verb: null, kind: null };

  if (location.protocol === "file:") {
    document.body.insertAdjacentHTML("afterbegin", `<p style="margin:0;padding:10px 16px;background:#fff4d6;font-size:13px;text-align:center">零件需要本机服务才能运行：在终端运行 <code>design-parts open</code>。</p>`);
  }

  // ---------- 搜索 ----------
  const hay = new Map();
  for (const p of D.parts) hay.set(p, [p.name, p.blurb, p.how, p.id, ...p.verbs, ...(p.aliases ?? [])].join(" ").toLowerCase());
  for (const s of D.sites) hay.set(s, [s.name, s.url, s.kind, ...(s.families ?? []), s.lookFor, s.yourNote].join(" ").toLowerCase());
  const matches = (x) => state.q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.get(x).includes(w));

  // ---------- 首屏轮换动词（bencho#copy 的做法：逐字错峰 18ms 模糊进场） ----------
  const WORDS = ["按一按", "拖一拖", "停一停", "滑一滑"];
  const rot = $("#rot");
  let wi = 0;
  function setWord(word, animate) {
    rot.innerHTML = [...word].map((c, i) => `<span class="ch${animate ? " in" : ""}" style="transition-delay:${i * 18}ms">${esc(c)}</span>`).join("");
    if (animate) requestAnimationFrame(() => requestAnimationFrame(() => rot.querySelectorAll(".ch").forEach((c) => c.classList.remove("in"))));
  }
  setWord(WORDS[0], false);
  setInterval(() => {
    if (reduced.matches || document.hidden || $("#home").hidden) return;
    rot.querySelectorAll(".ch").forEach((c) => c.classList.add("out"));
    setTimeout(() => setWord(WORDS[(wi = (wi + 1) % WORDS.length)], true), 230);
  }, 2600);

  // ---------- 零件墙：卡片里就是正在运行的零件，进入视口才加载 ----------
  const wall = $("#wall");
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting && !e.target.src) e.target.src = e.target.dataset.src;
    }
  }, { rootMargin: "900px 0px" });
  const tiles = new Map();
  for (const p of D.parts) {
    const t = document.createElement("article");
    t.className = "tile";
    t.innerHTML = `
      <span class="tag">${esc(p.name)}</span>
      <a class="round open press" href="#/p/${encodeURIComponent(p.note)}/${encodeURIComponent(p.anchor)}" aria-label="打开 ${esc(p.name)} 的参数和代码">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3h7v7M13 3 4 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </a>
      <iframe title="${esc(p.name)}" data-src="${esc(p.stage)}" style="height:${p.height}px" loading="lazy"></iframe>`;
    t.querySelector("iframe").addEventListener("load", (e) => e.target.src && e.target.classList.add("ready"));
    io.observe(t.querySelector("iframe"));
    tiles.set(p, t);
    wall.append(t);
  }

  function renderVerbs() {
    const box = $("#verbs");
    box.replaceChildren();
    const base = D.parts.filter(matches);
    const chip = (label, n, on, fn) => {
      const b = document.createElement("button");
      b.className = "chip press";
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
      b.addEventListener("click", fn);
      box.append(b);
    };
    chip("全部", base.length, !state.verb, () => setState({ verb: null }));
    for (const v of D.verbs) {
      const n = base.filter((p) => p.verbs.includes(v)).length;
      if (n || state.verb === v) chip(v, n, state.verb === v, () => setState({ verb: state.verb === v ? null : v }));
    }
  }
  function renderWall() {
    renderVerbs();
    let shown = 0;
    for (const [p, t] of tiles) {
      const ok = matches(p) && (!state.verb || p.verbs.includes(state.verb));
      t.hidden = !ok;
      shown += ok;
    }
    const empty = $("#empty");
    empty.hidden = shown > 0;
    empty.textContent = `没有拆好的零件对得上「${state.q}」。AI 检索还能查到库里另外 ${D.notOnWall} 个零件；也可以去「参考站」看看。`;
    $("#foot").textContent = `墙上 ${D.parts.length} 个零件都能直接操作。库里另有 ${D.notOnWall} 个零件还没拆成可运行版本，AI 检索照常能查到。`;
  }

  // ---------- 详情：舞台 + 参数面板 ----------
  let current = null;
  let frame = null;
  let values = {};
  const fmt = (c, v) => (c.type === "toggle" ? (v ? "开" : "关") : `${+(+v).toFixed(3)}${c.unit ?? ""}`);
  const send = (name, value) => frame?.contentWindow?.postMessage({ type: "dp:set", name, value }, "*");
  const sendAll = () => current?.controls.forEach((c) => send(c.name, c.type === "toggle" ? String(values[c.name]) : `${values[c.name]}${c.unit ?? ""}`));

  function showPreview() {
    $("#tPreview").setAttribute("aria-selected", "true");
    $("#tCode").setAttribute("aria-selected", "false");
    frame = document.createElement("iframe");
    frame.title = `${current.name} 运行中`;
    frame.src = current.stage;
    frame.addEventListener("load", sendAll);
    $("#dBody").replaceChildren(frame);
    $("#replay").hidden = false;
  }
  function showCode(i = 0) {
    $("#tPreview").setAttribute("aria-selected", "false");
    $("#tCode").setAttribute("aria-selected", "true");
    $("#replay").hidden = true;
    frame = null;
    const files = current.code;
    const box = document.createElement("div");
    box.className = "code";
    if (!files.length) {
      box.innerHTML = `<pre>${esc(current.how)}</pre>`;
    } else {
      box.innerHTML = `<div class="code-tabs" role="tablist">${files.map((f, j) => `<button role="tab" class="press" aria-selected="${j === i}" data-i="${j}">${esc(f.name)}</button>`).join("")}<button class="copy-code press" type="button">复制</button></div><pre>${esc(files[i].content)}</pre>`;
      box.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("click", () => showCode(+b.dataset.i)));
      box.querySelector(".copy-code").addEventListener("click", () => copy(files[i].content, `已复制 ${files[i].name}`));
    }
    $("#dBody").replaceChildren(box);
  }

  function renderControls() {
    const box = $("#dControls");
    box.replaceChildren();
    for (const c of current.controls) {
      if (c.type === "toggle") {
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
        });
        paint();
        box.append(row);
      }
    }
    $("#resetCtl").hidden = !current.controls.length;
  }

  function renderAbout(p) {
    const list = (o) => (o ? `<ul>${Object.entries(o).map(([k, v]) => `<li><span>${esc(k)}：</span>${esc(v)}</li>`).join("")}</ul>` : "");
    const fact = (t, html) => (html ? `<div><h4>${esc(t)}</h4>${html}</div>` : "");
    $("#dAbout").innerHTML = `
      <h3>${esc(p.name)}</h3>
      <p class="lead">${esc(p.how || p.blurb)}</p>
      <div class="facts">
        ${fact("适合", p.fit && `<p>${esc(p.fit)}</p>`)}
        ${fact("避免", p.avoid && `<p>${esc(p.avoid)}</p>`)}
        ${fact("无障碍", list(p.a11y))}
        ${fact("原始参数", list(p.params))}
        ${fact("状态", p.states && `<p>${p.states.map(esc).join(" → ")}</p>`)}
        ${fact("搬的时候要换掉", p.replace && `<p>${esc(p.replace)}</p>`)}
      </div>
      ${p.aliases?.length ? `<div class="aka">${p.aliases.map((a) => `<span>${esc(a)}</span>`).join("")}</div>` : ""}
      ${p.credit ? `<p class="credit">出处：${esc(p.credit)}</p>` : ""}`;
  }

  function openDetail(p) {
    current = p;
    values = Object.fromEntries(p.controls.map((c) => [c.name, c.value]));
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
    document.title = `${p.name} · 零件库`;
  }

  // ---------- 参考站 ----------
  const siteGrid = $("#siteGrid");
  const siteEls = new Map();
  for (const s of D.sites) {
    const a = document.createElement("a");
    a.className = "site press";
    a.href = s.url;
    a.target = "_blank";
    a.rel = "noopener";
    const tags = [s.kind, ...(s.families ?? []).map((f) => f.split(" / ")[0]), s.inLibrary && `库里：${s.inLibrary}`].filter(Boolean);
    a.innerHTML = `<div class="s-head"><span class="s-mark" aria-hidden="true">${esc(s.name.trim()[0]?.toUpperCase() ?? "?")}</span><span><div class="s-name">${esc(s.name)}</div><div class="s-host">${esc(host(s.url))}</div></span></div>
      <div class="s-look">${esc(s.lookFor)}</div>
      ${s.yourNote ? `<p class="s-quote">「${esc(s.yourNote)}」</p>` : ""}
      <div class="s-tags">${tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div>`;
    siteEls.set(s, a);
    siteGrid.append(a);
  }
  function renderSites() {
    const box = $("#kinds");
    box.replaceChildren();
    const base = D.sites.filter(matches);
    const chip = (label, n, on, fn) => {
      const b = document.createElement("button");
      b.className = "chip press";
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = `${esc(label)}<span class="n">${n}</span>`;
      b.addEventListener("click", fn);
      box.append(b);
    };
    chip("全部", base.length, !state.kind, () => setState({ kind: null }));
    for (const k of [...new Set(D.sites.map((s) => s.kind))]) {
      const n = base.filter((s) => s.kind === k).length;
      if (n || state.kind === k) chip(k, n, state.kind === k, () => setState({ kind: state.kind === k ? null : k }));
    }
    for (const [s, el] of siteEls) el.hidden = !(matches(s) && (!state.kind || s.kind === state.kind));
  }

  // ---------- 路由 ----------
  function route() {
    const h = decodeURIComponent(location.hash.replace(/^#/, ""));
    const m = h.match(/^\/p\/([^/]+)\/(.+)$/);
    const view = m ? "detail" : h === "/sites" ? "sites" : h === "/learn" ? "learn" : "home";
    for (const v of ["home", "detail", "sites", "learn"]) $(`#${v}`).hidden = v !== view;
    const navKey = view === "detail" ? "home" : view;
    document.querySelectorAll(".links a").forEach((a) => (a.dataset.route === navKey ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    $(".search").style.visibility = view === "learn" ? "hidden" : "";
    if (view === "detail") {
      const p = D.parts.find((x) => x.note === m[1] && x.anchor === m[2]);
      if (!p) return (location.hash = "#/");
      if (current !== p || $("#dBody").childElementCount === 0) openDetail(p);
      scrollTo(0, 0);
    } else {
      current = null;
      frame = null;
      $("#dBody").replaceChildren(); // 离开详情就停掉舞台
      document.title = { sites: "参考站 · 零件库", learn: "动之前，先判断 · 零件库" }[view] ?? "零件库";
      if (view === "learn") { window.learnInit?.(); scrollTo(0, 0); }
      else view === "sites" ? renderSites() : renderWall();
    }
    $("#q").placeholder = view === "sites" ? "搜索参考站" : "搜索零件";
  }
  function setState(patch) {
    Object.assign(state, patch);
    $("#sites").hidden ? renderWall() : renderSites();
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

  // ---------- 事件 ----------
  $("#tPreview").addEventListener("click", showPreview);
  $("#tCode").addEventListener("click", () => showCode(0));
  $("#replay").addEventListener("click", () => frame?.contentWindow?.postMessage({ type: "dp:replay" }, "*"));
  $("#resetCtl").addEventListener("click", () => {
    values = Object.fromEntries(current.controls.map((c) => [c.name, c.value]));
    renderControls();
    sendAll();
  });
  $("#copyGet").addEventListener("click", () => copy(`design-parts get ${current.id}`, "已复制，粘给 AI 就能取到这个零件"));
  let qTimer = 0;
  $("#q").addEventListener("input", (e) => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      if (!$("#detail").hidden) location.hash = "#/";
      setState({ q: e.target.value.trim() });
    }, 120);
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && document.activeElement !== $("#q"))) {
      e.preventDefault();
      $("#q").focus();
    } else if (e.key === "Escape" && !$("#detail").hidden && document.activeElement?.tagName !== "INPUT") {
      location.hash = "#/";
    }
  });
  // 页面切换：支持 View Transitions 的浏览器交叉淡入，减弱动效时直接切
  addEventListener("hashchange", () => (document.startViewTransition && !reduced.matches ? document.startViewTransition(route) : route()));
  addEventListener("scroll", () => $(".nav").classList.toggle("scrolled", scrollY > 8), { passive: true });
  $("#navMeta").textContent = `${D.parts.length} 个零件在运行`;
  route();
})();
