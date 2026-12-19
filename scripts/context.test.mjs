import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { resolveRoot, REPO_ROOT } from '../server/library.js';
import { startServer } from '../server/serve.js';

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), 'design-lookup-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const notes = join(root, 'Design note');
  const db = join(notes, '参考资料', '设计选择.md');
  const project = join(root, 'Sample Reader');
  const log = join(root, 'activity');
  const put = (file, text) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); };
  put(db, [
    '## 项目入口', '| 项目 | 目录 | 别名 |', '| --- | --- | --- |',
    `| Demo Reader | \`${project}\` | 测试阅读器 |`,
    '## 用户明确偏好', '- 2026-06-01 · Demo Reader 双语阅读 · 私人示例A。点击原文切换中文。',
    '## 项目实际采用', '- 2026-06-02 · Demo Reader 双语阅读 · 已实现单段翻译。验证记录见 \u0060src/view.ts\u0060。',
    '## Agent 推荐', '- 2026-06-02 · Demo Reader 双语阅读 · 只推荐过并排阅读。',
    '## 时长核对', '| 项目 | 说明与定位词 | 实现与定位词 |', '| --- | --- | --- |',
    '| Demo Reader | \u0060AGENTS.md\u0060 \u0060工具条展开\u0060 | \u0060src/view.ts\u0060 \u0060animate-card\u0060 |',
  ].join('\n'));
  put(join(project, 'AGENTS.md'), '工具条展开 210ms');
  put(join(project, 'src/view.ts'), 'fade .3s\nanimate-card .18s ease-out');
  const run = (...args) => JSON.parse(execFileSync(process.execPath, [join(REPO_ROOT, 'server/cli.js'), ...args], {
    cwd: root, env: { ...process.env, DESIGN_PARTS_LOG: log, DESIGN_NOTES_PATH: notes }, encoding: 'utf8', stdio: 'pipe',
  }));
  return { root, project, notes, db, put, log, run };
}

test('local context distinguishes preference, recommendation and implementation and never logs the query', t => {
  const { run, log, db, project } = setup(t);
  const result = run('context', '优化测试阅读器双语阅读');
  assert.equal(result.version, 1);
  assert.deepEqual(run('context', '--projects').projects, ['Demo Reader']);
  assert.equal(result.project, 'Demo Reader');
  assert.deepEqual(new Set(result.decisions.map(d=>d.kind)), new Set(['用户明确偏好', 'Agent 推荐', '项目实际采用']));
  assert.ok(result.decisions.every(d=>d.source.file === db && d.source.line > 0 && d.scope === 'project'));
  assert.ok(result.decisions.some(d=>d.files.some(f=>f.path === join(project,'src/view.ts') && f.exists)));
  assert.equal(existsSync(log), false);
  assert.doesNotMatch(JSON.stringify(run('studio','私人示例A')), /私人示例A。点击/);
  assert.doesNotMatch(readFileSync(log,'utf8'), /优化测试阅读器|私人示例A。点击/);
});

test('project constraints are local, unrelated work only gets matching references', t => {
  const { run, root, project } = setup(t);
  const other = join(root, 'Unrelated'); mkdirSync(other);
  const a = run('context', '双语 原文 翻译', '--project', other);
  assert.ok(a.decisions.length && a.decisions.every(d=>d.scope === 'reference'));
  assert.equal(a.checks.length, 0);
  assert.equal(run('context', '咖啡记录', '--project', other).decisions.length, 0);
  assert.equal(run('context', '山地单车', '--project', other).decisions.length, 0);
  assert.equal(run('context', '双语', '--project', project, '--limit', '1').decisions[0].kind, '项目实际采用');
  assert.throws(()=>run('context','双语','--limit','0'));
});

test('code changes are picked up without rebuilding, missing anchors stay unknown', async t => {
  const { run, project, notes, put } = setup(t);
  const { designContext } = await import('../server/design-context.js');
  const opts = { project, query:'工具条展开' };
  const lookup = () => designContext(opts, resolveRoot(notes));
  const a = await lookup();
  assert.deepEqual(a, run('context', opts.query, '--project', project));
  assert.deepEqual([a.checks[0].status,a.checks[0].spec.ms,a.checks[0].code.ms], ['conflict',210,180]);
  put(join(project,'src/view.ts'),'animate-card 0.210s');
  assert.equal((await lookup()).checks[0].status, 'match');
  put(join(project,'src/view.ts'),'other .21s');
  assert.equal((await lookup()).checks[0].status, 'unknown');
  const standalone = await designContext(opts,resolveRoot(false));
  assert.deepEqual(standalone.decisions,[]); assert.deepEqual(standalone.previews,[]);
});

test('the local Studio web server cannot read private choices or preview states', async t => {
  const { notes, db, put } = setup(t);
  put(join(notes,'.preview','x','state.json'),'{"stage":"passed"}');
  symlinkSync(db,join(notes,'alias.txt'));
  const server = await startServer(resolveRoot(notes),0);
  t.after(()=>server.close());
  for (const rel of ['/参考资料/设计选择.md','/.preview/x/state.json','/alias.txt']) {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${encodeURI(rel)}`);
    assert.ok([403,404].includes(r.status), `${rel} returned ${r.status}`);
  }
});

test('decision status marks active vs superseded records cleanly and ranks active first', t => {
  const { run, db, put } = setup(t);
  const existing = readFileSync(db, 'utf8');
  put(db, [
    existing,
    '## 用户明确偏好',
    '- 2026-06-05 · Demo Reader 双语阅读 · 改用悬浮气泡译文。',
    '- 2026-06-05 · Demo Reader 字体 · [已替代：改为无衬线] 先试用衬线体。',
  ].join('\n'));
  const result = run('context', '双语阅读', '--project', 'Demo Reader', '--limit', '10');
  const prefs = result.decisions.filter(d => d.kind === '用户明确偏好' && d.topic === 'Demo Reader 双语阅读');
  assert.equal(prefs.length, 2);
  assert.equal(prefs[0].status, 'active');
  assert.equal(prefs[0].date, '2026-06-05');
  assert.equal(prefs[0].supersededBy, null);
  assert.equal(prefs[1].status, 'superseded');
  assert.equal(prefs[1].date, '2026-06-01');
  assert.equal(prefs[1].supersededBy?.date, '2026-06-05');
  assert.equal(prefs[1].supersededBy?.source.line, prefs[0].source.line);

  // 不同分类下的同名主题互不替代，仍保持生效
  const impl = result.decisions.find(d => d.kind === '项目实际采用');
  const rec = result.decisions.find(d => d.kind === 'Agent 推荐');
  assert.equal(impl.status, 'active');
  assert.equal(rec.status, 'active');

  // 显式 [已替代：...] 标记生效并保留说明
  const font = run('context', '字体', '--project', 'Demo Reader', '--limit', '10').decisions.find(d => d.topic === 'Demo Reader 字体');
  assert.equal(font.status, 'superseded');
  assert.equal(font.supersededBy, null);
  assert.equal(font.supersededNote, '改为无衬线');
  assert.equal(font.text, '先试用衬线体。');

  // active 必须排在 superseded 之前（即使 superseded 匹配分更高）
  const ordered = run('context', '衬线体', '--project', 'Demo Reader', '--limit', '10').decisions;
  const firstSuperseded = ordered.findIndex(d => d.status === 'superseded');
  const lastActive = ordered.findLastIndex(d => d.status === 'active');
  assert.ok(firstSuperseded === -1 || lastActive < firstSuperseded);
});
