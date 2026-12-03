// 讲解页的六个演示。第一次进入讲解页时才初始化（window.learnInit）。
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };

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

  // ---------- 1. 频率：命令列表，方向键移动 ----------
  function freq(fig) {
    const items = [["新建文件", "⌘N"], ["打开最近", "⌘O"], ["复制路径", "⌥⌘C"], ["切换侧栏", "⌘B"], ["查找", "⌘F"], ["跳到行", "⌃G"]];
    const stage = h(`<div class="stagebox"><div class="cmds card-w" tabindex="0" aria-label="命令列表，用上下方向键移动"><div class="hl"></div>${items.map(([t, k]) => `<div class="it"><span>${t}</span><kbd>${k}</kbd></div>`).join("")}</div></div>`);
    const list = $(".cmds", stage), hl = $(".hl", stage);
    let i = 0, dur = 0;
    const draw = () => { hl.style.transitionDuration = `${reduced.matches ? 0 : dur}ms`; hl.style.transform = `translateY(${6 + i * 36 - 6}px)`; hl.style.top = "6px"; };
    const move = (d) => { i = (i + d + items.length) % items.length; draw(); };
    list.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(e.key === "ArrowDown" ? 1 : -1); } });
    list.querySelectorAll(".it").forEach((el, j) => el.addEventListener("pointerenter", () => { i = j; draw(); }));
    const bar = h(`<div class="bar"></div>`);
    bar.append(segs([[0, "不动"], [120, "120ms"], [300, "300ms"]], 0, (v) => { dur = v; draw(); }));
    const auto = h(`<button type="button" class="pill press">快速连按 ↓</button>`);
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
    const judge = () => (read.innerHTML = `<b>${ms}ms</b> · ${ms <= 200 ? "利落" : ms <= 320 ? "正常" : "拖沓"}`);
    const apply = () => { menu.style.transition = reduced.matches ? "none" : `opacity ${ms}ms var(--ease-out), transform ${ms}ms var(--ease-out)`; };
    btn.addEventListener("click", () => { apply(); menu.classList.toggle("closed"); btn.textContent = menu.classList.contains("closed") ? "打开菜单" : "收起菜单"; });
    const bar = h(`<div class="bar"></div>`);
    bar.append(range({ label: "时长", min: 80, max: 800, step: 10, value: ms, unit: "ms" }, (v) => { ms = v; judge(); }), read);
    fig.append(stage, bar);
    judge();
  }

  // ---------- 3. 曲线：赛跑 ----------
  function ease(fig) {
    const curves = [["ease-in", "cubic-bezier(.42,0,1,1)"], ["ease-in-out", "cubic-bezier(.65,0,.35,1)"], ["ease-out", "cubic-bezier(.23,1,.32,1)"]];
    const stage = h(`<div class="stagebox"><div class="lanes">${curves.map(([n], i) => `<div class="lane${i === 2 ? " win" : ""}"><span>${n}</span><div class="track"><i class="dot"></i></div></div>`).join("")}</div></div>`);
    const dots = [...stage.querySelectorAll(".dot")];
    let ms = 900, at = false;
    const run = () => {
      at = !at;
      dots.forEach((d, i) => {
        const w = d.parentElement.clientWidth - 28;
        d.style.transition = reduced.matches ? "none" : `transform ${ms}ms ${curves[i][1]}`;
        d.style.transform = `translateX(${at ? w : 0}px)`;
      });
    };
    const bar = h(`<div class="bar"></div>`);
    const go = h(`<button type="button" class="pill press">再跑一次</button>`);
    go.addEventListener("click", run);
    bar.append(range({ label: "时长", min: 300, max: 2000, step: 50, value: ms, unit: "ms" }, (v) => (ms = v)), go);
    fig.append(stage, bar);
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { setTimeout(run, 300); io.disconnect(); } }, { threshold: .6 }).observe(stage);
  }

  // ---------- 弹簧模拟：半隐式欧拉，质量 1，目标随时可换 ----------
  function springSim(el, getKC, maxX) {
    let x = 0, v = 0, target = 0, raf = 0, last = 0;
    const step = (t) => {
      const dt = Math.min((t - last) / 1000, 0.032); last = t;
      const { k, c } = getKC();
      v += (-k * (x - target) - c * v) * dt; x += v * dt;
      el.style.transform = `translateX(${x}px)`;
      if (Math.abs(x - target) < 0.1 && Math.abs(v) < 0.5) { x = target; el.style.transform = `translateX(${x}px)`; raf = 0; return; }
      raf = requestAnimationFrame(step);
    };
    return {
      to(next) {
        target = next;
        if (reduced.matches) { x = target; v = 0; el.style.transform = `translateX(${x}px)`; return; }
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
      },
      get target() { return target; },
      max: maxX,
    };
  }

  // ---------- 4. 弹簧：时长 + 弹性 ↔ 刚度 + 阻尼 ----------
  function spring(fig) {
    const stage = h(`<div class="stagebox"><div class="spring-track"><div class="ball" role="button" tabindex="0" aria-label="点一下切换位置"></div></div></div>`);
    const ball = $(".ball", stage), track = $(".spring-track", stage);
    let d = 0.28, b = 0.05;
    const kc = () => ({ k: (2 * Math.PI / d) ** 2, c: (4 * Math.PI * (1 - b)) / d });
    const sim = springSim(ball, kc);
    const read = h(`<span class="read"></span>`);
    const show = () => { const { k, c } = kc(); read.innerHTML = `刚度 <b>${k.toFixed(0)}</b> · 阻尼 <b>${c.toFixed(1)}</b>`; };
    const flip = () => sim.to(sim.target ? 0 : track.clientWidth - 64);
    ball.addEventListener("click", flip);
    ball.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), flip()));
    const bar = h(`<div class="bar"></div>`);
    const go = h(`<button type="button" class="pill press">切换</button>`);
    go.addEventListener("click", flip);
    bar.append(
      range({ label: "时长", min: 0.15, max: 1, step: 0.01, value: d, fmt: (v) => `${v.toFixed(2)}s` }, (v) => { d = v; show(); }),
      range({ label: "弹性", min: 0, max: 0.7, step: 0.01, value: b, fmt: (v) => v.toFixed(2) }, (v) => { b = v; show(); }),
      read, go);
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
      const w = kf.parentElement.clientWidth - 40;
      kf.style.setProperty("--to", `${w}px`);
      kf.style.animation = "none"; void kf.offsetWidth; // 关键帧：每次都从头播
      kf.style.animation = reduced.matches ? "none" : `${on ? "kf-go" : "kf-back"} 450ms cubic-bezier(.65,0,.35,1) forwards`;
      if (reduced.matches) kf.style.transform = `translateX(${on ? w : 0}px)`;
      sim.to(on ? w : 0);
    };
    const bar = h(`<div class="bar"></div>`);
    const one = h(`<button type="button" class="pill ghost press">切换</button>`);
    one.addEventListener("click", flip);
    const burst = h(`<button type="button" class="pill press">快速连点 4 下</button>`);
    burst.addEventListener("click", () => { let n = 0; flip(); const t = setInterval(() => { flip(); if (++n >= 3) clearInterval(t); }, 140); });
    bar.append(h(`<span class="read">连点时看两行的区别</span>`), h(`<span class="sp"></span>`), one, burst);
    fig.append(stage, bar);
  }

  // ---------- 6. 减弱动效 ----------
  function reduce(fig) {
    const stage = h(`<div class="stagebox"><div class="menu-demo"><button type="button" class="pill ghost press">打开菜单</button><div class="menu card-w closed" role="menu"><div>重命名</div><div>复制链接</div><div>移到文件夹…</div><div>删除</div></div></div></div>`);
    const menu = $(".menu", stage), btn = $("button", stage);
    let sim = false;
    btn.addEventListener("click", () => {
      menu.style.transition = sim ? "opacity 150ms linear" : "opacity 200ms var(--ease-out), transform 200ms var(--ease-out)";
      if (sim) menu.style.transform = "none"; else menu.style.removeProperty("transform");
      menu.classList.toggle("closed");
      btn.textContent = menu.classList.contains("closed") ? "打开菜单" : "收起菜单";
    });
    const bar = h(`<div class="bar"></div>`);
    bar.append(toggle("模拟减弱动效：只淡入，不位移", (v) => (sim = v)));
    fig.append(stage, bar);
  }

  // ---------- 7. 空间起点：从触发按钮边角长出来 ----------
  function origin(fig) {
    const stage = h(`<div class="stagebox"><div class="origin-shell">
      <div class="origin-bar card-w">
        <div class="origin-anchor">
          <button type="button" class="origin-btn press" data-side="left" aria-expanded="false">筛选 ▾</button>
          <div class="origin-pop left card-w closed" role="menu">
            <span class="origin-dot" aria-hidden="true"></span>
            <div class="op-it"><span>全部条目</span><kbd>A</kbd></div>
            <div class="op-it"><span>仅看未读</span><kbd>U</kbd></div>
            <div class="op-it"><span>按时间排序</span><kbd>T</kbd></div>
          </div>
        </div>
        <span class="origin-title">交互研究 · 演示条</span>
        <div class="origin-anchor">
          <button type="button" class="origin-btn press" data-side="right" aria-expanded="false">更多 ⋯</button>
          <div class="origin-pop right card-w closed" role="menu">
            <span class="origin-dot" aria-hidden="true"></span>
            <div class="op-it"><span>复制链接</span><kbd>L</kbd></div>
            <div class="op-it"><span>导出摘要</span><kbd>E</kbd></div>
            <div class="op-it"><span>移到归档</span><kbd>D</kbd></div>
          </div>
        </div>
      </div>
    </div></div>`);

    const pairs = [...stage.querySelectorAll(".origin-anchor")].map((box) => ({
      side: box.querySelector("button").dataset.side,
      btn: box.querySelector("button"),
      pop: box.querySelector(".origin-pop"),
      dot: box.querySelector(".origin-dot"),
    }));

    let anchored = true;
    let slow = false;
    let activeSide = "right";
    const read = h(`<span class="read"></span>`);

    const applyOrigin = (p) => {
      const originVal = anchored ? (p.side === "left" ? "0% 0%" : "100% 0%") : "50% 50%";
      p.pop.style.transformOrigin = originVal;
      p.dot.style.left = anchored ? (p.side === "left" ? "8px" : "calc(100% - 8px)") : "50%";
      p.dot.style.top = anchored ? "8px" : "50%";
      p.pop.classList.toggle("show-dot", slow);
      const ms = reduced.matches ? 0 : (slow ? 620 : 200);
      p.pop.style.transitionDuration = `${ms}ms`;
      if (p.pop.classList.contains("closed")) {
        p.pop.style.transform = anchored ? "scale(.92) translateY(-6px)" : "scale(.82)";
      } else {
        p.pop.style.transform = "scale(1) translateY(0)";
      }
      if (p.side === activeSide) read.innerHTML = `origin: <b>${originVal}</b> · ${ms}ms`;
    };

    const setOpen = (side, forceOpen) => {
      activeSide = side;
      for (const p of pairs) {
        const shouldOpen = p.side === side ? (forceOpen ?? p.pop.classList.contains("closed")) : false;
        p.pop.classList.toggle("closed", !shouldOpen);
        p.btn.setAttribute("aria-expanded", String(shouldOpen));
        applyOrigin(p);
      }
    };

    for (const p of pairs) {
      applyOrigin(p);
      p.btn.addEventListener("click", () => setOpen(p.side));
    }

    const bar = h(`<div class="bar"></div>`);
    bar.append(
      segs([[true, "对齐触发器"], [false, "从中心冒出"]], true, (v) => {
        anchored = v;
        pairs.forEach(applyOrigin);
        setOpen(activeSide, false);
        setTimeout(() => setOpen(activeSide, true), 40);
      }),
      toggle("放慢 3 倍看清起点", (v) => {
        slow = v;
        pairs.forEach(applyOrigin);
        setOpen(activeSide, false);
        setTimeout(() => setOpen(activeSide, true), 40);
      }),
      read
    );
    fig.append(stage, bar);
    new IntersectionObserver((es, io) => {
      if (es[0].isIntersecting) { setTimeout(() => setOpen("right", true), 260); io.disconnect(); }
    }, { threshold: 0.55 }).observe(stage);
  }

  // ---------- 8. 流式与声音：冻结已闭合块 + 克制完成音 ----------
  function streamSound(fig) {
    const P1 = "已闭合的第一段写完后即刻冻结，文字选区与上方滚动位置纹丝不动。";
    const P2_CHUNKS = [
      "只有仍在生长的", "最后一段", "按块追加内容，", "因此整张卡片", "不会随每个字",
      "反复闪跳；", "任务收尾时", "再给一记短促", "克制的轻提示音。"
    ];
    const stage = h(`<div class="stagebox ss-stage"><div class="ss-card card-w">
      <div class="ss-head">
        <span class="ss-badge ok" data-role="badge">已闭合段冻结</span>
        <span class="read" data-role="stat">已读段重排 <b>0</b> 次</span>
      </div>
      <div data-role="body">
        <p class="ss-p" data-role="p1">${P1}</p>
        <p class="ss-p ss-tail" data-role="p2"></p>
      </div>
    </div></div>`);

    const badge = stage.querySelector('[data-role="badge"]');
    const stat = stage.querySelector('[data-role="stat"]');
    const body = stage.querySelector('[data-role="body"]');
    let mode = "stable";
    let withSound = false;
    let timer = 0;
    let sfxModPromise = null;
    const playUiSound = (id) => {
      if (!withSound) return;
      if (!sfxModPromise) sfxModPromise = import("./_stage/dp-ui-sounds.js").catch(() => null);
      sfxModPromise.then((m) => m?.playSound?.(id, { volume: 0.4, brightness: "balanced" }));
    };

    const run = (userInitiated = false) => {
      clearInterval(timer);
      let idx = 0;
      let reflows = 0;
      const isStable = mode === "stable";
      badge.textContent = isStable ? "已闭合段冻结" : "每字全量重排";
      badge.className = `ss-badge ${isStable ? "ok" : "warn"}`;
      stat.innerHTML = `已读段重排 <b>0</b> 次`;

      body.innerHTML = `<p class="ss-p${isStable ? " frozen" : ""}" data-role="p1">${P1}</p><p class="ss-p ss-tail" data-role="p2"><span class="ss-cursor"></span></p>`;
      if (userInitiated) playUiSound("ai-start");

      const intervalMs = reduced.matches ? 70 : 170;
      timer = setInterval(() => {
        idx += 1;
        const tailText = P2_CHUNKS.slice(0, idx).join("");
        const done = idx >= P2_CHUNKS.length;
        const cursor = done ? "" : '<span class="ss-cursor"></span>';
        if (isStable) {
          const p2 = body.querySelector('[data-role="p2"]');
          if (p2) p2.innerHTML = `${tailText}${cursor}`;
        } else {
          reflows += 1;
          stat.innerHTML = `已读段重排 <b>${reflows}</b> 次`;
          body.innerHTML = `<p class="ss-p reflow" data-role="p1">${P1}</p><p class="ss-p ss-tail" data-role="p2">${tailText}${cursor}</p>`;
          setTimeout(() => body.querySelector('[data-role="p1"]')?.classList.remove("reflow"), 95);
        }
        if (done) {
          clearInterval(timer);
          if (userInitiated) playUiSound("ai-done");
        }
      }, intervalMs);
    };

    const bar = h(`<div class="bar"></div>`);
    const replayBtn = h(`<button type="button" class="pill press">重播流式回答</button>`);
    replayBtn.addEventListener("click", () => run(true));
    bar.append(
      segs([["stable", "冻结已闭合段"], ["flicker", "全量重排（反例）"]], "stable", (v) => { mode = v; run(true); }),
      toggle("完成轻提示音", (v) => { withSound = v; if (v) playUiSound("toggle-on"); }),
      h(`<span class="sp"></span>`),
      replayBtn
    );
    fig.append(stage, bar);
    new IntersectionObserver((es, io) => {
      if (es[0].isIntersecting) { setTimeout(() => run(false), 260); io.disconnect(); }
    }, { threshold: 0.55 }).observe(stage);
  }

  // ---------- 目录：点击跳转，滚动时高亮当前节 ----------
  function toc() {
    const links = [...document.querySelectorAll(".toc a[data-sec]")];
    links.forEach((a) => a.addEventListener("click", () => document.getElementById(a.dataset.sec).scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth" })));
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.dataset.sec === e.target.id));
    }, { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll(".essay section").forEach((s) => io.observe(s));
  }

  let done = false;
  window.learnInit = () => {
    if (done) return;
    done = true;
    freq($("#f-freq")); dur($("#f-dur")); ease($("#f-ease")); spring($("#f-spring")); interrupt($("#f-interrupt")); reduce($("#f-reduce")); origin($("#f-origin")); streamSound($("#f-stream-sound"));
    toc();
  };
})();
