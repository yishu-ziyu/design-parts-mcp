#!/usr/bin/env node
// audit-components.mjs — Studio 223 组件自动化质检（零新增 npm 依赖）。
// 默认跑静态源码与数据契约检查；加 --render 时复用 server/serve.js + Node 22 原生 WebSocket 驱动本机 Chrome CDP 实测渲染、双视口双主题与陌生主题换肤。
// 用法：
//   node scripts/audit-components.mjs
//   node scripts/audit-components.mjs --group "AI 交互" --render
//   node scripts/audit-components.mjs --render --screenshots /tmp/dp-shots
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { resolveRoot, loadLibrary, PROBLEM_GROUPS, problemGroupOf } from "../server/library.js";
import { startServer } from "../server/serve.js";

const DEFAULT_CHROME_MAC = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// 223 个上墙组件的显式视觉角色表（诚实区分 headless / tool / material / standard）
export const VISUAL_ROLES = {
  // AI 交互 (76 listed here; voice-orb-states & stream-text-styles also report AI 交互 in part.json = 78)
  "context-meter#meter": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "ai-trace-view#top": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "ai-trace-view#list": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "trace#sweep": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "trace#stream": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "trace#chip": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "rag-flow#docs": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "highlight-ask-landing#margin": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "highlight-ask-landing#go": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "thought-preview#drawer": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "tool-approval#card": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "diff-preview#view": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "checkpoint-rollback#bar": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "plan-checklist#card": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "reasoning-effort#picker": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "prompt-suggestions#strip": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "agent-tree#tree": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "voice-listening#bar": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "ambient-summon#pill": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "interrupt-handoff#bar": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "decision-inbox#queue": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "chat-composer#box": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "autonomy-dial#control": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "agent-steering#steer": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "prompt-history#rail": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "decision-card#ask": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "agent-inbox#list": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "agent-ledger#undo": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "memory-panel#manage": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "extraction-review#verify": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "review-center#queue": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "prompt-library#vars": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "comment-thread#reply": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "email-draft#review": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "smart-recommendation#card": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "away-summary#recap": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "running-now#pill": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "agent-cursors#collab": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "agent-branches#graph": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "agent-lanes#timeline": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "conflict-radar#grid": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "delegate-board#assign": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "deep-research-progress#split": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "flow-builder#editor": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "rate-limit-planner#schedule": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "agent-finder#browser": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "agent-flame-graph#flame": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "context-map#treemap": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "cost-waterfall#breakdown": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "fallback-chain#route": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "model-router#gateway": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "repo-map#treemap": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "guardrail-funnel#stages": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "judge-bracket#match": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "rerank-list#cutoff": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "root-cause-tree#fault": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "token-flow#sankey": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "tool-calls-network#devtools": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "trace-waterfall#spans": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "agent-loaders#loaders": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "image-gen-loading#reveal": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "message-bubbles#bubbles": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "doc-data-extract#extract": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "mobile-agent-split#split": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "thinking-orbs#orbs": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "web-search-pill#search": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "animated-svg-avatar#avatar": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "computer-use-stream#stream": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "ai-margin-handwriting#margin": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "live-formula-tutor#tutor": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "malleable-ui-morph#morph": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "journalist-fact-board#factcheck": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "agent-etiquette-cards#etiquette": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "semantic-canvas-lasso#lasso": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "agent-draw-annotate#draw": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "ambient-companion-dock#companion": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },

  // 基础控件 (46)
  "drawably-controls#sketch": { mode: "standard", tokens: ["accent", "ink", "muted", "line", "surface", "surface-subtle", "error", "success", "font", "radius"] },
  "press-feedback#buttons": { mode: "standard", tokens: ["surface", "ink", "accent", "line", "radius"] },
  "essentials#segmented": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "food-diary-timeline#tabs": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "essentials#popover": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "essentials#palette": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "list-peek#view": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"], exemptClip: true },
  "essentials#detail": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "spine#spine": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "triage#toolbar": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "wake-slider#slider": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "essentials#check": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "someday#sheet": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "switch#toggle": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "otp-input#code": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "tag-input#tags": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "select#field": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "date-picker#calendar": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "time-picker#field": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "filter-menu#panel": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "hover-card#preview": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "context-menu#surface": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "combobox#picker": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "date-range-picker#range": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "data-table#grid": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "number-input#field": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "tooltip#hint": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "resizable#panes": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "pagination#bar": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "rating#score": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "stepper-form#wizard": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },

  "pause-plan-card#pause": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "grad-nav-hover#nav": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius", "font"] },
  "cascade-menu#menu": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "skeuo-buttons#buttons": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "sticky-todo-widget#widget": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "sidebar-page-tabs#tabs": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "style-gacha-picker#picker": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "rams-focal-keypad#keypad": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "retro-wabi-dock#dock": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "handdrawn-calendar-card#calendar": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "expressive-morph-bar#morph": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "five-nav-patterns#navs": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "kanban-swimlane-card#board": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "sunbeam-quick-launcher#launcher": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "tactile-rotary-knob#knob": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },

  // 反馈与手势 (29)
  "essentials#toast": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "triage#archive-collapse": { mode: "headless", tokens: [] },
  "drag-panel#panel": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "essentials#compare": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "paper-echo#sling": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "transcript-reader#now": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "essentials#timeline": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "flood#card": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "minifolio#upload": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "minifolio#drop": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "notification-stack#cards": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "progress-tracker#checklist": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "reaction-bar#pill": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "skeleton#loader": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },

  "rubber-band-drawer#drawer": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "line", "accent", "radius", "font"] },
  "card-delete-fx#delete": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "scroll-cards#scroll": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "drag-ripple-sort#sort": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "elastic-entrances#enter": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "nested-folder-archive#archive": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "moodboard-zoom-canvas#canvas": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "step-cursor-demo#cursor": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "swing-photo-pin#pins": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "serendipity-shuffle#deck": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "polaroid-sticker-stack#camera": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "playful-wait-loader#wait": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "warm-craft-trinkets#desk": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "scroll-motion-lexicon#lexicon": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "micro-sound-controls#controls": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },

  // 视觉与工具 (72 listed here; 70 non-AI entries)
  "editorial-diagrams#diagram": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "link", "line", "radius", "font", "font-serif", "font-mono", "diagram-min"] },
  "carry-along#carry": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "type-landscape-stamp#stamp": { mode: "material", tokens: ["ink", "radius", "accent"] },
  "isometric-stickers#sticker": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "liquid-glass#stage": { mode: "material", tokens: ["line", "radius"] },
  "icon-toggles#slot": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "bencho#copy": { mode: "standard", tokens: ["ink", "accent", "font"] },
  "cogito#swap": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "huddle-room#room": { mode: "standard", tokens: ["surface", "ink", "muted", "accent", "line", "radius"] },
  "compress-images#compressor": { mode: "tool", tokens: [] },
  "code-block#snippet": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "stat-card#kpi": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "trend-chart#chart": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "breakdown-chart#stacked": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "compact-breakdown#card": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "metering-chart#daily": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "model-usage#providers": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "experiment-card#ab": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "blur-crossfade#morph": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "sandtable-town#town": { mode: "standard", tokens: ["surface", "ink", "line", "accent", "radius"] },
  "grid-background#drift": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "number-ticker#odometer": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "text-reveal#blur": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "tilt-card#glare": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius"] },
  "evil-charts#glow": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "voice-orb-states#glow": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "snapcn-motion#motion": { mode: "standard", tokens: ["surface", "ink", "font", "radius", "line", "accent", "wall-bg", "card", "overlay"] },
  "shader-surfaces#surfaces": { mode: "material", tokens: ["surface", "ink", "line", "accent", "radius", "font"] },
  "line-mask-reveal#reveal": { mode: "standard", tokens: ["ink", "accent", "accent-soft", "font"] },
  "stream-text-styles#play": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "glass-folder-fan#fan": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "middle-truncate#list": { mode: "standard", tokens: ["ink", "font"] },
  "lenticular-card#flip": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "cube-motion-timing#compare": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "glasswork-lens#lens": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "pro-threads#threads": { mode: "material", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "layered-wave-light#wave": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "ascii-dither#filter": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "shockwave-glow#glow": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "book-flip-cards#books": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "holo-flip-card#card": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "ring-depth-cards#ring": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "number-transitions#modes": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "plus-lighter-text#blend": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "vinyl-turntable#player": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "redline-walkthrough#inspect": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "iso-wireframe-anatomy#layers": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "type-polish-switches#switches": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "time-loupe-memory#loupe": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "call-timeline-viz#timeline": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "swarm-mosaic-gather#gather": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "variable-font-lab#lab": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "code-cadence-reader#reader": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "design-principle-cards#principles": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "scrollytelling-chart#story": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "networth-sankey-card#cashflow": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "isotype-unit-wall#isotype": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "playable-rule-sim#sim": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "mechanical-escapement#watch": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "interactive-skill-map#roadmap": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "icon-scale-honesty#scale": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "magazine-spread-3d#spread": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "page-atlas-minimap#atlas": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "cosmos-dark-matrix#matrix": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "emptiness-vessel-card#vessel": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "angled-device-stage#mockup": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "nordic-grid-editorial#editorial": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "bezier-glyph-inspector#glyph": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "depth-scroll-story#dive": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "wireframe-cinema-reveal#cinema": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "directory-constellation#constellation": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
  "spring-curve-reanimator#spring": { mode: "standard", tokens: ["surface", "surface-subtle", "ink", "muted", "accent", "line", "radius", "font"] },
};

// 禁止出现在组件运行时源码（剥离注释后）中的演示业务词与虚构人名
const FORBIDDEN_DEMO_TERMS = [
  "林夏", "周叙", "陆沉", "苏晚", "陈知", "江宁", "顾言", "沈清",
  "会议纪要", "京都三日", "添加愿望", "去海边看一次日出", "对话 96.4",
  "露营", "日出", "甜品",
];

// 若多个中文业务分类名同时在默认配置里硬编码，也标为演示假数据
const DEMO_CLUSTER_TERMS = [
  ["群聊", "邮箱", "代码库", "工单"],
  ["对话", "文件", "工具", "系统", "记忆"],
];

const FOREIGN_THEME = {
  "--dp-surface": "#faf6ef",
  "--dp-surface-subtle": "#efe7db",
  "--dp-ink": "#2a2118",
  "--dp-ink-2": "#4e4033",
  "--dp-muted": "#7c6d5c",
  "--dp-accent": "#b8561c",
  "--dp-accent-soft": "rgba(184, 86, 28, 0.14)",
  "--dp-line": "rgba(42, 33, 24, 0.14)",
  "--dp-radius": "8px",
  "--dp-font": 'Georgia, "Noto Serif SC", serif',
};

function parseArgs(argv) {
  const opts = { render: false, group: null, id: null, screenshots: null, json: false, showcase: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--render") opts.render = true;
    else if (a === "--json") opts.json = true;
    else if (a === "--showcase") opts.showcase = true;
    else if (a === "--group") opts.group = argv[++i] ?? null;
    else if (a.startsWith("--group=")) opts.group = a.slice("--group=".length);
    else if (a === "--id") opts.id = argv[++i] ?? null;
    else if (a.startsWith("--id=")) opts.id = a.slice("--id=".length);
    else if (a === "--screenshots") opts.screenshots = argv[++i] ?? null;
    else if (a.startsWith("--screenshots=")) opts.screenshots = a.slice("--screenshots=".length);
  }
  if (opts.showcase === null) opts.showcase = opts.render && !opts.group && !opts.id;
  return opts;
}

/** 剥离 JS 注释（保留字符串字面量）并剥离模板内 CSS 的块注释 */
function stripAllComments(src) {
  const noJsComments = src.replace(
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (m, str) => (str ? str : "")
  );
  // 剥离模板字符串内 <style>...</style> 中的 CSS 注释 /* ... */
  return noJsComments.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, (block) =>
    block.replace(/\/\*[\s\S]*?\*\//g, "")
  );
}

/** 提取源码中所有 CSS 块（<style> 或 const CSS = `...`）并剥离 CSS 注释 */
function extractCssText(src) {
  const blocks = [];
  const styleRe = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let m;
  while ((m = styleRe.exec(src))) blocks.push(m[1]);
  // 若有独立 CSS 字符串常量也一并纳入（防遗漏）
  const constCssRe = /(?:const|let)\s+(?:CSS|STYLES?|STYLE_CSS)\s*=\s*`([\s\S]*?)`/g;
  while ((m = constCssRe.exec(src))) blocks.push(m[1]);
  const joined = blocks.length ? blocks.join("\n") : src;
  return joined.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** 扫描 CSS 中不在 @media (hover: hover) and (pointer: fine) 内的 :hover 规则 */
function findUnscopedHovers(css) {
  const violations = [];
  let i = 0;
  const n = css.length;
  const stack = []; // { type: "media-fine" | "media-other" | "rule" }
  let buf = "";
  let line = 1;

  while (i < n) {
    const ch = css[i];
    if (ch === "\n") line++;
    if (ch === "{") {
      const header = buf.trim();
      const inFineMedia = stack.some((s) => s.type === "media-fine");
      if (/^@media\b/i.test(header)) {
        const isFine = /hover\s*:\s*hover/i.test(header) && /pointer\s*:\s*fine/i.test(header);
        stack.push({ type: isFine ? "media-fine" : "media-other" });
      } else {
        if (!inFineMedia && /:hover\b/.test(header)) {
          violations.push({ line, selector: header.replace(/\s+/g, " ").slice(0, 80) });
        }
        stack.push({ type: "rule" });
      }
      buf = "";
    } else if (ch === "}") {
      stack.pop();
      buf = "";
    } else if (ch === ";") {
      buf = "";
    } else {
      buf += ch;
    }
    i++;
  }
  return violations;
}

function collectParts(resolved) {
  const lib = loadLibrary(resolved);
  const living = resolved.livingDir;
  const notes = [...new Set(lib.inventions.map((i) => i.note))];
  const parts = [];
  for (const note of notes) {
    const pfPath = path.join(living, note, "part.json");
    if (!fs.existsSync(pfPath)) continue;
    const pf = JSON.parse(fs.readFileSync(pfPath, "utf8"));
    for (const [anchor, p] of Object.entries(pf)) {
      if (!p.stage?.page) continue;
      const s = p.stage;
      parts.push({
        id: `${note}#${anchor}`,
        note,
        anchor,
        name: s.name ?? p.aliases?.[0] ?? anchor,
        group: problemGroupOf(note, anchor, s.problem),
        stage: `${note}/${s.page}`,
        stageAbs: path.join(living, note, s.page),
        component: s.component ?? null,
        componentAbs: s.component?.file ? path.join(living, note, s.component.file) : null,
        partData: p,
        stageData: s,
      });
    }
  }
  return parts;
}

function auditPartStatic(part) {
  const errors = [];
  const warnings = [];
  const role = VISUAL_ROLES[part.id];
  if (!role) {
    errors.push(`未在 VISUAL_ROLES 视觉角色表中登记`);
  }
  const mode = role?.mode ?? "standard";

  // 1. part.json 完整度检查（准确字段层级）
  const p = part.partData;
  const s = part.stageData;
  if (!Array.isArray(p.states) || p.states.length === 0) errors.push("part.json 缺少顶层 states（非空数组）");
  if (!p.a11y || typeof p.a11y !== "object" || Object.keys(p.a11y).length === 0) errors.push("part.json 缺少顶层 a11y");
  if (!s.blurb || !String(s.blurb).trim()) errors.push("part.json 缺少 stage.blurb");
  if (!s.pitch || !String(s.pitch).trim()) errors.push("part.json 缺少 stage.pitch");
  if (!s.contrast?.naive || !String(s.contrast.naive).trim()) errors.push("part.json 缺少 stage.contrast.naive");
  if (!s.contrast?.better || !String(s.contrast.better).trim()) errors.push("part.json 缺少 stage.contrast.better");
  if (!s.tryIt || !String(s.tryIt).trim()) errors.push("part.json 缺少 stage.tryIt");
  if (!s.formula || !String(s.formula).trim()) errors.push("part.json 缺少 stage.formula");
  if (!s.principles || !String(s.principles).trim()) errors.push("part.json 缺少 stage.principles");
  if (!Array.isArray(s.scenarios) || s.scenarios.length === 0) errors.push("part.json 缺少 stage.scenarios");
  if (!s.supportsDark) errors.push("part.json 缺少 stage.supportsDark: true");

  // 2. 多文件工具标本豁免单文件 Web Component 源码检查
  if (mode === "tool") {
    return { id: part.id, group: part.group, mode, errors, warnings };
  }

  if (!part.componentAbs || !fs.existsSync(part.componentAbs)) {
    errors.push(`组件源码文件不存在：${part.component?.file ?? "(未配置)"}`);
    return { id: part.id, group: part.group, mode, errors, warnings };
  }

  const raw = fs.readFileSync(part.componentAbs, "utf8");
  const clean = stripAllComments(raw);
  const css = extractCssText(raw);

  // 3. 按视觉角色校验 --dp-* 令牌消费
  if (mode !== "headless") {
    const missingTokens = [];
    for (const tok of role?.tokens ?? []) {
      const re = new RegExp(`var\\(\\s*--dp-${tok}\\b`);
      if (!re.test(css)) missingTokens.push(`--dp-${tok}`);
    }
    if (missingTokens.length) {
      errors.push(`未消费声明的主题变量：${missingTokens.join(", ")}`);
    }
  }

  // 4. 运行时业务演示数据扫描（已剥离 JS 与 CSS 注释）
  const hitTerms = FORBIDDEN_DEMO_TERMS.filter((t) => clean.includes(t));
  if (hitTerms.length) {
    errors.push(`运行时源码疑似硬编码业务演示数据：${hitTerms.join("、")}`);
  }
  for (const cluster of DEMO_CLUSTER_TERMS) {
    const matched = cluster.filter((t) => clean.includes(t));
    if (matched.length >= 3) {
      errors.push(`运行时源码疑似硬编码默认业务分类集：${matched.join("、")}`);
    }
  }

  // 5. 动效、悬停、深色模式、减弱动效与无障碍检查
  if (/\btransition\s*:\s*all\b/i.test(css)) errors.push("禁止使用 transition: all");
  if (/\bscale\(\s*0(?:\.0+)?\s*\)/i.test(css)) errors.push("禁止使用 scale(0) 进场");
  if (/\bease-in(?![-\w])/i.test(css)) errors.push("禁止使用 ease-in 界面动效");

  const hoverViolations = findUnscopedHovers(css);
  if (hoverViolations.length) {
    errors.push(`存在 ${hoverViolations.length} 处未包裹在 @media (hover: hover) and (pointer: fine) 内的 :hover（如：${hoverViolations[0].selector}）`);
  }

  if (mode !== "headless") {
    if (!/theme\s*=\s*["']dark["']/.test(css) && !/data-theme/.test(css)) {
      errors.push('未检测到 theme="dark" 深色模式样式适配');
    }
  }
  if (!/prefers-reduced-motion/.test(clean) && !/reduced-motion/.test(clean)) {
    errors.push("未检测到 prefers-reduced-motion / reduced-motion 减弱动效适配");
  }

  // 特定无障碍回归：dp-collapsible-item 收起态必须设 inert 与 aria-hidden
  if (part.id === "triage#archive-collapse") {
    if (!/\binert\b/.test(clean) || !/aria-hidden/.test(clean)) {
      errors.push('dp-collapsible-item 收起态必须设置 inert 与 aria-hidden="true"');
    }
  }

  return { id: part.id, group: part.group, mode, errors, warnings };
}

// ---------- 零依赖 Chrome CDP 驱动（Node 22 原生 WebSocket） ----------

function resolveChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    DEFAULT_CHROME_MAC,
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error(
    `找不到本机 Chrome 浏览器，无法执行 --render 实测。\n` +
      `请安装 Google Chrome（macOS 默认路径：${DEFAULT_CHROME_MAC}），或通过环境变量 CHROME_PATH=/path/to/chrome 指定可执行文件。`
  );
}

async function launchChromeCdp() {
  const chromePath = resolveChromePath();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "dp-audit-chrome-"));
  const proc = spawn(
    chromePath,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--disable-default-apps",
      "--disable-extensions",
      "--disable-sync",
      "--mute-audio",
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = "";
    const timer = setTimeout(() => reject(new Error(`启动 Chrome 超时。\n${stderr}`)), 15000);
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome 异常退出（code=${code}）。\n${stderr}`));
    });
  });

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", (e) => reject(new Error(`无法连接 Chrome CDP: ${e.message ?? "error"}`)), { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`CDP ${msg.error.message}`));
      else resolve(msg.result);
    } else if (msg.method) {
      const fns = listeners.get(msg.method);
      if (fns) for (const fn of fns) fn(msg.params, msg.sessionId);
    }
  });

  const send = (method, params = {}, sessionId = undefined) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
      ws.send(JSON.stringify(payload));
    });

  const on = (method, fn) => {
    if (!listeners.has(method)) listeners.set(method, new Set());
    listeners.get(method).add(fn);
    return () => listeners.get(method)?.delete(fn);
  };

  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Page.enable", {}, sessionId);
  await send("Runtime.enable", {}, sessionId);
  await send("Log.enable", {}, sessionId);

  const close = async () => {
    try { ws.close(); } catch {}
    try { proc.kill("SIGTERM"); } catch {}
    await new Promise((r) => setTimeout(r, 150));
    try { proc.kill("SIGKILL"); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  };

  return { send, on, sessionId, close };
}

async function navigateAndWait(cdp, url, width, height) {
  const consoleErrors = [];
  const pageErrors = [];
  const offConsole = cdp.on("Runtime.consoleAPICalled", (p, sid) => {
    if (sid !== cdp.sessionId) return;
    if (p.type === "error") {
      const txt = (p.args ?? []).map((a) => a.value ?? a.description ?? "").join(" ");
      consoleErrors.push(txt || "console.error");
    }
  });
  const offExc = cdp.on("Runtime.exceptionThrown", (p, sid) => {
    if (sid !== cdp.sessionId) return;
    const d = p.exceptionDetails;
    pageErrors.push(d?.exception?.description || d?.text || "Uncaught exception");
  });

  try {
    await cdp.send(
      "Emulation.setDeviceMetricsOverride",
      { width, height, deviceScaleFactor: 2, mobile: width <= 480 },
      cdp.sessionId
    );
    const loadDone = new Promise((resolve) => {
      const off = cdp.on("Page.loadEventFired", (_, sid) => {
        if (sid !== cdp.sessionId) return;
        off();
        resolve();
      });
      setTimeout(() => { off(); resolve(); }, 10000);
    });
    await cdp.send("Page.navigate", { url }, cdp.sessionId);
    await loadDone;

    // 等字体、Custom Elements 与首帧布局稳定
    await cdp.send(
      "Runtime.evaluate",
      {
        awaitPromise: true,
        returnByValue: true,
        expression: `(async () => {
          if (document.fonts?.ready) await document.fonts.ready;
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          await new Promise((r) => setTimeout(r, 220));
          return true;
        })()`,
      },
      cdp.sessionId
    );
    return { consoleErrors, pageErrors };
  } finally {
    offConsole();
    offExc();
  }
}

async function evaluateJson(cdp, expression) {
  const res = await cdp.send(
    "Runtime.evaluate",
    { expression, awaitPromise: true, returnByValue: true },
    cdp.sessionId
  );
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
  }
  return res.result?.value;
}

async function auditRenderStage(cdp, baseUrl, part, opts) {
  const role = VISUAL_ROLES[part.id] ?? { mode: "standard", tokens: [] };
  const errors = [];
  const shotsDir = opts.screenshots ? path.resolve(opts.screenshots) : null;
  if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

  const combos = [
    { width: 1440, height: 900, theme: "light", label: "desktop-light" },
    { width: 1440, height: 900, theme: "dark", label: "desktop-dark" },
    { width: 366, height: 800, theme: "light", label: "mobile-light" },
    { width: 366, height: 800, theme: "dark", label: "mobile-dark" },
  ];

  for (const c of combos) {
    const sep = part.stage.includes("?") ? "&" : "?";
    const url = `${baseUrl}/living/${part.stage}${sep}theme=${c.theme}`;
    const { consoleErrors, pageErrors } = await navigateAndWait(cdp, url, c.width, c.height);
    if (consoleErrors.length) errors.push(`[${c.label}] console.error: ${consoleErrors.join(" | ")}`);
    if (pageErrors.length) errors.push(`[${c.label}] pageerror: ${pageErrors.join(" | ")}`);

    // 水平溢出与裁切检查
    const layout = await evaluateJson(
      cdp,
      `(() => {
        const vw = window.innerWidth;
        const docSw = document.documentElement.scrollWidth;
        const bodySw = document.body.scrollWidth;
        const overflowX = Math.max(docSw, bodySw) > vw + 2;

        // 检查主体元素是否横向超出视口，以及舞台卡内是否有明显的意外纵向文字裁切
        const tag = ${JSON.stringify(part.component?.tag ?? null)};
        const host = tag ? document.querySelector(tag) : document.body.firstElementChild;
        let hostOutOfBounds = false;
        let hostRect = null;
        if (host) {
          const r = host.getBoundingClientRect();
          hostRect = { left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), height: Math.round(r.height) };
          if (r.width > 0 && (r.left < -4 || r.right > vw + 4)) hostOutOfBounds = true;
        }

        // 检查组件容器内带 overflow:hidden 且非单行省略的明显垂直截断
        const clips = [];
        const checkNode = (el) => {
          if (!el || el.nodeType !== 1) return;
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return;
          const rect = el.getBoundingClientRect();
          if (rect.width < 10 || rect.height < 10) return;
          const isSingleLineEllipsis = cs.whiteSpace === "nowrap" && cs.textOverflow === "ellipsis";
          if (!isSingleLineEllipsis && (cs.overflowY === "hidden" || cs.overflowY === "clip")) {
            if (el.scrollHeight > el.clientHeight + 6 && el.textContent && el.textContent.trim().length > 0) {
              // 排除显式动画折叠/滚动舞台容器（如 data-collapsed、height:0、tab/carousel/slider/ticker 等）
              const roleAttr = el.getAttribute("data-dp-clip-ok") || el.className || "";
              const isExpectedClip = /viewport|track|rail|slot|ticker|rotator|stage|peek|drawer|collapse|panel|mask|lens|glass|marquee|drum|bar|fill/i.test(String(roleAttr));
              if (!isExpectedClip) {
                clips.push({ tag: el.tagName.toLowerCase(), cls: String(el.className || "").slice(0, 40), sh: el.scrollHeight, ch: el.clientHeight });
              }
            }
          }
        };
        if (host) {
          checkNode(host);
          if (host.shadowRoot) {
            host.shadowRoot.querySelectorAll("*").forEach(checkNode);
          }
        }
        return { vw, docSw, bodySw, overflowX, hostOutOfBounds, hostRect, clips };
      })()`
    );

    if (layout.overflowX && !role.exemptClip) {
      errors.push(`[${c.label}] 水平溢出（scrollWidth=${Math.max(layout.docSw, layout.bodySw)} > vw=${layout.vw}）`);
    }
    if (layout.hostOutOfBounds && !role.exemptClip) {
      errors.push(`[${c.label}] 组件超出视口边界（${JSON.stringify(layout.hostRect)}, vw=${layout.vw}）`);
    }

    if (shotsDir && (c.label === "desktop-light" || c.label === "desktop-dark" || c.label === "mobile-light")) {
      const safeName = `${part.id.replace("#", "__")}__${c.label}.png`;
      const shot = await cdp.send("Page.captureScreenshot", { format: "png" }, cdp.sessionId);
      fs.writeFileSync(path.join(shotsDir, safeName), Buffer.from(shot.data, "base64"));
    }

    // 在桌面浅色下注入陌生主题变量，实测 Shadow DOM 计算样式真实响应
    if (c.label === "desktop-light" && role.mode !== "headless" && role.mode !== "tool" && part.component?.tag) {
      const themeCheck = await evaluateJson(
        cdp,
        `(async () => {
          const tag = ${JSON.stringify(part.component.tag)};
          const foreign = ${JSON.stringify(FOREIGN_THEME)};
          const hosts = [...document.querySelectorAll(tag)];
          if (!hosts.length) return { ok: false, reason: "舞台页未找到组件标签 <" + tag + ">" };

          const snap = () => {
            const out = [];
            for (const h of hosts) {
              const root = h.shadowRoot;
              if (!root) continue;
              const nodes = [h, ...root.querySelectorAll("*")];
              for (const el of nodes) {
                const cs = getComputedStyle(el);
                out.push({
                  bg: cs.backgroundColor,
                  color: cs.color,
                  bTop: cs.borderTopColor,
                  bLeft: cs.borderLeftColor,
                  bRad: cs.borderTopLeftRadius,
                  shadow: cs.boxShadow,
                  fill: cs.fill,
                  stroke: cs.stroke,
                  font: cs.fontFamily,
                });
              }
            }
            return out;
          };

          const before = snap();
          for (const [k, v] of Object.entries(foreign)) {
            document.documentElement.style.setProperty(k, v);
            for (const h of hosts) h.style.setProperty(k, v);
          }
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          await new Promise((r) => setTimeout(r, 280));
          const after = snap();

          let changedCount = 0;
          const matchedTokens = { surface: false, ink: false, accent: false, line: false, radius: false, font: false };
          for (let i = 0; i < Math.min(before.length, after.length); i++) {
            const b = before[i];
            const a = after[i];
            for (const key of Object.keys(a)) {
              if (b[key] !== a[key]) changedCount++;
            }
            if (a.bg === "rgb(250, 246, 239)" || a.bg === "rgb(239, 231, 219)" || a.color === "rgb(250, 246, 239)") matchedTokens.surface = true;
            if (a.color === "rgb(42, 33, 24)" || a.bg === "rgb(42, 33, 24)" || a.color === "rgb(78, 64, 51)" || a.color === "rgb(124, 109, 92)" || a.fill === "rgb(42, 33, 24)" || a.stroke === "rgb(42, 33, 24)") matchedTokens.ink = true;
            if (a.bg === "rgb(184, 86, 28)" || a.color === "rgb(184, 86, 28)" || a.bTop === "rgb(184, 86, 28)" || a.fill === "rgb(184, 86, 28)" || a.stroke === "rgb(184, 86, 28)" || String(a.bg).includes("184, 86, 28") || String(a.shadow).includes("184, 86, 28")) matchedTokens.accent = true;
            if (String(a.bTop).includes("42, 33, 24") || String(a.bLeft).includes("42, 33, 24") || String(a.shadow).includes("42, 33, 24") || String(a.stroke).includes("42, 33, 24")) matchedTokens.line = true;
            if (a.bRad === "8px" && b.bRad !== "8px") matchedTokens.radius = true;
            if (String(a.font).toLowerCase().includes("georgia")) matchedTokens.font = true;
          }
          return { ok: true, nodeCount: after.length, changedCount, matchedTokens };
        })()`
      );

      if (!themeCheck.ok) {
        errors.push(`[foreign-theme] ${themeCheck.reason}`);
      } else {
        if (themeCheck.changedCount === 0) {
          errors.push(`[foreign-theme] 注入陌生主题变量后 Shadow DOM 计算样式无任何变化（疑似假换肤）`);
        } else {
          // 按视觉角色验证至少核心可见角色真实响应
          const m = themeCheck.matchedTokens;
          const declared = new Set(role.tokens);
          const expectedHits = [];
          if (declared.has("surface") && !m.surface) expectedHits.push("surface");
          if (declared.has("ink") && !m.ink) expectedHits.push("ink");
          if (role.mode === "material" && declared.has("radius") && !m.radius && !m.line) {
            expectedHits.push("radius/line");
          }
          if (expectedHits.length) {
            errors.push(`[foreign-theme] Shadow DOM 未观察到以下声明角色的真实计算样式变化：${expectedHits.join(", ")}（matched=${JSON.stringify(m)}）`);
          }
        }
      }
    }
  }

  return errors;
}

async function auditShowcase(cdp, baseUrl, opts) {
  const errors = [];
  const shotsDir = opts.screenshots ? path.resolve(opts.screenshots) : null;
  if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

  const combos = [
    { width: 1440, height: 900, theme: "light", label: "showcase-desktop-light" },
    { width: 1440, height: 900, theme: "dark", label: "showcase-desktop-dark" },
    { width: 366, height: 800, theme: "light", label: "showcase-mobile-light" },
    { width: 366, height: 800, theme: "dark", label: "showcase-mobile-dark" },
  ];

  for (const c of combos) {
    const url = `${baseUrl}/living/showcase/index.html`;
    const { consoleErrors, pageErrors } = await navigateAndWait(cdp, url, c.width, c.height);
    if (c.theme === "dark") {
      await evaluateJson(
        cdp,
        `(async () => {
          document.documentElement.dataset.theme = "dark";
          document.querySelectorAll("*").forEach((el) => {
            if (el.tagName.startsWith("DP-")) el.setAttribute("theme", "dark");
          });
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          return true;
        })()`
      );
    }
    if (consoleErrors.length) errors.push(`[${c.label}] console.error: ${consoleErrors.join(" | ")}`);
    if (pageErrors.length) errors.push(`[${c.label}] pageerror: ${pageErrors.join(" | ")}`);

    const res = await evaluateJson(
      cdp,
      `(() => {
        const vw = window.innerWidth;
        const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
        const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
        const dpAccent = getComputedStyle(document.documentElement).getPropertyValue("--dp-accent").trim();
        return { vw, sw, overflowX: sw > vw + 2, accent, dpAccent };
      })()`
    );
    if (res.overflowX) errors.push(`[${c.label}] 水平溢出（scrollWidth=${res.sw} > vw=${res.vw}）`);
    const expectedAccent = c.theme === "dark" ? "#5b8cff" : "#2558e8";
    if (res.accent.toLowerCase() !== expectedAccent) {
      errors.push(`[${c.label}] showcase --accent=${res.accent}，期望 ${expectedAccent}`);
    }
    if (shotsDir && (c.label === "showcase-desktop-light" || c.label === "showcase-desktop-dark")) {
      const shot = await cdp.send("Page.captureScreenshot", { format: "png" }, cdp.sessionId);
      fs.writeFileSync(path.join(shotsDir, `${c.label}.png`), Buffer.from(shot.data, "base64"));
    }
  }
  return errors;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const resolved = resolveRoot(false);
  let parts = collectParts(resolved);

  if (opts.group) {
    parts = parts.filter((p) => p.group === opts.group);
    if (!parts.length) {
      console.error(`未找到问题组「${opts.group}」。可选：${PROBLEM_GROUPS.map((g) => g.id).join(" / ")}`);
      process.exit(1);
    }
  }
  if (opts.id) {
    parts = parts.filter((p) => p.id === opts.id);
    if (!parts.length) {
      console.error(`未找到组件「${opts.id}」。`);
      process.exit(1);
    }
  }

  const results = parts.map((part) => ({ part, staticRes: auditPartStatic(part), renderErrors: [] }));
  let showcaseErrors = [];

  if (opts.render) {
    const server = await startServer(resolved, 0);
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;
    let cdp = null;
    try {
      cdp = await launchChromeCdp();
      for (const r of results) {
        r.renderErrors = await auditRenderStage(cdp, baseUrl, r.part, opts);
      }
      if (opts.showcase) {
        showcaseErrors = await auditShowcase(cdp, baseUrl, opts);
      }
    } finally {
      if (cdp) await cdp.close();
      await new Promise((r) => server.close(r));
    }
  }

  const summary = {
    total: results.length,
    passed: 0,
    failed: 0,
    mode: opts.render ? "static+render" : "static",
    groups: {},
    showcaseErrors,
  };

  for (const r of results) {
    const allErrs = [...r.staticRes.errors, ...r.renderErrors];
    const ok = allErrs.length === 0;
    if (ok) summary.passed++;
    else summary.failed++;
    if (!summary.groups[r.part.group]) summary.groups[r.part.group] = { total: 0, passed: 0, failed: 0, items: [] };
    const g = summary.groups[r.part.group];
    g.total++;
    if (ok) g.passed++;
    else g.failed++;
    g.items.push({ id: r.part.id, mode: r.staticRes.mode, ok, errors: allErrs });
  }

  if (opts.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(`Studio 组件自动质检（模式：${summary.mode}，数据源：${resolved.root}）`);
    for (const [gName, g] of Object.entries(summary.groups)) {
      console.log(`\n[${gName}] ${g.passed}/${g.total} 通过`);
      for (const it of g.items) {
        if (it.ok) {
          console.log(`  PASS  ${it.id} (${it.mode})`);
        } else {
          console.log(`  FAIL  ${it.id} (${it.mode})`);
          for (const e of it.errors) console.log(`        - ${e}`);
        }
      }
    }
    if (opts.showcase) {
      if (showcaseErrors.length === 0) {
        console.log(`\n[组合样板 showcase/index.html] PASS`);
      } else {
        console.log(`\n[组合样板 showcase/index.html] FAIL`);
        for (const e of showcaseErrors) console.log(`        - ${e}`);
      }
    }
    console.log(`\n总计：${summary.passed}/${summary.total} 通过，${summary.failed} 失败${showcaseErrors.length ? `，showcase ${showcaseErrors.length} 项失败` : ""}`);
  }

  if (summary.failed > 0 || showcaseErrors.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
