// 舞台页底座：零件库网站通过 postMessage 调参数、切主题、重播。
//   { type: "dp:set", name: "--pf-scale", value: "0.95" }  → 写进 :root 的 CSS 变量，并派发 stage:param 事件
//   { type: "dp:theme", theme: "dark" | "light" }          → 设置 :root[data-theme] 并派发 stage:theme 事件
//   { type: "dp:replay" }                                  → 派发 stage:replay 事件
// 网址参数同样生效：stage/buttons.html?--pf-scale=0.95&theme=dark
// 零件页需要脚本配合的参数，监听 stage.on / stage.onTheme / stage.onReplay。
(() => {
  const root = document.documentElement;
  if (window.parent !== window) root.setAttribute("data-in-gallery", "");

  const applyTheme = (raw) => {
    const theme = raw === "dark" ? "dark" : "light";
    root.setAttribute("data-theme", theme);
    window.stage.theme = theme;
    window.dispatchEvent(new CustomEvent("stage:theme", { detail: { theme } }));
  };

  const apply = (name, value) => {
    if (name === "theme") {
      applyTheme(value);
    } else if (name.startsWith("--")) {
      root.style.setProperty(name, value);
    }
    window.dispatchEvent(new CustomEvent("stage:param", { detail: { name, value } }));
  };

  window.stage = {
    params: {},
    theme: "light",
    on(name, fn) {
      window.addEventListener("stage:param", (e) => e.detail.name === name && fn(e.detail.value));
      if (name in this.params) fn(this.params[name]);
    },
    onTheme(fn) {
      window.addEventListener("stage:theme", (e) => fn(e.detail.theme));
      fn(this.theme);
    },
    onReplay(fn) {
      window.addEventListener("stage:replay", fn);
    },
  };

  for (const [k, v] of new URLSearchParams(location.search)) {
    window.stage.params[k] = v;
    apply(k, v);
  }

  window.addEventListener("message", (e) => {
    const d = e.data;
    if (!d || typeof d !== "object") return;
    if (d.type === "dp:set" && typeof d.name === "string") {
      window.stage.params[d.name] = String(d.value);
      apply(d.name, String(d.value));
    } else if (d.type === "dp:theme" && typeof d.theme === "string") {
      window.stage.params.theme = d.theme;
      applyTheme(d.theme);
      window.dispatchEvent(new CustomEvent("stage:param", { detail: { name: "theme", value: d.theme } }));
    } else if (d.type === "dp:replay") {
      window.dispatchEvent(new Event("stage:replay"));
    }
  });

  // 处于卡片墙内时：点击组件四周空白区域直接通知父页原地放大（拖动滑块/面板甩出不误触）
  if (window.parent !== window) {
    const isAir = (el) =>
      el === document.body ||
      el === document.documentElement ||
      (el instanceof HTMLElement && el.classList.contains("hero-zone"));
    let downAir = false;
    let downX = 0;
    let downY = 0;
    document.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) {
        downAir = false;
        return;
      }
      downAir = isAir(e.target);
      downX = e.clientX;
      downY = e.clientY;
    }, true);
    document.addEventListener("click", (e) => {
      if (!downAir || !isAir(e.target)) return;
      downAir = false;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      window.parent.postMessage({ type: "dp:open-stage" }, "*");
    });
  }
})();
