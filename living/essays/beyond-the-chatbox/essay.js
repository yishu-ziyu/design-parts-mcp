// Interactive instruments for "别把 Agent 做成聊天框：让人放心交出控制权的四个界面细节"

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ==================== 0. Progress Bar, TOC Active State & Theme ==================== */
const progressFill = document.getElementById('progressFill');
const railChapter = document.getElementById('railChapter');
const tocLinks = [...document.querySelectorAll('.toc-link')];
const sections = tocLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);

function updateScrollUI() {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / max));
  if (progressFill) progressFill.style.transform = `scaleX(${ratio})`;

  let current = sections[0];
  for (const sec of sections) {
    if (sec.getBoundingClientRect().top <= 160) current = sec;
  }
  if (current) {
    const id = `#${current.id}`;
    tocLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
    const activeLink = tocLinks.find((a) => a.getAttribute('href') === id);
    if (railChapter && activeLink) railChapter.textContent = activeLink.dataset.short || '';
  }
}
window.addEventListener('scroll', updateScrollUI, { passive: true });
updateScrollUI();

const themeBtn = document.getElementById('btnTheme');
themeBtn?.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  themeBtn.textContent = next === 'dark' ? '浅色纸面' : '暗房深色';
});

/* ==================== 1. Slice 01: Blind Chatbox vs Intent Preview ==================== */
const runIntentBtn = document.getElementById('btnRunIntent');
const resetIntentBtn = document.getElementById('btnResetIntent');
const blindStatus = document.getElementById('blindStatus');
const blindRows = [...document.querySelectorAll('#blindItems .mini-row')];
const previewRows = [...document.querySelectorAll('#previewItems .mini-row')];
const previewDrawer = document.getElementById('previewDrawer');
const previewStatus = document.getElementById('previewStatus');
const btnConfirmPreview = document.getElementById('btnConfirmPreview');
const btnAdjustPreview = document.getElementById('btnAdjustPreview');
let blindTimers = [];
let previewThreshold = 200;

function resetSlice01() {
  blindTimers.forEach(clearTimeout);
  blindTimers = [];
  blindRows.forEach((r) => r.classList.remove('is-deleted'));
  previewRows.forEach((r) => r.classList.remove('is-flagged', 'is-deleted'));
  blindStatus.innerHTML = '<span>等待发送指令…</span>';
  previewStatus.textContent = '发出去前先对齐理解，不对就改字。';
  previewDrawer.hidden = true;
  previewThreshold = 200;
  runIntentBtn.disabled = false;
  btnConfirmPreview.disabled = false;
  btnConfirmPreview.textContent = '只删这两款，发送前停下';
  btnAdjustPreview.textContent = '改条件：改为高于 ¥260';
}

function flagPreviewRows() {
  previewRows.forEach((r) => {
    const price = Number(r.dataset.price);
    r.classList.toggle('is-flagged', price >= previewThreshold);
    r.classList.remove('is-deleted');
  });
  const names = previewRows.filter((r) => Number(r.dataset.price) >= previewThreshold).map((r) => r.dataset.name);
  document.getElementById('drawerPlanText').innerHTML =
    `理解成「删除 ≥ ¥${previewThreshold} 的条目」：<strong>${names.join('、')}</strong>（共 ${names.length} 款）；邮件草稿写好后<strong>先停下等你确认</strong>。`;
}

runIntentBtn?.addEventListener('click', () => {
  resetSlice01();
  runIntentBtn.disabled = true;

  // Left: Blind blackbox immediately executes with no alignment
  blindStatus.innerHTML = '<span class="spin-dot"></span><span>正在处理…</span>';
  const t1 = setTimeout(() => {
    blindRows[0].classList.add('is-deleted');
    blindRows[2].classList.add('is-deleted');
    blindStatus.innerHTML = '<span style="color:var(--vermilion);font-weight:500;">已删除 2 款并直接发出邮件给 客户组（14 人）</span>';
  }, reducedMotion() ? 40 : 880);
  blindTimers.push(t1);

  // Right: Intent preview surfaces ambiguity immediately before touching data
  previewDrawer.hidden = false;
  flagPreviewRows();
  previewStatus.textContent = '尚未改动任何数据，等你点头再动。';
});

btnAdjustPreview?.addEventListener('click', () => {
  previewThreshold = previewThreshold === 200 ? 260 : 200;
  flagPreviewRows();
  btnAdjustPreview.textContent = previewThreshold === 260 ? '改回：高于 ¥200' : '改条件：改为高于 ¥260';
  previewStatus.textContent = '改完条件立刻重标，没有多跑一轮返工。';
});

btnConfirmPreview?.addEventListener('click', () => {
  previewRows.forEach((r) => {
    if (r.classList.contains('is-flagged')) {
      r.classList.remove('is-flagged');
      r.classList.add('is-deleted');
    }
  });
  btnConfirmPreview.disabled = true;
  btnConfirmPreview.textContent = '已按确认删除，邮件待发';
  previewStatus.innerHTML = '<span style="color:var(--pine);font-weight:500;">已完成删减，邮件停在草稿箱等你亲手点发。</span>';
});

resetIntentBtn?.addEventListener('click', resetSlice01);

/* ==================== 2. Slice 02: Three-Mode Agent Trace Scrubber ==================== */
const traceSeg = document.getElementById('traceModeSeg');
const traceRange = document.getElementById('traceRange');
const tracePlayBtn = document.getElementById('btnTracePlay');
const traceClock = document.getElementById('traceClock');
const traceContent = document.getElementById('traceContent');

const TRACE_STEPS = [
  { t: 0.4, status: 'ok', text: '检索知识库：AI 助手交互记录', tag: '命中 14 条' },
  { t: 1.6, status: 'failed', text: '读取外部链接：syntaxstream.substack.com', tag: '403 超时 · 已换本地存档' },
  { t: 2.7, status: 'ok', text: '并行读取：ai-assistant-x-bookmarks.md（第 3 / 15 条）', tag: '2 处实测' },
  { t: 3.9, status: 'ok', text: '对照源码：extension/src/sidepanel/stream-reveal.ts', tag: '定位 1 处缺陷' },
  { t: 5.0, status: 'ok', text: '整理结论并核对来源编号', tag: '3 个可验证来源' },
];

let traceMode = 'legible'; // 'blackbox' | 'vague' | 'legible'
let traceTime = 5.6;
let traceExpandedAfterDone = false;
let traceRaf = null;

function renderTrace() {
  const done = traceTime >= 5.5;
  traceClock.textContent = `${traceTime.toFixed(1)}s / 5.6s`;
  traceRange.value = String(Math.round(traceTime * 10));

  if (traceMode === 'blackbox') {
    if (!done) {
      traceContent.innerHTML = `
        <div class="status-line" style="margin:auto 0;justify-content:center;padding:40px 0;">
          <span class="spin-dot"></span>
          <span>正在思考，请稍候…</span>
        </div>`;
    } else {
      traceContent.innerHTML = `
        <div class="trace-answer">
          建议在流式输出时采用逐字淡入，并保留来源链接以提升可信度。
          <div style="margin-top:8px;font-size:12px;color:var(--ink-3);">（你不知道它读了哪份文件、有没有漏掉刚才超时那条，也不知道结论是不是编的。）</div>
        </div>`;
    }
    return;
  }

  if (traceMode === 'vague') {
    const visibleCnt = TRACE_STEPS.filter((s) => traceTime >= s.t).length;
    traceContent.innerHTML = `
      <div class="trace-collapsed-bar" style="cursor:default;">
        ${done ? '已完成 5 步 · 1 步换了做法' : `正在执行第 ${Math.max(1, visibleCnt)} 步…`}
      </div>
      ${done ? `<div class="trace-answer">
        建议按排版位置逐字淡入，不要用分词器按词切分中文。
        <div style="margin-top:8px;font-size:12px;color:var(--ink-3);">（摘要写了「1 步换了做法」，但你依然不知道是哪一步撞墙、换成了什么来源。）</div>
      </div>` : '<div style="font-size:12.5px;color:var(--ink-3);padding:12px 2px;">只报步数，不报动作对象与结果数字。</div>'}`;
    return;
  }

  // Legible trace: expanded with concrete numbers + failed branch while running; auto-folds into 1-line summary once answered!
  const stepsHtml = TRACE_STEPS.map((s) => {
    if (traceTime < s.t - 0.3) return '';
    const isRunning = !done && traceTime >= s.t - 0.3 && traceTime < s.t + 0.7;
    const cls = isRunning ? 'is-running' : s.status === 'failed' ? 'is-failed' : 'is-ok';
    const tag = isRunning ? '执行中…' : s.tag;
    return `<div class="trace-step ${cls}"><span>${s.text}</span><span class="step-tag">${tag}</span></div>`;
  }).join('');

  if (done && !traceExpandedAfterDone) {
    traceContent.innerHTML = `
      <button class="trace-collapsed-bar" id="btnExpandTrace" type="button">
        <span style="color:var(--pine);">●</span>
        <span>查了 2 次，读了 3 个来源（1 条外链超时已回退本地）· 展开核对</span>
      </button>
      <div class="trace-answer">
        实测中文流式回答<strong>不要用分词器按词切分</strong>，会切出「资｜深」「是：远程」这类断词错位<span class="cite-chip">1</span>；按浏览器排好的位置逐字 280ms 淡入可做到 0 像素位移，同时需区分历史回放避免重复播动画<span class="cite-chip">2</span>。
      </div>`;
    document.getElementById('btnExpandTrace')?.addEventListener('click', () => {
      traceExpandedAfterDone = true;
      renderTrace();
    });
  } else {
    traceContent.innerHTML = `
      ${done ? `<button class="trace-collapsed-bar" id="btnFoldTrace" type="button">收起 5 条过程记录，把版面还给结论</button>` : ''}
      <div class="trace-rail">${stepsHtml || '<div class="trace-step is-running"><span>准备任务计划…</span><span class="step-tag">0.0s</span></div>'}</div>
      ${done ? `<div class="trace-answer">
        实测中文流式回答<strong>不要用分词器按词切分</strong>，会切出「资｜深」「是：远程」这类断词错位<span class="cite-chip">1</span>；按浏览器排好的位置逐字 280ms 淡入可做到 0 像素位移，同时需区分历史回放避免重复播动画<span class="cite-chip">2</span>。
      </div>` : ''}`;
    document.getElementById('btnFoldTrace')?.addEventListener('click', () => {
      traceExpandedAfterDone = false;
      renderTrace();
    });
  }
}

traceSeg?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tmode]');
  if (!btn) return;
  traceMode = btn.dataset.tmode;
  traceSeg.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
  renderTrace();
});

traceRange?.addEventListener('input', (e) => {
  if (traceRaf) { cancelAnimationFrame(traceRaf); traceRaf = null; }
  traceTime = Number(e.target.value) / 10;
  if (traceTime < 5.5) traceExpandedAfterDone = false;
  renderTrace();
});

tracePlayBtn?.addEventListener('click', () => {
  if (traceRaf) cancelAnimationFrame(traceRaf);
  traceExpandedAfterDone = false;
  if (reducedMotion()) {
    traceTime = 5.6;
    renderTrace();
    return;
  }
  traceTime = 0;
  const t0 = performance.now();
  function tick(now) {
    traceTime = Math.min(5.6, ((now - t0) / 1000) * 1.45);
    renderTrace();
    if (traceTime < 5.6) traceRaf = requestAnimationFrame(tick);
    else traceRaf = null;
  }
  traceRaf = requestAnimationFrame(tick);
});

renderTrace();

/* ==================== 3A. Slice 03A: Answer Length Drag (4 Local Layers) ==================== */
const LENGTH_LAYERS = [
  {
    level: 0,
    label: '一句结论',
    readTime: '约 3 秒',
    desc: '只留拍板判断，扫一眼就能继续干活。',
    html: `<p><span class="answer-verdict">不要在网页浮层里跑实时液态玻璃滤镜</span>，改用实色纸面加「从触发按钮长出」的锚点动效即可。</p>`,
  },
  {
    level: 1,
    label: '两句摘要',
    readTime: '约 8 秒',
    desc: '结论 + 一条核心硬约束。',
    html: `<p><span class="answer-verdict">不要在网页浮层里跑实时液态玻璃滤镜</span>，改用实色纸面加「从触发按钮长出」的锚点动效即可。</p>
      <p>原因很现实：现有 WebGPU 液态玻璃库明确不支持折射任意外部网页背景，强套只会拖慢每一张标签页。</p>`,
  },
  {
    level: 2,
    label: '结论 + 三条要点',
    readTime: '约 18 秒',
    desc: '适合做评审决策，保留判断依据与取舍。',
    html: `<p><span class="answer-verdict">不要在网页浮层里跑实时液态玻璃滤镜</span>，改用实色纸面加「从触发按钮长出」的锚点动效即可。</p>
      <ul>
        <li><strong>技术边界</strong>：开源方案只能折射自有容器内容，任意网页背景超出支持范围。</li>
        <li><strong>可学部分</strong>：菜单从「⋯」按钮原位长出、收回也回到按钮，只需 CSS transform-origin，无需玻璃材质。</li>
        <li><strong>性能账</strong>：浏览器扩展要挂在用户打开的每个网页上，省下实时滤镜就是省下风扇噪声。</li>
      </ul>`,
  },
  {
    level: 3,
    label: '完整论证与出处',
    readTime: '约 38 秒',
    desc: '补齐项目上下文、对照代码与边界条件。',
    html: `<p><span class="answer-verdict">不要在网页浮层里跑实时液态玻璃滤镜</span>，改用实色纸面加「从触发按钮长出」的锚点动效即可。</p>
      <ul>
        <li><strong>技术边界</strong>：实测 <code>@glass-sdk/liquid-glass</code> 在 README 中明确标注无法采样任意外部网页背景，演示里折射的都是作者预置图片。</li>
        <li><strong>可学部分</strong>：真正让它显得灵巧的是「控件从触发点生长与回缩」的因果连贯，剥离玻璃后在实色纸面上同样成立。</li>
        <li><strong>性能账</strong>：对照 By Your Side 侧栏提交记录，9 月改回实色纸面并仅在可滚边缘保留 2px 渐隐后，正文对比度与帧率都更稳。</li>
      </ul>
      <p style="font-size:12.5px;color:var(--ink-3);">分层结构在首次生成时一次写定，上下拖动只切换显示层数，不重新请求模型、说法不会前后打架。</p>`,
  },
];

let currentLengthLevel = 2;
const lengthBody = document.getElementById('lengthBody');
const lengthTimeBadge = document.getElementById('lengthTimeBadge');
const lengthHandle = document.getElementById('lengthHandle');
const lengthLadder = document.getElementById('lengthLadder');

function setLengthLevel(lvl) {
  currentLengthLevel = Math.max(0, Math.min(3, lvl));
  const item = LENGTH_LAYERS[currentLengthLevel];
  lengthBody.innerHTML = item.html;
  lengthTimeBadge.textContent = `${item.label} · ${item.readTime}`;
  lengthLadder.querySelectorAll('.ladder-step').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.lvl) === currentLengthLevel);
  });
}

lengthLadder?.addEventListener('click', (e) => {
  const btn = e.target.closest('.ladder-step');
  if (btn) setLengthLevel(Number(btn.dataset.lvl));
});

let dragStartY = 0;
let dragStartLvl = 2;
let isDraggingLength = false;

lengthHandle?.addEventListener('pointerdown', (e) => {
  isDraggingLength = true;
  dragStartY = e.clientY;
  dragStartLvl = currentLengthLevel;
  lengthHandle.setPointerCapture(e.pointerId);
});
lengthHandle?.addEventListener('pointermove', (e) => {
  if (!isDraggingLength) return;
  const delta = Math.round((e.clientY - dragStartY) / 34);
  const next = Math.max(0, Math.min(3, dragStartLvl + delta));
  if (next !== currentLengthLevel) setLengthLevel(next);
});
lengthHandle?.addEventListener('pointerup', () => { isDraggingLength = false; });
lengthHandle?.addEventListener('pointercancel', () => { isDraggingLength = false; });
lengthHandle?.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp') { e.preventDefault(); setLengthLevel(currentLengthLevel - 1); }
  if (e.key === 'ArrowDown') { e.preventDefault(); setLengthLevel(currentLengthLevel + 1); }
});

setLengthLevel(2);

/* ==================== 3B. Slice 03B: CJK Streaming Word-Split vs Char-Fade ==================== */
const BAD_CHUNKS = [
  '实测结果', '是：远程', '岗位的', '资', '深', '工程', '师', '在被打', '断后，', '往往需要', ' 12 分钟', '才能重新', '进入专注。'
];
const GOOD_TEXT = '实测结果是：远程岗位的资深工程师在被打断后，往往需要 12 分钟才能重新进入专注。';

const badStreamEl = document.getElementById('badStreamText');
const goodStreamEl = document.getElementById('goodStreamText');
const btnReplayStream = document.getElementById('btnReplayStream');
let streamTimers = [];

function playStreamDemo() {
  streamTimers.forEach(clearTimeout);
  streamTimers = [];
  badStreamEl.innerHTML = '';
  goodStreamEl.innerHTML = '';

  const chars = [...GOOD_TEXT];
  const goodSpans = chars.map((ch) => {
    const s = document.createElement('span');
    s.className = 'char-good';
    s.textContent = ch;
    goodStreamEl.appendChild(s);
    return s;
  });
  const cursor = document.createElement('span');
  cursor.className = 'stream-cursor';
  goodStreamEl.appendChild(cursor);

  if (reducedMotion()) {
    BAD_CHUNKS.forEach((ck) => {
      const s = document.createElement('span');
      s.className = 'tok-bad';
      s.textContent = ck;
      badStreamEl.appendChild(s);
    });
    goodSpans.forEach((s) => s.classList.add('is-in'));
    return;
  }

  BAD_CHUNKS.forEach((ck, idx) => {
    const id = setTimeout(() => {
      const s = document.createElement('span');
      s.className = 'tok-bad';
      s.textContent = ck;
      badStreamEl.appendChild(s);
    }, idx * 145);
    streamTimers.push(id);
  });

  goodSpans.forEach((sp, idx) => {
    const id = setTimeout(() => sp.classList.add('is-in'), idx * 36);
    streamTimers.push(id);
  });
}

btnReplayStream?.addEventListener('click', playStreamDemo);
playStreamDemo();

/* ==================== 4. Slice 04: Deadzone Yield & Irreversible Gate ==================== */
const sandboxWrap = document.getElementById('sandboxWrap');
const sandboxStatusText = document.getElementById('sandboxStatusText');
const agentCursor = document.getElementById('agentCursor');
const agentCursorTag = document.getElementById('agentCursorTag');
const fieldTo = document.getElementById('fieldTo');
const fieldBody = document.getElementById('fieldBody');
const mockSendBtn = document.getElementById('mockSendBtn');
const confirmGate = document.getElementById('confirmGate');
const btnStartAgent = document.getElementById('btnStartAgent');
const btnUserSend = document.getElementById('btnUserSend');
const deadzoneSeg = document.getElementById('deadzoneSeg');
const yieldCounterEl = document.getElementById('yieldCounter');

let deadzonePx = 12;
let agentPhase = 'idle'; // 'idle' | 'working' | 'yielded' | 'confirming' | 'sent'
let agentTimers = [];
let yieldResumeTimer = null;
let lastPointer = null;
let yieldCount = 0;

function setSandboxClass(stateName) {
  sandboxWrap.classList.remove('is-agent-working', 'is-yielded', 'is-confirming');
  if (stateName === 'working') sandboxWrap.classList.add('is-agent-working');
  if (stateName === 'yielded') sandboxWrap.classList.add('is-yielded');
  if (stateName === 'confirming') sandboxWrap.classList.add('is-confirming');
}

function resetSandbox() {
  agentTimers.forEach(clearTimeout);
  agentTimers = [];
  clearTimeout(yieldResumeTimer);
  agentPhase = 'idle';
  setSandboxClass('idle');
  fieldTo.textContent = '（空）';
  fieldTo.classList.remove('is-filled');
  fieldBody.textContent = '（空）';
  fieldBody.classList.remove('is-filled');
  mockSendBtn.classList.remove('is-guarded');
  confirmGate.classList.remove('is-live');
  btnUserSend.disabled = true;
  btnUserSend.textContent = '我来亲手点发送';
  sandboxStatusText.textContent = '待命：点「让 Agent 填写草稿」，并在框内晃动鼠标测试退让';
  agentCursor.style.transform = 'translate(24px, 210px)';
}

function moveCursorToSend() {
  const pageEl = sandboxWrap.querySelector('.sandbox-page');
  const pr = pageEl.getBoundingClientRect();
  const br = mockSendBtn.getBoundingClientRect();
  const x = Math.max(12, Math.round(br.left - pr.left - 8));
  const y = Math.max(12, Math.round(br.bottom - pr.top + 4));
  agentCursorTag.textContent = '到达「发送」· 自动停下';
  agentCursor.style.transform = `translate(${x}px, ${y}px)`;
}

function runAgentSequence() {
  resetSandbox();
  agentPhase = 'working';
  setSandboxClass('working');
  sandboxStatusText.textContent = 'Agent 正在填表（移鼠标超过不动区它会立刻让位）';
  agentCursorTag.textContent = '正在填写收件人';
  agentCursor.style.transform = 'translate(148px, 68px)';

  const d = reducedMotion() ? 60 : 1;
  agentTimers.push(setTimeout(() => {
    if (agentPhase !== 'working') return;
    fieldTo.textContent = 'lin.chen@hokkaido-ceramics.jp';
    fieldTo.classList.add('is-filled');
    agentCursorTag.textContent = '正在填写正文摘要';
    agentCursor.style.transform = 'translate(172px, 142px)';
  }, 680 * d));

  agentTimers.push(setTimeout(() => {
    if (agentPhase !== 'working') return;
    fieldBody.textContent = '已剔除 ¥320 与 ¥240 两款，保留 2 款基础报价附后。';
    fieldBody.classList.add('is-filled');
    moveCursorToSend();
  }, 1500 * d));

  agentTimers.push(setTimeout(() => {
    if (agentPhase !== 'working') return;
    agentPhase = 'confirming';
    setSandboxClass('confirming');
    mockSendBtn.classList.add('is-guarded');
    confirmGate.classList.add('is-live');
    btnUserSend.disabled = false;
    sandboxStatusText.textContent = '不可撤回操作：已在「发送邮件」前停住，等你亲手拍板';
  }, 2250 * d));
}

btnStartAgent?.addEventListener('click', runAgentSequence);

btnUserSend?.addEventListener('click', () => {
  if (agentPhase !== 'confirming') return;
  agentPhase = 'sent';
  btnUserSend.disabled = true;
  btnUserSend.textContent = '已由你亲手发出';
  sandboxStatusText.textContent = '完成：低风险填表由 Agent 代劳，最终发送由人确认';
  setSandboxClass('idle');
});

deadzoneSeg?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-dz]');
  if (!btn) return;
  deadzonePx = Number(btn.dataset.dz);
  deadzoneSeg.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
  yieldCount = 0;
  yieldCounterEl.textContent = `退让次数：0（不动区 ${deadzonePx}px）`;
});

sandboxWrap?.addEventListener('pointermove', (e) => {
  if (agentPhase !== 'working' && agentPhase !== 'yielded') return;
  const pt = { x: e.clientX, y: e.clientY };
  if (!lastPointer) { lastPointer = pt; return; }
  const dist = Math.hypot(pt.x - lastPointer.x, pt.y - lastPointer.y);
  if (dist > deadzonePx) {
    lastPointer = pt;
    if (agentPhase === 'working') {
      agentPhase = 'yielded';
      yieldCount++;
      yieldCounterEl.textContent = `退让次数：${yieldCount}（不动区 ${deadzonePx}px）`;
      setSandboxClass('yielded');
      sandboxStatusText.textContent = '检测到你在动鼠标 · Agent 已淡退把页面还给你（停手 1.1s 恢复）';
    }
    clearTimeout(yieldResumeTimer);
    yieldResumeTimer = setTimeout(() => {
      if (agentPhase === 'yielded') {
        agentPhase = 'working';
        setSandboxClass('working');
        sandboxStatusText.textContent = '你已停手 · Agent 恢复推进并将在发送前停下';
        // Continue cleanly to confirmation if already filled, or finish fill
        if (!fieldBody.classList.contains('is-filled')) {
          fieldTo.textContent = 'lin.chen@hokkaido-ceramics.jp';
          fieldTo.classList.add('is-filled');
          fieldBody.textContent = '已剔除 ¥320 与 ¥240 两款，保留 2 款基础报价附后。';
          fieldBody.classList.add('is-filled');
        }
        moveCursorToSend();
        agentTimers.push(setTimeout(() => {
          if (agentPhase !== 'working') return;
          agentPhase = 'confirming';
          setSandboxClass('confirming');
          mockSendBtn.classList.add('is-guarded');
          confirmGate.classList.add('is-live');
          btnUserSend.disabled = false;
          sandboxStatusText.textContent = '不可撤回操作：已在「发送邮件」前停住，等你亲手拍板';
        }, 560));
      }
    }, 1100);
  }
});

/* ==================== 5. Self-Check List ==================== */
document.querySelectorAll('.check-item input').forEach((cb) => {
  cb.addEventListener('change', () => {
    cb.closest('.check-item')?.classList.toggle('is-checked', cb.checked);
  });
});

window.__essay = {
  setTheme: (t) => { document.documentElement.dataset.theme = t; },
  setTraceMode: (m) => { traceMode = m; renderTrace(); },
  setTraceTime: (sec) => { traceTime = sec; renderTrace(); },
  setLengthLevel,
  runAgentSequence,
  playStreamDemo,
};
