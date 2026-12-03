// 讲解页的交互演示引擎（对标 agentiquette 工艺标准：分步卡、实时数学曲线、并排对照、术语脚注与场景速查表）。
// 第一次进入讲解页时才初始化（window.learnInit）。
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };

  async function copyText(text, btn, doneLabel = "已复制 ✓") {
    const orig = btn?.innerHTML;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    const toast = $("#toast");
    if (toast) {
      toast.textContent = doneLabel;
      toast.classList.add("show");
      clearTimeout(toast._learnT);
      toast._learnT = setTimeout(() => toast.classList.remove("show"), 1800);
    }
    if (btn && orig) {
      const span = btn.querySelector("span");
      if (span) {
        const old = span.textContent;
        span.textContent = doneLabel;
        setTimeout(() => { span.textContent = old; }, 1400);
      }
    }
  }

  // 整行滑条（同详情页参数面板的样式）
  function range({ label, min, max, step, value, unit = "", fmt }, onInput) {
    const row = h(`<div class="ctl"><span class="fill"></span><label>${label}</label><output></output><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label}"></div>`);
    const input = $("input", row);
    const paint = () => {
      $(".fill", row).style.width = `${((input.value - min) / (max - min)) * 100}%`;
      $("output", row).textContent = fmt ? fmt(+input.value) : `${+input.value}${unit}`;
    };
    input.addEventListener("input", () => { paint(); onInput(+input.value); });
    paint();
    return row;
  }
  function segs(options, value, onPick) {
    const box = h(`<div class="segs" role="group"></div>`);
    for (const [v, label] of options) {
      const b = h(`<button type="button" class="press" aria-pressed="${v === value}">${label}</button>`);
      b.addEventListener("click", () => { box.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); onPick(v); });
      box.append(b);
    }
    return box;
  }
  function toggle(label, onChange) {
    const b = h(`<button type="button" class="ctl toggle press" aria-pressed="false"><label>${label}</label><output>关</output></button>`);
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      $("output", b).textContent = on ? "开" : "关";
      onChange(on);
    });
    return b;
  }

  // ---------- 顶部：一键复制整套交互动效原则给 AI ----------
  const PRINCIPLES_MD = `# Studio 交互动效判断原则

1. 先判断再动：动手前先问三件事（操作多频繁、动效传达什么因果、用户连点能否随时打断）。
2. 高频操作少动：键盘触发、每天几十次的操作（列表高亮、切 Tab）用 0ms 或 ≤120ms。
3. 常规进场与反馈落在 150–300ms：菜单/浮层常用 180–220ms，超过 350ms 会显得拖沓。
4. 曲线选择：进场与按压优先强 ease-out（cubic-bezier(0.23, 1, 0.32, 1)）；屏幕内位移用 ease-in-out；界面交互避免 ease-in。
5. 跟手与可打断用弹簧：面板/抽屉/拖拽用物理弹簧（基准：时长 0.28s、弹性 0.05 ≈ 刚度 490、阻尼 42），中途可接住当前速度折返不跳帧。
6. 减弱动效：遵循 prefers-reduced-motion: reduce，去掉位移与缩放，退化为 120–150ms 淡入淡出或直接到位，信息与焦点不丢。
7. 空间起点对齐触发器：弹出菜单/浮层必须设 transform-origin 对齐触发按钮边角（左 0% 0%、右 100% 0%），禁止偷懒从 50% 50% 冒出。
8. AI 流式与声音克制：流式输出冻结已闭合段落，只增量更新尾段避免重排与丢失选区；界面音效压在 50ms 以内，只响应主动操作或长任务完成，并保留静音键。`;

  function initCopyHeader() {
    const btn = $("#copyLearnMd");
    if (!btn) return;
    btn.addEventListener("click", () => copyText(PRINCIPLES_MD, btn, "已复制提示词 ✓"));
  }

  // ---------- 行内术语脚注气泡 [1]-[4]（只补充新定义，不复述正文） ----------
  const FOOTNOTES = {
    1: { title: "ease-out（缓出曲线）", body: "前 30% 时间走完大半位移，末段平稳停住。" },
    2: { title: "刚度与阻尼", body: "质量取 1 时：刚度 = (2π ÷ 时长)²，阻尼 = 4π × (1 − 弹性) ÷ 时长。" },
    3: { title: "transform-origin（缩放原点）", body: "缩放动画的不动锚点。左对齐按钮设 0% 0%，右对齐设 100% 0%。" },
    4: { title: "已闭合段落冻结", body: "写完的段落不再重新渲染 DOM，仅把新增文本追加到末尾段落。" },
  };

  function initFootnotes() {
    const pop = h(`<div class="fn-pop" role="tooltip" hidden></div>`);
    document.body.append(pop);
    let activeBtn = null;

    const close = () => {
      if (activeBtn) activeBtn.setAttribute("aria-expanded", "false");
      activeBtn = null;
      pop.hidden = true;
    };

    const open = (btn) => {
      const data = FOOTNOTES[btn.dataset.fn];
      if (!data) return;
      if (activeBtn && activeBtn !== btn) activeBtn.setAttribute("aria-expanded", "false");
      activeBtn = btn;
      btn.setAttribute("aria-expanded", "true");
      pop.innerHTML = `<b>${data.title}</b><span>${data.body}</span>`;
      pop.hidden = false;
      const r = btn.getBoundingClientRect();
      const pw = pop.offsetWidth || 280;
      const ph = pop.offsetHeight || 96;
      const left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.left + r.width / 2 - pw / 2));
      const top = r.top > ph + 84 ? r.top - ph - 10 : r.bottom + 10;
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
    };

    document.querySelectorAll("#learn .fn-btn").forEach((btn) => {
      btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (activeBtn === btn) close();
        else open(btn);
      });
    });
    document.addEventListener("click", (e) => {
      if (!pop.hidden && !pop.contains(e.target) && e.target !== activeBtn) close();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    window.addEventListener("scroll", close, { passive: true });
  }

  // ---------- 0. 左讲右演 1/3 分步引导卡：动之前的三层判断 ----------
  function whyStepper(fig) {
    const STEPS = [
      {
        title: "1. 频率",
        desc: "列表移动、切标签这类每天触发几十次的操作，过渡别超过 120ms。低频切换才给完整动画。",
      },
      {
        title: "2. 空间因果",
        desc: "菜单从哪枚按钮展开、删除的条目收去哪里，动效要交代这种来去关系。纯装饰晃动一律删掉。",
      },
      {
        title: "3. 可打断",
        desc: "用户随时会在动画播到一半时反悔或连点。能接住当前速度平滑折返，才不会跳帧。",
      },
    ];
    let step = 0;

    const left = h(`<div class="step-left" tabindex="0" aria-label="动效三步判断，可用左右方向键切换">
      <div class="step-eyebrow">三步判断</div>
      <h3 class="step-title"></h3>
      <p class="step-desc"></p>
      <div class="step-nav">
        <span class="step-count"></span>
        <div class="step-btns">
          <button type="button" class="step-btn press" data-dir="-1" aria-label="上一步">
            <svg viewBox="0 0 16 16" fill="none"><path d="M10 3.5 5.5 8 10 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button type="button" class="step-btn press" data-dir="1" aria-label="下一步">
            <svg viewBox="0 0 16 16" fill="none"><path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </div>
    </div>`);

    const stage = h(`<div class="step-stage">
      <svg viewBox="0 0 420 280" fill="none">
        <!-- 第 3 层：外圈可打断弹簧边界 -->
        <g class="step-layer hidden" data-layer="2">
          <rect x="44" y="22" width="332" height="236" rx="30" fill="color-mix(in srgb, var(--green-soft) 45%, transparent)" stroke="var(--green)" stroke-width="1.8" stroke-dasharray="6 4"/>
          <text x="210" y="47" text-anchor="middle" fill="var(--green)" font-size="12" font-family="var(--mono)" font-weight="600">③ 可随时打断 · 弹簧连续接住速度</text>
          <path d="M 88 232 Q 146 214 210 228 T 332 224" stroke="var(--green)" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>
          <circle cx="332" cy="224" r="4" fill="var(--green)"/>
        </g>
        <!-- 第 2 层：中圈空间因果框 -->
        <g class="step-layer hidden" data-layer="1">
          <rect x="92" y="66" width="236" height="146" rx="22" fill="var(--surface)" stroke="var(--ink)" stroke-opacity=".28" stroke-width="1.6"/>
          <text x="210" y="88" text-anchor="middle" fill="var(--soft)" font-size="11.5" font-family="var(--mono)">② 空间因果 · 从触发点长出来</text>
          <path d="M 122 140 L 148 140" stroke="var(--green)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 3"/>
          <path d="M 272 140 L 298 140" stroke="var(--green)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 3"/>
          <circle cx="118" cy="140" r="4" fill="var(--green)"/>
          <circle cx="302" cy="140" r="4" fill="var(--green)"/>
        </g>
        <!-- 第 1 层：核心频率判断 -->
        <g class="step-layer" data-layer="0">
          <rect x="148" y="108" width="124" height="64" rx="16" fill="var(--surface)" stroke="var(--green)" stroke-width="2"/>
          <text x="210" y="136" text-anchor="middle" fill="var(--ink)" font-size="14" font-weight="600">① 先看频率</text>
          <text x="210" y="156" text-anchor="middle" fill="var(--muted)" font-size="11" font-family="var(--mono)">高频 ≤120ms</text>
        </g>
      </svg>
    </div>`);

    const titleEl = $(".step-title", left);
    const descEl = $(".step-desc", left);
    const countEl = $(".step-count", left);
    const prevBtn = $('[data-dir="-1"]', left);
    const nextBtn = $('[data-dir="1"]', left);
    const layers = [...stage.querySelectorAll("[data-layer]")];

    const ICON_NEXT = `<svg viewBox="0 0 16 16" fill="none"><path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const ICON_REPLAY = `<svg viewBox="0 0 16 16" fill="none"><path d="M12.5 8a4.5 4.5 0 1 1-1.3-3.2M12.5 3v2.5H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    const paint = () => {
      const s = STEPS[step];
      titleEl.textContent = s.title;
      descEl.textContent = s.desc;
      countEl.textContent = `${step + 1} / ${STEPS.length}`;
      prevBtn.disabled = step === 0;
      nextBtn.innerHTML = step === STEPS.length - 1 ? ICON_REPLAY : ICON_NEXT;
      nextBtn.setAttribute("aria-label", step === STEPS.length - 1 ? "从第一步重看" : "下一步");
      layers.forEach((el) => el.classList.toggle("hidden", Number(el.dataset.layer) > step));
    };

    prevBtn.addEventListener("click", () => { if (step > 0) { step -= 1; paint(); } });
    nextBtn.addEventListener("click", () => { step = (step + 1) % STEPS.length; paint(); });
    left.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); step = Math.min(STEPS.length - 1, step + 1); paint(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); step = Math.max(0, step - 1); paint(); }
    });

    fig.append(left, stage);
    paint();
  }

  // ---------- 1. 频率：命令列表，方向键移动 ----------
  function freq(fig) {
    const items = [["新建文件", "⌘N"], ["打开最近", "⌘O"], ["复制路径", "⌥⌘C"], ["切换侧栏", "⌘B"], ["查找", "⌘F"], ["跳到行", "⌃G"]];
    const stage = h(`<div class="stagebox"><div class="cmds card-w" tabindex="0" aria-label="命令列表，用上下方向键移动"><div class="hl"></div>${items.map(([t, k]) => `<div class="it"><span>${t}</span><kbd>${k}</kbd></div>`).join("")}</div></div>`);
    const list = $(".cmds", stage), hl = $(".hl", stage);
    let i = 0, dur = 0;
    const draw = () => { hl.style.transitionDuration = `${reduced.matches ? 0 : dur}ms`; hl.style.transform = `translateY(${i * 36}px)`; hl.style.top = "6px"; };
    const move = (d) => { i = (i + d + items.length) % items.length; draw(); };
    list.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(e.key === "ArrowDown" ? 1 : -1); } });
    list.querySelectorAll(".it").forEach((el, j) => el.addEventListener("pointerenter", () => { i = j; draw(); }));
    const bar = h(`<div class="bar"></div>`);
    bar.append(segs([[0, "0ms"], [120, "120ms"], [300, "300ms"]], 0, (v) => { dur = v; draw(); }));
    const auto = h(`<button type="button" class="pill press">连按 ↓</button>`);
    auto.addEventListener("click", () => { list.focus(); let n = 0; const t = setInterval(() => { move(1); if (++n >= 10) clearInterval(t); }, 85); });
    bar.append(h(`<span class="sp"></span>`), auto);
    fig.append(stage, bar);
    draw();
  }

  // ---------- 2. 时长：菜单 ----------
  function dur(fig) {
    const stage = h(`<div class="stagebox"><div class="menu-demo"><button type="button" class="pill ghost press">打开菜单</button><div class="menu card-w closed" role="menu"><div>重命名</div><div>复制链接</div><div>移到文件夹…</div><div>删除</div></div></div></div>`);
    const menu = $(".menu", stage), btn = $("button", stage);
    let ms = 200;
    const read = h(`<span class="read"></span>`);
    const judge = () => (read.innerHTML = `<b>${ms}ms</b> · ${ms <= 120 ? "接近瞬切" : ms <= 240 ? "利落跟手" : ms <= 340 ? "偏缓" : "拖沓"}`);
    const apply = () => { menu.style.transition = reduced.matches ? "none" : `opacity ${ms}ms var(--ease-out), transform ${ms}ms var(--ease-out)`; };
    const setOpen = (open) => {
      apply();
      menu.classList.toggle("closed", !open);
      btn.textContent = open ? "收起菜单" : "打开菜单";
    };
    btn.addEventListener("click", () => setOpen(menu.classList.contains("closed")));
    const bar = h(`<div class="bar"></div>`);
    bar.append(range({ label: "时长", min: 80, max: 800, step: 10, value: ms, unit: "ms" }, (v) => { ms = v; judge(); }), read);
    fig.append(stage, bar);
    judge();
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { setTimeout(() => setOpen(true), 240); io.disconnect(); } }, { threshold: .55 }).observe(stage);
  }

  // ---------- 3. 曲线：三列实时 SVG 贝塞尔曲线 + 同步赛跑 ----------
  function cubicBezierY(t, x1, y1, x2, y2) {
    // 给定归一化时间 t ∈ [0,1]，二分求解贝塞尔参数 u，再算 y(u)
    const bx = (u) => 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
    const by = (u) => 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
    let lo = 0, hi = 1, u = t;
    for (let k = 0; k < 14; k++) {
      u = (lo + hi) * 0.5;
      if (bx(u) < t) lo = u; else hi = u;
    }
    return by(u);
  }

  function ease(fig) {
    const curves = [
      { name: "ease-in", tag: "界面少用", pts: [0.42, 0, 1, 1], win: false },
      { name: "ease-in-out", tag: "屏内位移", pts: [0.65, 0, 0.35, 1], win: false },
      { name: "ease-out", tag: "进场与按压", pts: [0.23, 1, 0.32, 1], win: true },
    ];

    const W = 180, H = 82, PAD = 10;
    const makePath = ([x1, y1, x2, y2]) => {
      const sx = (v) => (PAD + v * (W - PAD * 2)).toFixed(1);
      const sy = (v) => (H - PAD - v * (H - PAD * 2)).toFixed(1);
      return `M ${sx(0)} ${sy(0)} C ${sx(x1)} ${sy(y1)}, ${sx(x2)} ${sy(y2)}, ${sx(1)} ${sy(1)}`;
    };

    const stage = h(`<div class="stagebox"><div class="ease-grid">${curves.map((c, idx) => `
      <div class="ease-card${c.win ? " win" : ""}" data-ci="${idx}">
        <div class="ease-head"><span class="ease-name">${c.name}</span><span class="ease-tag">${c.tag}</span></div>
        <svg class="ease-plot" viewBox="0 0 ${W} ${H}">
          <line x1="${PAD}" y1="${H - PAD}" x2="${W - PAD}" y2="${PAD}" stroke="currentColor" stroke-opacity=".09" stroke-dasharray="3 3"/>
          <path d="${makePath(c.pts)}" fill="none" stroke="${c.win ? "var(--green)" : "var(--ink)"}" stroke-opacity="${c.win ? "1" : ".55"}" stroke-width="2.2" stroke-linecap="round"/>
          <circle class="curve-pt" cx="${PAD}" cy="${H - PAD}" r="4.5" fill="${c.win ? "var(--green)" : "var(--ink)"}"/>
        </svg>
        <div class="ease-track"><i class="ease-dot"></i></div>
      </div>`).join("")}</div></div>`);

    const cards = [...stage.querySelectorAll(".ease-card")];
    const curvePts = cards.map((c) => $(".curve-pt", c));
    const dots = cards.map((c) => $(".ease-dot", c));

    let ms = 900, forward = false, raf = 0;

    const paintAt = (tNorm, dirForward) => {
      curves.forEach((c, i) => {
        const y = cubicBezierY(tNorm, ...c.pts);
        const cx = PAD + tNorm * (W - PAD * 2);
        const cy = H - PAD - y * (H - PAD * 2);
        curvePts[i].setAttribute("cx", cx.toFixed(1));
        curvePts[i].setAttribute("cy", cy.toFixed(1));
        const maxX = Math.max(0, dots[i].parentElement.clientWidth - 24);
        const pos = dirForward ? y * maxX : (1 - y) * maxX;
        dots[i].style.transform = `translateX(${pos.toFixed(1)}px)`;
      });
    };

    const run = () => {
      cancelAnimationFrame(raf);
      forward = !forward;
      if (reduced.matches) { paintAt(1, forward); return; }
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / ms);
        paintAt(p, forward);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const bar = h(`<div class="bar"></div>`);
    const go = h(`<button type="button" class="pill press">重播</button>`);
    go.addEventListener("click", run);
    bar.append(range({ label: "时长", min: 300, max: 1800, step: 50, value: ms, unit: "ms" }, (v) => (ms = v)), go);
    fig.append(stage, bar);
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { setTimeout(run, 260); io.disconnect(); } }, { threshold: .55 }).observe(stage);
  }

  // ---------- 弹簧模拟：半隐式欧拉，质量 1，目标随时可换 ----------
  function springSim(el, getKC, onStep) {
    let x = 0, v = 0, target = 0, raf = 0, last = 0, startT = 0;
    const step = (t) => {
      const dt = Math.min((t - last) / 1000, 0.032); last = t;
      const { k, c } = getKC();
      v += (-k * (x - target) - c * v) * dt; x += v * dt;
      el.style.transform = `translateX(${x}px)`;
      onStep?.((t - startT) / 1000, x);
      if (Math.abs(x - target) < 0.1 && Math.abs(v) < 0.5) {
        x = target; el.style.transform = `translateX(${x}px)`;
        onStep?.(null, x);
        raf = 0; return;
      }
      raf = requestAnimationFrame(step);
    };
    return {
      to(next) {
        target = next;
        if (reduced.matches) { x = target; v = 0; el.style.transform = `translateX(${x}px)`; onStep?.(null, x); return; }
        startT = performance.now();
        if (!raf) { last = startT; raf = requestAnimationFrame(step); }
      },
      get target() { return target; },
    };
  }

  // ---------- 4. 弹簧：实时衰减波形图 + 联动球轨 ----------
  function spring(fig) {
    const W = 560, H = 92, TMAX = 1.25;
    const stage = h(`<div class="stagebox"><div class="spring-wrap">
      <div class="spring-plot-box">
        <div class="spring-plot-head"><span>实时响应波形 x(t) · 0 → 1.25s</span><span data-role="over">过冲 0%</span></div>
        <svg class="spring-svg" viewBox="0 0 ${W} ${H}">
          <line x1="0" y1="30" x2="${W}" y2="30" stroke="currentColor" stroke-opacity=".14" stroke-dasharray="4 4"/>
          <text x="${W - 4}" y="25" text-anchor="end" fill="var(--muted)" font-size="10" font-family="var(--mono)">目标 1.0</text>
          <path data-role="wave" fill="none" stroke="var(--green)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          <line data-role="head" x1="0" y1="4" x2="0" y2="${H - 4}" stroke="var(--ink)" stroke-opacity=".28" stroke-width="1.4" visibility="hidden"/>
        </svg>
      </div>
      <div class="spring-track"><div class="ball" role="button" tabindex="0" aria-label="点一下切换位置"></div></div>
    </div></div>`);

    const ball = $(".ball", stage), track = $(".spring-track", stage);
    const wavePath = $('[data-role="wave"]', stage);
    const playhead = $('[data-role="head"]', stage);
    const overEl = $('[data-role="over"]', stage);
    let d = 0.28, b = 0.05;
    const kc = () => ({ k: (2 * Math.PI / d) ** 2, c: (4 * Math.PI * (1 - b)) / d });

    const drawWave = () => {
      const { k, c } = kc();
      const dt = 0.004;
      let x = 0, v = 0, maxX = 1;
      const pts = [];
      const steps = Math.floor(TMAX / dt);
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        const px = (t / TMAX) * W;
        const py = 82 - x * 52;
        if (i % 2 === 0) pts.push(`${i === 0 ? "M" : "L"}${px.toFixed(1)} ${Math.max(4, Math.min(H - 4, py)).toFixed(1)}`);
        v += (-k * (x - 1) - c * v) * dt;
        x += v * dt;
        if (x > maxX) maxX = x;
      }
      wavePath.setAttribute("d", pts.join(" "));
      const pct = Math.max(0, Math.round((maxX - 1) * 100));
      overEl.textContent = pct ? `过冲 +${pct}%` : "无过冲（紧致收敛）";
    };

    const sim = springSim(ball, kc, (elapsed) => {
      if (elapsed == null || elapsed > TMAX) { playhead.setAttribute("visibility", "hidden"); return; }
      const x = ((elapsed / TMAX) * W).toFixed(1);
      playhead.setAttribute("x1", x);
      playhead.setAttribute("x2", x);
      playhead.setAttribute("visibility", "visible");
    });

    const read = h(`<span class="read"></span>`);
    const show = () => {
      const { k, c } = kc();
      read.innerHTML = `刚度 <b>${k.toFixed(0)}</b> · 阻尼 <b>${c.toFixed(1)}</b>`;
      drawWave();
    };
    const flip = () => sim.to(sim.target ? 0 : Math.max(0, track.clientWidth - 56));
    ball.addEventListener("click", flip);
    ball.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), flip()));
    const bar = h(`<div class="bar"></div>`);
    const go = h(`<button type="button" class="pill press">切换</button>`);
    go.addEventListener("click", flip);
    bar.append(
      range({ label: "时长", min: 0.15, max: 1, step: 0.01, value: d, fmt: (v) => `${v.toFixed(2)}s` }, (v) => { d = v; show(); }),
      range({ label: "弹性", min: 0, max: 0.7, step: 0.01, value: b, fmt: (v) => v.toFixed(2) }, (v) => { b = v; show(); }),
      read, go
    );
    fig.append(stage, bar);
    show();
  }

  // ---------- 5. 打断：关键帧 vs 弹簧 ----------
  function interrupt(fig) {
    const stage = h(`<div class="stagebox"><div class="lanes2">
      <div class="lane2"><span>关键帧</span><div class="track"><i class="dot" id="kf"></i></div></div>
      <div class="lane2 win"><span>弹簧</span><div class="track"><i class="dot" id="sp"></i></div></div></div></div>`);
    const kf = $("#kf", stage), sp = $("#sp", stage);
    const sim = springSim(sp, () => ({ k: (2 * Math.PI / 0.45) ** 2, c: (4 * Math.PI * (1 - 0.12)) / 0.45 }));
    let on = false;
    const flip = () => {
      on = !on;
      const w = Math.max(0, kf.parentElement.clientWidth - 38);
      kf.style.setProperty("--to", `${w}px`);
      kf.style.animation = "none"; void kf.offsetWidth;
      kf.style.animation = reduced.matches ? "none" : `${on ? "kf-go" : "kf-back"} 450ms cubic-bezier(.65,0,.35,1) forwards`;
      if (reduced.matches) kf.style.transform = `translateX(${on ? w : 0}px)`;
      sim.to(on ? w : 0);
    };
    const bar = h(`<div class="bar"></div>`);
    const one = h(`<button type="button" class="pill ghost press">切换</button>`);
    one.addEventListener("click", flip);
    const burst = h(`<button type="button" class="pill press">连点 4 下</button>`);
    burst.addEventListener("click", () => { let n = 0; flip(); const t = setInterval(() => { flip(); if (++n >= 3) clearInterval(t); }, 140); });
    bar.append(h(`<span class="sp"></span>`), one, burst);
    fig.append(stage, bar);
  }

  // ---------- 6. 减弱动效：左右同屏实时对照 ----------
  function reduce(fig) {
    const pane = (cls, badge, label, role) => `
      <div class="cmp-pane ${cls}">
        <div class="cmp-head"><span class="cmp-badge ${cls === "good" ? "ok" : ""}">${badge}</span><span class="read">${label}</span></div>
        <div class="cmp-body">
          <div class="menu-demo" style="height:186px">
            <div class="menu card-w closed" data-rm="${role}" role="menu"><div>重命名</div><div>复制链接</div><div>移到文件夹…</div><div>删除</div></div>
          </div>
        </div>
      </div>`;
    const stage = h(`<div class="stagebox"><div class="compare-2">
      ${pane("", "标准动效", "位移 + 缩放 220ms", "full")}
      ${pane("good", "减弱动效", "淡入 140ms", "reduced")}
    </div></div>`);
    const mFull = $('[data-rm="full"]', stage);
    const mRed = $('[data-rm="reduced"]', stage);
    let open = false;
    const apply = (next) => {
      open = next;
      mFull.style.transition = "opacity 220ms var(--ease-out), transform 220ms var(--ease-out)";
      mRed.style.transition = "opacity 140ms linear";
      mRed.style.transform = "none";
      mFull.classList.toggle("closed", !open);
      mRed.classList.toggle("closed", !open);
      btn.textContent = open ? "收起" : "展开";
    };
    const bar = h(`<div class="bar"></div>`);
    const btn = h(`<button type="button" class="pill press">展开</button>`);
    btn.addEventListener("click", () => apply(!open));
    bar.append(h(`<span class="sp"></span>`), btn);
    fig.append(stage, bar);
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { setTimeout(() => apply(true), 240); io.disconnect(); } }, { threshold: .55 }).observe(stage);
  }

  // ---------- 7. 空间起点：左右同屏对照（对齐触发器 vs 从中心冒出） ----------
  function origin(fig) {
    const mkPane = (cls, badge, spec, id) => `
      <div class="cmp-pane ${cls}">
        <div class="cmp-head"><span class="cmp-badge ${cls === "good" ? "ok" : "warn"}">${badge}</span><span class="read">${spec}</span></div>
        <div class="cmp-body" style="align-items:start;padding-top:4px">
          <div class="origin-mini-bar card-w">
            <span class="origin-title">文档操作栏</span>
            <div class="origin-anchor">
              <button type="button" class="origin-btn press" data-obtn="${id}" aria-expanded="false">更多 ⋯</button>
              <div class="origin-pop card-w closed" data-opop="${id}" role="menu">
                <span class="origin-dot" data-odot="${id}" aria-hidden="true"></span>
                <div class="op-it"><span>复制链接</span><kbd>L</kbd></div>
                <div class="op-it"><span>导出摘要</span><kbd>E</kbd></div>
                <div class="op-it"><span>移到归档</span><kbd>D</kbd></div>
              </div>
            </div>
          </div>
        </div>
      </div>`;

    const stage = h(`<div class="stagebox"><div class="compare-2">
      ${mkPane("good", "对齐触发角", "100% 0%", "good")}
      ${mkPane("bad", "中心冒出（反例）", "50% 50%", "bad")}
    </div></div>`);

    const items = [
      { id: "good", anchored: true, btn: $('[data-obtn="good"]', stage), pop: $('[data-opop="good"]', stage), dot: $('[data-odot="good"]', stage) },
      { id: "bad", anchored: false, btn: $('[data-obtn="bad"]', stage), pop: $('[data-opop="bad"]', stage), dot: $('[data-odot="bad"]', stage) },
    ];
    let slow = false, open = false;

    const sync = () => {
      const ms = reduced.matches ? 0 : (slow ? 640 : 210);
      for (const it of items) {
        it.pop.style.transformOrigin = it.anchored ? "100% 0%" : "50% 50%";
        it.dot.style.left = it.anchored ? "calc(100% - 8px)" : "50%";
        it.dot.style.top = it.anchored ? "8px" : "50%";
        it.pop.classList.toggle("show-dot", slow);
        it.pop.style.transitionDuration = `${ms}ms`;
        it.pop.classList.toggle("closed", !open);
        it.btn.setAttribute("aria-expanded", String(open));
        it.pop.style.transform = open ? "scale(1) translateY(0)" : (it.anchored ? "scale(.90) translateY(-6px)" : "scale(.80)");
      }
      toggleBtn.textContent = open ? "收起" : "展开";
    };

    items.forEach((it) => it.btn.addEventListener("click", () => { open = !open; sync(); }));
    const bar = h(`<div class="bar"></div>`);
    const toggleBtn = h(`<button type="button" class="pill press">展开</button>`);
    toggleBtn.addEventListener("click", () => { open = !open; sync(); });
    bar.append(
      toggle("3 倍慢放并标出原点", (v) => {
        slow = v;
        open = false; sync();
        setTimeout(() => { open = true; sync(); }, 50);
      }),
      h(`<span class="sp"></span>`),
      toggleBtn
    );
    fig.append(stage, bar);
    sync();
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { setTimeout(() => { open = true; sync(); }, 260); io.disconnect(); } }, { threshold: .55 }).observe(stage);
  }

  // ---------- 8. 流式与声音：左右同屏对比冻结 vs 全量重排 ----------
  function streamSound(fig) {
    const P1 = "已闭合的第一段写完后即刻冻结，文字选区与上方滚动位置纹丝不动。";
    const P2_CHUNKS = [
      "只有仍在生长的", "最后一段", "按块追加内容，", "整张卡片不会", "随每个字闪跳；", "收尾时再给", "一记克制轻音。"
    ];
    const stage = h(`<div class="stagebox"><div class="compare-2">
      <div class="cmp-pane good">
        <div class="cmp-head"><span class="cmp-badge ok">冻结已闭合段</span><span class="read">重排 <b>0</b> 次</span></div>
        <div class="ss-box" data-ss="good">
          <p class="ss-p frozen">${P1}</p>
          <p class="ss-p ss-tail" data-tail="good"></p>
        </div>
      </div>
      <div class="cmp-pane bad">
        <div class="cmp-head"><span class="cmp-badge warn">全量重排（反例）</span><span class="read" data-ss-stat="bad">重排 <b>0</b> 次</span></div>
        <div class="ss-box" data-ss="bad">
          <p class="ss-p">${P1}</p>
          <p class="ss-p ss-tail" data-tail="bad"></p>
        </div>
      </div>
    </div></div>`);

    const goodTail = $('[data-tail="good"]', stage);
    const badBox = $('[data-ss="bad"]', stage);
    const badStat = $('[data-ss-stat="bad"]', stage);
    let withSound = false, timer = 0, sfxModPromise = null;

    const playUiSound = (id) => {
      if (!withSound) return;
      if (!sfxModPromise) sfxModPromise = import("./_stage/dp-ui-sounds.js").catch(() => null);
      sfxModPromise.then((m) => m?.playSound?.(id, { volume: 0.4, brightness: "balanced" }));
    };

    const run = (userInitiated = false) => {
      clearInterval(timer);
      let idx = 0, reflows = 0;
      badStat.innerHTML = `重排 <b>0</b> 次`;
      goodTail.innerHTML = `<span class="ss-cursor"></span>`;
      badBox.innerHTML = `<p class="ss-p">${P1}</p><p class="ss-p ss-tail"><span class="ss-cursor"></span></p>`;
      if (userInitiated) playUiSound("ai-start");

      const intervalMs = reduced.matches ? 80 : 190;
      timer = setInterval(() => {
        idx += 1;
        const text = P2_CHUNKS.slice(0, idx).join("");
        const done = idx >= P2_CHUNKS.length;
        const cursor = done ? "" : '<span class="ss-cursor"></span>';
        // 左栏：只更新尾段
        goodTail.innerHTML = `${text}${cursor}`;
        // 右栏反例：整块重绘导致上方已读段闪跳
        reflows += 1;
        badStat.innerHTML = `重排 <b>${reflows}</b> 次`;
        badBox.innerHTML = `<p class="ss-p reflow">${P1}</p><p class="ss-p ss-tail">${text}${cursor}</p>`;
        setTimeout(() => badBox.querySelector(".ss-p")?.classList.remove("reflow"), 105);

        if (done) {
          clearInterval(timer);
          if (userInitiated) playUiSound("ai-done");
        }
      }, intervalMs);
    };

    const bar = h(`<div class="bar"></div>`);
    const replayBtn = h(`<button type="button" class="pill press">重播</button>`);
    replayBtn.addEventListener("click", () => run(true));
    bar.append(
      toggle("完成提示音", (v) => { withSound = v; if (v) playUiSound("toggle-on"); }),
      h(`<span class="sp"></span>`),
      replayBtn
    );
    fig.append(stage, bar);
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { setTimeout(() => run(false), 260); io.disconnect(); } }, { threshold: .5 }).observe(stage);
  }

  // ---------- 9. 场景与参数速查手风琴（对标 agentiquette /designing My toolkit） ----------
  const CHEAT_GROUPS = [
    {
      title: "高频反馈",
      items: [
        {
          scene: "按钮按压与状态切换",
          pills: ["160ms", "cubic-bezier(0.23, 1, 0.32, 1)", "scale(.97)"],
          accent: 0,
          why: "按钮每天按上百次，必须零拖沓。按下瞬间轻微缩放，松手用强 ease-out 立刻弹回。",
          code: "transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1);",
        },
        {
          scene: "键盘列表上下移动 / 切 Tab",
          pills: ["0ms 或 ≤120ms", "ease-out"],
          accent: 0,
          why: "高频连续按键时，超过 150ms 的过渡会累积成肉眼可见的黏滞感。",
          code: "transition: transform 90ms cubic-bezier(0.23, 1, 0.32, 1);",
        },
      ],
    },
    {
      title: "空间与面板",
      items: [
        {
          scene: "弹出菜单 / 气泡 / 下拉浮层",
          pills: ["180–220ms", "ease-out", "origin 对齐触发角"],
          accent: 2,
          why: "原点贴紧触发按钮边角（左 0% 0%、右 100% 0%），配合 scale(0.94) 到 1，视线一眼接住因果。",
          code: "transform-origin: 100% 0%; transition: opacity 200ms ease-out, transform 200ms cubic-bezier(0.23, 1, 0.32, 1);",
        },
        {
          scene: "抽屉、底部面板与手势拖动",
          pills: ["物理弹簧", "时长 0.28s · 弹性 0.05", "刚度 490 · 阻尼 42"],
          accent: 0,
          why: "手势松手带有初速度，固定时长过渡会生硬截断惯性；弹簧既能接住手速，也能中途抓住折返。",
          code: "/* spring */ stiffness: 490, damping: 42 // ≈ duration 0.28s, bounce 0.05",
        },
      ],
    },
    {
      title: "AI、声音与降级",
      items: [
        {
          scene: "AI 流式回答输出",
          pills: ["冻结已闭合段落", "只增量更新尾段"],
          accent: 0,
          why: "每来一个 token 就重绘全文会清空用户划词选区并让页面持续抖动，把已完结段落冻结即可根治。",
          code: "/* 闭合段落独立 key 冻结，仅尾段 <p> 接收流式追加 */",
        },
        {
          scene: "界面反馈音效 & 减弱动效",
          pills: ["音效 ≤50ms", "保留静音键", "prefers-reduced-motion"],
          accent: 0,
          why: "悬停与高频按键不发声，只在主动确认或长任务收尾给轻提示；减弱动效下改为 140ms 淡入并保住焦点。",
          code: "@media (prefers-reduced-motion: reduce) { .pop { transform: none; transition: opacity 140ms linear; } }",
        },
      ],
    },
  ];

  function cheatSheet(box) {
    if (!box) return;
    const CHEV = `<svg class="cheat-chev" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    box.replaceChildren();
    for (const g of CHEAT_GROUPS) {
      const sec = h(`<div class="cheat-group"><h3>${g.title}</h3><div class="cheat-list"></div></div>`);
      const list = $(".cheat-list", sec);
      for (const it of g.items) {
        const item = h(`<div class="cheat-item">
          <button type="button" class="cheat-row" aria-expanded="false">
            <span class="cheat-scene">${it.scene}</span>
            <span class="cheat-pills">${it.pills.map((p, idx) => `<span class="cheat-pill${idx === it.accent ? " accent" : ""}">${p}</span>`).join("")}</span>
            ${CHEV}
          </button>
          <div class="cheat-detail">
            <div>${it.why}</div>
            <div class="cheat-code-row"><code>${it.code}</code><button type="button" class="quiet-btn press" data-cp><span>复制源码</span></button></div>
          </div>
        </div>`);
        const rowBtn = $(".cheat-row", item);
        rowBtn.addEventListener("click", () => {
          const open = item.classList.toggle("open");
          rowBtn.setAttribute("aria-expanded", String(open));
        });
        const cpBtn = $("[data-cp]", item);
        cpBtn.addEventListener("click", () => copyText(it.code, cpBtn, "已复制 ✓"));
        list.append(item);
      }
      box.append(sec);
    }
  }

  // ---------- 目录：点击跳转，滚动时高亮当前节 ----------
  function toc() {
    const links = [...document.querySelectorAll(".toc a[data-sec]")];
    links.forEach((a) => a.addEventListener("click", () => document.getElementById(a.dataset.sec)?.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth" })));
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.dataset.sec === e.target.id));
    }, { rootMargin: "-26% 0px -64% 0px" });
    document.querySelectorAll(".essay section").forEach((s) => io.observe(s));
  }

  let done = false;
  window.learnInit = () => {
    if (done) return;
    done = true;
    initCopyHeader();
    initFootnotes();
    whyStepper($("#f-why"));
    freq($("#f-freq"));
    dur($("#f-dur"));
    ease($("#f-ease"));
    spring($("#f-spring"));
    interrupt($("#f-interrupt"));
    reduce($("#f-reduce"));
    origin($("#f-origin"));
    streamSound($("#f-stream-sound"));
    cheatSheet($("#f-cheat"));
    toc();
  };
})();
