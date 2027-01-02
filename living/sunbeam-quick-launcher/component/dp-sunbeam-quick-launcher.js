/**
 * <dp-sunbeam-quick-launcher>
 * 明亮轻快的高效动作启动器：支持原地变出高亮行内参数胶囊槽、Tab 飞跳联动实时收窄候选、回车即出底栏结构化执行回执卡。
 * 零依赖原生 Web Component，支持 theme="dark"、reduced-motion、lang="zh|en"、density="comfortable|compact"、preset。
 */

const ICONS = {
  sun: `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"/></svg>`,
  rocket: `<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.6 6.4 6.4 9.6M13.5 2.5c-2.8-.1-5.4 1-7.2 2.8L4.5 7.1l4.4 4.4 1.8-1.8c1.8-1.8 2.9-4.4 2.8-7.2Z"/><path d="M4.5 7.1 2.5 7.6 4.4 9.5M8.9 11.5l-.5 2-1.9-1.9"/></svg>`,
  filter: `<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 3.2h11.6L9.5 8.3v4.1l-3-1.4V8.3L2.2 3.2Z"/></svg>`,
  scale: `<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.2" y="2.8" width="4.4" height="4.4" rx="1"/><rect x="9.4" y="2.8" width="4.4" height="4.4" rx="1"/><rect x="2.2" y="9.4" width="4.4" height="4.4" rx="1"/><path d="M11.6 9.6v4M9.6 11.6h4"/></svg>`,
  clock: `<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="M8 4.8V8l2.3 1.4"/></svg>`,
  megaphone: `<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.6 3.2 5.4 6H3a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2.4l7.2 2.8V3.2Z"/><path d="M5.2 10l.8 3.2h1.7L7 10"/></svg>`,
  spark: `<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.2 9.4 6.2 13.5 7.6 9.4 9 8 13 6.6 9 2.5 7.6 6.6 6.2 8 2.2Z"/></svg>`,
  broom: `<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.8 2.4 7.4 6.8M5.4 6.2l4.4 4.4-2.6 2.8a1.2 1.2 0 0 1-1.7.1L2.6 10.6a1.2 1.2 0 0 1 .1-1.7l2.7-2.7Z"/></svg>`,
  back: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.8 3.5 5.2 8l4.6 4.5"/></svg>`,
  check: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 8.4 6.4 11.6 12.8 4.8"/></svg>`,
  enter: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 3.8v4.2a1.6 1.6 0 0 1-1.6 1.6H3.8"/><path d="M6.4 7 3.8 9.6 6.4 12.2"/></svg>`,
  close: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8"/></svg>`,
  bolt: `<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.2 1.8 3.8 9h4l-.9 5.2L12.2 7h-4l1-5.2Z"/></svg>`,
};

function iconMarkup(name) {
  return Object.hasOwn(ICONS, name) ? ICONS[name] : ICONS.bolt;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function highlightMatch(text, query) {
  const safe = escapeHtml(text);
  const q = String(query ?? "").trim();
  if (!q) return safe;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return safe;
  const before = escapeHtml(text.slice(0, idx));
  const hit = escapeHtml(text.slice(idx, idx + q.length));
  const after = escapeHtml(text.slice(idx + q.length));
  return `${before}<mark class="match">${hit}</mark>${after}`;
}

const COPY = {
  zh: {
    brand: "Sunbeam",
    searchPlaceholder: "搜索动作、命令或按 ⌘1–5 立即填空…",
    groupSlotted: "行内参数动作",
    groupInstant: "即刻执行",
    slotStep: (i, total, label) => `槽位 ${i + 1}/${total} · ${label}`,
    matchCount: (n, total) => `${n}/${total} 项候选`,
    actionCount: (n) => `${n} 个可用动作`,
    backToAll: "全部动作",
    runNow: "执行",
    fillHint: "填空",
    instantHint: "直达",
    tabNext: "Tab 切槽",
    emptyActions: "未找到匹配动作",
    emptyActionsSub: "试试输入「部署」「筛选」「算力」或清空关键词",
    emptyOptions: (q) => `候选表无「${q}」`,
    useCustom: (q) => `按回车填入自定义值「${q}」`,
    clearQuery: "清空筛选",
    receiptTag: "执行回执",
    receiptEdit: "改参数",
    receiptRerun: "再跑一次",
    receiptDismiss: "关闭回执",
    receiptReady: "已派发",
    footerSearch: [
      ["↑↓", "切换"],
      ["↵", "展开槽位 / 执行"],
      ["⌘1–5", "直达动作"],
    ],
    footerSlot: [
      ["Tab", "飞跳槽位"],
      ["↑↓", "选候选"],
      ["↵", "确认并执行"],
      ["Esc", "返回列表"],
    ],
    liveOpenAction: (name) => `已打开动作 ${name}，按 Tab 在参数槽位间切换`,
    liveSlotPick: (slot, val) => `已将 ${slot} 设为 ${val}`,
    liveSlotFocus: (slot, count) => `聚焦参数槽 ${slot}，当前 ${count} 项候选`,
    liveExecuted: (summary, ms) => `已执行：${summary}，耗时 ${ms} 毫秒`,
    liveReset: "已返回全部动作列表",
    customBadge: "自定义",
  },
  en: {
    brand: "Sunbeam",
    searchPlaceholder: "Search actions or press ⌘1–5 to jump into slots…",
    groupSlotted: "Inline Parameter Actions",
    groupInstant: "Instant Actions",
    slotStep: (i, total, label) => `Slot ${i + 1}/${total} · ${label}`,
    matchCount: (n, total) => `${n}/${total} matches`,
    actionCount: (n) => `${n} actions ready`,
    backToAll: "All actions",
    runNow: "Run",
    fillHint: "Slots",
    instantHint: "Run",
    tabNext: "Tab next",
    emptyActions: "No matching actions",
    emptyActionsSub: 'Try "deploy", "filter", "scale", or clear your query',
    emptyOptions: (q) => `No preset matches "${q}"`,
    useCustom: (q) => `Press Enter to use custom value "${q}"`,
    clearQuery: "Clear filter",
    receiptTag: "Receipt",
    receiptEdit: "Edit slots",
    receiptRerun: "Re-run",
    receiptDismiss: "Dismiss receipt",
    receiptReady: "Dispatched",
    footerSearch: [
      ["↑↓", "Navigate"],
      ["↵", "Open slots / Run"],
      ["⌘1–5", "Quick jump"],
    ],
    footerSlot: [
      ["Tab", "Hop slot"],
      ["↑↓", "Pick option"],
      ["↵", "Commit & run"],
      ["Esc", "Back"],
    ],
    liveOpenAction: (name) => `Opened ${name}. Press Tab to hop between parameter slots.`,
    liveSlotPick: (slot, val) => `Set ${slot} to ${val}`,
    liveSlotFocus: (slot, count) => `Focused ${slot} slot with ${count} candidates`,
    liveExecuted: (summary, ms) => `Executed ${summary} in ${ms}ms`,
    liveReset: "Returned to all actions",
    customBadge: "Custom",
  },
};

function buildCatalog(lang) {
  const en = lang === "en";
  return [
    {
      id: "deploy",
      icon: "rocket",
      shortcut: "1",
      category: en ? "Release" : "发布运维",
      title: en ? "Deploy build" : "部署版本",
      keywords: ["deploy", "release", "ship", "部署", "发版", "上线", "环境", "区域"],
      segments: en
        ? [
            { type: "text", value: "Deploy" },
            { type: "slot", key: "env" },
            { type: "text", value: "to" },
            { type: "slot", key: "region" },
          ]
        : [
            { type: "text", value: "部署" },
            { type: "slot", key: "env" },
            { type: "text", value: "到" },
            { type: "slot", key: "region" },
          ],
      slots: [
        {
          key: "env",
          label: en ? "Environment" : "目标环境",
          placeholder: en ? "Environment" : "环境",
          options: () =>
            en
              ? [
                  { value: "Production", code: "prod", tone: "amber", meta: "Protected · Zero-downtime blue/green" },
                  { value: "Staging", code: "stg", tone: "sky", meta: "Pre-release QA · Auto smoke suite" },
                  { value: "Canary 10%", code: "canary", tone: "emerald", meta: "10% traffic slice · Auto rollback" },
                  { value: "Dev Sandbox", code: "dev", tone: "slate", meta: "Ephemeral preview · Hot reload" },
                ]
              : [
                  { value: "生产集群", code: "prod", tone: "amber", meta: "受保护 · 蓝绿零停机切换" },
                  { value: "预发验证", code: "stg", tone: "sky", meta: "发布前回归 · 自动冒烟检查" },
                  { value: "灰度金丝雀", code: "canary", tone: "emerald", meta: "10% 切流观察 · 异常自动回滚" },
                  { value: "开发沙箱", code: "dev", tone: "slate", meta: "按需临时环境 · 极速热更" },
                ],
        },
        {
          key: "region",
          label: en ? "Region" : "部署区域",
          placeholder: en ? "Region" : "区域",
          options: (filled) => {
            const isProd = filled.env === "生产集群" || filled.env === "Production";
            const isDev = filled.env === "开发沙箱" || filled.env === "Dev Sandbox";
            return en
              ? [
                  {
                    value: "Tokyo (ap-ne-1)",
                    code: "NRT",
                    tone: "emerald",
                    meta: isProd ? "Active-active · 18ms p95" : isDev ? "Warm pool · 21ms" : "Single AZ · 18ms",
                  },
                  {
                    value: "Singapore (ap-se-1)",
                    code: "SIN",
                    tone: "sky",
                    meta: isProd ? "Active-active · 26ms p95" : "Replica node · 26ms",
                  },
                  {
                    value: "Frankfurt (eu-ce-1)",
                    code: "FRA",
                    tone: "amber",
                    meta: isProd ? "EU residency · 84ms p95" : "Standby edge · 84ms",
                  },
                  {
                    value: "Silicon Valley (us-w1)",
                    code: "SJC",
                    tone: "slate",
                    meta: isProd ? "Primary US · 112ms p95" : "Preview cluster · 112ms",
                  },
                ]
              : [
                  {
                    value: "东京节点",
                    code: "ap-ne-1",
                    tone: "emerald",
                    meta: isProd ? "双活高可用 · 延迟 18ms" : isDev ? "暖池按需 · 延迟 21ms" : "单区镜像 · 延迟 18ms",
                  },
                  {
                    value: "新加坡节点",
                    code: "ap-se-1",
                    tone: "sky",
                    meta: isProd ? "亚太双活 · 延迟 26ms" : "热备副本 · 延迟 26ms",
                  },
                  {
                    value: "法兰克福节点",
                    code: "eu-ce-1",
                    tone: "amber",
                    meta: isProd ? "欧盟合规区 · 延迟 84ms" : "边缘节点 · 延迟 84ms",
                  },
                  {
                    value: "硅谷节点",
                    code: "us-w1",
                    tone: "slate",
                    meta: isProd ? "北美主集群 · 延迟 112ms" : "预览集群 · 延迟 112ms",
                  },
                ];
          },
        },
      ],
    },
    {
      id: "filter",
      icon: "filter",
      shortcut: "2",
      category: en ? "Views" : "视图检索",
      title: en ? "Filter tasks" : "筛选任务视图",
      keywords: ["filter", "tasks", "status", "sort", "筛选", "任务", "状态", "排序"],
      segments: en
        ? [
            { type: "text", value: "Filter" },
            { type: "slot", key: "status" },
            { type: "text", value: "tasks by" },
            { type: "slot", key: "sort" },
          ]
        : [
            { type: "text", value: "筛选" },
            { type: "slot", key: "status" },
            { type: "text", value: "任务，按" },
            { type: "slot", key: "sort" },
            { type: "text", value: "排序" },
          ],
      slots: [
        {
          key: "status",
          label: en ? "Task Status" : "任务状态",
          placeholder: en ? "Status" : "状态",
          options: () =>
            en
              ? [
                  { value: "In Progress", code: "14", tone: "amber", meta: "Active sprint · 3 due today" },
                  { value: "Blocked", code: "4", tone: "rose", meta: "Needs review or upstream unblock" },
                  { value: "Queued", code: "22", tone: "sky", meta: "Triaged backlog · Ready to pick" },
                  { value: "Completed", code: "39", tone: "emerald", meta: "Shipped in the last 7 days" },
                ]
              : [
                  { value: "进行中", code: "14 条", tone: "amber", meta: "当前迭代活跃 · 3 条今日到期" },
                  { value: "已阻塞", code: "4 条", tone: "rose", meta: "等待评审或上游依赖放行" },
                  { value: "待领取", code: "22 条", tone: "sky", meta: "已拆解规格 · 可随时启动" },
                  { value: "已完成", code: "39 条", tone: "emerald", meta: "近 7 天归档与验收项" },
                ],
        },
        {
          key: "sort",
          label: en ? "Sort Order" : "排序依据",
          placeholder: en ? "Sort" : "排序",
          options: (filled) => {
            const label = filled.status || (en ? "selected" : "当前");
            return en
              ? [
                  { value: "Priority", code: "P0→P3", tone: "rose", meta: `Pin critical ${label} items first` },
                  { value: "Recent Update", code: "DESC", tone: "amber", meta: `Fresh activity inside ${label}` },
                  { value: "Due Date", code: "ASC", tone: "sky", meta: `Nearest deadline at top` },
                  { value: "Effort", code: "S→L", tone: "emerald", meta: `Quick wins first` },
                ]
              : [
                  { value: "优先级", code: "P0→P3", tone: "rose", meta: `${label} 中高危与紧急项置顶` },
                  { value: "最近更新", code: "倒序", tone: "amber", meta: `${label} 中刚有变动的条目优先` },
                  { value: "截止日期", code: "升序", tone: "sky", meta: "按最近交付窗口排列" },
                  { value: "预计耗时", code: "短→长", tone: "emerald", meta: "先清半小时内可闭环事项" },
                ];
          },
        },
      ],
    },
    {
      id: "scale",
      icon: "scale",
      shortcut: "3",
      category: en ? "Compute" : "弹性算力",
      title: en ? "Scale service" : "调配实例算力",
      keywords: ["scale", "replicas", "compute", "算力", "扩容", "节点", "实例", "服务"],
      segments: en
        ? [
            { type: "text", value: "Scale" },
            { type: "slot", key: "service" },
            { type: "text", value: "to" },
            { type: "slot", key: "replicas" },
          ]
        : [
            { type: "text", value: "调配" },
            { type: "slot", key: "service" },
            { type: "text", value: "至" },
            { type: "slot", key: "replicas" },
          ],
      slots: [
        {
          key: "service",
          label: en ? "Service" : "目标服务",
          placeholder: en ? "Service" : "服务",
          options: () =>
            en
              ? [
                  { value: "Search Indexer", code: "idx", tone: "amber", meta: "Current: 4 pods · CPU 74%" },
                  { value: "Render Workers", code: "rnd", tone: "sky", meta: "Current: 6 pods · Queue 12" },
                  { value: "Edge Gateway", code: "gw", tone: "emerald", meta: "Current: 3 pods · CPU 38%" },
                  { value: "Async Scheduler", code: "cron", tone: "slate", meta: "Current: 2 pods · Idle" },
                ]
              : [
                  { value: "向量索引服务", code: "idx", tone: "amber", meta: "当前 4 节点 · CPU 74%" },
                  { value: "渲染工作集群", code: "rnd", tone: "sky", meta: "当前 6 节点 · 队列积压 12" },
                  { value: "边缘接入网关", code: "gw", tone: "emerald", meta: "当前 3 节点 · CPU 38%" },
                  { value: "异步调度队列", code: "cron", tone: "slate", meta: "当前 2 节点 · 负载平稳" },
                ],
        },
        {
          key: "replicas",
          label: en ? "Capacity" : "目标规格",
          placeholder: en ? "Capacity" : "规格",
          options: () =>
            en
              ? [
                  { value: "4 Nodes", code: "4×", tone: "sky", meta: "Balanced baseline · ~12s warm-up" },
                  { value: "8 Nodes", code: "8×", tone: "amber", meta: "Peak burst · +100% throughput" },
                  { value: "Auto (2–12)", code: "HPA", tone: "emerald", meta: "Target 65% CPU · Smooth scale-in" },
                  { value: "2 Nodes", code: "2×", tone: "slate", meta: "Low-traffic power saver" },
                ]
              : [
                  { value: "4 节点", code: "4×", tone: "sky", meta: "常规基线 · 约 12 秒就绪" },
                  { value: "8 节点", code: "8×", tone: "amber", meta: "峰值扩容 · 吞吐翻倍" },
                  { value: "自动弹性 (2–12)", code: "HPA", tone: "emerald", meta: "目标 CPU 65% · 平滑缩容" },
                  { value: "2 节点", code: "2×", tone: "slate", meta: "低谷节能档位" },
                ],
        },
      ],
    },
    {
      id: "schedule",
      icon: "clock",
      shortcut: "4",
      category: en ? "Automation" : "定时巡检",
      title: en ? "Schedule job" : "编排定时巡检",
      keywords: ["schedule", "cron", "job", "定时", "巡检", "压测", "归档"],
      segments: en
        ? [
            { type: "text", value: "Run" },
            { type: "slot", key: "job" },
            { type: "text", value: "every" },
            { type: "slot", key: "cadence" },
          ]
        : [
            { type: "text", value: "定时" },
            { type: "slot", key: "cadence" },
            { type: "text", value: "执行" },
            { type: "slot", key: "job" },
          ],
      slots: [
        {
          key: "cadence",
          label: en ? "Cadence" : "执行频率",
          placeholder: en ? "Cadence" : "频率",
          options: () =>
            en
              ? [
                  { value: "Daily 09:00", code: "0 9 *", tone: "amber", meta: "Morning digest before standup" },
                  { value: "Hourly", code: "0 * *", tone: "sky", meta: "Continuous drift check" },
                  { value: "Mon 08:30", code: "MON", tone: "emerald", meta: "Weekly baseline audit" },
                ]
              : [
                  { value: "每日 09:00", code: "0 9 *", tone: "amber", meta: "晨间开工前送达汇总" },
                  { value: "每小时整点", code: "0 * *", tone: "sky", meta: "持续监控漂移与超时" },
                  { value: "每周一 08:30", code: "MON", tone: "emerald", meta: "周度基线巡检归档" },
                ],
        },
        {
          key: "job",
          label: en ? "Workflow" : "巡检任务",
          placeholder: en ? "Workflow" : "任务",
          options: () =>
            en
              ? [
                  { value: "Latency Probe", code: "probe", tone: "emerald", meta: "Global 4-region synthetic ping" },
                  { value: "Index Compact", code: "merge", tone: "amber", meta: "Reclaim fragmented segments" },
                  { value: "Deps Audit", code: "audit", tone: "sky", meta: "Scan lockfile advisories" },
                ]
              : [
                  { value: "全链路延迟拨测", code: "probe", tone: "emerald", meta: "覆盖 4 区域合成探针" },
                  { value: "索引碎片整理", code: "merge", tone: "amber", meta: "回收过期段并压缩体积" },
                  { value: "依赖安全审计", code: "audit", tone: "sky", meta: "校验锁文件与漏洞公告" },
                ],
        },
      ],
    },
    {
      id: "release",
      icon: "megaphone",
      shortcut: "5",
      category: en ? "Docs" : "发布同步",
      title: en ? "Publish changelog" : "同步版本变更单",
      keywords: ["changelog", "notes", "release", "publish", "变更", "公告", "版本"],
      segments: en
        ? [
            { type: "text", value: "Publish" },
            { type: "slot", key: "version" },
            { type: "text", value: "notes to" },
            { type: "slot", key: "channel" },
          ]
        : [
            { type: "text", value: "推送" },
            { type: "slot", key: "version" },
            { type: "text", value: "变更单至" },
            { type: "slot", key: "channel" },
          ],
      slots: [
        {
          key: "version",
          label: en ? "Release Tag" : "版本号",
          placeholder: en ? "Version" : "版本",
          options: () =>
            en
              ? [
                  { value: "v2.8.0", code: "GA", tone: "emerald", meta: "18 commits · Signed tag" },
                  { value: "v2.8.1-rc", code: "RC", tone: "amber", meta: "Hotfix candidate · 3 patches" },
                  { value: "Nightly", code: "DEV", tone: "sky", meta: "Automated build digest" },
                ]
              : [
                  { value: "v2.8.0", code: "正式版", tone: "emerald", meta: "18 项更新 · 已签名标签" },
                  { value: "v2.8.1-rc", code: "候选版", tone: "amber", meta: "3 处热修补丁 · 待签发" },
                  { value: "夜间构建", code: "DEV", tone: "sky", meta: "当日合入自动摘要" },
                ],
        },
        {
          key: "channel",
          label: en ? "Destination" : "发布渠道",
          placeholder: en ? "Channel" : "渠道",
          options: () =>
            en
              ? [
                  { value: "Release Portal", code: "web", tone: "amber", meta: "Public changelog page" },
                  { value: "Status Feed", code: "rss", tone: "sky", meta: "Subscribers & webhook" },
                  { value: "In-App Banner", code: "ui", tone: "emerald", meta: "What's new popover" },
                ]
              : [
                  { value: "版本公告页", code: "web", tone: "amber", meta: "同步更新公开变更记录" },
                  { value: "状态订阅流", code: "rss", tone: "sky", meta: "触发 Webhook 与订阅推送" },
                  { value: "客户端更新条", code: "ui", tone: "emerald", meta: "下次打开展示轻量提示" },
                ],
        },
      ],
    },
    {
      id: "focus",
      icon: "spark",
      shortcut: "",
      category: en ? "Workspace" : "工作区",
      title: en ? "Toggle Quiet Focus Layout" : "切换安静专注视图",
      keywords: ["focus", "quiet", "zen", "专注", "视图", "安静"],
      segments: [{ type: "text", value: en ? "Toggle Quiet Focus Layout" : "切换安静专注视图" }],
      slots: [],
    },
    {
      id: "cache",
      icon: "broom",
      shortcut: "",
      category: en ? "Maintenance" : "本地维护",
      title: en ? "Purge Local Build Cache" : "清理本地构建缓存",
      keywords: ["cache", "clean", "purge", "缓存", "清理", "构建"],
      segments: [{ type: "text", value: en ? "Purge Local Build Cache" : "清理本地构建缓存" }],
      slots: [],
    },
  ];
}

const STYLES = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_surface-subtle: var(--dp-surface-subtle, #f6f4ef);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #d97706);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_radius: var(--dp-radius, 16px);
  --_font: var(--dp-font, Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  --_shadow:
    0 1px 2px rgba(24, 24, 27, 0.05),
    0 12px 30px -12px rgba(24, 24, 27, 0.12),
    0 24px 52px -24px rgba(24, 24, 27, 0.16);
  --_ok: #15803d;
  --_sky: #0369a1;
  --_rose: #be123c;
  --_slate: #64748b;
  display: block;
  width: 100%;
  max-width: 580px;
  box-sizing: border-box;
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #19191d);
  --_surface-subtle: var(--dp-surface-subtle, #232329);
  --_ink: var(--dp-ink, #f4f4f5);
  --_muted: var(--dp-muted, #a1a1aa);
  --_accent: var(--dp-accent, #f59e0b);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_shadow:
    0 1px 2px rgba(0, 0, 0, 0.34),
    0 14px 32px -12px rgba(0, 0, 0, 0.54),
    0 26px 56px -24px rgba(0, 0, 0, 0.68);
  --_ok: #4ade80;
  --_sky: #38bdf8;
  --_rose: #fb7185;
  --_slate: #94a3b8;
}

*, *::before, *::after {
  box-sizing: border-box;
  min-width: 0;
}

[hidden] {
  display: none !important;
}

.launcher {
  position: relative;
  width: 100%;
  background-color: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow);
  overflow: hidden;
  font-family: var(--_font);
  transition: border-color 180ms ease-out, box-shadow 220ms ease-out;
}

/* 顶部 Sunbeam 光丝 */
.beam {
  height: 2.5px;
  width: 100%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    color-mix(in srgb, var(--_accent) 55%, transparent) 18%,
    var(--_accent) 50%,
    color-mix(in srgb, var(--_accent) 55%, transparent) 82%,
    transparent 100%
  );
  opacity: 0.78;
  transform-origin: center;
  transition: opacity 200ms ease-out;
}

.launcher.is-pulsing .beam {
  animation: beam-pulse 420ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes beam-pulse {
  0% { opacity: 0.78; transform: scaleX(0.92); }
  45% { opacity: 1; transform: scaleX(1.02); }
  100% { opacity: 0.78; transform: scaleX(1); }
}

/* 顶部命令栏 */
.cmd-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 13px 14px;
  border-bottom: 1px solid var(--_line);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--_accent) 5.5%, var(--_surface)) 0%,
    var(--_surface) 100%
  );
}

:host([density="compact"]) .cmd-bar {
  padding: 10px 12px;
}

.brand-icon {
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: calc(var(--_radius) * 0.56);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background-color: color-mix(in srgb, var(--_accent) 13%, var(--_surface-subtle));
  color: var(--_accent);
  border: 1px solid color-mix(in srgb, var(--_accent) 24%, transparent);
}

.back-btn {
  flex: none;
  height: 28px;
  padding: 0 8px 0 6px;
  border-radius: 999px;
  border: 1px solid var(--_line);
  background-color: var(--_surface-subtle);
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12px;
  font-weight: 500;
  font-family: var(--_font);
  cursor: pointer;
  transition: background-color 140ms ease-out, color 140ms ease-out, border-color 140ms ease-out, transform 120ms ease-out;
}

.back-btn:active {
  transform: scale(0.96);
}

.search-input {
  flex: 1 1 auto;
  width: 100%;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--_ink);
  font-family: var(--_font);
  font-size: 15px;
  font-weight: 500;
  line-height: 1.4;
  padding: 2px 0;
}

.search-input::placeholder {
  color: var(--_muted);
  font-weight: 400;
}

.clear-search-btn {
  flex: none;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 999px;
  background-color: var(--_surface-subtle);
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms ease-out, color 140ms ease-out, transform 120ms ease-out;
}

.clear-search-btn:active {
  transform: scale(0.94);
}

.mode-badge {
  flex: none;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--_muted);
  background-color: var(--_surface-subtle);
  border: 1px solid var(--_line);
  border-radius: 999px;
  padding: 3px 8px;
  font-variant-numeric: tabular-nums;
}

/* 行内参数填空句式 */
.sentence-wrap {
  flex: 1 1 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 7px;
  min-height: 30px;
}

.seg-text {
  font-size: 14.5px;
  font-weight: 600;
  color: var(--_ink);
  line-height: 1.4;
  white-space: nowrap;
}

.slot-pill {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 29px;
  max-width: 100%;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1.5px solid var(--_line);
  background-color: var(--_surface-subtle);
  color: var(--_ink);
  font-family: var(--_font);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color 160ms ease-out,
    border-color 160ms ease-out,
    box-shadow 180ms ease-out,
    color 160ms ease-out,
    transform 160ms cubic-bezier(0.34, 1.36, 0.64, 1);
}

.slot-pill.is-empty {
  border-style: dashed;
  color: var(--_muted);
}

.slot-pill.is-filled {
  background-color: color-mix(in srgb, var(--_accent) 11%, var(--_surface-subtle));
  border-color: color-mix(in srgb, var(--_accent) 34%, var(--_line));
  color: var(--_ink);
}

.slot-pill.is-active {
  border-style: solid;
  border-color: var(--_accent);
  background-color: var(--_surface);
  color: var(--_accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--_accent) 18%, transparent);
}

.slot-pill.is-hop {
  animation: slot-hop 240ms cubic-bezier(0.34, 1.36, 0.64, 1);
}

@keyframes slot-hop {
  0% { transform: scale(0.95); }
  55% { transform: scale(1.03); }
  100% { transform: scale(1); }
}

.slot-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex: none;
  background-color: var(--_muted);
  transition: background-color 150ms ease-out;
}

.slot-pill.is-filled .slot-dot,
.slot-pill.is-active .slot-dot {
  background-color: var(--_accent);
}

.slot-key {
  font-size: 11px;
  font-weight: 600;
  color: var(--_muted);
  flex: none;
}

.slot-val {
  color: var(--_ink);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 150px;
}

.slot-input {
  border: 0;
  outline: none;
  background: transparent;
  color: var(--_ink);
  font-family: var(--_font);
  font-size: 13px;
  font-weight: 600;
  padding: 0;
  margin: 0;
  width: 82px;
  min-width: 56px;
  max-width: 136px;
}

.slot-input::placeholder {
  color: color-mix(in srgb, var(--_accent) 72%, var(--_muted));
  font-weight: 500;
}

.run-btn {
  flex: none;
  height: 30px;
  padding: 0 11px;
  border: 0;
  border-radius: 999px;
  background-color: var(--_accent);
  color: #ffffff;
  font-family: var(--_font);
  font-size: 12.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: opacity 150ms ease-out, transform 120ms ease-out, filter 150ms ease-out;
}

.run-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.run-btn:not(:disabled):active {
  transform: scale(0.96);
}

/* 槽位上下文条 */
.slot-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 14px;
  background-color: var(--_surface-subtle);
  border-bottom: 1px solid var(--_line);
  font-size: 12px;
  color: var(--_muted);
}

.slot-strip-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.step-pill {
  font-weight: 600;
  color: var(--_ink);
  font-variant-numeric: tabular-nums;
}

.slot-strip-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.match-count {
  font-size: 11.5px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.tab-hop-btn {
  border: 1px solid var(--_line);
  background-color: var(--_surface);
  color: var(--_ink);
  font-family: var(--_font);
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 6px;
  cursor: pointer;
  transition: border-color 140ms ease-out, background-color 140ms ease-out, transform 120ms ease-out;
}

.tab-hop-btn:active {
  transform: scale(0.96);
}

/* 候选与动作列表 */
.list-viewport {
  max-height: 292px;
  overflow-y: auto;
  padding: 8px;
  scroll-padding-block: 8px;
}

:host([density="compact"]) .list-viewport {
  max-height: 248px;
  padding: 6px;
}

.group-title {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--_muted);
  padding: 6px 8px 4px;
}

.row {
  width: 100%;
  border: 1px solid transparent;
  background: transparent;
  color: var(--_ink);
  font-family: var(--_font);
  text-align: left;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 10px;
  border-radius: calc(var(--_radius) * 0.68);
  cursor: pointer;
  transition: background-color 130ms ease-out, border-color 130ms ease-out, transform 110ms ease-out;
}

:host([density="compact"]) .row {
  padding: 7px 9px;
}

.row:active {
  transform: scale(0.99);
}

.row.is-selected {
  background-color: color-mix(in srgb, var(--_accent) 10%, var(--_surface-subtle));
  border-color: color-mix(in srgb, var(--_accent) 28%, transparent);
}

.row-main {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1 1 auto;
}

.row-icon {
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: calc(var(--_radius) * 0.5);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background-color: var(--_surface-subtle);
  color: var(--_muted);
  border: 1px solid var(--_line);
  transition: background-color 140ms ease-out, color 140ms ease-out, border-color 140ms ease-out;
}

.row.is-selected .row-icon {
  background-color: color-mix(in srgb, var(--_accent) 16%, var(--_surface));
  color: var(--_accent);
  border-color: color-mix(in srgb, var(--_accent) 32%, transparent);
}

.row-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}

.row-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--_ink);
  line-height: 1.35;
}

.mini-slot {
  display: inline-flex;
  align-items: center;
  padding: 0 6px;
  height: 19px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_accent);
  background-color: color-mix(in srgb, var(--_accent) 12%, var(--_surface-subtle));
  border: 1px solid color-mix(in srgb, var(--_accent) 26%, transparent);
}

.row-meta {
  font-size: 12px;
  color: var(--_muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.row-code {
  font-family: ui-monospace, "SF Mono", "Geist Mono", monospace;
  font-size: 11px;
  color: var(--_muted);
  background-color: var(--_surface-subtle);
  border: 1px solid var(--_line);
  padding: 2px 6px;
  border-radius: 6px;
  font-variant-numeric: tabular-nums;
}

.row-tag {
  font-size: 11px;
  font-weight: 600;
  color: var(--_muted);
  padding: 2px 6px;
  border-radius: 6px;
  background-color: var(--_surface-subtle);
}

.row.is-selected .row-tag {
  color: var(--_accent);
  background-color: color-mix(in srgb, var(--_accent) 14%, var(--_surface));
}

.tone-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex: none;
  background-color: var(--_accent);
}
.tone-dot[data-tone="emerald"] { background-color: var(--_ok); }
.tone-dot[data-tone="sky"] { background-color: var(--_sky); }
.tone-dot[data-tone="rose"] { background-color: var(--_rose); }
.tone-dot[data-tone="slate"] { background-color: var(--_slate); }
.tone-dot[data-tone="amber"] { background-color: var(--_accent); }

.chosen-check {
  color: var(--_accent);
  display: inline-flex;
  align-items: center;
}

mark.match {
  background-color: color-mix(in srgb, var(--_accent) 20%, transparent);
  color: var(--_ink);
  border-radius: 3px;
  padding: 0 1px;
}

/* 空态 */
.empty-box {
  padding: 26px 14px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.empty-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--_ink);
}

.empty-sub {
  font-size: 12px;
  color: var(--_muted);
}

.empty-btn {
  margin-top: 2px;
  border: 1px solid var(--_line);
  background-color: var(--_surface-subtle);
  color: var(--_ink);
  font-family: var(--_font);
  font-size: 12px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 120ms ease-out;
}

.empty-btn:active {
  transform: scale(0.96);
}

/* 底栏结构化执行回执卡 */
.receipt-panel {
  border-top: 1px solid var(--_line);
  background-color: var(--_surface-subtle);
  padding: 10px 12px;
  animation: receipt-in 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes receipt-in {
  0% { opacity: 0; transform: translateY(5px) scale(0.98); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

.receipt-card {
  background-color: var(--_surface);
  border: 1px solid color-mix(in srgb, var(--_accent) 26%, var(--_line));
  border-radius: calc(var(--_radius) * 0.72);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.receipt-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.receipt-status {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 auto;
}

.receipt-check {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--_ok) 15%, var(--_surface-subtle));
  color: var(--_ok);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.receipt-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--_ink);
  line-height: 1.4;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.receipt-chip {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  background-color: color-mix(in srgb, var(--_accent) 12%, var(--_surface-subtle));
  color: var(--_accent);
}

.receipt-close {
  flex: none;
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms ease-out, color 140ms ease-out;
}

.receipt-bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.receipt-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--_muted);
  font-family: ui-monospace, "SF Mono", "Geist Mono", monospace;
  font-variant-numeric: tabular-nums;
}

.meta-pill {
  background-color: var(--_surface-subtle);
  border: 1px solid var(--_line);
  border-radius: 6px;
  padding: 1px 6px;
}

.receipt-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.receipt-btn {
  border: 1px solid var(--_line);
  background-color: var(--_surface-subtle);
  color: var(--_ink);
  font-family: var(--_font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 7px;
  cursor: pointer;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 110ms ease-out;
}

.receipt-btn:active {
  transform: scale(0.96);
}

/* 快捷键提示底栏 */
.footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  padding: 8px 14px;
  border-top: 1px solid var(--_line);
  background-color: var(--_surface-subtle);
  font-size: 11.5px;
  color: var(--_muted);
}

.hints {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
}

.hint-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 19px;
  height: 19px;
  padding: 0 5px;
  border-radius: 5px;
  background-color: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: 0 1px 0 var(--_line);
  color: var(--_ink);
  font-family: ui-monospace, "SF Mono", "Geist Mono", monospace;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1;
}

.brand-mark {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  color: var(--_muted);
  letter-spacing: 0.02em;
}

.brand-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background-color: var(--_accent);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

button:focus-visible,
.slot-pill:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

@media (hover: hover) and (pointer: fine) {
  .back-btn:hover {
    background-color: var(--_surface);
    color: var(--_ink);
    border-color: color-mix(in srgb, var(--_accent) 32%, var(--_line));
  }
  .clear-search-btn:hover {
    background-color: color-mix(in srgb, var(--_ink) 10%, var(--_surface-subtle));
    color: var(--_ink);
  }
  .slot-pill:hover {
    border-color: color-mix(in srgb, var(--_accent) 55%, var(--_line));
  }
  .run-btn:not(:disabled):hover {
    filter: brightness(1.06);
  }
  .tab-hop-btn:hover {
    border-color: color-mix(in srgb, var(--_accent) 45%, var(--_line));
  }
  .row:hover {
    background-color: color-mix(in srgb, var(--_accent) 6%, var(--_surface-subtle));
  }
  .row.is-selected:hover {
    background-color: color-mix(in srgb, var(--_accent) 12%, var(--_surface-subtle));
  }
  .empty-btn:hover,
  .receipt-btn:hover {
    background-color: var(--_surface);
    border-color: color-mix(in srgb, var(--_accent) 38%, var(--_line));
  }
  .receipt-close:hover {
    background-color: var(--_surface-subtle);
    color: var(--_ink);
  }
}

@media (max-width: 440px) {
  .cmd-bar {
    padding: 11px 11px;
    gap: 8px 6px;
    flex-wrap: wrap;
    justify-content: space-between;
  }
  .cmd-bar .search-input {
    flex: 1 1 0%;
  }
  .sentence-wrap {
    order: 3;
    flex: 1 0 100%;
    padding-top: 2px;
  }
  .slot-strip {
    padding: 6px 11px;
  }
  .footer {
    padding: 7px 11px;
  }
  .row-code {
    display: none;
  }
  .mode-badge {
    display: none;
  }
  .slot-val {
    max-width: 110px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  animation-duration: 0.01ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
}
`;

export class DpSunbeamQuickLauncher extends HTMLElement {
  static observedAttributes = ["preset", "density", "lang", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._timers = new Set();
    this._rafId = 0;
    this._isComposing = false;
    this._runSeq = 4091;

    this._mode = "slot"; // "search" | "slot"
    this._searchQuery = "";
    this._selectedActionIdx = 0;

    this._activeActionId = "deploy";
    this._slotValues = {};
    this._activeSlotIdx = 1;
    this._slotQuery = "";
    this._selectedOptionIdx = 0;
    this._hopKey = null;

    this._receipt = null;
    this._pulseTimer = null;
  }

  get lang() {
    return this.getAttribute("lang") === "en" ? "en" : "zh";
  }

  get copy() {
    return COPY[this.lang];
  }

  get catalog() {
    return buildCatalog(this.lang);
  }

  connectedCallback() {
    if (!this._built) {
      this._buildShadow();
      this._built = true;
      this._applyPreset(this.getAttribute("preset") || "deploy", false);
    }
    this._bindEvents();
    this._renderAll();
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    for (const tid of this._timers) {
      clearTimeout(tid);
    }
    this._timers.clear();
    if (this._pulseTimer) {
      clearTimeout(this._pulseTimer);
      this._pulseTimer = null;
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._isComposing = false;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "lang") {
      this._syncLanguageState();
      this._renderAll();
    } else if (name === "preset") {
      this._applyPreset(newVal || "deploy", true);
    } else if (name === "density" || name === "theme" || name === "reduced-motion") {
      // 纯 CSS 属性或轻刷新
      this._renderFooter();
    }
  }

  _setTimer(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      fn();
    }, ms);
    this._timers.add(id);
    return id;
  }

  _buildShadow() {
    const root = this.shadowRoot;
    root.innerHTML = `
      <style>${STYLES}</style>
      <section class="launcher" role="region" aria-label="Sunbeam Quick Launcher">
        <div class="beam" aria-hidden="true"></div>
        <div class="cmd-bar" data-part="cmd-bar"></div>
        <div class="slot-strip" data-part="slot-strip" hidden></div>
        <div class="list-viewport" data-part="list" data-dp-clip-ok="1" role="listbox"></div>
        <div class="receipt-panel" data-part="receipt" data-dp-clip-ok="1" hidden></div>
        <footer class="footer" data-part="footer"></footer>
        <div class="sr-only" aria-live="polite" data-part="live"></div>
      </section>
    `;
    this.$launcher = root.querySelector(".launcher");
    this.$cmdBar = root.querySelector('[data-part="cmd-bar"]');
    this.$slotStrip = root.querySelector('[data-part="slot-strip"]');
    this.$list = root.querySelector('[data-part="list"]');
    this.$receipt = root.querySelector('[data-part="receipt"]');
    this.$footer = root.querySelector('[data-part="footer"]');
    this.$live = root.querySelector('[data-part="live"]');
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    this.shadowRoot.addEventListener("click", (e) => this._onClick(e), { signal });
    this.shadowRoot.addEventListener("input", (e) => this._onInput(e), { signal });
    this.shadowRoot.addEventListener("keydown", (e) => this._onKeyDown(e), { signal });
    this.shadowRoot.addEventListener("compositionstart", () => {
      this._isComposing = true;
    }, { signal });
    this.shadowRoot.addEventListener("compositionend", (e) => {
      this._isComposing = false;
      this._onInput(e);
    }, { signal });
    this.shadowRoot.addEventListener("pointermove", (e) => this._onPointerMove(e), { signal });
  }

  _syncLanguageState() {
    // 切换语言时保留当前模式和动作 ID，并将预填值映射到新语言对应选项
    const action = this._getActiveAction();
    if (action && action.slots.length) {
      const preset = this.getAttribute("preset") || "deploy";
      if (this._mode === "slot") {
        const nextValues = {};
        if (action.id === "deploy" && preset === "deploy") {
          const opts0 = action.slots[0].options({});
          nextValues[action.slots[0].key] = opts0[0].value;
          this._activeSlotIdx = 1;
        } else {
          this._activeSlotIdx = 0;
        }
        this._slotValues = nextValues;
        this._slotQuery = "";
        this._selectedOptionIdx = 0;
      }
    }
    this._receipt = null;
  }

  _applyPreset(preset, announce) {
    const p = String(preset || "deploy");
    this._receipt = null;
    this._searchQuery = "";
    this._slotQuery = "";
    if (p === "browse") {
      this._mode = "search";
      this._selectedActionIdx = 0;
      if (announce) this._announce(this.copy.liveReset);
      this._renderAll();
      return;
    }
    const target = this.catalog.find((a) => a.id === p && a.slots.length > 0) || this.catalog[0];
    this._mode = "slot";
    this._activeActionId = target.id;
    this._slotValues = {};
    if (target.id === "deploy") {
      // 预填第一个槽位并聚焦第二个槽位，首屏一眼看清已填态与高亮待填态
      const firstOpts = target.slots[0].options({});
      this._slotValues[target.slots[0].key] = firstOpts[0].value;
      this._activeSlotIdx = 1;
    } else {
      this._activeSlotIdx = 0;
    }
    this._selectedOptionIdx = 0;
    if (announce) this._announce(this.copy.liveOpenAction(target.title));
    this._renderAll();
  }

  _getActiveAction() {
    return this.catalog.find((a) => a.id === this._activeActionId) || this.catalog[0];
  }

  _getFilteredActions() {
    const q = this._searchQuery.trim().toLowerCase();
    const list = this.catalog;
    if (!q) return list;
    return list.filter((a) => {
      const hay = [
        a.title,
        a.category,
        ...(a.keywords || []),
        ...a.segments.map((s) => (s.type === "text" ? s.value : "")),
        ...a.slots.map((s) => `${s.label} ${s.placeholder}`),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  _getActiveSlot() {
    const action = this._getActiveAction();
    if (!action || !action.slots.length) return null;
    const idx = Math.max(0, Math.min(this._activeSlotIdx, action.slots.length - 1));
    return action.slots[idx];
  }

  _getFilteredOptions() {
    const slot = this._getActiveSlot();
    if (!slot) return { all: [], filtered: [] };
    const all = slot.options(this._slotValues);
    const q = this._slotQuery.trim().toLowerCase();
    if (!q) return { all, filtered: all };
    const filtered = all.filter((opt) =>
      `${opt.value} ${opt.code} ${opt.meta}`.toLowerCase().includes(q)
    );
    return { all, filtered };
  }

  _allSlotsFilled(action = this._getActiveAction()) {
    if (!action) return false;
    return action.slots.every((s) => Boolean(this._slotValues[s.key]));
  }

  _announce(msg) {
    if (!this.$live) return;
    this.$live.textContent = "";
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._rafId = requestAnimationFrame(() => {
      this._rafId = 0;
      if (this.$live) this.$live.textContent = msg;
    });
  }

  _focusCurrentInput() {
    const input = this.shadowRoot.querySelector(
      this._mode === "search" ? ".search-input" : ".slot-input"
    );
    if (input) {
      input.focus({ preventScroll: true });
      const len = input.value.length;
      try {
        input.setSelectionRange(len, len);
      } catch {}
    }
  }

  _scrollSelectedIntoView() {
    const sel = this.$list?.querySelector(".row.is-selected");
    if (sel) {
      sel.scrollIntoView({ block: "nearest" });
    }
  }

  // ---------- 公共方法 ----------

  openAction(actionId, initialValues = {}) {
    const action = this.catalog.find((a) => a.id === actionId);
    if (!action) return;
    if (action.slots.length === 0) {
      this._executeAction(action, {});
      return;
    }
    this._mode = "slot";
    this._activeActionId = action.id;
    this._slotValues = { ...initialValues };
    this._slotQuery = "";
    const firstUnfilled = action.slots.findIndex((s) => !this._slotValues[s.key]);
    this._activeSlotIdx = firstUnfilled >= 0 ? firstUnfilled : 0;
    this._selectedOptionIdx = 0;
    this._hopKey = action.slots[this._activeSlotIdx].key;

    this._renderAll();
    this._focusCurrentInput();
    this._announce(this.copy.liveOpenAction(action.title));
    this.dispatchEvent(
      new CustomEvent("dp-open-action", {
        bubbles: true,
        composed: true,
        detail: { actionId: action.id, slots: action.slots.map((s) => s.key) },
      })
    );
  }

  focusSlot(index) {
    const action = this._getActiveAction();
    if (!action || !action.slots.length) return;
    const total = action.slots.length;
    const nextIdx = ((index % total) + total) % total;
    this._mode = "slot";
    this._activeSlotIdx = nextIdx;
    this._slotQuery = "";
    this._selectedOptionIdx = 0;
    this._hopKey = action.slots[nextIdx].key;
    this._renderAll();
    this._focusCurrentInput();
    const { filtered } = this._getFilteredOptions();
    this._announce(this.copy.liveSlotFocus(action.slots[nextIdx].label, filtered.length));
  }

  execute() {
    const action = this._getActiveAction();
    if (!action) return;
    if (action.slots.length > 0 && !this._allSlotsFilled(action)) {
      const missingIdx = action.slots.findIndex((s) => !this._slotValues[s.key]);
      if (missingIdx >= 0) this.focusSlot(missingIdx);
      return;
    }
    this._executeAction(action, { ...this._slotValues });
  }

  reset() {
    this._mode = "search";
    this._searchQuery = "";
    this._slotQuery = "";
    this._selectedActionIdx = 0;
    this._renderAll();
    this._focusCurrentInput();
    this._announce(this.copy.liveReset);
    this.dispatchEvent(new CustomEvent("dp-reset", { bubbles: true, composed: true, detail: {} }));
  }

  // ---------- 交互处理 ----------

  _commitOption(value) {
    const action = this._getActiveAction();
    const slot = this._getActiveSlot();
    if (!action || !slot) return;

    this._slotValues[slot.key] = value;
    this._slotQuery = "";
    this._selectedOptionIdx = 0;

    const allFilled = this._allSlotsFilled(action);
    this._announce(this.copy.liveSlotPick(slot.label, value));
    this.dispatchEvent(
      new CustomEvent("dp-slot-change", {
        bubbles: true,
        composed: true,
        detail: {
          actionId: action.id,
          slotKey: slot.key,
          value,
          slotIndex: this._activeSlotIdx,
          allFilled,
        },
      })
    );

    // 还有未填槽位 -> 飞跳到下一个未填槽位；全满 -> 立刻执行给出底栏回执
    const nextUnfilled = action.slots.findIndex((s) => !this._slotValues[s.key]);
    if (nextUnfilled >= 0) {
      this._activeSlotIdx = nextUnfilled;
      this._hopKey = action.slots[nextUnfilled].key;
      this._renderAll();
      this._focusCurrentInput();
    } else {
      this._executeAction(action, { ...this._slotValues });
    }
  }

  _executeAction(action, params) {
    const id = `SB-${++this._runSeq}`;
    const durationMs = 24 + ((this._runSeq * 13) % 39);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");

    const summary = action.segments
      .map((seg) => (seg.type === "text" ? seg.value : params[seg.key] || ""))
      .join(this.lang === "en" ? " " : " ")
      .replace(/\s+/g, " ")
      .trim();

    this._receipt = {
      id,
      actionId: action.id,
      title: action.title,
      segments: action.segments,
      params,
      summary,
      durationMs,
      timestamp: `${hh}:${mm}:${ss}`,
    };

    if (this.$launcher) {
      this.$launcher.classList.remove("is-pulsing");
      void this.$launcher.offsetWidth;
      this.$launcher.classList.add("is-pulsing");
      if (this._pulseTimer) clearTimeout(this._pulseTimer);
      this._pulseTimer = setTimeout(() => {
        this._pulseTimer = null;
        this.$launcher?.classList.remove("is-pulsing");
      }, 450);
    }

    this._renderAll();
    this._announce(this.copy.liveExecuted(summary, durationMs));
    this.dispatchEvent(
      new CustomEvent("dp-execute", {
        bubbles: true,
        composed: true,
        detail: { ...this._receipt },
      })
    );
  }

  _onClick(e) {
    const target = e.target.closest("[data-act]");
    if (!target) return;
    const act = target.getAttribute("data-act");

    if (act === "back") {
      this.reset();
    } else if (act === "clear-search") {
      this._searchQuery = "";
      this._selectedActionIdx = 0;
      this._renderAll();
      this._focusCurrentInput();
    } else if (act === "clear-slot-query") {
      this._slotQuery = "";
      this._selectedOptionIdx = 0;
      this._renderAll();
      this._focusCurrentInput();
    } else if (act === "open-action") {
      const id = target.getAttribute("data-id");
      this.openAction(id);
    } else if (act === "focus-slot") {
      const idx = Number(target.getAttribute("data-slot-idx"));
      if (!Number.isNaN(idx)) {
        if (idx === this._activeSlotIdx) {
          this._focusCurrentInput();
        } else {
          this.focusSlot(idx);
        }
      }
    } else if (act === "hop-next") {
      this.focusSlot(this._activeSlotIdx + 1);
    } else if (act === "pick-option") {
      const val = target.getAttribute("data-value");
      if (val !== null) this._commitOption(val);
    } else if (act === "use-custom") {
      const q = this._slotQuery.trim();
      if (q) this._commitOption(q);
    } else if (act === "run-now") {
      this.execute();
    } else if (act === "receipt-edit") {
      if (!this._receipt) return;
      const action = this.catalog.find((a) => a.id === this._receipt.actionId);
      if (action && action.slots.length > 0) {
        this.openAction(action.id, this._receipt.params);
      } else {
        this.reset();
      }
    } else if (act === "receipt-rerun") {
      if (!this._receipt) return;
      const action = this.catalog.find((a) => a.id === this._receipt.actionId);
      if (action) this._executeAction(action, { ...this._receipt.params });
    } else if (act === "receipt-close") {
      this._receipt = null;
      this._renderReceipt();
    }
  }

  _onInput(e) {
    if (this._isComposing) return;
    const el = e.target;
    if (!(el instanceof HTMLInputElement)) return;

    if (el.classList.contains("search-input")) {
      this._searchQuery = el.value;
      this._selectedActionIdx = 0;
      this._renderList();
      this._syncSearchChrome();
    } else if (el.classList.contains("slot-input")) {
      this._slotQuery = el.value;
      this._selectedOptionIdx = 0;
      // 自适应输入框宽度防截断
      const len = Math.max(el.value.length, el.placeholder.length, 4);
      el.style.width = `${Math.min(Math.max(len * 11 + 14, 58), 136)}px`;
      this._renderSlotStrip();
      this._renderList();
    }
  }

  _onPointerMove(e) {
    const row = e.target.closest(".row[data-idx]");
    if (!row) return;
    const idx = Number(row.getAttribute("data-idx"));
    if (Number.isNaN(idx)) return;
    if (this._mode === "search") {
      if (this._selectedActionIdx !== idx) {
        this._selectedActionIdx = idx;
        this._updateSelectedRowClass();
      }
    } else {
      if (this._selectedOptionIdx !== idx) {
        this._selectedOptionIdx = idx;
        this._updateSelectedRowClass();
      }
    }
  }

  _onKeyDown(e) {
    if (this._isComposing) return;

    // ⌘1–5 / Alt+1–5 快速直达带参数动作
    if ((e.metaKey || e.ctrlKey || e.altKey) && /^[1-5]$/.test(e.key)) {
      const quick = this.catalog.find((a) => a.shortcut === e.key);
      if (quick) {
        e.preventDefault();
        this.openAction(quick.id);
        return;
      }
    }

    if (this._mode === "search") {
      const items = this._getFilteredActions();
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (items.length) {
          this._selectedActionIdx = (this._selectedActionIdx + 1) % items.length;
          this._updateSelectedRowClass();
          this._scrollSelectedIntoView();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (items.length) {
          this._selectedActionIdx = (this._selectedActionIdx - 1 + items.length) % items.length;
          this._updateSelectedRowClass();
          this._scrollSelectedIntoView();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        const chosen = items[this._selectedActionIdx];
        if (chosen) this.openAction(chosen.id);
      } else if (e.key === "Escape" && this._searchQuery) {
        e.preventDefault();
        this._searchQuery = "";
        this._selectedActionIdx = 0;
        this._renderAll();
        this._focusCurrentInput();
      }
      return;
    }

    // Slot 模式键盘控制
    const { filtered } = this._getFilteredOptions();
    if (e.key === "Tab") {
      e.preventDefault();
      this.focusSlot(e.shiftKey ? this._activeSlotIdx - 1 : this._activeSlotIdx + 1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filtered.length) {
        this._selectedOptionIdx = (this._selectedOptionIdx + 1) % filtered.length;
        this._updateSelectedRowClass();
        this._scrollSelectedIntoView();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filtered.length) {
        this._selectedOptionIdx = (this._selectedOptionIdx - 1 + filtered.length) % filtered.length;
        this._updateSelectedRowClass();
        this._scrollSelectedIntoView();
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const opt = filtered[this._selectedOptionIdx];
      if (opt) {
        this._commitOption(opt.value);
      } else if (this._slotQuery.trim()) {
        this._commitOption(this._slotQuery.trim());
      } else if (this._allSlotsFilled()) {
        this.execute();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (this._slotQuery) {
        this._slotQuery = "";
        this._selectedOptionIdx = 0;
        this._renderAll();
        this._focusCurrentInput();
      } else {
        this.reset();
      }
    } else if (e.key === "Backspace") {
      const target = e.target;
      if (target instanceof HTMLInputElement && target.classList.contains("slot-input") && target.value === "") {
        e.preventDefault();
        const slot = this._getActiveSlot();
        if (slot && this._slotValues[slot.key]) {
          delete this._slotValues[slot.key];
          this._renderAll();
          this._focusCurrentInput();
        } else if (this._activeSlotIdx > 0) {
          this.focusSlot(this._activeSlotIdx - 1);
        } else {
          this.reset();
        }
      }
    }
  }

  // ---------- 渲染 ----------

  _renderAll() {
    this._renderCmdBar();
    this._renderSlotStrip();
    this._renderList();
    this._renderReceipt();
    this._renderFooter();
    this._hopKey = null;
  }

  _syncSearchChrome() {
    const clearBtn = this.$cmdBar.querySelector('[data-act="clear-search"]');
    if (clearBtn) clearBtn.hidden = !this._searchQuery;
    const badge = this.$cmdBar.querySelector(".mode-badge");
    if (badge) badge.textContent = this.copy.actionCount(this._getFilteredActions().length);
  }

  _renderCmdBar() {
    const c = this.copy;
    if (this._mode === "search") {
      const count = this._getFilteredActions().length;
      this.$cmdBar.innerHTML = `
        <span class="brand-icon" aria-hidden="true">${iconMarkup("sun")}</span>
        <input
          class="search-input"
          type="text"
          autocomplete="off"
          spellcheck="false"
          value="${escapeHtml(this._searchQuery)}"
          placeholder="${escapeHtml(c.searchPlaceholder)}"
          aria-label="${escapeHtml(c.searchPlaceholder)}"
        />
        <button
          type="button"
          class="clear-search-btn"
          data-act="clear-search"
          aria-label="${escapeHtml(c.clearQuery)}"
          ${this._searchQuery ? "" : "hidden"}
        >${iconMarkup("close")}</button>
        <span class="mode-badge">${escapeHtml(c.actionCount(count))}</span>
      `;
      return;
    }

    const action = this._getActiveAction();
    const allFilled = this._allSlotsFilled(action);
    const segHtml = action.segments
      .map((seg) => {
        if (seg.type === "text") {
          return `<span class="seg-text">${escapeHtml(seg.value)}</span>`;
        }
        const slotIdx = action.slots.findIndex((s) => s.key === seg.key);
        const slot = action.slots[slotIdx];
        const val = this._slotValues[slot.key] || "";
        const isActive = slotIdx === this._activeSlotIdx;
        const isHop = this._hopKey === slot.key;
        const classes = [
          "slot-pill",
          val ? "is-filled" : "is-empty",
          isActive ? "is-active" : "",
          isHop ? "is-hop" : "",
        ]
          .filter(Boolean)
          .join(" ");

        if (isActive) {
          const ph = val || slot.placeholder;
          const w = Math.min(Math.max(Math.max(this._slotQuery.length, ph.length, 4) * 11 + 14, 58), 136);
          return `
            <span class="${classes}" data-act="focus-slot" data-slot-idx="${slotIdx}" role="group" aria-label="${escapeHtml(slot.label)}">
              <span class="slot-dot" aria-hidden="true"></span>
              <input
                class="slot-input"
                type="text"
                autocomplete="off"
                spellcheck="false"
                style="width:${w}px"
                value="${escapeHtml(this._slotQuery)}"
                placeholder="${escapeHtml(ph)}"
                aria-label="${escapeHtml(slot.label)}"
              />
            </span>
          `;
        }

        return `
          <button
            type="button"
            class="${classes}"
            data-act="focus-slot"
            data-slot-idx="${slotIdx}"
            aria-label="${escapeHtml(slot.label)}: ${escapeHtml(val || slot.placeholder)}"
          >
            <span class="slot-dot" aria-hidden="true"></span>
            <span class="slot-val">${escapeHtml(val || slot.placeholder)}</span>
          </button>
        `;
      })
      .join("");

    this.$cmdBar.innerHTML = `
      <button type="button" class="back-btn" data-act="back" aria-label="${escapeHtml(c.backToAll)}">
        ${iconMarkup("back")}
        <span>${escapeHtml(c.backToAll)}</span>
      </button>
      <div class="sentence-wrap">${segHtml}</div>
      <button type="button" class="run-btn" data-act="run-now" ${allFilled ? "" : "disabled"}>
        <span>${escapeHtml(c.runNow)}</span>
        ${iconMarkup("enter")}
      </button>
    `;
  }

  _renderSlotStrip() {
    if (this._mode !== "slot") {
      this.$slotStrip.hidden = true;
      this.$slotStrip.innerHTML = "";
      return;
    }
    const action = this._getActiveAction();
    const slot = this._getActiveSlot();
    const { all, filtered } = this._getFilteredOptions();
    const c = this.copy;

    this.$slotStrip.hidden = false;
    this.$slotStrip.innerHTML = `
      <div class="slot-strip-left">
        <span class="step-pill">${escapeHtml(c.slotStep(this._activeSlotIdx, action.slots.length, slot.label))}</span>
      </div>
      <div class="slot-strip-right">
        <span class="match-count">${escapeHtml(c.matchCount(filtered.length, all.length))}</span>
        ${
          action.slots.length > 1
            ? `<button type="button" class="tab-hop-btn" data-act="hop-next">${escapeHtml(c.tabNext)}</button>`
            : ""
        }
      </div>
    `;
  }

  _renderList() {
    const c = this.copy;
    if (this._mode === "search") {
      const items = this._getFilteredActions();
      if (!items.length) {
        this.$list.innerHTML = `
          <div class="empty-box">
            <div class="empty-title">${escapeHtml(c.emptyActions)}</div>
            <div class="empty-sub">${escapeHtml(c.emptyActionsSub)}</div>
            <button type="button" class="empty-btn" data-act="clear-search">${escapeHtml(c.clearQuery)}</button>
          </div>
        `;
        return;
      }

      if (this._selectedActionIdx >= items.length) this._selectedActionIdx = 0;
      const slotted = items.filter((a) => a.slots.length > 0);
      const instant = items.filter((a) => a.slots.length === 0);

      let globalIdx = 0;
      const renderActionRow = (a) => {
        const idx = globalIdx++;
        const selected = idx === this._selectedActionIdx;
        const preview = a.segments
          .map((seg) => {
            if (seg.type === "text") return `<span>${highlightMatch(seg.value, this._searchQuery)}</span>`;
            const s = a.slots.find((item) => item.key === seg.key);
            return `<span class="mini-slot">${escapeHtml(s ? s.placeholder : seg.key)}</span>`;
          })
          .join("");
        return `
          <button
            type="button"
            class="row ${selected ? "is-selected" : ""}"
            role="option"
            aria-selected="${selected ? "true" : "false"}"
            data-act="open-action"
            data-id="${escapeHtml(a.id)}"
            data-idx="${idx}"
          >
            <span class="row-main">
              <span class="row-icon">${iconMarkup(a.icon)}</span>
              <span class="row-copy">
                <span class="row-title">${preview}</span>
                <span class="row-meta">${escapeHtml(a.category)}</span>
              </span>
            </span>
            <span class="row-right">
              ${a.shortcut ? `<span class="row-code">⌘${escapeHtml(a.shortcut)}</span>` : ""}
              <span class="row-tag">${escapeHtml(a.slots.length ? c.fillHint : c.instantHint)}</span>
            </span>
          </button>
        `;
      };

      let html = "";
      if (slotted.length) {
        html += `<div class="group-title">${escapeHtml(c.groupSlotted)}</div>`;
        html += slotted.map(renderActionRow).join("");
      }
      if (instant.length) {
        html += `<div class="group-title">${escapeHtml(c.groupInstant)}</div>`;
        html += instant.map(renderActionRow).join("");
      }
      this.$list.innerHTML = html;
      return;
    }

    // Slot 模式：渲染当前槽位候选
    const slot = this._getActiveSlot();
    const currentVal = slot ? this._slotValues[slot.key] : "";
    const { filtered } = this._getFilteredOptions();

    if (!filtered.length) {
      const q = this._slotQuery.trim();
      this.$list.innerHTML = `
        <div class="empty-box">
          <div class="empty-title">${escapeHtml(c.emptyOptions(q))}</div>
          <div class="empty-sub">${escapeHtml(c.useCustom(q))}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
            <button type="button" class="empty-btn" data-act="use-custom">${escapeHtml(c.customBadge)}: ${escapeHtml(q)}</button>
            <button type="button" class="empty-btn" data-act="clear-slot-query">${escapeHtml(c.clearQuery)}</button>
          </div>
        </div>
      `;
      return;
    }

    if (this._selectedOptionIdx >= filtered.length) this._selectedOptionIdx = 0;

    this.$list.innerHTML = filtered
      .map((opt, idx) => {
        const selected = idx === this._selectedOptionIdx;
        const chosen = opt.value === currentVal;
        return `
          <button
            type="button"
            class="row ${selected ? "is-selected" : ""}"
            role="option"
            aria-selected="${selected ? "true" : "false"}"
            data-act="pick-option"
            data-value="${escapeHtml(opt.value)}"
            data-idx="${idx}"
          >
            <span class="row-main">
              <span class="tone-dot" data-tone="${escapeHtml(opt.tone || "amber")}" aria-hidden="true"></span>
              <span class="row-copy">
                <span class="row-title">${highlightMatch(opt.value, this._slotQuery)}</span>
                <span class="row-meta">${highlightMatch(opt.meta, this._slotQuery)}</span>
              </span>
            </span>
            <span class="row-right">
              <span class="row-code">${escapeHtml(opt.code)}</span>
              ${chosen ? `<span class="chosen-check" aria-hidden="true">${iconMarkup("check")}</span>` : ""}
            </span>
          </button>
        `;
      })
      .join("");
  }

  _updateSelectedRowClass() {
    const activeIdx = this._mode === "search" ? this._selectedActionIdx : this._selectedOptionIdx;
    const rows = this.$list.querySelectorAll(".row[data-idx]");
    for (const row of rows) {
      const idx = Number(row.getAttribute("data-idx"));
      const sel = idx === activeIdx;
      row.classList.toggle("is-selected", sel);
      row.setAttribute("aria-selected", sel ? "true" : "false");
    }
  }

  _renderReceipt() {
    if (!this._receipt) {
      this.$receipt.hidden = true;
      this.$receipt.innerHTML = "";
      return;
    }
    const r = this._receipt;
    const c = this.copy;
    const sentenceHtml = r.segments
      .map((seg) =>
        seg.type === "text"
          ? `<span>${escapeHtml(seg.value)}</span>`
          : `<span class="receipt-chip">${escapeHtml(r.params[seg.key] || "")}</span>`
      )
      .join("");

    this.$receipt.hidden = false;
    this.$receipt.innerHTML = `
      <div class="receipt-card" role="status">
        <div class="receipt-top">
          <div class="receipt-status">
            <span class="receipt-check" aria-hidden="true">${iconMarkup("check")}</span>
            <div class="receipt-title">
              <span>${escapeHtml(c.receiptReady)} ·</span>
              ${sentenceHtml}
            </div>
          </div>
          <button type="button" class="receipt-close" data-act="receipt-close" aria-label="${escapeHtml(c.receiptDismiss)}">
            ${iconMarkup("close")}
          </button>
        </div>
        <div class="receipt-bottom">
          <div class="receipt-meta">
            <span class="meta-pill">#${escapeHtml(r.id)}</span>
            <span class="meta-pill">${escapeHtml(String(r.durationMs))}ms</span>
            <span class="meta-pill">${escapeHtml(r.timestamp)}</span>
          </div>
          <div class="receipt-actions">
            <button type="button" class="receipt-btn" data-act="receipt-edit">${escapeHtml(c.receiptEdit)}</button>
            <button type="button" class="receipt-btn" data-act="receipt-rerun">${escapeHtml(c.receiptRerun)}</button>
          </div>
        </div>
      </div>
    `;
  }

  _renderFooter() {
    const c = this.copy;
    const pairs = this._mode === "search" ? c.footerSearch : c.footerSlot;
    const hintsHtml = pairs
      .map(
        ([key, label]) =>
          `<span class="hint-item"><kbd class="kbd">${escapeHtml(key)}</kbd><span>${escapeHtml(label)}</span></span>`
      )
      .join("");
    this.$footer.innerHTML = `
      <div class="hints">${hintsHtml}</div>
      <div class="brand-mark">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>${escapeHtml(c.brand)}</span>
      </div>
    `;
  }
}

if (!customElements.get("dp-sunbeam-quick-launcher")) {
  customElements.define("dp-sunbeam-quick-launcher", DpSunbeamQuickLauncher);
}
