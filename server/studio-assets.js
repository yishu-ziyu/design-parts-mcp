// studio-assets.js — 只读扫描本机创作与感官资产，为 Studio 统一入口提供结构化清单。
// 不移动、不修改任何原始文件；在仓库 snapshot 测试环境找不到同级目录时平滑返回空数组。
import fs from "node:fs";
import path from "node:path";
import { collectEssays } from "./essays.js";

/** 根据可选 Design note 根目录推导同级工作区根，并给出只读白名单挂载映射（优先读 Design note/studio-vault/） */
export function resolveStudioMounts(designNotesRoot, livingDir = null) {
  if (!designNotesRoot) {
    return {
      livingDir: livingDir ? path.resolve(livingDir) : null,
      notesRoot: null,
      workspaceRoot: null,
      compsRoot: null,
      vaultRoot: null,
      mounts: {},
    };
  }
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
    videoRefs: [path.join(vaultRoot, "video-refs")],
  };

  const mounts = {};
  for (const [key, list] of Object.entries(candidateLists)) {
    const hit = pickDir(...list);
    if (hit) mounts[key] = hit;
  }
  return {
    livingDir: livingDir ? path.resolve(livingDir) : path.join(notesRoot, "living"),
    notesRoot,
    workspaceRoot,
    compsRoot,
    vaultRoot,
    mounts,
  };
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

function formatTokenSpecCss(key, rawValue) {
  const val = String(rawValue ?? "").trim();
  if (/^--font-/i.test(key) && /^[A-Za-z0-9\s/_-]+$/.test(val)) {
    const families = val.split(/\s*\/\s*/).map((f) => `'${f.trim()}'`).filter((f) => f !== "''");
    return families.length ? `  ${key}: ${families.join(", ")};` : `  /* ${key}: ${val} */`;
  }
  const colorMatch = val.match(/^(#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?)\([^)]+\))(?:\s+(.+))?$/);
  if (colorMatch) {
    const note = colorMatch[2]?.trim();
    return note ? `  ${key}: ${colorMatch[1]}; /* ${note} */` : `  ${key}: ${colorMatch[1]};`;
  }
  return `  /* ${key}: ${val} */`;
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

/** 1. 作品与参考样例：自研样板、外部风格样例、自制原型、已核实出处的第三方临摹、动效实验 */
function collectWorks({ livingDir, notesRoot, workspaceRoot, mounts }) {
  const works = [];

  // 1.0 Studio 自家组件拼装的旗舰产品样板（排首位，独立仓库模式也可用）
  const showcaseAbs = livingDir ? path.join(livingDir, "showcase", "index.html") : null;
  if (showcaseAbs && fs.existsSync(showcaseAbs)) {
    works.push({
      id: "showcase:ai-reading-workbench",
      title: "AI 阅读工作台",
      kind: "产品样板",
      media: "html",
      url: "/living/showcase/index.html",
      absPath: showcaseAbs,
      summary: "把这里的 13 个组件和界面音效拼成一个能用的阅读页：边读边问 AI、核对引用来源、勾掉的清单可以撤销，深浅色一起切换。",
      palette: ["#F6F6F3", "#17181A", "#2F6B4F"],
      tags: ["自研样板", "13 组件", "AI 阅读", "界面音效"],
      sourceLabel: "Studio 自研样板",
      provenance: {
        tier: "own",
        label: "自研原创",
        author: "本机自研（Studio 组合样板）",
        url: null,
        boundary: "自有样板，可直接复用组件组合、深浅色同步与源码",
      },
    });
  }

  // 1a. visual-asset-gallery 整页样例（流体玻璃材质演示）
  if (mounts.gallery) {
    const showcases = [
      {
        file: "demos/liquid-glass.html",
        title: "液态玻璃的八条用法",
        summary: "液态玻璃该用在哪、怎么做字才读得清：八条规则各配一个能操作的演示，Chromium 下所有控件玻璃真折射页面背景，第 02 节透镜由 Studio 折射玻璃组件驱动。",
        palette: ["#F4F2EE", "#2348A8", "#C8402F"],
        tags: ["材质", "液态玻璃", "规则"],
        sourceLabel: "自研材质演示",
        provenance: {
          tier: "own",
          label: "自研原创",
          author: "本机自研（依据 Apple Liquid Glass 指南笔记；真折射用 Studio 折射玻璃组件）",
          url: null,
          boundary: "页面与玻璃变量可直接复用；图片为深圳手账版画；04 节数值为本页取值，不是 Apple 官方参数",
        },
      },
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
        sourceLabel: s.sourceLabel,
        provenance: s.provenance,
      });
    }
  }

  // 1b. html-design-prototypes 自制活跃原型
  if (mounts.prototypes) {
    const protos = [
      {
        file: "v6_editorial_nexus.html",
        title: "The Editorial Nexus 个人品牌站",
        summary: "杂志编排风格的个人主页与作品集原型，兼顾履历叙事与视觉克制。",
        palette: ["#F7F4EF", "#181818", "#B45309"],
        tags: ["个人站", "自制原型"],
        sourceLabel: "自制原型",
        provenance: { tier: "own", label: "自研原创", author: "本机自研原型", url: null, boundary: "自有个人站原型，可直接复用结构与代码" },
      },
      {
        file: "gsap-demos/demo-gsap.html",
        title: "1987 黑色星期一 × AI Agent（GSAP 早期对照样本）",
        summary: "早期借用黑底与番茄红做的 GSAP 滚动实验；在 Jackie Zhang 复盘笔记里明确记为「皮对骨不对」的反例，缺拼贴不齐节奏与手写导航。",
        palette: ["#F5E1CD", "#E35342", "#1A1816"],
        tags: ["GSAP", "反例对照"],
        sourceLabel: "早期实验 · 复盘反例",
        provenance: { tier: "rebuilt", label: "复盘对照", author: "本机早期实验（Jackie Zhang 笔记中记为只抄到皮的对照）", url: "https://jackiezhang.co.za/", boundary: "内容与代码自制，保留作「只抄色值、没抄结构与节奏」的反面对照" },
      },
      {
        file: "samples/late-night-loop/index.html",
        title: "Late Night Loop 深夜歌单页",
        summary: "Lo-fi 唱片与深夜氛围的音乐播放概念界面。",
        palette: ["#0E1117", "#F59E0B", "#E2E8F0"],
        tags: ["氛围页", "概念界面"],
        sourceLabel: "自制原型",
        provenance: { tier: "own", label: "自研原创", author: "本机自研概念页", url: null, boundary: "自有概念界面，可直接复用视觉与交互结构" },
      },
      {
        file: "animejs_layout_canvas_lab.html",
        title: "Anime.js 布局换序动效实验台",
        summary: "演示 DOM 顺序重排、网格/列表切换与过渡编排的交互实验画布。",
        palette: ["#F7F6F2", "#17181A", "#2563EB"],
        tags: ["Anime.js", "布局过渡"],
        sourceLabel: "自制动效实验",
        provenance: { tier: "own", label: "自研原创", author: "本机自研（基于 Anime.js Layout API）", url: "https://animejs.com/", boundary: "自有交互实验页，可直接复用布局换序与动画代码" },
      },
      {
        file: "upstatement_visual_canvas.html",
        title: "Upstatement 案例画布交互临摹",
        summary: "复刻 Upstatement 编辑感数字工作室的案例卡片画布与悬停节奏。",
        palette: ["#111111", "#F4F2EE", "#E35342"],
        tags: ["临摹", "案例画布"],
        sourceLabel: "临摹 · Upstatement",
        provenance: { tier: "replica", label: "临摹学习", author: "Upstatement", url: "https://upstatement.com/", boundary: "他人工作室官网画布本地临摹，仅作画布编排与悬停切换学习，严禁直接复用原品牌、案例图与文案上线" },
      },
      {
        file: "wenjian-showcase.html",
        title: "闻见 · 产品展示页",
        summary: "自制阅读与信息流产品「闻见」的完整落地展示原型页。",
        palette: ["#F8F8F6", "#17181A", "#2563EB"],
        tags: ["产品展示", "自制原型"],
        sourceLabel: "自制原型",
        provenance: { tier: "own", label: "自研原创", author: "本机自研（闻见项目）", url: "https://wenjian.yishuziyu.cn", boundary: "自有产品展示页原型，可直接复用版式与组件代码" },
      },
      {
        file: "red-herring-interaction-proposal.html",
        title: "红鲱鱼与枪 · 交互设计提议",
        summary: "围绕对话与叙事状态设计的完整交互方案提案原型页。",
        palette: ["#F5F2EC", "#1A1918", "#B91C1C"],
        tags: ["交互提案", "自制原型"],
        sourceLabel: "自制原型",
        provenance: { tier: "own", label: "自研原创", author: "本机自研（红鲱鱼项目）", url: null, boundary: "自有交互方案提案原型，可直接复用布局与状态交互" },
      },
      {
        file: "luo-typography-preview.html",
        title: "Luo 字型排印预览页",
        summary: "测试与对比开源中文字体 Luo 的标题、正文与排印呼吸感实验页。",
        palette: ["#FAFAF8", "#18181B", "#52525B"],
        tags: ["字体排印", "预览实验"],
        sourceLabel: "自制排印测试 · tw93/Luo",
        provenance: { tier: "rebuilt", label: "排印测试", author: "本机自制测试页（字型源 tw93/Luo）", url: "https://github.com/tw93/Luo", boundary: "测试页面自制；Luo 字体本身遵循其开源项目许可" },
      },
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
        sourceLabel: p.sourceLabel,
        provenance: p.provenance,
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
        sourceLabel: "自制动效演示",
        provenance: {
          tier: "own",
          label: "自研原创",
          author: "本机自研（基于 GSAP ScrollTrigger）",
          url: "https://gsap.com/",
          boundary: "自有演示页，可直接复用滚动编排代码",
        },
      });
    }
  }

  // 1c. 第三方网站与作品临摹（严格仅收录已核实原作者与原站出处的条目；未核实原帖出处的 opus5 / based-v3 与 6 条 DESK 重复录屏保留在硬盘但不上墙）
  if (mounts.workbench) {
    const replicas = [
      {
        file: "ncdai-bizcard-replica/replication/dist/index.html",
        title: "折叠名片开合临摹（ncdai）",
        summary: "双面板铰链与差异化亮度衰减的 3D 折叠名片交互学习复刻，可直接点击开合体验。",
        palette: ["#09090B", "#FAFAFA", "#71717A"],
        tags: ["临摹", "3D 折叠"],
        sourceLabel: "临摹 · @iamncdai",
        provenance: {
          tier: "replica",
          label: "临摹学习",
          author: "Chánh Đại (@iamncdai)",
          url: "https://x.com/iamncdai/status/2101608687702053067",
          boundary: "他人作品本地临摹，仅作 3D 铰链与亮度衰减机制学习，严禁直接复用原作者品牌、文案与头像上线",
        },
      },
      {
        file: "jackiezhang-replica/index.html",
        title: "Jackie Zhang 拼贴作品集临摹",
        summary: "番茄红大色块、米纸便签与手写导览的反 SaaS 个人作品集学习复刻页。",
        palette: ["#000000", "#F2E3CF", "#E35342"],
        tags: ["临摹", "拼贴美学"],
        sourceLabel: "临摹 · Jackie Zhang",
        provenance: {
          tier: "replica",
          label: "临摹学习",
          author: "Jackie Zhang",
          url: "https://jackiezhang.co.za/",
          boundary: "他人作品集本地临摹，仅作拼贴版式与色块节奏学习，严禁直接复用原作者内容与个人品牌上线",
        },
      },
      {
        file: "app/dist/index.html",
        title: "DESK 杂志与目录交互临摹",
        summary: "还原 Tobias van Schneider 的 DESK 杂志排版、侧边脊柱导航与弹出菜单手感。",
        palette: ["#F4F2EE", "#17181A", "#D97706"],
        tags: ["临摹", "编辑目录"],
        sourceLabel: "临摹 · Tobias van Schneider",
        provenance: {
          tier: "replica",
          label: "临摹学习",
          author: "Tobias van Schneider · DESK",
          url: "https://vanschneider.com/blog/",
          boundary: "他人网站本地临摹，仅作杂志目录交互与脊柱导航手感学习，严禁直接复用 DESK 品牌、文章与图片上线",
        },
      },
      {
        file: "app-dd/dist/index.html",
        title: "Devouring Details 交互拆解临摹",
        summary: "还原 Rauno Freiberg 围绕微交互手感、物理惯性与视觉反馈构建的互动参考页。",
        palette: ["#111111", "#F5F5F5", "#3B82F6"],
        tags: ["临摹", "微交互"],
        sourceLabel: "临摹 · Rauno Freiberg",
        provenance: {
          tier: "replica",
          label: "临摹学习",
          author: "Rauno Freiberg (Devouring Details)",
          url: "https://devouringdetails.com/",
          boundary: "他人交互手册本地临摹，仅作微交互物理手感学习，严禁直接复用原站课程内容与品牌上线",
        },
      },
      {
        file: "app-lochieaxon/dist/index.html",
        title: "Blob Friend 流体互动伙伴临摹",
        summary: "还原 Lochie Axon 对指针有呼吸与追随反应的柔软流体角色实验。",
        palette: ["#FAF9F5", "#1F2937", "#EC4899"],
        tags: ["临摹", "流体物理"],
        sourceLabel: "临摹 · Lochie Axon",
        provenance: {
          tier: "replica",
          label: "临摹学习",
          author: "Lochie Axon (@lochieaxon)",
          url: "https://x.com/lochieaxon",
          boundary: "他人实验作品本地临摹，仅作指针跟随流体物理学习，严禁直接复用原角色设计上线",
        },
      },
      {
        file: "app-yui540/dist/index.html",
        title: "CSS Animation Reel 动效卷轴临摹",
        summary: "还原 yui540 纯 CSS 时序编排与几何节奏组成的动态图形演示。",
        palette: ["#0D0D12", "#F43F5E", "#FACC15"],
        tags: ["临摹", "动态图形"],
        sourceLabel: "临摹 · @yui540",
        provenance: {
          tier: "replica",
          label: "临摹学习",
          author: "yui540 (@yui540)",
          url: "https://x.com/yui540/status/2089212378982584648",
          boundary: "他人动态图形作品本地临摹，仅作纯 CSS 时序节奏学习，严禁直接照搬原作品上线",
        },
      },
      {
        file: "untitled-toaster-replica/Untitled-Toaster-RECREATION-verified.html",
        title: "Untitled 通知卡片层叠临摹",
        summary: "单文件还原 Lorenzo Dossi 的 Untitled 通知卡片层叠、展开与消退物理节奏。",
        palette: ["#F7F7F5", "#17181A", "#3B82F6"],
        tags: ["临摹", "通知层叠"],
        sourceLabel: "临摹 · Lorenzo Dossi",
        provenance: {
          tier: "replica",
          label: "临摹学习",
          author: "Lorenzo Dossi (Untitled)",
          url: "https://untitled.lorenzodossi.com/",
          boundary: "他人通知卡片动效本地临摹，仅作层叠弹窗物理节奏学习，严禁直接复用原站品牌与文案上线",
        },
      },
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
        sourceLabel: r.sourceLabel,
        provenance: r.provenance,
      });
    }

    // 1d. 动效成片：ui-morph-kit 同一段 28 拍变形动画合并为 1 张卡，在播放弹窗内切换三套配色与 720p/1440p
    const morphDefs = [
      { id: "ink-bw", label: "黑白墨线", file: "ui-morph-kit/out/ink-bw/ink-bw-720.mp4", hdFile: "ui-morph-kit/out/ink-bw/ink-bw-1440.mp4" },
      { id: "warm-accent", label: "暖纸橙", file: "ui-morph-kit/out/warm-accent/warm-accent-720.mp4", hdFile: "ui-morph-kit/out/warm-accent/warm-accent-1440.mp4" },
      { id: "dark-mono", label: "暗底等宽", file: "ui-morph-kit/out/dark-mono/dark-mono-720.mp4", hdFile: "ui-morph-kit/out/dark-mono/dark-mono-1440.mp4" },
    ];
    const morphVariants = [];
    for (const m of morphDefs) {
      const abs = path.join(mounts.workbench, m.file);
      if (!fs.existsSync(abs)) continue;
      const hdAbs = path.join(mounts.workbench, m.hdFile);
      morphVariants.push({
        id: m.id,
        label: m.label,
        url: toUrl("studio-assets", "workbench", m.file),
        hdUrl: fs.existsSync(hdAbs) ? toUrl("studio-assets", "workbench", m.hdFile) : null,
        absPath: fs.existsSync(hdAbs) ? hdAbs : abs,
      });
    }
    if (morphVariants.length) {
      const primary = morphVariants[0];
      works.push({
        id: "morph:ui-morph-kit",
        title: "单一形状 28 拍 UI 变形（3 套配色）",
        kind: "动效成片",
        media: "video",
        url: primary.url,
        hdUrl: primary.hdUrl,
        variants: morphVariants,
        absPath: primary.absPath,
        summary: "单个容器 28 拍不剪切连贯变形为 11 种界面组件；点开播放弹窗可切换黑白墨线、暖纸橙、暗底等宽三套主题。",
        palette: ["#FFFFFF", "#D97757", "#0F1014"],
        tags: ["UI 变形", "3 主题合一"],
        sourceLabel: "自研动效引擎",
        provenance: {
          tier: "own",
          label: "自研原创",
          author: "本机自研（ui-morph-kit）",
          url: null,
          license: "动效脚本自研；背景配乐采用 Mixkit 免费音乐许可（Alejandro Magaña）",
          boundary: "自有程序化动效引擎，可直接复用脚本与主题参数",
        },
      });
    }
  }

  // 1f. motion-grammar Remotion 成片
  if (mounts.motion) {
    const videos = [
      { file: "output/economist.mp4", title: "经济学人风数据叙事成片", summary: "Remotion 程序化生成的刊物数据图表与字幕节奏样片。", tags: ["Remotion", "数据叙事"] },
      { file: "output/teaching.mp4", title: "教学动画引擎样片", summary: "概念拆解与步骤递进的教学视频代码模板输出。", tags: ["Remotion", "教学动画"] },
      { file: "output/glitch-demo.mp4", title: "故障风文字矩阵演示", summary: "字符跳动、扫描线与高对比转场的程序化视频模板。", tags: ["Remotion", "故障风"] },
      { file: "output/glitch-intro.mp4", title: "故障风开场片头样片", summary: "15 秒紧凑故障片头与文字扫频节奏的 Remotion 输出模板。", tags: ["Remotion", "开场片头"] },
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
        sourceLabel: "自研 Remotion 模板",
        provenance: {
          tier: "own",
          label: "自研原创",
          author: "本机自研（motion-grammar）",
          url: null,
          boundary: "自有 Remotion 视频模板，可直接修改脚本与配色出片",
        },
      });
    }
  }

  // 1g. Design note/原料/posters 自制交互式设计研究海报墙
  const posterDefs = [
    {
      dir: "ai-assistant-x-bookmarks",
      title: "AI 助手 X 书签对比海报墙",
      summary: "18 条 X 设计书签与 By Your Side 真实界面逐条对照的剪贴研究海报墙。",
      palette: ["#F6F4EF", "#18181B", "#D97757"],
      tags: ["海报墙", "AI 助手研究"],
    },
    {
      dir: "shenzhen-journal-20261024",
      title: "深圳手账印刷与显影研究墙",
      summary: "四条参考（Live stamp、Stamp Collection、Stickers with Jobs、生成式显影）与本机预览的并排对照海报墙。",
      palette: ["#F4EFE6", "#1F2937", "#0F766E"],
      tags: ["海报墙", "印刷视觉"],
    },
  ];
  for (const pd of posterDefs) {
    if (!notesRoot) break;
    const abs = path.join(notesRoot, "原料", "posters", pd.dir, "index.html");
    if (!fs.existsSync(abs)) continue;
    works.push({
      id: `poster:${pd.dir}`,
      title: pd.title,
      kind: "原型与复刻",
      media: "html",
      url: toUrl("原料", "posters", pd.dir, "index.html"),
      absPath: abs,
      summary: pd.summary,
      palette: pd.palette,
      tags: pd.tags,
      sourceLabel: "自制研究海报墙",
      provenance: {
        tier: "own",
        label: "自研原创",
        author: "本机自制设计研究海报墙（内含标注来源的对比截图）",
        url: null,
        boundary: "海报墙版式与复盘结论自有，墙内第三方产品截图仅作对照研究",
      },
    });
  }

  // 1h. studio-vault/video-refs 自制宣传动画与外部交互/动效视频参考
  if (mounts.videoRefs) {
    const refVideos = [
      {
        file: "own-cuplore-iphone-shader-40s.mp4",
        title: "Cuplore 咖啡日记 · 真机框与流体着色器宣传片（40 秒）",
        summary: "可选竖屏产品视频风格标本：苹果官方 iPhone 16 Pro 原色钛金属透明模具 + 外层 WebGL2 暖咖流体光场与细胶片颗粒背景，内屏按 1206×2622 比例重排，供移动 App 演示与版本预告按需选用。",
        tags: ["宣传片", "真机框", "着色器", "流体光场", "竖屏视频"],
        sourceLabel: "自制视频风格标本",
        provenance: {
          tier: "own",
          label: "自研原创",
          author: "本机自制（Cuplore onetake v10 + 苹果官方 iPhone 16 Pro 模具）",
          url: null,
          boundary: "自有产品宣传样片，可作可选视频包装风格参考与代码复用；外框 PNG 遵循苹果官方 Design Resources 许可",
        },
      },
      {
        file: "own-do-research-promo-98s.mp4",
        title: "Do Research 产品宣传动画（98 秒）",
        summary: "4K 自制深度研究产品完整宣传片，展示叙事节奏、界面放大与信息递进。",
        tags: ["宣传片", "4K"],
        sourceLabel: "自制产品宣传片",
        provenance: {
          tier: "own",
          label: "自研原创",
          author: "本机自制产品宣传动画",
          url: null,
          boundary: "自有产品宣传成片，可直接剪辑、复用或作节奏标杆",
        },
      },
      {
        file: "ref-swiftui-streaming-genui.mp4",
        title: "SwiftUI 流式 Generative UI 演示",
        summary: "外部交互演示视频：生成式界面如何以原生 SwiftUI 节奏边流式生成边渲染。",
        tags: ["Generative UI", "SwiftUI"],
        sourceLabel: "外部交互参考视频",
        provenance: {
          tier: "third_party",
          label: "外部原件",
          author: "作者与原链接未记录（SwiftUI 流式界面演示）",
          url: null,
          boundary: "外部收藏的交互参考视频，仅作流式渲染节奏学习，版权归原作者所有",
        },
      },
      {
        file: "ref-one-agent-inbox.mp4",
        title: "One · Agent 对话收件箱宣传片",
        summary: "外部产品发布片：把多 Agent 提问收敛进单一收件箱的 4K 节奏与转场参考。",
        tags: ["Agent 交互", "发布片"],
        sourceLabel: "外部产品宣传参考",
        provenance: {
          tier: "third_party",
          label: "外部原件",
          author: "One 产品团队宣传片（原链接未记录）",
          url: null,
          boundary: "外部产品发布视频原件，仅作叙事镜头与交互展示参考，严禁商用复用",
        },
      },
      {
        file: "ref-machines-retro.mp4",
        title: "复古机器节奏动效样片",
        summary: "48 秒复古机械与工业质感图形节奏的外部动效参考样片。",
        tags: ["复古动效", "节奏参考"],
        sourceLabel: "外部动效参考",
        provenance: {
          tier: "third_party",
          label: "外部原件",
          author: "作者与原链接未记录（machines_retro）",
          url: null,
          boundary: "外部动效参考原件，仅作画面节奏与质感对照学习，版权归原作者所有",
        },
      },
      {
        file: "ref-visual-notebook.mp4",
        title: "Visual Notebook 视觉笔记交互演示",
        summary: "65 秒产品原型录像：以图片为核心组织视觉笔记的画布浏览与整理交互。",
        tags: ["视觉笔记", "产品演示"],
        sourceLabel: "外部产品演示参考",
        provenance: {
          tier: "third_party",
          label: "外部原件",
          author: "作者与原链接未记录（Visual Notebook 演示）",
          url: null,
          boundary: "外部产品演示录像，仅作图文画布交互参考，版权归原作者所有",
        },
      },
    ];
    for (const v of refVideos) {
      const abs = path.join(mounts.videoRefs, v.file);
      if (!fs.existsSync(abs)) continue;
      works.push({
        id: `videoref:${v.file}`,
        title: v.title,
        kind: "动效成片",
        media: "video",
        url: toUrl("studio-assets", "videoRefs", v.file),
        absPath: abs,
        summary: v.summary,
        palette: ["#111318", "#3B82F6", "#F5F5F4"],
        tags: v.tags,
        sourceLabel: v.sourceLabel,
        provenance: v.provenance,
      });
    }
  }

  // 1i. Design note/原料/mechanisms/ 已验证 A 档交互机制（从 registry/mechanisms.json 动态读取）
  const mechRegPath = notesRoot ? path.join(notesRoot, "原料", "mechanisms", "registry", "mechanisms.json") : null;
  if (mechRegPath && fs.existsSync(mechRegPath)) {
    try {
      const reg = JSON.parse(fs.readFileSync(mechRegPath, "utf8"));
      const list = Array.isArray(reg) ? reg : reg.mechanisms ?? [];
      for (const m of list) {
        if (m?.tier !== "A" || !m?.id || !m?.demo) continue;
        const abs = path.join(notesRoot, "原料", "mechanisms", m.demo);
        if (!fs.existsSync(abs)) continue;
        const isSoa = m.id.startsWith("soa-patterns-");
        const slug = isSoa ? m.id.slice("soa-patterns-".length) : m.id;
        const rawTitle = String(m.title_zh || m.title || m.id).replace(/——/g, " · ");
        const cleanSummary = isSoa
          ? String(m.pointing_phrase_zh || m.what_this_demo_solves_zh || rawTitle)
              .replace(/^使用「[^」]+」[：:]\s*/, "")
              .replace(/，按该机制的规则完成设计决策与验证。?$/, "。")
          : String(m.what_this_demo_solves_zh || m.pointing_phrase_zh || rawTitle);
        works.push({
          id: `mech:${m.id}`,
          title: rawTitle,
          kind: "交互机制",
          media: "html",
          url: toUrl("原料", "mechanisms", m.demo),
          absPath: abs,
          summary: cleanSummary.slice(0, 140),
          palette: isSoa ? ["#F7F7F5", "#17181A", "#2563EB"] : ["#0E172A", "#60A5FA", "#F59E0B"],
          tags: [isSoa ? "AI 交互模式" : "视觉机制", "A 档已验证"],
          sourceLabel: isSoa ? "机制库 · Shape of AI" : "机制库 · 原创",
          provenance: isSoa
            ? {
                tier: "rebuilt",
                label: "机制重写",
                author: "本机机制库（参考 Shape of AI 模式）",
                url: `https://www.shapeof.ai/patterns/${slug}`,
                boundary: "基于 Shape of AI 公开模式编写的可点演示与验证契约，可直接复用交互逻辑",
              }
            : {
                tier: "rebuilt",
                label: "机制重写",
                author: "本机机制库（原理参考 Maxime Heckel 大气渲染文章）",
                url: null,
                boundary: "独立编写的可调大气参数着色器与 1D LUT 机制演示，可直接复用代码",
              },
        });
      }
    } catch {
      // 忽略损坏 JSON，避免阻断 Studio 构建
    }
  }

  // 1j. Design note/living/ 未拆舞台页但已标「已验收 / 可参考」的独立活标本（仅在本地 Studio 挂载存在时收录）
  if (notesRoot && Object.keys(mounts).length) {
  const livingArchiveDefs = [
    {
      slug: "skill-samples",
      title: "技能样本四合一（面板 · 列表 · Kami · 菜单）",
      summary: "四个已验收技能样本：可拖动阅读面板、三种阅读列表、Kami 一页排版与菜单动效对照。",
      palette: ["#F6F4EF", "#17181A", "#2F6B4F"],
      tags: ["已验收", "综合样本"],
      provenance: { tier: "own", label: "自研原创", author: "本机已验收技能样本", url: null, boundary: "自有活标本，复用交互与排版前可直接对照实操" },
    },
    {
      slug: "shenzhen-journal-prints",
      title: "深圳手账 · 三枚版画藏品显影",
      summary: "深圳日常三枚版画的叠放、抽出、拿近、轮廓与网点显影及局部动态，独立运行快照。",
      palette: ["#F4EFE6", "#1D3F8A", "#C8402F"],
      tags: ["印刷藏品", "逐步显影"],
      provenance: { tier: "own", label: "自研原创", author: "本机深圳手账项目快照", url: null, boundary: "自有视觉探索快照，含代码与素材可整目录运行" },
    },
    {
      slug: "shelf",
      title: "书脊叠放作品集书架",
      summary: "奶油色首页，一排 PNG 书脊按负边距叠放并沿横坐标倾斜循环（非 WebGL 三维）。",
      palette: ["#F7F2E8", "#1C1B19", "#B45309"],
      tags: ["作品集", "书架循环"],
      provenance: { tier: "rebuilt", label: "活标本", author: "本机活标本（结构参考外部书架首页）", url: null, boundary: "独立本地实现的交互结构标本，勿直接照搬参考站品牌内容" },
    },
    {
      slug: "type",
      title: "屏幕长文排版调参标本",
      summary: "栏宽、行高与破栏图片可当场调节的长文阅读排版对照页。",
      palette: ["#FAFAF8", "#1A1A1A", "#2563EB"],
      tags: ["长文排版", "可调参数"],
      provenance: { tier: "own", label: "自研原创", author: "本机活标本（长文排版实验）", url: null, boundary: "自有排版调参标本，可直接复用栏宽与行高比例" },
    },
    {
      slug: "you-find",
      title: "灰纸花瓣与路径签名页",
      summary: "灰纸底色、花瓣下落与签名按路径揭开的中英混排个人页参考标本。",
      palette: ["#E8E7E3", "#1C1B19", "#71717A"],
      tags: ["个人页", "路径签名"],
      provenance: { tier: "rebuilt", label: "活标本", author: "本机活标本（结构参考个人站案例）", url: null, boundary: "独立本地实现的动效与排版标本，仅参考结构与节奏" },
    },
    {
      slug: "canva-editorial-grid",
      title: "瑞士零缝方格与微信单向抽屉蓝图",
      summary: "4×5 零缝方格、x=75%（3:1）纵轴、三层套框边界与微信 SVG 2 秒单向抽屉实测拆解蓝图页。",
      palette: ["#F6F4EE", "#165B33", "#10A958"],
      tags: ["编辑部拼贴", "单向抽屉"],
      provenance: { tier: "own", label: "自研原创", author: "本机拆解结构蓝图页", url: null, boundary: "自有拆解蓝图与边界表，生产出图直连 editorial-post-studio" },
    },
    {
      slug: "pageflow",
      title: "以纸为主的阅读器首屏",
      summary: "阅读器窗口以纸面内容为主体，工具栏默认隐藏、悬停后再浮现。",
      palette: ["#F5F3EE", "#18181B", "#3B82F6"],
      tags: ["阅读器", "克制工具栏"],
      provenance: { tier: "rebuilt", label: "活标本", author: "本机活标本（阅读器落地页结构参考）", url: null, boundary: "独立本地实现的结构标本，可直接借鉴工具栏显隐机制" },
    },
    {
      slug: "thoughtful",
      title: "深墙纸条网格留话板",
      summary: "深色背景墙上的纸条网格，支持当场添加一条纸条（适合留话板而非评论区）。",
      palette: ["#151619", "#F5F2EB", "#F59E0B"],
      tags: ["留话墙", "网格纸条"],
      provenance: { tier: "rebuilt", label: "活标本", author: "本机活标本（纸条留话墙交互参考）", url: null, boundary: "独立本地实现的交互标本，可直接复用网格与添加动效" },
    },
    {
      slug: "tubik",
      title: "工作室首屏：陈述配运行证据",
      summary: "左侧三行简短声明、右侧圆角视频块，先给观点再给正在播放的证据。",
      palette: ["#F8F8F6", "#111111", "#2563EB"],
      tags: ["首屏结构", "工作室"],
      provenance: { tier: "rebuilt", label: "活标本", author: "本机活标本（首屏结构参考 Tubik）", url: null, boundary: "独立本地实现的版式骨架标本，仅借鉴信息编排" },
    },
    {
      slug: "stranger",
      title: "陌生页拆成标本的四个问题",
      summary: "收到陌生网址或截图时，用四个定位问题拆解出活笔记结构的方法演示页。",
      palette: ["#F7F6F2", "#17181A", "#0F766E"],
      tags: ["拆解方法", "工具页"],
      provenance: { tier: "own", label: "自研原创", author: "本机设计拆解方法活笔记", url: null, boundary: "自有拆站方法标本，可直接复用提问骨架" },
    },
    {
      slug: "gsap",
      title: "离线 GSAP 时间轴与 Flip 对照",
      summary: "可重播离线时间轴标本：拆字滑入、Flip 换位与同一路径两种缓动对照（不走 CDN）。",
      palette: ["#121316", "#F4F4F2", "#22C55E"],
      tags: ["GSAP", "离线时间轴"],
      provenance: { tier: "own", label: "自研原创", author: "本机离线 GSAP 动效标本", url: "https://gsap.com/", boundary: "自有离线动效实验代码，可直接复用时间轴与 Flip 写法" },
    },
    {
      slug: "oasis",
      title: "白洞变形与纸门进场页",
      summary: "左侧雾与缓慢变形的白洞，右侧纸门；演示登录与进场时不把表单硬铺在风景上。",
      palette: ["#E6ECEB", "#1C1B19", "#64748B"],
      tags: ["进场页", "视觉分层"],
      provenance: { tier: "rebuilt", label: "活标本", author: "本机活标本（进场构图结构参考）", url: null, boundary: "独立本地实现的构图与变形标本，仅作进场分层参考" },
    },
    {
      slug: "halftone",
      title: "Bayer 实时半调网点演算",
      summary: "浏览器内实时运算的 Bayer 半调网点纹理演示，适合标题雾层与印刷风卡片。",
      palette: ["#141414", "#F4F1EA", "#EF4444"],
      tags: ["半调网点", "纹理算法"],
      provenance: { tier: "own", label: "自研原创", author: "本机活标本（Bayer 网点实时演示）", url: null, boundary: "自有实时网点渲染代码，可直接复用" },
    },
    {
      slug: "orbit",
      title: "滚动驱动环形表盘导航",
      summary: "滚动驱动 33 个标签沿圆环倾斜旋转，吸附段停稳后切换页面，适合作品集与章节导航。",
      palette: ["#0E0F12", "#F5F5F4", "#60A5FA"],
      tags: ["环形导航", "滚动吸附"],
      provenance: { tier: "rebuilt", label: "活标本", author: "本机活标本（环形表盘滚动机制参考）", url: null, boundary: "独立本地实现的交互结构标本，可直接复用滚动吸附逻辑" },
    },
    {
      slug: "rig",
      title: "KM 相机 Rig 运镜仪表盘",
      summary: "仅保留左侧相机编辑视图：视锥沿航线移动、路径点依次点亮并与底部时间轴联动。",
      palette: ["#111317", "#E5E7EB", "#38BDF8"],
      tags: ["相机运镜", "时间轴"],
      provenance: { tier: "rebuilt", label: "机制重写", author: "本机活标本（机制参考 @KMkota0）", url: "https://x.com/KMkota0/status/2097648429727904197", boundary: "独立本地重写的运镜仪表盘机制，右侧内容槽可自由替换" },
    },
  ];
  for (const la of livingArchiveDefs) {
    const abs = path.join(notesRoot, "living", la.slug, "index.html");
    if (!fs.existsSync(abs)) continue;
    works.push({
      id: `living:${la.slug}`,
      title: la.title,
      kind: "活标本",
      media: "html",
      url: toUrl("living", la.slug, "index.html"),
      absPath: abs,
      summary: la.summary,
      palette: la.palette,
      tags: la.tags,
      sourceLabel: "living 活标本",
      provenance: la.provenance,
    });
  }
  }

  // 自动挂载已预生成的高清静态真实缩略图（HTML 卡片零灰框占位，视频卡片首屏不黑屏）
  const thumbDir = livingDir ? path.join(livingDir, "_stage", "work-thumbs") : null;
  for (const w of works) {
    if (!thumbDir || (w.media !== "html" && w.media !== "video")) continue;
    const slug = workThumbSlug(w.id);
    const thumbFile = `${slug}.jpg`;
    if (fs.existsSync(path.join(thumbDir, thumbFile))) {
      w.thumbUrl = `/living/_stage/work-thumbs/${thumbFile}`;
    }
  }

  return works;
}

/** 2. 风格：配色令牌（解析旧视觉画廊 + 桌面暖纸外观 + 植物纸面令牌）、11 套视觉风格样本、6 张样本卡 */
function collectStyles({ notesRoot, compsRoot, mounts }) {
  const tokens = [];
  const styles = [];
  const sampleCards = [];
  if (!notesRoot || !compsRoot) return { tokens, styles, sampleCards };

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
      provenance: {
        tier: "own",
        label: "自研原创",
        author: "本机自研定稿",
        url: null,
        boundary: "自有外观色板与字体规范，可直接套用到各端产品",
      },
    });
  }

  // 2a2. 自调 Stylus 轻绿纸面阅读主题（ChatGPT / Grok 实际启用中）
  const stylusJson = mounts.styles ? path.join(mounts.styles, "stylus-reading-themes-2026-11-10.json") : "";
  if (stylusJson && fs.existsSync(stylusJson)) {
    tokens.push({
      id: "token:stylus-sage-paper",
      name: "网页阅读 · 轻绿纸面（Stylus）",
      summary: "日常在 ChatGPT 与 Grok 实际启用的护眼轻绿纸面阅读主题，含浅色与深色双套色板及衬线排版参数。",
      swatches: [
        { color: "#eef3eb", label: "浅色纸底" },
        { color: "#f8faf5", label: "卡片浮层" },
        { color: "#e6eee4", label: "侧栏" },
        { color: "#293a2d", label: "墨绿正文" },
        { color: "#31533a", label: "深绿标题" },
        { color: "#55745a", label: "强调绿" },
        { color: "#161e19", label: "深色纸底" },
      ],
      specs: [
        ["浅色底与浮层", "#eef3eb / #f8faf5 / 侧栏 #e6eee4 / 边框 #cedbca"],
        ["墨绿文字层级", "正文 #293a2d · 标题 #31533a · 次要 #596d5c · 强调 #55745a"],
        ["深色模式对应", "底 #161e19 · 浮层 #1d2721 · 正文 #dbe5d8 · 强调 #9cc49f"],
        ["正文排版节奏", "Iowan Old Style / 思源宋体 · 16.5px / 行高 1.8"],
      ],
      cssVars: `:root {\n  --paper-bg: #eef3eb;\n  --paper-surface: #f8faf5;\n  --paper-sidebar: #e6eee4;\n  --paper-user: #e3eddf;\n  --paper-ink: #293a2d;\n  --paper-heading: #31533a;\n  --paper-muted: #596d5c;\n  --paper-line: #cedbca;\n  --paper-accent: #55745a;\n  --body-size: 16.5px;\n  --body-leading: 1.8;\n}\n/* 深色模式 */\n[data-theme="dark"] {\n  --paper-bg: #161e19;\n  --paper-surface: #1d2721;\n  --paper-sidebar: #121915;\n  --paper-ink: #dbe5d8;\n  --paper-heading: #b7d6b3;\n  --paper-accent: #9cc49f;\n}`,
      absPath: stylusJson,
      provenance: {
        tier: "own",
        label: "自研原创",
        author: "本机自调 Stylus 阅读主题（ChatGPT / Grok 启用中）",
        url: null,
        boundary: "自有长期在用的阅读配色与字阶参数，可直接复用",
      },
    });
  }

  // 2a3. 植物纸面配色令牌（原料/复刻素材/variables.css）
  const botanicalVars = path.join(notesRoot, "原料", "复刻素材", "variables.css");
  if (fs.existsSync(botanicalVars)) {
    tokens.push({
      id: "token:botanical-cream-paper",
      name: "植物纸面 · Cream Paper",
      summary: "浅奶绿纸面（#fbfdf6）配深植墨绿（#0a1d08）、树皮棕与鼠尾草灰层次，适合编辑感与有机自然气质页面。",
      swatches: [
        { color: "#fbfdf6", label: "Cream Paper" },
        { color: "#eff2e8", label: "Sage Mist" },
        { color: "#d7e8b5", label: "Moss Veil" },
        { color: "#203b14", label: "Forest Floor" },
        { color: "#4a3212", label: "Warm Loam" },
        { color: "#0a1d08", label: "Botanical Ink" },
      ],
      specs: [
        ["画布与浅浮层", "#fbfdf6 → #eff2e8 → #e0e5d5"],
        ["正文与强调绿", "#0a1d08 / #203b14 / #d7e8b5"],
        ["行动主按钮色", "#4a3212（Warm Loam 深暖棕）"],
        ["配套字体族", "Akkurat + Fragment Mono"],
      ],
      cssVars: readTextSafe(botanicalVars, 4000).trim(),
      absPath: botanicalVars,
      provenance: {
        tier: "third_party",
        label: "配色参考",
        author: "外部植物纸面令牌采集（variables.css）",
        url: null,
        boundary: "外部收集的色彩与字阶变量，仅作纸面与自然绿棕配色参考",
      },
    });
  }

  // 2b. 解析 visual-asset-gallery/index.html 里的 6 套设计令牌卡
  const TOKEN_PROVENANCE = {
    jackiezhang: {
      tier: "rebuilt",
      label: "配色提取",
      author: "源自 Jackie Zhang 作品集",
      url: "https://jackiezhang.co.za/",
      boundary: "仅借鉴番茄红撞黑与米纸色板关系，勿照搬原站内容与个人标识；主底 #1a1a1a 取自用户笔记的真页面实测",
    },
    "nothing-bento": {
      tier: "rebuilt",
      label: "风格致敬",
      author: "致敬 Nothing 硬件视觉体系",
      url: "https://nothing.tech/",
      boundary: "仅作 OLED 暗黑高对比色板参考，勿使用 Nothing 商标与专有字体",
    },
    "warm-serif": {
      tier: "rebuilt",
      label: "来源未记录",
      author: "色值与 Jackie Zhang 的番茄红、米色相同；原 token 文件已不存在",
      url: null,
      boundary: "来源无法复核，复用前先确认是否由 Jackie Zhang 配色改出",
    },
    "liquid-glass": {
      tier: "rebuilt",
      label: "来源未记录",
      author: "整理自“从参考图反编译”的风格样本，参考图出处未记录",
      url: null,
      boundary: "来源无法复核，复用前先补出处",
    },
    openclaw: {
      tier: "third_party",
      label: "外部原件",
      author: "OpenClaw Desktop Shell（Swift）",
      url: null,
      boundary: "外部桌面端色板记录，仅作原生工具色彩参考；原 Swift 源文件已不在本机，色值无法复核",
    },
    cinematic: {
      tier: "rebuilt",
      label: "来源未记录",
      author: "整理自“从参考图反编译”的风格样本，参考图出处未记录",
      url: null,
      boundary: "来源无法复核，复用前先补出处",
    },
  };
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
      const cssLines = specs.filter(([k]) => k.startsWith("--")).map(([k, v]) => formatTokenSpecCss(k, v));
      const slugBase = name.split(/[·\s]+/)[0].toLowerCase().replace(/[^a-z0-9_-]/g, "") || `set-${tokens.length + 1}`;
      tokens.push({
        id: `token:${slugBase}`,
        name,
        summary: specs.filter(([k]) => k === "说明").map(([, v]) => v).join("；") || specs.slice(0, 3).map(([k, v]) => `${k} ${v}`).join(" · "),
        swatches,
        specs,
        cssVars: cssLines.length ? `:root {\n${cssLines.join("\n")}\n}` : varsRaw.join("\n"),
        absPath: path.join(mounts.gallery, "index.html"),
        provenance: TOKEN_PROVENANCE[slugBase] ?? {
          tier: "own",
          label: "自研原创",
          author: "本机整理色板",
          url: null,
          boundary: "色板变量参考",
        },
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
        // 仅从 Prompt 标题章节提取，避免误抓正文或 `## 类型` 标签行。
        const promptHeadingRe = /^#{1,4}\s+.*(?:核心\s*Prompt|Prompt\s*模板|中文\s*Prompt|English\s*Prompt|反向\s*Prompt|Prompt|提示词)/im;
        const prompt = promptHeadingRe.test(body) ? extractFirstCodeBlock(body, promptHeadingRe) : "";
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

/** 3. 声音：音色/ 目录精选定稿样本（排除带「测试」字样草稿与同一音色的旧迭代版本，原始文件保留在硬盘） */
function collectAudio({ mounts }) {
  const tracks = [];
  if (!mounts.voices) return tracks;
  const exts = new Set([".mp3", ".wav", ".m4a", ".ogg", ".flac"]);
  const SKIP_DRAFTS = new Set(["shangqiuzi_stepfun_s01.mp3", "shangqiuzi_stepfun_s02.mp3", "shangqiuzi_stepfun_s05.mp3"]);
  for (const f of fs.readdirSync(mounts.voices).sort()) {
    if (f.startsWith(".")) continue;
    if (f.includes("测试") || SKIP_DRAFTS.has(f)) continue;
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
    const provenance =
      group === "预设参考"
        ? {
            tier: "third_party",
            label: "外部原件",
            author: "TTS 平台预设参考音色",
            url: null,
            boundary: "第三方平台预设音色，仅作声线对照试听，不作自研宣称",
          }
        : /奕枢/.test(baseName)
        ? {
            tier: "own",
            label: "本人声音",
            author: "本人声音克隆",
            url: null,
            boundary: "仅供本人在本机使用，不进入公开版本",
          }
        : {
            tier: "rebuilt",
            label: "克隆音色",
            author: group === "上秋子" ? "上秋子 v3：由 B 站混音音轨经人声分离后克隆" : "克隆音色，来源未记录",
            url: null,
            boundary: "取自他人声音，仅供本人在本机使用，不进入公开版本",
          };
    tracks.push({
      id: `voice:${f}`,
      name: baseName.replace(/_+/g, " ").replace(/\s+/g, " ").trim(),
      file: f,
      format: ext.slice(1).toUpperCase(),
      sizeBytes: stat.size,
      group,
      url: toUrl("studio-assets", "voices", f),
      absPath: abs,
      provenance,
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

function collectUiSounds({ livingDir, notesRoot }) {
  const modPath = livingDir
    ? path.join(livingDir, "_stage", "dp-ui-sounds.js")
    : notesRoot
      ? path.join(notesRoot, "living", "_stage", "dp-ui-sounds.js")
      : null;
  if (!modPath || !fs.existsSync(modPath)) return { modulePath: null, moduleUrl: null, source: "", items: [] };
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
  if (!compsRoot) return [];
  const defs = [
    {
      dir: "web-streaming-markdown-ui",
      name: "Web 流式 Markdown 渲染套件",
      kind: "前端源码",
      status: "已验证",
      summary: "AI 回答边生成边显示时，页面不闪、不乱跳，选中的文字也不会丢。适合 Web 页面和 Chrome 扩展，内含可直接复用的 TypeScript 源码和 Chromium 上的性能测试。",
      tags: ["TypeScript", "流式输出", "防闪烁"],
    },
    {
      dir: "product-onboarding-tour",
      name: "产品首次引导（聚光巡览）",
      kind: "React 模板",
      status: "已验证",
      summary: "新用户第一次打开产品时，逐个高亮要点并配一句说明，不挡住用户正在做的事。React 模板，已在真实产品里从头到尾跑通。",
      tags: ["React", "新手引导", "聚光遮罩"],
    },
    {
      dir: "desktop-client-appearance",
      name: "桌面 AI 客户端暖纸与字体外观",
      kind: "外观规范",
      status: "已定稿",
      summary: "桌面 AI 客户端已定稿的外观：暖白纸底色 #f8f6f3，中文用仓耳今楷，英文和数字用 ChillDIN。附官方允许改的位置、通过调试端口注入样式的方法，以及系统原生部分改不了的说明。",
      tags: ["macOS", "字体", "暖纸主题"],
    },
    {
      dir: "agent-progress-visibility-panel",
      name: "AI 长任务进度面板",
      kind: "前后端模板",
      status: "可复用",
      summary: "Agent 在后台跑长任务时，把每一步在做什么实时显示给用户。内含前后端约定的事件格式、前端模板和接入步骤清单。",
      tags: ["Agent 界面", "进度反馈", "事件流"],
    },
    {
      dir: "swift-streaming-chat-ui",
      name: "Apple 端流式对话界面选型",
      kind: "Swift 参考",
      status: "文档参考",
      summary: "在 iOS / macOS 上做 AI 对话界面时，比较了几个开源方案：怎么流式显示 Markdown，用户往上翻看时列表别自己滚回底部，动画能随时打断。",
      tags: ["SwiftUI", "流式聊天", "滚动"],
    },
    {
      dir: "agent-ui-ux-knowledge-pack",
      name: "Agent 界面设计规则包",
      kind: "提示词规则",
      status: "可复用",
      summary: "让 AI 写界面代码时少犯错：99 条界面与无障碍规则、一份常见错误清单，以及一段 25 行、可直接放进系统提示词的速查版。",
      tags: ["规则集", "无障碍", "提示词"],
    },
    {
      dir: "agent-visual-result-panel",
      name: "Agent 视觉结果预览面板",
      kind: "预览工具",
      status: "可复用",
      summary: "Agent 做出截图、PDF、图表或界面后，把它们收进一个能点开查看的预览页，你一次就能看完。",
      tags: ["视觉预览", "Agent 工具", "截图检查"],
    },
    {
      dir: "scientific-poster-workflow",
      name: "科研图表与学术海报出图流程",
      kind: "排版工作流",
      status: "可复用",
      summary: "按期刊投稿要求出多面板科研图（参照 Nature 风格）和 A0 学术海报，配色照顾色盲读者。",
      tags: ["数据可视化", "学术海报", "色盲友好"],
    },
    {
      dir: "beautiful-mermaid",
      name: "Beautiful Mermaid 图表渲染引擎",
      kind: "图表组件",
      status: "已验证",
      summary: "把用 Mermaid 写的流程图、时序图、状态图和 ER 图画成 SVG 图片或终端里的字符图，自带几套主题。",
      tags: ["Mermaid", "SVG", "流程图"],
    },
    {
      dir: "amap-visual-map-component",
      name: "高德可视化地图组件",
      kind: "地图组件",
      status: "可复用",
      summary: "在网页里接入高德地图的手册：自定义底图样式、标注地点、热力图、飞线和 3D 建筑。",
      tags: ["高德地图", "地理可视化", "底图样式"],
    },
    {
      dir: "personal-site-development-workflow",
      name: "个人站视觉与内容同步工作流",
      kind: "站点工作流",
      status: "已验证",
      summary: "迭代个人作品集网站的完整流程：调视觉、排文章、部署到 Vercel，以及把内容同步到站点。",
      tags: ["个人站", "作品集", "部署流"],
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
  if (!notesRoot) return [];
  const defs = [
    {
      abs: mounts.aesthetic ? path.join(mounts.aesthetic, "references", "cjk_typography.md") : "",
      title: "Word 文档中日韩排版参考（英文）",
      group: "字体与排版",
      summary: "Word（DOCX）里中日韩字体槽位 w:eastAsia、中文字号名称、标点避头尾、公文格式 GB/T 9704 的设置方法。讲的是打印文档，不是屏幕界面。",
      provenance: { tier: "third_party", label: "外部原件", author: "MiniMax 智能体文档技能的参考文件（本机审美库从 .minimax 复制）", url: null },
    },
    {
      abs: mounts.aesthetic ? path.join(mounts.aesthetic, "references", "typography_guide.md") : "",
      title: "Word 文档排版参考：商务报告、论文与公文（英文）",
      group: "字体与排版",
      summary: "按文档类型给出 Word 的字体搭配、字号、行距、页边距和表格样式（单位为磅与 DXA）。讲的是打印文档，不是屏幕界面，也不涉及网格。",
      provenance: { tier: "third_party", label: "外部原件", author: "MiniMax 智能体文档技能的参考文件（本机审美库从 .minimax 复制）", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "glaze-macos-design.md"),
      title: "Glaze 的 macOS 应用设计参考",
      group: "产品拆解",
      summary: "Glaze 的质量来自约束生成过程：先选组件读文档、同组控件共用实现、一个界面只留一个强调主操作。原文说明不当通用规范、不照搬像素值。依据本机 Glaze SDK 与 Agent 指令，未做运行时复刻。",
      provenance: { tier: "rebuilt", label: "产品拆解", author: "本机拆解（依据本机 Glaze SDK 与 Agent 指令，2026-11-06）", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "ncdai-bizcard-fold.md"),
      title: "折叠名片 3D 开合机制标定",
      group: "交互拆解",
      summary: "双面板铰链、sin(θ) 差异化亮度衰减与内容连续性的几何实测笔记。",
      provenance: { tier: "rebuilt", label: "机制拆解", author: "原作为 Chánh Đại (@iamncdai)", url: "https://x.com/iamncdai/status/2101608687702053067" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "video-style-iphone-shader-frame.md"),
      title: "可选视频包装风格：苹果官方真机框 + WebGL2 流体光场底",
      group: "视觉创作",
      summary: "面向移动 App 竖屏演示的可选视频风格规范：苹果官方透明模具提取与轮廓投影防漏角、1206×2622 内屏与灵动岛避让、外层 WebGL2 流体光场与停留段静帧时钟、首帧封面与 -3 dBFS 音轨余量。",
      provenance: { tier: "own", label: "自写笔记", author: "本机实测总结（Cuplore 40s 宣传片，2026-12-04）", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "scroll-story-ink-layers.md"),
      title: "滚动叙事 3D 墨线图层工作流",
      group: "视觉创作",
      summary: "手绘墨线透明图层进 Three.js、镜头轨迹编排与墨滴撕纸转场的完整方法。核心判断：图负责好看，层负责纵深，镜头负责讲故事，三者各自验收。",
      provenance: { tier: "own", label: "自写笔记", author: "本机笔记（拆解参考：Nootturno Experience 录屏，2026-09-29）", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "ai-assistant-app-redesign.md"),
      title: "AI 助手应用重设计：抄好作品，在页面上评审",
      group: "产品拆解",
      summary: "凭自己审美出的方案被否；先问“这是不是问题”，再抄被验证过的好作品并逐处标出处，方案几乎一次通过。附由此定下的底色、玻璃、首页、设置预览、动效五条规则与踩坑。",
      provenance: { tier: "own", label: "自写笔记", author: "本机沉淀", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "jackiezhang.co.za.md"),
      title: "反 SaaS 个人站拼贴美学拆解",
      group: "视觉创作",
      summary: "番茄红大色块、米纸便签卡与手写导航的拼贴站拆解。结论：token 列表不是设计，设计 = 原料 + 用法 + 节奏；之前只抄到色值（皮），没抄到拼贴节奏（骨）。",
      provenance: { tier: "rebuilt", label: "案例拆解", author: "原作为 Jackie Zhang", url: "https://jackiezhang.co.za/" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "motion-web.md"),
      title: "页面物理动效案例与成对拉扯验收法",
      group: "交互拆解",
      summary: "软体绳时钟、墨线群集等 7 组动效案例与可验证的交互断言方法。",
      provenance: { tier: "rebuilt", label: "机制拆解", author: "feitangyuan / motion-web", url: "https://github.com/feitangyuan/motion-web", license: "CC BY-NC 4.0，禁止商用", boundary: "原参考受 CC BY-NC 许可约束，禁止商用与直接搬运原仓库代码" },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "字体作为视觉语境.md") : "",
      title: "字体作为视觉语境",
      group: "字体与排版",
      summary: "字体先看任务再看审美：标题定调、字幕减负、花字制造情绪；“字幕越不需要被注意越好”。语境是视频、PPT 与程序化视频。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库沉淀", url: null },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "视觉生成提示词的层级语法.md") : "",
      title: "视觉生成提示词的层级语法",
      group: "视觉创作",
      summary: "把“画什么”改成“做成什么设计”：按主体、版式、字体艺术、装饰图形、色彩、质感六层写出图提示词，不只说“高级感”。附常见失败与补法。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库沉淀", url: null },
    },
    {
      abs: mounts.workbench ? path.join(mounts.workbench, "ui-morph-reel.md") : "",
      title: "单一形状 28 拍 UI 变形拆解笔记",
      group: "交互拆解",
      summary: "单个容器如何不剪切连贯变形为 11 种界面组件的弹簧参数与镜头节奏笔记。",
      provenance: { tier: "own", label: "自写笔记", author: "本机自研项目记录", url: null },
    },
    {
      abs: mounts.workbench ? path.join(mounts.workbench, "motion-grammar.md") : "",
      title: "motion-grammar：自己的 Remotion 视频组件库",
      group: "交互拆解",
      summary: "把视觉语言写成 React 组件、用 Remotion 渲染成宣传片 MP4，含 6 个组件与 4 套主题。原文记明：README 写的 3 个模板只有 1 个完整，npm 包从未发布。",
      provenance: { tier: "own", label: "自写笔记", author: "本机自研项目记录", url: null },
    },
    {
      abs: mounts.manuals ? path.join(mounts.manuals, "nasa_graphics_manual_nhb_1430-2_jan_1976.pdf") : "",
      title: "NASA 1976 经典图形标准手册（PDF）",
      group: "经典规范",
      format: "pdf",
      pdfUrl: toUrl("studio-assets", "manuals", "nasa_graphics_manual_nhb_1430-2_jan_1976.pdf"),
      summary: "美国宇航局 1976 年原版网格、标志、字体与印刷色彩标准手册，品牌与版式设计的经典参照。",
      provenance: { tier: "third_party", label: "外部原件", author: "NASA（1976 · Danne & Blackburn）", url: null, license: "美国联邦政府公版档案" },
    },
    {
      abs: mounts.manuals ? path.join(mounts.manuals, "designing-for-the-future.pdf") : "",
      title: "Designing for the Future · 设计未来指南（PDF）",
      group: "经典规范",
      format: "pdf",
      pdfUrl: toUrl("studio-assets", "manuals", "designing-for-the-future.pdf"),
      summary: "O'Reilly 2016 年免费章节合集，125 页：数据驱动的产品设计、语音界面设计、物联网设计等。",
      provenance: { tier: "third_party", label: "外部原件", author: "O'Reilly Media（2016）", url: null, license: "个人学习归档，仅供本地查阅" },
    },
    {
      abs: mounts.manuals ? path.join(mounts.manuals, "Rivet-Technical-Manual.pdf") : "",
      title: "Rivet 技术手册版式参考（PDF）",
      group: "经典规范",
      format: "pdf",
      pdfUrl: toUrl("studio-assets", "manuals", "Rivet-Technical-Manual.pdf"),
      summary: "Rivet（Actor、agentOS、工作流等软件基础设施）的 893 页技术手册。收它看版式：密集表格、技术图示、章节编码与索引编排。",
      provenance: { tier: "third_party", label: "外部原件", author: "Rivet Technical Manual（Edition 2026.08）", url: null, license: "外部技术手册原件，仅作版式参考" },
    },
    {
      abs: mounts.manuals ? path.join(mounts.manuals, "Robert_Bunsen_Sweet_Tooth.pdf") : "",
      title: "Bunsen 论文版式参考（PDF）",
      group: "经典规范",
      format: "pdf",
      pdfUrl: toUrl("studio-assets", "manuals", "Robert_Bunsen_Sweet_Tooth.pdf"),
      summary: "化学史论文《Robert Bunsen’s Sweet Tooth》，14 页双栏图文排版，与活标本 living/bunsen 配套对照阅读。",
      provenance: { tier: "third_party", label: "外部原件", author: "William B. Jensen（辛辛那提大学）", url: null, license: "外部版式样本，仅供本地参考" },
    },
    {
      abs: mounts.manuals ? path.join(mounts.manuals, "99-ways-to-tell-a-story-matt-madden.pdf") : "",
      title: "99 种讲故事的方法 · Matt Madden（PDF）",
      group: "视觉叙事",
      format: "pdf",
      pdfUrl: toUrl("studio-assets", "manuals", "99-ways-to-tell-a-story-matt-madden.pdf"),
      summary: "用 99 种不同视点、节奏与版面结构重讲同一件事，视觉叙事与信息组织练习经典。",
      provenance: { tier: "third_party", label: "外部原件", author: "Matt Madden", url: null, license: "个人收藏电子书，仅供本地学习参考" },
    },
    {
      abs: mounts.manuals ? path.join(mounts.manuals, "look-back-oneshot-fujimoto.pdf") : "",
      title: "蓦然回首 Look Back · 藤本树分镜参考（PDF）",
      group: "视觉叙事",
      format: "pdf",
      pdfUrl: toUrl("studio-assets", "manuals", "look-back-oneshot-fujimoto.pdf"),
      summary: "单篇长镜头叙事、留白停顿与情绪转场的漫画分镜参考样本。",
      provenance: { tier: "third_party", label: "外部原件", author: "藤本树 Tatsuki Fujimoto", url: null, license: "个人收藏作品，仅作分镜与节奏学习" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "设计的本质，是给用户规划一条清晰的阅读路径.md"),
      title: "设计的本质，是给用户规划一条清晰的阅读路径",
      group: "产品与交互",
      summary: "品牌视觉系统如何跨出版物、包装、身份卡、网页和户外保持“判断一致”而不是“长得一样”：模板负责复制结果，系统负责约束选择。",
      provenance: { tier: "third_party", label: "收藏文章", author: "设计一条（微信公众号，2026-09-14）", url: "https://mp.weixin.qq.com/s/MZJMmgv9EU3xoCt6nCxutA" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "designeer-mobile-jarvis-reference.md"),
      title: "Designeer → 移动端 AI 助手设计参考包",
      group: "产品拆解",
      summary: "交给 Agent 的手机 AI 助手研究任务书与资源目录。核心要求：任何视觉元素都必须回答“它在告诉用户什么状态”，目标是让用户看懂当前状态并能打断或继续。",
      provenance: { tier: "rebuilt", label: "案例拆解", author: "本机整理（来源 Designeer 目录）", url: "https://designeer.xyz/" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "granola-content-first.md"),
      title: "Granola：让内容占主要位置，让状态留在旁边",
      group: "产品拆解",
      summary: "安静不是空白，而是让用户正在做的事保持在中心。依据官网与官方图，未运行客户端；之前的错误是把“少打扰”做成所有字都很淡。",
      provenance: { tier: "rebuilt", label: "产品拆解", author: "本机拆解（参考 Granola）", url: "https://www.granola.ai/" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "raycast-quick-to-deep.md"),
      title: "Raycast：从快问到深入，不换一套交互",
      group: "产品拆解",
      summary: "快问和深入对话共用同一个输入方式，不换一套交互；先借连续的使用方式，再复制具体控件。依据官网说明与原图，未运行客户端、未测动画。",
      provenance: { tier: "rebuilt", label: "产品拆解", author: "本机拆解（参考 Raycast）", url: "https://www.raycast.com/" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "interface-craft-refinement.md"),
      title: "Interface Craft：精修不是再加一层装饰",
      group: "交互拆解",
      summary: "把界面做精，常常是在决定什么不该强调：减少互相竞争的对齐线和容器、统一图标、明确主动作。实际点击了公开 Before／After 对照，未测动画参数。",
      provenance: { tier: "rebuilt", label: "交互拆解", author: "本机拆解（Josh Puckett · Interface Craft，经 Designeer 发现）", url: "https://www.interfacecraft.dev/" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "ai-assistant-x-bookmarks.md"),
      title: "AI 助手设计参考：X 书签 18 条逐条讨论",
      group: "产品拆解",
      summary: "18 条 X 设计书签（产品录屏、概念动画与宣传片都有）逐条对照 By Your Side 的真实代码和截图。结论：最常见的缺口是助手做了什么、听懂了什么，没有及时说给用户。",
      provenance: { tier: "own", label: "自写笔记", author: "本机设计复盘（配套海报墙）", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "shenzhen-journal-print-study.md"),
      title: "深圳手账的印刷藏品与显影探索",
      group: "视觉创作",
      summary: "四条参考对照下的印刷藏品与逐步显影探索。第一版“不像原作”被拆成五处：物件、空间关系、动作主体、纸感位置被换了，以及把推测写成了规则。",
      provenance: { tier: "own", label: "自写笔记", author: "本机项目研究记录（配套海报墙）", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "km-camera-rig.md"),
      title: "KM 相机 Rig：左边比右边重要",
      group: "交互拆解",
      summary: "拆解视锥沿航线移动、路径点点火与底部时间轴联动的镜头摇动机制。",
      provenance: { tier: "rebuilt", label: "机制拆解", author: "本机拆解（原作为 @KMkota0）", url: "https://x.com/KMkota0/status/2097648429727904197" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "ui-component-libraries.md"),
      title: "UI 组件库参考：手绘、材质、动效与 Agent 工作空间",
      group: "产品与交互",
      summary: "按手绘感、材质细节、交互动效与 Agent 场景整理的 8 个组件库导航目录。信息来自用户提供的清单，官网、技术栈、价格与许可均未核验。",
      provenance: { tier: "own", label: "自写笔记", author: "本机整理（用户提供的清单）", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "dillion-verma-portfolio.md"),
      title: "Dillion Verma · 简历与作品集拆解",
      group: "视觉创作",
      summary: "白底窄栏，用紧凑履历和产品画面介绍一个人；作品区先给可辨认的真实产品画面。用户简历参考了这套，后来阅读密度发生偏移。",
      provenance: { tier: "rebuilt", label: "案例拆解", author: "本机拆解（原作为 Dillion Verma）", url: "https://portfolio-magicui.vercel.app/" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "tikhon-ascii-portfolio.md"),
      title: "Tikhon Belousko · 字符动态背景与票据履历",
      group: "视觉创作",
      summary: "黑白字符场里放一张长票据，项目与年份成为票据条目。只有截图会丢掉最重要的连续变化；随机乱码不能称为原站复刻。",
      provenance: { tier: "rebuilt", label: "案例拆解", author: "本机拆解（原作为 Tikhon Belousko）", url: "https://www.tikhon.io/" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "baytas-personal-index.md"),
      title: "M.A. Baytaş · 个人成果索引站拆解",
      group: "视觉创作",
      summary: "少量自述后用年份、标题和类型把成果排成目录；同一批材料提供列表、分类、视觉三种浏览方式，条目位置稳定，扫读不用反复学。",
      provenance: { tier: "rebuilt", label: "案例拆解", author: "本机拆解（原作为 M.A. Baytaş）", url: "https://www.baytas.net/" },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "设计系统_Kami_紙_约束式设计系统.md") : "",
      title: "Kami（紙）约束式设计系统拆解",
      group: "产品与交互",
      summary: "Kami 不是 UI 框架，而是给 AI 代理读的约束式编辑设计系统，明确规定纸面色彩、字体配对、印刷级 pt 字号与间距节奏。",
      provenance: { tier: "rebuilt", label: "案例拆解", author: "本机整理（原作为 tw93 · Kami）", url: "https://github.com/tw93/Kami" },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "DESIGN_md_AI可读设计系统.md") : "",
      title: "DESIGN.md：给 AI 代理读的设计系统",
      group: "产品与交互",
      summary: "把项目视觉规范写成根目录 DESIGN.md 供编程 Agent 读取，说明它与普通提示词、出图提示词及验收流程的边界。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库沉淀", url: null },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "awesome-design-md_DESIGN.md视觉规范库.md") : "",
      title: "awesome-design-md 视觉规范库笔记",
      group: "产品与交互",
      summary: "拆解 awesome-design-md 仓库如何收集各品牌网站的 DESIGN.md 供 AI 代理复用，以及在本机知识库的使用方式与边界。",
      provenance: { tier: "rebuilt", label: "资料整理", author: "本机知识库整理（参考 awesome-design-md）", url: null },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "SVG设计资产到前端Hero工作流.md") : "",
      title: "SVG 视觉资产到前端 Hero 落地工作流",
      group: "视觉创作",
      summary: "解决 SVG 生成后如何接进真实网页 Hero、由 CSS 变量控制并在浏览器里逐项验收的流程与最小模板。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库沉淀", url: null },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "个人视觉库建设方法.md") : "",
      title: "个人视觉库建设方法",
      group: "视觉创作",
      summary: "建视觉库的目标不是目录漂亮，而是让新项目快速进入有审美约束的制作状态：记录视觉材料入库标准、文件分工与起步线。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库沉淀", url: null },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "视频字体选择_标题字幕花字.md") : "",
      title: "视频字体选择：标题、字幕与花字清单",
      group: "字体与排版",
      summary: "视频场景的字体任务分工实操清单：标题负责抢眼和定调、字幕负责低负担易读、花字负责制造情绪与笑点。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库沉淀", url: null },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "matplotlib可视化灵感池.md") : "",
      title: "matplotlib 可视化灵感池",
      group: "视觉创作",
      summary: "按手绘 XKCD、算法动画、地图与信息图等七大类整理的目标索引，附两个 5 分钟可跑例子，方便按想做的画面直接挑方向。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库沉淀", url: null },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "设计流派到Prompt工作流.md") : "",
      title: "从设计流派到出图 Prompt 工作流",
      group: "视觉创作",
      summary: "用三步流程、流派速查与反向拆图记录法把视觉方向落成可控提示词，减少网站首屏、封面和海报里的通用 AI 味。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库沉淀", url: null },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "lo-fi_Riso音乐海报风格提示词模板.md") : "",
      title: "Lo-fi Riso 音乐海报风格提示词模板",
      group: "视觉创作",
      summary: "已确认符合个人偏好的轻量 Riso 印刷海报公式与中英文填空模板，适合歌单封面、小报与非商业项目视觉。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库沉淀", url: null },
    },
    {
      abs: mounts.gallery ? path.join(mounts.gallery, "reference", "电影海报风格AI提示词模板.md") : "",
      title: "电影海报风格 AI 提示词模板",
      group: "视觉创作",
      summary: "让 AI 生成带强标题、强主体与完整版式的电影海报而非普通插画，含变量表、详细与精简英文版及风格锁定句。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库沉淀", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "michelle-liu-personal-portfolio.md"),
      title: "Michelle Liu · 个人档案馆作品集拆解",
      group: "视觉创作",
      summary: "柔和干净的个人档案馆式作品集参考：不只列项目，而是展示个人品味与内容策展结构，附可迁移到个人站的首页骨架。",
      provenance: { tier: "rebuilt", label: "案例拆解", author: "本机拆解（原作为 Michelle Liu）", url: "https://github.com/michelletliu/michelle-liu" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "样本_印刷式知识阅读排版.md"),
      title: "印刷式知识阅读排版样本",
      group: "字体与排版",
      summary: "从两张印刷版面样本提炼的长文知识阅读结构：衬线正文、图文注脚配合与可复用的版面公式。",
      provenance: { tier: "own", label: "自写笔记", author: "本机知识库样本记录", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "芥子书屋后浪小红书.md"),
      title: "芥子书屋排版品味记录（后浪 × 小红书）",
      group: "字体与排版",
      summary: "线下翻阅联名出版物记下的三处打动点：字号对比、留白节奏与英文引文处理；做电子版时主动忽略纸张手感。",
      provenance: { tier: "own", label: "品味记录", author: "本机个人观察记录", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "金融史图表viz策略.md"),
      title: "金融史科普图表选型策略（5 进 2 弃）",
      group: "视觉创作",
      summary: "实跑 7 类 matplotlib 图表演示后定下的 5 进 2 弃取舍，以及各类图表对应的章节用途（如 8 帧静态算法拼图不用 GIF）。",
      provenance: { tier: "own", label: "项目决策", author: "本机可视化实验记录", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "photographers", "roberta-mazzone.md"),
      title: "Roberta Mazzone · 地中海 Patina 摄影研究",
      group: "视觉创作",
      summary: "已交叉印证的意大利摄影师风格拆解：暖晒褪色、硬光阴影、自然材质与故意不齐的餐桌构图；样本限于未登录 IG 前 12 帖。",
      provenance: { tier: "rebuilt", label: "摄影研究", author: "本机研究（Roberta Mazzone · @_lagiuditta）", url: "https://www.instagram.com/_lagiuditta/" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "ui-interaction-creators.md"),
      title: "UI 交互设计：近期值得关注的 5 位创作者",
      group: "视觉创作",
      summary: "整理 Sandra Bamboo（SYNFIELD 光声交互）、Zhiyong Wang、Yitian Li、Anton Frolov 手绘 Home Assistant 面板与 Timothy Ogundipe 5 位创作者及原文出处。",
      provenance: { tier: "own", label: "资料整理", author: "本机整理（自 Morrow 旧库同步）", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "glaze-macos-source-study.md"),
      title: "Glaze Mac 设计系统：源码研读与应用边界",
      group: "产品拆解",
      summary: "基于本机 @glaze/core 0.14.4.0 区分共享组件源码、Agent 决策规则与商店应用自定义界面，避免把应用视觉全部归因于共享组件。",
      provenance: { tier: "rebuilt", label: "源码研读", author: "本机源码研读（@glaze/core 0.14.4.0）", url: null },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "gsap-3-13.md"),
      title: "GSAP 3.13 关键变化：全免费与 SplitText 重写",
      group: "交互拆解",
      summary: "记录 Webflow 收购后 GSAP 全插件（含 SplitText、MorphSVG）免费商用，以及新版 SplitText 的无障碍支持、autoSplit 与裁剪包裹能力。",
      provenance: { tier: "rebuilt", label: "版本速记", author: "本机整理（来源 GSAP 官方 3.13 博客）", url: "https://gsap.com/blog/3-13/" },
    },
    {
      abs: path.join(notesRoot, "原料", "笔记", "jackiezhang-killerportfolio.md"),
      title: "Jackie Zhang · Killer Portfolio 站点拆解",
      group: "视觉创作",
      summary: "按 Playwright 1440×900 实测拆解 Killer Portfolio 的剪贴簿手工感、Gochi Hand 手写导航与 Averia Serif Libre 衬线字阶。",
      provenance: { tier: "rebuilt", label: "案例拆解", author: "本机拆解（原作为 Jackie Zhang · Killer Portfolio）", url: "https://www.killerportfolio.com/by/jackie-zhang" },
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
        provenance: d.provenance,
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
      provenance: d.provenance,
      content: body.trim(),
    });
  }
  return notes;
}

/** 汇总所有本地创作资产（只读、零副作用） */
export function collectStudioAssets(resolved) {
  const ctx = resolveStudioMounts(resolved.notesRoot, resolved.livingDir);
  const essays = collectEssays(resolved);
  const works = collectWorks(ctx);
  const { tokens, styles, sampleCards } = collectStyles(ctx);
  const audio = collectAudio(ctx);
  const uiSounds = collectUiSounds(ctx);
  const kits = collectUiKits(ctx);
  const notes = collectCraftNotes(ctx);
  return {
    essays,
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

export const STUDIO_TYPES = ["essay", "token", "work", "audio", "kit", "note", "prompt"];
/** 默认检索池剔除形容词堆叠的风格提示词模板，仅在显式指定 type="prompt" 时返回。 */
export const DEFAULT_STUDIO_TYPES = ["essay", "kit", "token", "audio", "note", "work"];
const DEFAULT_STUDIO_LIMIT = 10;

/** 区分本机私用材料与可公开内容：私人克隆音色、商业扫描 PDF、未核验出处素材与内部草稿均为 false。 */
function computePublicSafe(type, raw) {
  if (type === "essay") return Boolean(raw.publicSafe);
  if (type === "prompt") return false;
  if (type === "audio") return raw.kind === "sound-kit" || raw.kind === "ui-sound";
  if (type === "token") {
    const noteText = `${raw.provenance?.boundary ?? ""} ${raw.summary ?? ""}`;
    return raw.provenance?.tier === "own" && !/未记录|无法复核/.test(noteText);
  }
  if (type === "kit") {
    return raw.status === "已验证" || raw.status === "已定稿";
  }
  if (type === "work") {
    const boundary = String(raw.provenance?.boundary ?? "");
    return raw.provenance?.tier === "own" && !/Editorial Nexus/i.test(String(raw.title ?? "")) && !/非商用|仅本机/.test(boundary);
  }
  if (type === "note") {
    if (raw.format === "pdf") return false;
    const lic = String(raw.provenance?.license ?? "");
    return (raw.provenance?.tier === "own" || raw.provenance?.tier === "rebuilt") && !/非商用|NC/i.test(lic);
  }
  return false;
}

function flattenStudioIndex(assets) {
  const rows = [];
  for (const e of assets.essays ?? []) {
    rows.push({
      id: e.id,
      type: "essay",
      title: e.title,
      subtitle: [e.issue, e.topic, e.status, e.readingTime].filter(Boolean).join(" · "),
      summary: e.summary,
      path: e.absPath,
      previewUrl: e.url?.startsWith("/") ? `http://127.0.0.1:4180${e.url}` : undefined,
      tags: [...(e.tags ?? []), "文章", "手记", "essay"],
      raw: e,
      publicSafe: computePublicSafe("essay", e),
      searchTitle: `${e.id} ${e.slug} ${e.title}`.toLowerCase(),
      searchMeta: [e.issue, e.topic, e.status, "文章", "手记", "essay", ...(e.tags ?? []), ...(e.relatedParts ?? [])].filter(Boolean).join(" ").toLowerCase(),
      searchBody: `${e.summary} ${e.slices}`.toLowerCase(),
    });
  }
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
      publicSafe: computePublicSafe("token", tk),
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
      publicSafe: computePublicSafe("kit", k),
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
      publicSafe: computePublicSafe("work", w),
      searchTitle: `${w.id} ${w.title}`.toLowerCase(),
      searchMeta: [w.kind, w.media, w.sourceLabel, w.provenance?.label, w.provenance?.author, "作品", "样例", "复刻", "临摹", "原型", "work", ...(w.tags ?? [])].filter(Boolean).join(" ").toLowerCase(),
      searchBody: [w.summary, w.provenance?.boundary, ...(w.palette ?? [])].filter(Boolean).join(" ").toLowerCase(),
    });
  }
  if (assets.uiSounds?.items?.length) {
    const soundKitRaw = { kind: "sound-kit", ...assets.uiSounds };
    rows.push({
      id: "sound:kit",
      type: "audio",
      title: `纯 Web Audio 界面音效库（${assets.uiSounds.items.length} 音效）`,
      subtitle: "程序化合成 · 零音频文件",
      summary: "单文件零依赖 ES 模块 dp-ui-sounds.js，内含按压、开关、反馈与 AI 流式共 16 个 Web Audio 触觉音效。",
      path: assets.uiSounds.modulePath,
      previewUrl: "http://127.0.0.1:4180/living/index.html#/audio",
      tags: ["音效", "Web Audio", "交互声音", "sound", "sfx", "ui-sounds"],
      raw: soundKitRaw,
      publicSafe: computePublicSafe("audio", soundKitRaw),
      searchTitle: "sound:kit dp-ui-sounds web audio 界面音效库 交互音效".toLowerCase(),
      searchMeta: "音效 声音 合成 程序化 触觉 点击 开关 提示音 web audio sound sfx ui audio".toLowerCase(),
      searchBody: assets.uiSounds.items.map((s) => `${s.id} ${s.name} ${s.when}`).join(" ").toLowerCase(),
    });
    for (const s of assets.uiSounds.items) {
      const uiSoundRaw = { kind: "ui-sound", modulePath: assets.uiSounds.modulePath, ...s };
      rows.push({
        id: `sound:${s.id}`,
        type: "audio",
        title: `界面音效 · ${s.name}（${s.id}）`,
        subtitle: `${s.group} · ${s.durationMs}ms · Web Audio`,
        summary: s.when,
        path: assets.uiSounds.modulePath,
        previewUrl: "http://127.0.0.1:4180/living/index.html#/audio",
        tags: [...(s.tags ?? []), "音效", "Web Audio"],
        raw: uiSoundRaw,
        publicSafe: computePublicSafe("audio", uiSoundRaw),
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
      publicSafe: computePublicSafe("audio", a),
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
      publicSafe: computePublicSafe("note", n),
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
      publicSafe: computePublicSafe("prompt", p),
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
  const prov = row.raw?.provenance;
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    subtitle: row.subtitle,
    summary: row.summary,
    path: row.path,
    publicSafe: Boolean(row.publicSafe),
    ...(prov ? { provenance: { tier: prov.tier, label: prov.label, author: prov.author, ...(prov.url ? { url: prov.url } : {}) } } : {}),
    ...(row.previewUrl ? { previewUrl: row.previewUrl } : {}),
    ...extra,
  };
}

/** 跨 Studio 全类创作资产统一检索（默认排除形容词风格提示词 prompt，显式传 type="prompt" 时返回） */
export function searchStudio(resolved, query = "", { type, limit } = {}) {
  const assets = collectStudioAssets(resolved);
  const all = flattenStudioIndex(assets);
  const counts = Object.fromEntries(STUDIO_TYPES.map((t) => [t, all.filter((r) => r.type === t).length]));

  const allowedTypes = type
    ? (Array.isArray(type) ? type : String(type).split(/[,，\s]+/))
        .map((s) => s.trim().toLowerCase())
        .filter((s) => STUDIO_TYPES.includes(s))
    : null;
  const activeTypes = allowedTypes?.length ? allowedTypes : DEFAULT_STUDIO_TYPES;
  const excludedDefaultTypes = allowedTypes?.length ? [] : ["prompt"];
  const pool = all.filter((r) => activeTypes.includes(r.type));

  const terms = tokenizeStudioQuery(query);
  if (!terms.length) {
    const cap = Number.isInteger(limit) && limit > 0 ? limit : allowedTypes?.length ? 30 : 20;
    const results = allowedTypes?.length
      ? pool.slice(0, cap).map((r) => compactStudioItem(r))
      : activeTypes.flatMap((t) => pool.filter((r) => r.type === t).slice(0, 4)).slice(0, cap).map((r) => compactStudioItem(r));
    return {
      query: "",
      type: allowedTypes ?? "all",
      total: pool.length,
      counts,
      excludedDefaultTypes,
      results,
      hint: "默认检索不含风格提示词模板（prompt）；需查看时加 --type prompt。用 design-parts asset <id> 取任意条目完整内容；交互组件请用 design-parts search --ready。",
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
    excludedDefaultTypes,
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
  const publicSafe = Boolean(row.publicSafe);
  if (row.type === "essay") {
    return {
      id: raw.id,
      slug: raw.slug,
      type: "essay",
      issue: raw.issue,
      title: raw.title,
      topic: raw.topic,
      status: raw.status,
      date: raw.date,
      readingTime: raw.readingTime,
      slices: raw.slices,
      summary: raw.summary,
      href: raw.href,
      ...(row.previewUrl ? { previewUrl: row.previewUrl } : {}),
      relatedParts: raw.relatedParts,
      tags: raw.tags,
      absPath: raw.absPath,
      publicSafe,
      ...(raw.provenance ? { provenance: raw.provenance } : {}),
    };
  }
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
      publicSafe,
      ...(raw.provenance ? { provenance: raw.provenance } : {}),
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
      publicSafe,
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
      publicSafe,
      ...(raw.provenance ? { provenance: raw.provenance } : {}),
      ...(raw.variants ? { variants: raw.variants } : {}),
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
        publicSafe,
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
        publicSafe,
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
      publicSafe,
      ...(raw.provenance ? { provenance: raw.provenance } : {}),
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
      publicSafe,
      ...(raw.provenance ? { provenance: raw.provenance } : {}),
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
    publicSafe,
  };
}
