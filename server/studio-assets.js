// studio-assets.js — 只读扫描本机创作与感官资产，为 Studio 统一入口提供结构化清单。
// 不移动、不修改任何原始文件；在仓库 snapshot 测试环境找不到同级目录时平滑返回空数组。
import fs from "node:fs";
import path from "node:path";

/** 根据 Design note 根目录推导同级工作区根，并给出只读白名单挂载映射（优先读 Design note/studio-vault/） */
export function resolveStudioMounts(designNotesRoot) {
  const notesRoot = path.resolve(designNotesRoot);
  const workspaceRoot = process.env.STUDIO_WORKSPACE_PATH
    ? path.resolve(process.env.STUDIO_WORKSPACE_PATH)
    : path.dirname(notesRoot);
  const compsRoot = path.join(workspaceRoot, "AI组件工作流库", "components");
  const vaultRoot = path.join(notesRoot, "studio-vault");

  const pickDir = (...dirs) => {
    for (const d of dirs) {
      if (d && fs.existsSync(d) && fs.statSync(d).isDirectory()) return path.resolve(d);
    }
    return null;
  };

  const candidateLists = {
    gallery: [path.join(vaultRoot, "gallery"), path.join(compsRoot, "visual-asset-gallery")],
    styles: [path.join(vaultRoot, "styles"), path.join(compsRoot, "visual-style-library")],
    prototypes: [path.join(vaultRoot, "prototypes"), path.join(compsRoot, "html-design-prototypes")],
    workbench: [path.join(vaultRoot, "workbench"), path.join(workspaceRoot, "设计工作台")],
    voices: [path.join(vaultRoot, "voices"), path.join(workspaceRoot, "音色")],
    motion: [path.join(vaultRoot, "motion"), path.join(compsRoot, "motion-grammar")],
    aesthetic: [path.join(vaultRoot, "aesthetic"), path.join(compsRoot, "aesthetic-design-lab")],
    gsap: [path.join(vaultRoot, "gsap"), path.join(compsRoot, "gsap-animation")],
    manuals: [path.join(vaultRoot, "manuals")],
  };

  const mounts = {};
  for (const [key, list] of Object.entries(candidateLists)) {
    const hit = pickDir(...list);
    if (hit) mounts[key] = hit;
  }
  return { notesRoot, workspaceRoot, compsRoot, vaultRoot, mounts };
}

function readTextSafe(file, maxChars = 24000) {
  try {
    if (!fs.existsSync(file)) return "";
    const txt = fs.readFileSync(file, "utf8");
    return txt.length > maxChars ? txt.slice(0, maxChars) + "\n\n...(内容较长，完整内容请打开原文件查看)" : txt;
  } catch {
    return "";
  }
}

function stripFrontmatter(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: md };
  const meta = {};
  let currentListKey = null;
  for (const line of m[1].split(/\r?\n/)) {
    const item = line.match(/^\s+-\s+(.+)$/);
    if (item && currentListKey) {
      meta[currentListKey].push(item[1].trim().replace(/^["']|["']$/g, ""));
      continue;
    }
    currentListKey = null;
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1].trim();
    const val = kv[2].trim();
    if (!val) {
      meta[key] = [];
      currentListKey = key;
    } else {
      meta[key] = val.replace(/^["']|["']$/g, "");
    }
  }
  return { meta, body: md.slice(m[0].length) };
}

function firstParagraph(md) {
  for (const block of md.split(/\r?\n\s*\r?\n/)) {
    const t = block.trim();
    if (!t || t.startsWith("#") || t.startsWith("```") || t.startsWith("---") || t.startsWith("|")) continue;
    const clean = t.replace(/^[-*]\s+/, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
    if (clean.length >= 12) return clean.slice(0, 140);
  }
  return "";
}

function extractHeadingTitle(md, fallback) {
  const m = md.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : fallback;
}

function extractFirstCodeBlock(md, headingPattern) {
  const idx = headingPattern ? md.search(headingPattern) : 0;
  const slice = idx >= 0 ? md.slice(idx) : md;
  const m = slice.match(/```[a-zA-Z0-9_-]*\r?\n([\s\S]*?)```/);
  return m ? m[1].trim() : "";
}

function extractBulletValue(md, label) {
  const re = new RegExp(`^[-*]\\s*(?:\\*\\*)?${label}(?:\\*\\*)?[：:]\\s*(.+)$`, "m");
  const m = md.match(re);
  return m ? m[1].trim() : "";
}

function extractSectionParagraph(md, heading) {
  const re = new RegExp(`^##\\s+${heading}\\s*$`, "m");
  const idx = md.search(re);
  if (idx < 0) return "";
  const rest = md.slice(idx).replace(/^##[^\n]*\n+/, "");
  const nextSec = rest.search(/^##\s+/m);
  return firstParagraph(nextSec >= 0 ? rest.slice(0, nextSec) : rest);
}

function toUrl(...parts) {
  return "/" + parts.map((p) => p.split("/").map(encodeURIComponent).join("/")).join("/");
}

export function workThumbSlug(id) {
  return String(id ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** 1. 作品：旗舰产品样板、整页样例、HTML 原型、已构建静态复刻、动效成片、海报墙、工程引用 */
function collectWorks({ notesRoot, workspaceRoot, mounts }) {
  const works = [];

  // 1.0 Studio 自家组件拼装的旗舰产品样板（排首位）
  const showcaseAbs = path.join(notesRoot, "living", "showcase", "index.html");
  if (fs.existsSync(showcaseAbs)) {
    works.push({
      id: "showcase:ai-reading-workbench",
      title: "AI 阅读工作台 · 组件组合样板",
      kind: "产品样板",
      media: "html",
      url: "/living/showcase/index.html",
      absPath: showcaseAbs,
      summary: "用 Studio 里的 13 个交互组件与内置界面音效直接拼出的阅读工作台，演示深浅色同步、流式追问、引用核对与可撤销清单。",
      palette: ["#F6F6F3", "#17181A", "#2F6B4F"],
      tags: ["官方样板", "13 组件", "AI 阅读", "界面音效"],
      sourceLabel: "Studio 官方样板",
    });
  }

  // 1a. visual-asset-gallery 整页样例（Takram 系列 + 流体玻璃材质演示）
  if (mounts.gallery) {
    const showcases = [
      { file: "showcases/website-homepage/homepage-takram.html", title: "Alex Chen 个人主页", sub: "整页样例", summary: "瑞士编辑风独立开发者主页，大字号衬线标题配结构化网格留白。", palette: ["#FAF9F6", "#18181B", "#2563EB"], tags: ["个人站", "Takram"] },
      { file: "showcases/website-saas/saas-takram.html", title: "Meridian 数据分析落地页", sub: "整页样例", summary: "商业智能产品完整落地页，克制数据卡片配清晰的层级留白。", palette: ["#FFFFFF", "#111318", "#0F766E"], tags: ["SaaS", "Takram"] },
      { file: "showcases/website-ai-writing/aiwriting-takram.html", title: "Inkwell AI 写作助手", sub: "整页样例", summary: "编辑体验导向的 AI 写作产品页，展示工作区与辅助改写场景。", palette: ["#FBFBF9", "#17181A", "#C2410C"], tags: ["AI 产品", "Takram"] },
      { file: "showcases/website-devdocs/devdocs-takram.html", title: "Nexus 接口文档站", sub: "整页样例", summary: "双栏 API 文档与示例代码展示模板，强调信息扫描效率。", palette: ["#FFFFFF", "#0F172A", "#4F46E5"], tags: ["文档站", "Takram"] },
      { file: "showcases/website-ai-nav/ainav-takram.html", title: "AI Compass 导航页", sub: "整页样例", summary: "高密度 AI 工具分类索引页面，信息条理清晰不显拥挤。", palette: ["#F8F8F6", "#1C1917", "#0284C7"], tags: ["导航目录", "Takram"] },
      { file: "showcases/infographic/infographic-takram.html", title: "AI 记忆架构信息图", sub: "整页样例", summary: "技术架构与指标并排的宽幅信息图页面，适合分享与汇报。", palette: ["#FAF8F5", "#18181B", "#059669"], tags: ["信息图", "Takram"] },
      { file: "showcases/ppt/ppt-takram.html", title: "GLM-4.7 基准演示页", sub: "整页样例", summary: "基准评测数据可视化幻灯片版式，图表与结论对照呈现。", palette: ["#FFFFFF", "#111827", "#DC2626"], tags: ["演示稿", "Takram"] },
      { file: "showcases/cover/cover-takram.html", title: "Claude Code 文章封面", sub: "整页样例", summary: "高辨识度技术文章封面版式，比例紧凑适合社媒分享图。", palette: ["#F7F6F2", "#141413", "#D97757"], tags: ["封面", "Takram"] },
      { file: "demos/liquid-glass.html", title: "流体玻璃材质系统", sub: "整页样例", summary: "纯 CSS 玻璃折射、1.4px 渐变高光边与暗黑胶片颗粒的完整材质演示。", palette: ["#05050A", "#E0A352", "#FFFFFF"], tags: ["材质", "暗色"] },
    ];
    for (const s of showcases) {
      const abs = path.join(mounts.gallery, s.file);
      if (!fs.existsSync(abs)) continue;
      works.push({
        id: `gallery:${s.file}`,
        title: s.title,
        kind: "整页样例",
        media: "html",
        url: toUrl("studio-assets", "gallery", s.file),
        absPath: abs,
        summary: s.summary,
        palette: s.palette,
        tags: s.tags,
        sourceLabel: "视觉资产库",
      });
    }
  }

  // 1b. html-design-prototypes 活跃原型（已排除需 dev server 的未构建入口）
  if (mounts.prototypes) {
    const protos = [
      { file: "v6_editorial_nexus.html", title: "The Editorial Nexus 个人品牌站", summary: "杂志编排风格的个人主页与作品集原型，兼顾履历叙事与视觉克制。", palette: ["#F7F4EF", "#181818", "#B45309"], tags: ["个人站", "原型"] },
      { file: "gsap-demos/demo-gsap.html", title: "1987 黑色星期一 × AI Agent", summary: "借用报纸拼贴与 GSAP 滚动编排的叙事交互演示稿。", palette: ["#F5E1CD", "#E35342", "#1A1816"], tags: ["GSAP", "叙事页"] },
      { file: "samples/late-night-loop/index.html", title: "Late Night Loop 深夜歌单页", summary: "Lo-fi 唱片与深夜氛围的音乐播放概念界面。", palette: ["#0E1117", "#F59E0B", "#E2E8F0"], tags: ["氛围页", "概念界面"] },
    ];
    for (const p of protos) {
      const abs = path.join(mounts.prototypes, p.file);
      if (!fs.existsSync(abs)) continue;
      works.push({
        id: `proto:${p.file}`,
        title: p.title,
        kind: "原型与复刻",
        media: "html",
        url: toUrl("studio-assets", "prototypes", p.file),
        absPath: abs,
        summary: p.summary,
        palette: p.palette,
        tags: p.tags,
        sourceLabel: "HTML 原型库",
      });
    }
  }

  // 1b2. gsap-animation 独立交互演示
  if (mounts.gsap) {
    const gsapDemo = path.join(mounts.gsap, "demo.html");
    if (fs.existsSync(gsapDemo)) {
      works.push({
        id: "gsap:demo.html",
        title: "GSAP ScrollTrigger 滚动编排演示",
        kind: "原型与复刻",
        media: "html",
        url: toUrl("studio-assets", "gsap", "demo.html"),
        absPath: gsapDemo,
        summary: "暗色滚动叙事、钉住横向滚动与数字递增的 GSAP 实测页面。",
        palette: ["#0A0A0F", "#E8E8EC", "#60A5FA"],
        tags: ["GSAP", "滚动叙事"],
        sourceLabel: "GSAP 动效包",
      });
    }
  }

  // 1c. 设计工作台里已构建好的静态复刻应用（支持直接站内交互预览）
  if (mounts.workbench) {
    const replicas = [
      { file: "ncdai-bizcard-replica/replication/dist/index.html", title: "折叠名片开合复刻（ncdai）", summary: "双面板铰链与差异化亮度衰减的 3D 折叠名片交互成品，可直接点击开合体验。", palette: ["#09090B", "#FAFAFA", "#71717A"], tags: ["复刻", "3D 折叠"] },
      { file: "jackiezhang-replica/index.html", title: "Jackie Zhang 拼贴作品集复刻", summary: "番茄红大色块、米纸便签与手写导览的反 SaaS 个人作品集完整复刻页。", palette: ["#000000", "#F2E3CF", "#E35342"], tags: ["作品集", "拼贴美学"] },
      { file: "app/dist/index.html", title: "DESK 桌面工作区复刻", summary: "还原 House of van Schneider 的桌面质感与多层窗口交互细节。", palette: ["#F4F2EE", "#17181A", "#D97706"], tags: ["复刻", "交互工作区"] },
      { file: "app-dd/dist/index.html", title: "Devouring Details 交互拆解", summary: "围绕微交互手感、物理惯性与视觉反馈构建的互动复刻页。", palette: ["#111111", "#F5F5F5", "#3B82F6"], tags: ["复刻", "微交互"] },
      { file: "app-lochieaxon/dist/index.html", title: "Blob Friend 流体互动伙伴", summary: "对指针有呼吸与追随反应的柔软流体角色实验。", palette: ["#FAF9F5", "#1F2937", "#EC4899"], tags: ["复刻", "流体物理"] },
      { file: "app-yui540/dist/index.html", title: "CSS Animation Reel 动效卷轴", summary: "纯 CSS 时序编排与几何节奏组成的动态图形演示。", palette: ["#0D0D12", "#F43F5E", "#FACC15"], tags: ["复刻", "动态图形"] },
      { file: "opus5-replica/app/dist/index.html", title: "Opus 5 概念页复刻", summary: "高对比排版与节奏化转场的品牌发布页复刻。", palette: ["#0A0A0C", "#FFFFFF", "#10B981"], tags: ["复刻", "发布页"] },
      { file: "out-x-woo/app/dist/index.html", title: "Based v3 产品展示复刻", summary: "简洁硬件与软件结合的产品展示落地页复刻。", palette: ["#F8FAFC", "#0F172A", "#6366F1"], tags: ["复刻", "产品页"] },
    ];
    for (const r of replicas) {
      const abs = path.join(mounts.workbench, r.file);
      if (!fs.existsSync(abs)) continue;
      works.push({
        id: `wb:${r.file}`,
        title: r.title,
        kind: "原型与复刻",
        media: "html",
        url: toUrl("studio-assets", "workbench", r.file),
        absPath: abs,
        summary: r.summary,
        palette: r.palette,
        tags: r.tags,
        sourceLabel: "设计工作台",
      });
    }

    // 1d. 动效成片：ui-morph-kit（3 套主题 720p/1440p，预览优先轻量 720p 或 1440p）
    const morphs = [
      { file: "ui-morph-kit/out/ink-bw/ink-bw-720.mp4", hdFile: "ui-morph-kit/out/ink-bw/ink-bw-1440.mp4", title: "单一形状 UI 变形 · 黑白墨线", summary: "单个容器 28 拍不剪切连贯变形为 11 种界面组件（黑白主题）。", palette: ["#FFFFFF", "#111111", "#888888"], tags: ["UI 变形", "黑白"] },
      { file: "ui-morph-kit/out/warm-accent/warm-accent-720.mp4", hdFile: "ui-morph-kit/out/warm-accent/warm-accent-1440.mp4", title: "单一形状 UI 变形 · 暖纸橙", summary: "同套 28 拍 UI 变形引擎的暖纸与陶橙强调配色成片。", palette: ["#F8F4EC", "#D97757", "#1F1D1B"], tags: ["UI 变形", "暖纸"] },
      { file: "ui-morph-kit/out/dark-mono/dark-mono-720.mp4", hdFile: "ui-morph-kit/out/dark-mono/dark-mono-1440.mp4", title: "单一形状 UI 变形 · 暗底等宽", summary: "暗色终端质感配等宽字体的 UI 变形演示成片。", palette: ["#0F1014", "#E5E7EB", "#22C55E"], tags: ["UI 变形", "暗色"] },
    ];
    for (const m of morphs) {
      const abs = path.join(mounts.workbench, m.file);
      if (!fs.existsSync(abs)) continue;
      const hdAbs = path.join(mounts.workbench, m.hdFile);
      works.push({
        id: `morph:${m.file}`,
        title: m.title,
        kind: "动效成片",
        media: "video",
        url: toUrl("studio-assets", "workbench", m.file),
        hdUrl: fs.existsSync(hdAbs) ? toUrl("studio-assets", "workbench", m.hdFile) : null,
        absPath: fs.existsSync(hdAbs) ? hdAbs : abs,
        summary: m.summary,
        palette: m.palette,
        tags: m.tags,
        sourceLabel: "ui-morph-kit",
      });
    }

    // 1e. 设计工作台精选录屏终版（只挑 final / take3 / cut，不堆草稿）
    const recs = [
      { file: "recordings/desk-demo-cut.mp4", title: "DESK 交互全流程精剪", summary: "窗口层叠、悬停与切换节奏的精剪演示视频。", tags: ["录屏", "桌面交互"] },
      { file: "recordings/d5-fixed-spine-final.mp4", title: "侧边脊柱导航终版录屏", summary: "滚轮定位与悬停微放大的最终验收成片。", tags: ["录屏", "导航"] },
      { file: "recordings/d2-menu-final.mp4", title: "弹出菜单手感终版录屏", summary: "展开曲线与聚焦态切换的实机录制。", tags: ["录屏", "菜单"] },
      { file: "recordings/d4-judge-card.mp4", title: "评审卡片切换录屏", summary: "卡片状态反馈与排版节奏录屏参考。", tags: ["录屏", "卡片"] },
      { file: "recordings/d1-row-hover-take3.mp4", title: "列表行悬停高亮录屏", summary: "高频列表移动时的无拖影高亮反馈。", tags: ["录屏", "列表"] },
      { file: "recordings/d3-entrance.mp4", title: "首屏入场编排录屏", summary: "错峰进场节奏与留白停顿的实录样本。", tags: ["录屏", "入场"] },
    ];
    for (const rc of recs) {
      const abs = path.join(mounts.workbench, rc.file);
      if (!fs.existsSync(abs)) continue;
      works.push({
        id: `rec:${rc.file}`,
        title: rc.title,
        kind: "动效成片",
        media: "video",
        url: toUrl("studio-assets", "workbench", rc.file),
        absPath: abs,
        summary: rc.summary,
        palette: ["#17181A", "#E5E7EB", "#2F6B4F"],
        tags: rc.tags,
        sourceLabel: "工作台录屏",
      });
    }
  }

  // 1f. motion-grammar Remotion 成片
  if (mounts.motion) {
    const videos = [
      { file: "output/economist.mp4", title: "经济学人风数据叙事成片", summary: "Remotion 程序化生成的刊物数据图表与字幕节奏样片。", tags: ["Remotion", "数据叙事"] },
      { file: "output/teaching.mp4", title: "教学动画引擎样片", summary: "概念拆解与步骤递进的教学视频代码模板输出。", tags: ["Remotion", "教学动画"] },
      { file: "output/glitch-demo.mp4", title: "故障风文字矩阵演示", summary: "字符跳动、扫描线与高对比转场的程序化视频模板。", tags: ["Remotion", "故障风"] },
    ];
    for (const v of videos) {
      const abs = path.join(mounts.motion, v.file);
      if (!fs.existsSync(abs)) continue;
      works.push({
        id: `motion:${v.file}`,
        title: v.title,
        kind: "动效成片",
        media: "video",
        url: toUrl("studio-assets", "motion", v.file),
        absPath: abs,
        summary: v.summary,
        palette: ["#111318", "#EF4444", "#F5F5F4"],
        tags: v.tags,
        sourceLabel: "motion-grammar",
      });
    }
  }

  // 自动挂载已预生成的高清静态真实缩略图（零卡顿替代灰线框占位图）
  const thumbDir = path.join(notesRoot, "living", "_stage", "work-thumbs");
  for (const w of works) {
    if (w.media !== "html") continue;
    const slug = workThumbSlug(w.id);
    const thumbFile = `${slug}.jpg`;
    if (fs.existsSync(path.join(thumbDir, thumbFile))) {
      w.thumbUrl = `/living/_stage/work-thumbs/${thumbFile}`;
    }
  }

  return works;
}

/** 2. 风格：配色令牌（解析旧视觉画廊 + 桌面暖纸外观）、11 套视觉风格样本、6 张样本卡 */
function collectStyles({ compsRoot, mounts }) {
  const tokens = [];
  const styles = [];
  const sampleCards = [];

  // 2a. 桌面客户端已定稿暖纸外观令牌
  const desktopReadme = path.join(compsRoot, "desktop-client-appearance", "README.md");
  if (fs.existsSync(desktopReadme)) {
    tokens.push({
      id: "token:warm-paper-desktop",
      name: "桌面客户端 · 暖纸与今楷",
      summary: "已定稿的四端共享桌面视觉体系：75% 暖纸底、更实的浮层卡片与 ChillDIN + 仓耳今楷混排。",
      swatches: [
        { color: "#f8f6f3", label: "窗口实色" },
        { color: "#fcfbf9", label: "浮层卡片" },
        { color: "#f5f3ef", label: "侧栏" },
        { color: "#D97757", label: "发送强调" },
        { color: "#20274E", label: "深靛文字" },
      ],
      specs: [
        ["中文正文字体", "仓耳今楷 TsangerJinKai02"],
        ["拉丁与数字", "ChillDIN（合成族 ChillDIN JinKai）"],
        ["窗口纸面", "rgba(245, 243, 239, 0.75) → 实色 #f8f6f3"],
        ["卡片与菜单", "rgba(252, 251, 249, 0.92) → 实色 #fcfbf9"],
      ],
      cssVars: `:root {\n  --paper-window: rgba(245, 243, 239, 0.75);\n  --paper-solid: #f8f6f3;\n  --paper-surface: #fcfbf9;\n  --paper-sidebar: #f5f3ef;\n  --accent-send: #D97757;\n  --ink-indigo: #20274E;\n  --font-ui: "ChillDIN JinKai", "ChillDIN", "TsangerJinKai02", sans-serif;\n}`,
      absPath: desktopReadme,
    });
  }

  // 2b. 解析 visual-asset-gallery/index.html 里的 6 套设计令牌卡
  if (mounts.gallery) {
    const galleryHtml = readTextSafe(path.join(mounts.gallery, "index.html"), 60000);
    const secStart = galleryHtml.indexOf('<div class="token-grid">');
    const secEnd = secStart >= 0 ? galleryHtml.indexOf("</section>", secStart) : -1;
    const tokenSection = secStart >= 0 ? galleryHtml.slice(secStart, secEnd >= 0 ? secEnd : undefined) : "";
    const blocks = tokenSection.split('<div class="token-card">').slice(1);
    for (const block of blocks) {
      const name = (block.match(/<div class="name">([\s\S]*?)<\/div>/)?.[1] ?? "").replace(/<[^>]+>/g, "").trim();
      if (!name) continue;
      const swatches = [];
      const swRe = /style="background:([^;"]+)(?:;[^"]*)?"[^>]*data-label="([^"]*)"/g;
      let sm;
      while ((sm = swRe.exec(block)) !== null) {
        swatches.push({ color: sm[1].trim(), label: sm[2].trim() });
      }
      const varsRaw = (block.match(/<div class="vars">([\s\S]*?)<\/div>/)?.[1] ?? "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const specs = varsRaw.map((line) => {
        const kv = line.match(/^(--[\w-]+)\s+(.+)$/);
        return kv ? [kv[1], kv[2]] : ["说明", line];
      });
      const cssLines = specs.filter(([k]) => k.startsWith("--")).map(([k, v]) => `  ${k}: ${v.split(/\s+/)[0]};`);
      const slugBase = name.split(/[·\s]+/)[0].toLowerCase().replace(/[^a-z0-9_-]/g, "") || `set-${tokens.length + 1}`;
      tokens.push({
        id: `token:${slugBase}`,
        name,
        summary: specs.filter(([k]) => k === "说明").map(([, v]) => v).join("；") || specs.slice(0, 3).map(([k, v]) => `${k} ${v}`).join(" · "),
        swatches,
        specs,
        cssVars: cssLines.length ? `:root {\n${cssLines.join("\n")}\n}` : varsRaw.join("\n"),
        absPath: path.join(mounts.gallery, "index.html"),
      });
    }

    // 2c. visual-asset-gallery/reference/samples 6 张样本卡
    const CARD_META = {
      "样本_GitHub开源项目仓库界面": {
        title: "开源项目仓库界面",
        group: "页面与界面",
        useCase: "开发工具 · 仓库与文档页",
        summary: "清爽代码仓库层级、清晰状态徽标与高可读文件树排版参考。",
      },
      "样本_协作会议白板界面": {
        title: "协作会议白板界面",
        group: "页面与界面",
        useCase: "协作工具 · 白板与看板",
        summary: "轻量化节点卡片、问题分组与多人标注区的清晰画布布局。",
      },
      "样本_赛璐璐AI角色参考图_ChatGPT与Codex": {
        title: "赛璐璐 AI 双角色设定",
        group: "角色与头像",
        useCase: "品牌人格 · 角色对照图",
        summary: "赛璐璐明快上色与左右对照构图，把不同产品定位转译成服装与道具人格。",
      },
      "样本_手绘社论插画_人类与机器人共写": {
        title: "手绘社论插画 · 人机共写",
        group: "插画、封面与图表",
        useCase: "文章头图 · AI 产品配图",
        summary: "暖黄纸纹底配粗黑手绘线条与低饱和平涂，轻松表达人机并肩研究与写作。",
      },
      "样本_复古CRT企业宣传播报帧": {
        title: "复古 CRT 机构播报帧",
        group: "插画、封面与图表",
        useCase: "概念海报 · 视频片头帧",
        summary: "冷白机构背景、底部红条字幕与扫描线质感，呈现旧时代研究机构播报氛围。",
      },
      "样本_Agent记忆外化技术架构图": {
        title: "极简技术架构与概念图",
        group: "插画、封面与图表",
        useCase: "技术文章 · 系统机制图",
        summary: "克制留白加高亮概念框的极简技术图式，适合解释 Agent 记忆与系统流程。",
      },
    };
    const samplesDir = path.join(mounts.gallery, "reference", "samples");
    if (fs.existsSync(samplesDir)) {
      for (const f of fs.readdirSync(samplesDir).sort()) {
        if (!f.endsWith(".md")) continue;
        const abs = path.join(samplesDir, f);
        const raw = readTextSafe(abs, 16000);
        const { meta, body } = stripFrontmatter(raw);
        const slug = f.replace(/\.md$/, "");
        const preset = CARD_META[slug];
        const title = preset?.title || extractHeadingTitle(body, slug.replace(/^样本_/, "")).replace(/^样本[：:_\s]*/, "").replace(/_/g, " · ");
        const prompt = extractFirstCodeBlock(body, /Prompt|提示词/i) || extractFirstCodeBlock(body);
        const rawTags = Array.isArray(meta.tags)
          ? meta.tags
          : typeof meta.tags === "string"
            ? meta.tags.replace(/[\[\]]/g, "").split(/[,，]/)
            : [];
        const tags = rawTags.map((t) => t.trim()).filter((t) => t && t !== "视觉库").slice(0, 4);
        const summary = preset?.summary || meta.summary || extractBulletValue(body, "定位") || firstParagraph(body) || "可直接复用的画面语言与出图提示词参考。";
        sampleCards.push({
          id: `card:${f}`,
          slug,
          title,
          group: preset?.group || "插画、封面与图表",
          useCase: preset?.useCase || tags.slice(0, 2).join(" · ") || "出图参考",
          category: "提示词模板",
          formula: tags.length ? tags.join(" + ") : "出图参考",
          summary,
          tags: tags.length ? tags : ["提示词"],
          prompt,
          styleMd: body.trim(),
          qaMd: "",
          absPath: abs,
        });
      }
    }
  }

  // 2d. visual-style-library/samples 11 套结构化风格提示词模板
  const STYLE_META = {
    "adaline-evidence-loop-landing": {
      title: "Adaline 证据闭环落地页",
      group: "页面与界面",
      useCase: "AI 产品官网 · 企业落地页",
      summary: "暖米白纸底配深绿排版、大字短标题与克制的深色产品截图，突出安静可信的工程气质。",
    },
    "cinematic-space-landing-page": {
      title: "暗黑太空电影感落地页",
      group: "页面与界面",
      useCase: "科技发布页 · 沉浸式官网",
      summary: "深空黑视频背景配磨砂玻璃胶囊、1.4px 高光微边框与衬线双字体排版。",
    },
    "liquid-glass-five-section-landing-page": {
      title: "流体玻璃五段式落地页",
      group: "页面与界面",
      useCase: "品牌官网 · 长滚动展示页",
      summary: "暗金环境光叠胶片微粒，用悬浮透明玻璃卡串联理念、视频与服务矩阵。",
    },
    "liquid-webgl-hero": {
      title: "WebGL 流体光场首屏",
      group: "页面与界面",
      useCase: "产品首屏 · 创意落地页",
      summary: "全屏流动渐变光场配巨幅紧凑标题与顶部玻璃胶囊导航，拉满第一屏氛围感。",
    },
    jackiezhang: {
      title: "Jackie Zhang 拼贴作品集",
      group: "页面与界面",
      useCase: "个人主页 · 反 SaaS 作品集",
      summary: "纯黑底撞番茄红大色块，穿插米纸便签卡片、衬线主标与手写导航。",
    },
    "knowledge-constellation-onboarding": {
      title: "知识星图引导页",
      group: "页面与界面",
      useCase: "学习产品 · 首次引导流",
      summary: "浅色星尘留白底配 SVG 节点连线与紫色脉冲高亮，把知识结构画成可探索的星图。",
    },
    "ascii-avatar-console": {
      title: "ASCII 角色控制台",
      group: "角色与头像",
      useCase: "角色生成器 · 终端风界面",
      summary: "暗色实验台底配 5×3 字符头像网格、青蓝选中态与能量滑杆，带硬件工具质感。",
    },
    "polaroid-night-portrait": {
      title: "夜晚拍立得人像卡",
      group: "角色与头像",
      useCase: "个人名片 · 头像 · 日记卡",
      summary: "白色拍立得相纸框住夜景咖啡座人像，冷色环境光碰暖黄招牌与轻微胶片颗粒。",
    },
    "elemental-creature-evolution-roster": {
      title: "元素精灵进化阵容图",
      group: "角色与头像",
      useCase: "角色设定 · 能力阶梯图",
      summary: "干净白底配日系角色设定，从低阶可爱到高阶华丽，用元素色区分能力进阶。",
    },
    "pixel-fighter-roster": {
      title: "像素战斗角色阵容",
      group: "角色与头像",
      useCase: "角色合集 · 像素风海报",
      summary: "白底像素与手绘混合质感、强轮廓线与动态战斗姿态，适合多角色并列展示。",
    },
    "retro-funk-space-voyage-cover": {
      title: "复古太空放克封面",
      group: "插画、封面与图表",
      useCase: "歌单封面 · 播客与专辑图",
      summary: "沙金配黑青双色、斜切地平线与 70 年代放克唱片字体，带年代感的太空氛围。",
    },
  };
  if (mounts.styles) {
    const samplesDir = path.join(mounts.styles, "samples");
    if (fs.existsSync(samplesDir)) {
      for (const slug of fs.readdirSync(samplesDir).sort()) {
        const dir = path.join(samplesDir, slug);
        if (!fs.statSync(dir).isDirectory() || slug.startsWith(".")) continue;
        const stylePath = path.join(dir, "STYLE.md");
        if (!fs.existsSync(stylePath)) continue;
        const styleMd = readTextSafe(stylePath, 16000);
        const promptMd = readTextSafe(path.join(dir, "PROMPT.md"), 12000);
        const qaMd = readTextSafe(path.join(dir, "QA.md"), 10000);
        const preset = STYLE_META[slug];
        const cnName = preset?.title || extractBulletValue(styleMd, "中文名") || slug;
        const typeStr = extractBulletValue(styleMd, "类型");
        const fitStr = extractBulletValue(styleMd, "适合项目");
        const narrative = preset?.summary || extractBulletValue(styleMd, "叙事功能") || extractSectionParagraph(styleMd, "叙事功能");
        const formula = extractFirstCodeBlock(styleMd, /视觉公式/);
        const promptSnippet = extractFirstCodeBlock(promptMd) || promptMd.trim();
        const extraFiles = fs
          .readdirSync(dir)
          .filter((x) => !["STYLE.md", "PROMPT.md", "QA.md"].includes(x) && !x.startsWith("."));
        const hexes = [...new Set((styleMd + "\n" + promptMd).match(/#[0-9a-fA-F]{6}\b/g) ?? [])].slice(0, 5);
        styles.push({
          id: `style:${slug}`,
          slug,
          title: cnName,
          group: preset?.group || "页面与界面",
          useCase: preset?.useCase || (fitStr ? fitStr.split(/[、,，]/).slice(0, 2).join(" · ") : "风格参考"),
          category: "提示词模板",
          formula: formula || typeStr || slug,
          summary: narrative || fitStr || "可直接复用的视觉风格规范与出图提示词。",
          fit: fitStr,
          tags: typeStr ? typeStr.split(/[\/、,，]/).map((s) => s.trim()).filter(Boolean).slice(0, 4) : ["提示词"],
          palette: hexes,
          extraFiles,
          prompt: promptSnippet,
          promptFull: promptMd.trim(),
          styleMd: styleMd.trim(),
          qaMd: qaMd.trim(),
          absPath: dir,
        });
      }
    }
  }

  return { tokens, styles, sampleCards };
}

/** 3. 声音：音色/ 目录全部本地音频样本 */
function collectAudio({ mounts }) {
  const tracks = [];
  if (!mounts.voices) return tracks;
  const exts = new Set([".mp3", ".wav", ".m4a", ".ogg", ".flac"]);
  for (const f of fs.readdirSync(mounts.voices).sort()) {
    if (f.startsWith(".")) continue;
    const ext = path.extname(f).toLowerCase();
    if (!exts.has(ext)) continue;
    const abs = path.join(mounts.voices, f);
    const stat = fs.statSync(abs);
    if (!stat.isFile()) continue;
    const baseName = f.slice(0, -ext.length);
    const group = baseName.includes("shangqiuzi")
      ? "上秋子"
      : baseName.includes("克隆")
        ? "自建克隆"
        : "预设参考";
    tracks.push({
      id: `voice:${f}`,
      name: baseName.replace(/_+/g, " ").replace(/\s+/g, " ").trim(),
      file: f,
      format: ext.slice(1).toUpperCase(),
      sizeBytes: stat.size,
      group,
      url: toUrl("studio-assets", "voices", f),
      absPath: abs,
    });
  }
  return tracks;
}

/** 3b. 纯 Web Audio 程序化界面音效库（与网页端共用 living/_stage/dp-ui-sounds.js） */
function buildSingleSoundSnippet(sound) {
  const fnName = "play" + sound.id.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
  const hasNoise = (sound.voices ?? []).some((v) => v.type === "noise");
  const lines = [
    `// ${sound.name}（${sound.id}，${sound.durationMs}ms）: ${sound.when}`,
    `let _ctx;`,
    `export function ${fnName}(volume = 0.45) {`,
    `  const Ctx = window.AudioContext || window.webkitAudioContext;`,
    `  if (!Ctx) return;`,
    `  _ctx ||= new Ctx();`,
    `  if (_ctx.state === "suspended") _ctx.resume();`,
    `  const now = _ctx.currentTime + 0.002;`,
    `  const bus = _ctx.createGain();`,
    `  bus.gain.setValueAtTime(volume, _ctx.currentTime);`,
    `  bus.connect(_ctx.destination);`,
  ];
  if (hasNoise) {
    lines.push(
      `  const nBuf = _ctx.createBuffer(1, Math.floor(_ctx.sampleRate * 0.12), _ctx.sampleRate);`,
      `  const nData = nBuf.getChannelData(0);`,
      `  for (let i = 0; i < nData.length; i++) nData[i] = Math.random() * 2 - 1;`
    );
  }
  for (const v of sound.voices ?? []) {
    const t0 = v.delay ? `now + ${v.delay}` : "now";
    const t1 = `${t0} + ${v.dur}`;
    lines.push(`  {`);
    lines.push(`    const g = _ctx.createGain();`);
    lines.push(`    g.gain.setValueAtTime(0.0001, ${t0});`);
    lines.push(`    g.gain.linearRampToValueAtTime(${v.gain}, ${t0} + ${Math.min(0.004, +(v.dur * 0.25).toFixed(4))});`);
    lines.push(`    g.gain.exponentialRampToValueAtTime(0.0001, ${t1});`);
    lines.push(`    g.connect(bus);`);
    if (v.type === "tone") {
      lines.push(`    const o = _ctx.createOscillator();`);
      lines.push(`    o.type = "${v.wave ?? "sine"}";`);
      lines.push(`    o.frequency.setValueAtTime(${v.f0}, ${t0});`);
      if (Math.abs((v.f1 ?? v.f0) - v.f0) > 0.5) {
        lines.push(`    o.frequency.exponentialRampToValueAtTime(${v.f1}, ${t1});`);
      }
      if (v.filterFreq) {
        lines.push(
          `    const f = _ctx.createBiquadFilter();`,
          `    f.type = "lowpass";`,
          `    f.frequency.setValueAtTime(${v.filterFreq}, ${t0});`,
          `    o.connect(f);`,
          `    f.connect(g);`
        );
      } else {
        lines.push(`    o.connect(g);`);
      }
      lines.push(`    o.start(${t0});`, `    o.stop(${t1} + 0.015);`);
    } else {
      lines.push(
        `    const s = _ctx.createBufferSource();`,
        `    s.buffer = nBuf;`,
        `    const f = _ctx.createBiquadFilter();`,
        `    f.type = "${v.filter ?? "bandpass"}";`,
        `    f.frequency.setValueAtTime(${v.freq}, ${t0});`
      );
      if (v.freqEnd) lines.push(`    f.frequency.exponentialRampToValueAtTime(${v.freqEnd}, ${t1});`);
      if (v.q) lines.push(`    f.Q.setValueAtTime(${v.q}, ${t0});`);
      lines.push(`    s.connect(f);`, `    f.connect(g);`, `    s.start(${t0});`, `    s.stop(${t1} + 0.015);`);
    }
    lines.push(`  }`);
  }
  lines.push(`}`);
  return lines.join("\n");
}

function collectUiSounds({ notesRoot }) {
  const modPath = path.join(notesRoot, "living", "_stage", "dp-ui-sounds.js");
  if (!fs.existsSync(modPath)) return { modulePath: null, moduleUrl: null, source: "", items: [] };
  const source = fs.readFileSync(modPath, "utf8");
  const m = source.match(/\/\*@sounds-start\*\/([\s\S]*?)\/\*@sounds-end\*\//);
  if (!m) return { modulePath: modPath, moduleUrl: "/living/_stage/dp-ui-sounds.js", source, items: [] };
  try {
    const parsed = JSON.parse(m[1]);
    const items = parsed.map((s) => ({
      ...s,
      snippet: buildSingleSoundSnippet(s),
    }));
    return {
      modulePath: modPath,
      moduleUrl: "/living/_stage/dp-ui-sounds.js",
      source,
      items,
    };
  } catch {
    return { modulePath: modPath, moduleUrl: "/living/_stage/dp-ui-sounds.js", source, items: [] };
  }
}

/** 4. 实战界面套件：AI组件工作流库里的 6 个前端与视觉相关多文件套件（只索引，不搬家） */
function collectUiKits({ compsRoot }) {
  const defs = [
    {
      dir: "web-streaming-markdown-ui",
      name: "Web 流式 Markdown 渲染套件",
      kind: "前端源码",
      status: "已验证",
      summary: "面向 Web 与 Chrome 扩展的防闪烁流式渲染方案：块冻结、增量解析、rAF 阻尼滚动与选区保持，含可直接复用的 TypeScript 源码与 Chromium 基准。",
      tags: ["TypeScript", "流式输出", "防闪烁"],
    },
    {
      dir: "product-onboarding-tour",
      name: "产品首次引导（聚光巡览）",
      kind: "React 模板",
      status: "已验证",
      summary: "聚光高亮加场景提示的首次使用引导模板，已在真实产品里端到端跑通，避免打断用户主任务。",
      tags: ["React", "新手引导", "聚光遮罩"],
    },
    {
      dir: "desktop-client-appearance",
      name: "桌面 AI 客户端暖纸与字体外观",
      kind: "外观规范",
      status: "已定稿",
      summary: "已确认的暖纸底色（#f8f6f3）与 ChillDIN + 仓耳今楷混排规范，附官方槽位、调试端口注入与原生限制判断。",
      tags: ["macOS", "字体", "暖纸主题"],
    },
    {
      dir: "agent-progress-visibility-panel",
      name: "AI 长任务进度显化面板",
      kind: "前后端模板",
      status: "可复用",
      summary: "将后台 Agent 长任务步骤与事件流可视化呈现的事件协议、前端模板与迁移清单。",
      tags: ["Agent 界面", "进度反馈", "事件流"],
    },
    {
      dir: "swift-streaming-chat-ui",
      name: "Apple 端流式对话界面选型",
      kind: "Swift 参考",
      status: "文档参考",
      summary: "针对 iOS / macOS 流式 Markdown 渲染、聊天列表防抢手滚动与可打断动效的开源方案拆解。",
      tags: ["SwiftUI", "流式聊天", "滚动"],
    },
    {
      dir: "agent-ui-ux-knowledge-pack",
      name: "Agent 界面设计规则包",
      kind: "提示词规则",
      status: "可复用",
      summary: "99 条面向 AI 编码的界面与无障碍规则、反模式清单与 25 行速查系统提示词骨架。",
      tags: ["规则集", "无障碍", "提示词"],
    },
  ];
  const kits = [];
  for (const d of defs) {
    const dirPath = path.join(compsRoot, d.dir);
    if (!fs.existsSync(dirPath)) continue;
    const usage = path.join(dirPath, "AGENT_USAGE.md");
    const readme = path.join(dirPath, "README.md");
    const entryPath = fs.existsSync(usage) ? usage : readme;
    kits.push({
      id: `kit:${d.dir}`,
      slug: d.dir,
      name: d.name,
      kind: d.kind,
      status: d.status,
      summary: d.summary,
      tags: d.tags,
      entryPath,
      dirPath,
    });
  }
  return kits;
}

/** 5. 精选排版与拆解笔记：纳入「原则」页阅读器，不塞杂乱草稿 */
function collectCraftNotes({ notesRoot, mounts }) {
  const defs = [
    {
      abs: mounts.aesthetic ? path.join(mounts.aesthetic, "references", "cjk_typography.md") : "",
      title: "中文与中英混排字型排印指南",
      group: "字体与排版",
      summary: "宋体、黑体、楷体的字型配对原则、字重梯度与中英混排呼吸感准则。",
    },
    {
      abs: mounts.aesthetic ? path.join(mounts.aesthetic, "references", "typography_guide.md") : "",
      title: "界面排版层级与网格规范",
      group: "字体与排版",
      summary: "屏显字号比例、行高控制、字距收敛与版式阅读节奏速查。",
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "glaze-macos-design.md"),
      title: "Glaze / Raycast 原生 Mac 工具界面规范",
      group: "产品拆解",
      summary: "桌面工具的信息层级、快捷键密度、窗口质感与原生控件取舍（长期保留参考）。",
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "ncdai-bizcard-fold.md"),
      title: "折叠名片 3D 开合机制标定",
      group: "交互拆解",
      summary: "双面板铰链、sin(θ) 差异化亮度衰减与内容连续性的几何实测笔记。",
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "scroll-story-ink-layers.md"),
      title: "滚动叙事 3D 墨线图层工作流",
      group: "视觉创作",
      summary: "手绘墨线透明图层进 Three.js、镜头轨迹编排与墨滴撕纸转场的完整方法。",
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "ai-assistant-app-redesign.md"),
      title: "AI 助手应用重设计五条约束",
      group: "产品拆解",
      summary: "底色、玻璃、对话首页、设置预览与动效弹簧五项落地规则及真实踩坑复盘。",
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "jackiezhang.co.za.md"),
      title: "反 SaaS 个人站拼贴美学拆解",
      group: "视觉创作",
      summary: "番茄红大色块、米纸便签与手工撕纸质感如何打破千篇一律的模板感。",
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "motion-web.md"),
      title: "页面物理动效案例与成对拉扯验收法",
      group: "交互拆解",
      summary: "软体绳时钟、墨线群集等 7 组动效案例与可验证的交互断言方法。",
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "字体作为视觉语境.md") : "",
      title: "字体作为视觉语境",
      group: "字体与排版",
      summary: "为什么选对字体能直接定下整页的气质，以及不同创作题材的选字思路。",
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "视觉生成提示词的层级语法.md") : "",
      title: "视觉生成提示词的层级语法",
      group: "视觉创作",
      summary: "按主体、构图、光线、材质、媒介分层的出图提示词结构，减少抽卡波动。",
    },
    {
      abs: mounts.workbench ? path.join(mounts.workbench, "ui-morph-reel.md") : "",
      title: "单一形状 28 拍 UI 变形拆解笔记",
      group: "交互拆解",
      summary: "单个容器如何不剪切连贯变形为 11 种界面组件的弹簧参数与镜头节奏笔记。",
    },
    {
      abs: mounts.workbench ? path.join(mounts.workbench, "motion-grammar.md") : "",
      title: "程序化动效语法速记",
      group: "交互拆解",
      summary: "用声明式语法编排镜头、字体节奏与转场的结构思路记录。",
    },
    {
      abs: mounts.manuals ? path.join(mounts.manuals, "nasa_graphics_manual_nhb_1430-2_jan_1976.pdf") : "",
      title: "NASA 1976 经典图形标准手册（PDF）",
      group: "经典规范",
      format: "pdf",
      pdfUrl: toUrl("studio-assets", "manuals", "nasa_graphics_manual_nhb_1430-2_jan_1976.pdf"),
      summary: "美国宇航局 1976 年原版网格、标志、字体与印刷色彩标准手册，品牌与版式设计的经典参照。",
    },
  ];

  const notes = [];
  for (const d of defs) {
    if (!d.abs || !fs.existsSync(d.abs)) continue;
    if (d.format === "pdf") {
      notes.push({
        id: `note:${path.basename(d.abs, ".pdf")}`,
        title: d.title,
        group: d.group,
        format: "pdf",
        pdfUrl: d.pdfUrl,
        summary: d.summary,
        absPath: d.abs,
        content: "",
      });
      continue;
    }
    const raw = readTextSafe(d.abs, 22000);
    const { body } = stripFrontmatter(raw);
    notes.push({
      id: `note:${path.basename(d.abs, ".md")}`,
      title: d.title,
      group: d.group,
      format: "md",
      summary: d.summary,
      absPath: d.abs,
      content: body.trim(),
    });
  }
  return notes;
}

/** 汇总所有本地创作资产（只读、零副作用） */
export function collectStudioAssets(resolved) {
  const ctx = resolveStudioMounts(resolved.root);
  const works = collectWorks(ctx);
  const { tokens, styles, sampleCards } = collectStyles(ctx);
  const audio = collectAudio(ctx);
  const uiSounds = collectUiSounds(ctx);
  const kits = collectUiKits(ctx);
  const notes = collectCraftNotes(ctx);
  return {
    works,
    tokens,
    styles,
    sampleCards,
    audio,
    uiSounds,
    kits,
    notes,
  };
}

export const STUDIO_TYPES = ["token", "work", "audio", "kit", "note", "prompt"];
const DEFAULT_STUDIO_LIMIT = 10;

function flattenStudioIndex(assets) {
  const rows = [];
  for (const tk of assets.tokens) {
    rows.push({
      id: tk.id,
      type: "token",
      title: tk.name,
      subtitle: tk.swatches.map((s) => s.color).join(" "),
      summary: tk.summary,
      path: tk.absPath,
      tags: ["配色", "字体", "令牌", "token", "palette", "color"],
      raw: tk,
      searchTitle: `${tk.id} ${tk.name}`.toLowerCase(),
      searchMeta: ["配色", "字体", "令牌", "token", "palette", "color", ...tk.swatches.map((s) => `${s.label} ${s.color}`)].join(" ").toLowerCase(),
      searchBody: [tk.summary, ...tk.specs.flat(), tk.cssVars].join(" ").toLowerCase(),
    });
  }
  for (const k of assets.kits) {
    rows.push({
      id: k.id,
      type: "kit",
      title: k.name,
      subtitle: `${k.kind} · ${k.status}`,
      summary: k.summary,
      path: k.entryPath,
      tags: k.tags ?? [],
      raw: k,
      searchTitle: `${k.id} ${k.slug} ${k.name}`.toLowerCase(),
      searchMeta: [k.kind, k.status, "套件", "前端", "kit", ...(k.tags ?? [])].join(" ").toLowerCase(),
      searchBody: k.summary.toLowerCase(),
    });
  }
  for (const w of assets.works) {
    rows.push({
      id: w.id,
      type: "work",
      title: w.title,
      subtitle: `${w.kind} · ${w.sourceLabel}`,
      summary: w.summary,
      path: w.absPath,
      previewUrl: w.url ? `http://127.0.0.1:4180${w.url}` : undefined,
      tags: w.tags ?? [],
      raw: w,
      searchTitle: `${w.id} ${w.title}`.toLowerCase(),
      searchMeta: [w.kind, w.media, w.sourceLabel, "作品", "样例", "复刻", "原型", "work", ...(w.tags ?? [])].join(" ").toLowerCase(),
      searchBody: [w.summary, ...(w.palette ?? [])].join(" ").toLowerCase(),
    });
  }
  if (assets.uiSounds?.items?.length) {
    rows.push({
      id: "sound:kit",
      type: "audio",
      title: `纯 Web Audio 界面音效库（${assets.uiSounds.items.length} 音效）`,
      subtitle: "程序化合成 · 零音频文件",
      summary: "单文件零依赖 ES 模块 dp-ui-sounds.js，内含按压、开关、反馈与 AI 流式共 16 个 Web Audio 触觉音效。",
      path: assets.uiSounds.modulePath,
      previewUrl: "http://127.0.0.1:4180/living/index.html#/audio",
      tags: ["音效", "Web Audio", "交互声音", "sound", "sfx", "ui-sounds"],
      raw: { kind: "sound-kit", ...assets.uiSounds },
      searchTitle: "sound:kit dp-ui-sounds web audio 界面音效库 交互音效".toLowerCase(),
      searchMeta: "音效 声音 合成 程序化 触觉 点击 开关 提示音 web audio sound sfx ui audio".toLowerCase(),
      searchBody: assets.uiSounds.items.map((s) => `${s.id} ${s.name} ${s.when}`).join(" ").toLowerCase(),
    });
    for (const s of assets.uiSounds.items) {
      rows.push({
        id: `sound:${s.id}`,
        type: "audio",
        title: `界面音效 · ${s.name}（${s.id}）`,
        subtitle: `${s.group} · ${s.durationMs}ms · Web Audio`,
        summary: s.when,
        path: assets.uiSounds.modulePath,
        previewUrl: "http://127.0.0.1:4180/living/index.html#/audio",
        tags: [...(s.tags ?? []), "音效", "Web Audio"],
        raw: { kind: "ui-sound", modulePath: assets.uiSounds.modulePath, ...s },
        searchTitle: `sound:${s.id} ${s.id} ${s.name} 界面音效`.toLowerCase(),
        searchMeta: [s.group, "音效", "声音", "合成", "web audio", "sound", "sfx", "audio", ...(s.tags ?? [])].join(" ").toLowerCase(),
        searchBody: s.when.toLowerCase(),
      });
    }
  }
  for (const a of assets.audio) {
    rows.push({
      id: a.id,
      type: "audio",
      title: a.name,
      subtitle: `${a.group} · ${a.format}`,
      summary: `${a.group}参考音色（${a.format}，${Math.round(a.sizeBytes / 1024)} KB）`,
      path: a.absPath,
      previewUrl: `http://127.0.0.1:4180${a.url}`,
      tags: [a.group, a.format, "音色", "声音"],
      raw: a,
      searchTitle: `${a.id} ${a.name} ${a.file}`.toLowerCase(),
      searchMeta: [a.group, a.format, "音色", "声音", "音频", "克隆", "tts", "voice", "audio"].join(" ").toLowerCase(),
      searchBody: a.file.toLowerCase(),
    });
  }
  for (const n of assets.notes) {
    rows.push({
      id: n.id,
      type: "note",
      title: n.title,
      subtitle: n.group,
      summary: n.summary,
      path: n.absPath,
      tags: [n.group, "笔记", "规范"],
      raw: n,
      searchTitle: `${n.id} ${n.title}`.toLowerCase(),
      searchMeta: [n.group, "笔记", "排版", "拆解", "规范", "原则", "note", "typography"].join(" ").toLowerCase(),
      searchBody: `${n.summary} ${n.content.slice(0, 1600)}`.toLowerCase(),
    });
  }
  for (const p of [...assets.styles, ...assets.sampleCards]) {
    rows.push({
      id: p.id,
      type: "prompt",
      title: p.title,
      subtitle: `${p.group || "风格"} · ${p.useCase || ""}`.replace(/\s*·\s*$/, ""),
      summary: p.summary,
      path: p.absPath,
      tags: p.tags ?? [],
      raw: p,
      searchTitle: `${p.id} ${p.slug} ${p.title}`.toLowerCase(),
      searchMeta: [p.group, p.useCase, "风格", "提示词", "prompt", "style", ...(p.tags ?? [])].join(" ").toLowerCase(),
      searchBody: [p.summary, p.formula, p.fit].join(" ").toLowerCase(),
    });
  }
  return rows;
}

function tokenizeStudioQuery(q) {
  const raw = String(q ?? "").trim().toLowerCase();
  if (!raw) return [];
  const pieces = raw.split(/[\s,，、/|+]+/).filter(Boolean);
  const terms = [];
  for (const piece of pieces) {
    const parts = piece.match(/[a-z0-9_.-]+|[\u4e00-\u9fff]+/g) ?? [];
    for (const p of parts) {
      if (p.length >= 2 || /^[a-z0-9]+$/.test(p)) terms.push(p);
    }
  }
  return [...new Set(terms)];
}

function cjkBigrams(term) {
  if (!/^[\u4e00-\u9fff]{3,}$/.test(term)) return [];
  const out = [];
  for (let i = 0; i < term.length - 1; i++) out.push(term.slice(i, i + 2));
  return out;
}

function scoreStudioRow(row, terms) {
  let score = 0;
  let exactHits = 0;
  const matched = [];
  for (const t of terms) {
    let hit = false;
    if (row.searchTitle.includes(t)) { score += 8; hit = true; }
    if (row.searchMeta.includes(t)) { score += 5; hit = true; }
    if (row.searchBody.includes(t)) { score += 2; hit = true; }
    if (hit) {
      exactHits++;
      matched.push(t);
    } else {
      const bgs = cjkBigrams(t);
      let bgHit = false;
      for (const bg of bgs) {
        if (row.searchTitle.includes(bg)) { score += 2.5; bgHit = true; }
        else if (row.searchMeta.includes(bg)) { score += 1.5; bgHit = true; }
        else if (row.searchBody.includes(bg)) { score += 0.6; bgHit = true; }
      }
      if (bgHit) matched.push(`~${t}`);
    }
  }
  return { score, exactHits, matched };
}

function compactStudioItem(row, extra = {}) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    subtitle: row.subtitle,
    summary: row.summary,
    path: row.path,
    ...(row.previewUrl ? { previewUrl: row.previewUrl } : {}),
    ...extra,
  };
}

/** 跨 Studio 全类创作资产统一检索（不传 query 时返回资产总览） */
export function searchStudio(resolved, query = "", { type, limit } = {}) {
  const assets = collectStudioAssets(resolved);
  const all = flattenStudioIndex(assets);
  const counts = Object.fromEntries(STUDIO_TYPES.map((t) => [t, all.filter((r) => r.type === t).length]));

  const allowedTypes = type
    ? (Array.isArray(type) ? type : String(type).split(/[,，\s]+/))
        .map((s) => s.trim().toLowerCase())
        .filter((s) => STUDIO_TYPES.includes(s))
    : null;
  const pool = allowedTypes?.length ? all.filter((r) => allowedTypes.includes(r.type)) : all;

  const terms = tokenizeStudioQuery(query);
  if (!terms.length) {
    const cap = Number.isInteger(limit) && limit > 0 ? limit : allowedTypes?.length ? 30 : 20;
    const results = allowedTypes?.length
      ? pool.slice(0, cap).map((r) => compactStudioItem(r))
      : STUDIO_TYPES.flatMap((t) => pool.filter((r) => r.type === t).slice(0, 4)).slice(0, cap).map((r) => compactStudioItem(r));
    return {
      query: "",
      type: allowedTypes ?? "all",
      total: pool.length,
      counts,
      results,
      hint: "用 design-parts asset <id> 取任意条目的完整内容（CSS 变量、入口说明、提示词或笔记正文）；交互组件请用 design-parts search。",
    };
  }

  const scored = [];
  const hitTerms = new Set();
  for (const row of pool) {
    const s = scoreStudioRow(row, terms);
    if (s.score <= 0) continue;
    for (const m of s.matched) hitTerms.add(m.replace(/^~/, ""));
    scored.push({ row, ...s });
  }
  scored.sort((a, b) => b.exactHits - a.exactHits || b.score - a.score || a.row.id.localeCompare(b.row.id));

  const cap = Number.isInteger(limit) && limit > 0 ? limit : DEFAULT_STUDIO_LIMIT;
  const unmatched = terms.filter((t) => !hitTerms.has(t));
  return {
    query: String(query).trim(),
    type: allowedTypes ?? "all",
    total: scored.length,
    counts,
    unmatched,
    results: scored.slice(0, cap).map((s) =>
      compactStudioItem(s.row, {
        matched: s.matched,
        coverage: Number((s.exactHits / terms.length).toFixed(2)),
      })
    ),
  };
}

/** 按 id 取出单条 Studio 资产的完整可用内容 */
export function getStudioAsset(resolved, id) {
  const key = String(id ?? "").trim();
  if (!key) return { error: "缺少参数 id，如 token:warm-paper-desktop 或 kit:web-streaming-markdown-ui" };
  const assets = collectStudioAssets(resolved);
  const all = flattenStudioIndex(assets);
  const lower = key.toLowerCase();
  const row =
    all.find((r) => r.id === key) ??
    all.find((r) => r.id.toLowerCase() === lower) ??
    all.find((r) => r.id.toLowerCase().endsWith(`:${lower}`)) ??
    all.find((r) => r.title.toLowerCase() === lower);

  if (!row) {
    const guess = searchStudio(resolved, key, { limit: 4 }).results.map((r) => ({ id: r.id, type: r.type, title: r.title }));
    return {
      error: `找不到 Studio 资产 "${key}"`,
      suggestions: guess,
    };
  }

  const raw = row.raw;
  if (row.type === "token") {
    return {
      id: raw.id,
      type: "token",
      title: raw.name,
      summary: raw.summary,
      swatches: raw.swatches,
      specs: raw.specs,
      cssVars: raw.cssVars,
      absPath: raw.absPath,
    };
  }
  if (row.type === "kit") {
    return {
      id: raw.id,
      type: "kit",
      title: raw.name,
      slug: raw.slug,
      kind: raw.kind,
      status: raw.status,
      summary: raw.summary,
      tags: raw.tags,
      entryPath: raw.entryPath,
      dirPath: raw.dirPath,
      usageGuide: readTextSafe(raw.entryPath, 12000),
    };
  }
  if (row.type === "work") {
    return {
      id: raw.id,
      type: "work",
      title: raw.title,
      kind: raw.kind,
      media: raw.media,
      sourceLabel: raw.sourceLabel,
      summary: raw.summary,
      palette: raw.palette,
      tags: raw.tags,
      absPath: raw.absPath,
      ...(raw.url ? { previewUrl: `http://127.0.0.1:4180${raw.url}` } : {}),
      ...(raw.hdUrl ? { hdPreviewUrl: `http://127.0.0.1:4180${raw.hdUrl}` } : {}),
      ...(raw.command ? { command: raw.command } : {}),
    };
  }
  if (row.type === "audio") {
    if (raw.kind === "sound-kit") {
      return {
        id: "sound:kit",
        type: "audio",
        kind: "sound-kit",
        title: `纯 Web Audio 界面音效库（${raw.items.length} 个音效）`,
        summary: "零依赖、零外部音频文件的原生 Web Audio 界面音效模块，直接复制到项目 import 即可使用。",
        modulePath: raw.modulePath,
        previewUrl: "http://127.0.0.1:4180/living/index.html#/audio",
        sounds: raw.items.map((s) => ({ id: s.id, name: s.name, group: s.group, durationMs: s.durationMs, when: s.when })),
        usage: `import { playSound, createSoundKit } from "./dp-ui-sounds.js";\nplaySound("click");\n// 或全局控制音量与静音：\nconst sfx = createSoundKit({ volume: 0.4 });\nsfx.play("ai-done");`,
      };
    }
    if (raw.kind === "ui-sound") {
      return {
        id: `sound:${raw.id}`,
        type: "audio",
        kind: "ui-sound",
        soundId: raw.id,
        title: `界面音效 · ${raw.name}`,
        group: raw.group,
        durationMs: raw.durationMs,
        when: raw.when,
        tags: raw.tags,
        modulePath: raw.modulePath,
        usage: `import { playSound } from "./dp-ui-sounds.js";\nplaySound("${raw.id}");`,
        standaloneCode: raw.snippet,
        notes: "建议仅在真实用户交互后调用（浏览器需手势解锁 AudioContext）；高频键盘导航避免连续发声，并尊重应用内静音开关。",
      };
    }
    return {
      id: raw.id,
      type: "audio",
      kind: "voice-sample",
      title: raw.name,
      file: raw.file,
      group: raw.group,
      format: raw.format,
      sizeBytes: raw.sizeBytes,
      absPath: raw.absPath,
      previewUrl: `http://127.0.0.1:4180${raw.url}`,
    };
  }
  if (row.type === "note") {
    return {
      id: raw.id,
      type: "note",
      title: raw.title,
      group: raw.group,
      summary: raw.summary,
      absPath: raw.absPath,
      content: raw.content,
    };
  }
  return {
    id: raw.id,
    type: "prompt",
    title: raw.title,
    slug: raw.slug,
    group: raw.group,
    useCase: raw.useCase,
    summary: raw.summary,
    formula: raw.formula,
    tags: raw.tags,
    prompt: raw.prompt,
    ...(raw.promptFull ? { promptFull: raw.promptFull } : {}),
    styleMd: raw.styleMd,
    ...(raw.qaMd ? { qaMd: raw.qaMd } : {}),
    absPath: raw.absPath,
  };
}
