// Private, read-only query shared by the CLI and local clients. Do not feed this
// response into the published gallery, MCP tools or activity logs.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expandHome, resolveRoot, search } from "./library.js";
import { searchStudio } from "./studio-assets.js";

const kinds = ["项目实际采用", "用户明确偏好", "Agent 推荐"];
const codeSpans = text => Array.from(text.matchAll(/`([^`\n]+)`/g), m => m[1]);
const normalize = s => s.normalize("NFKC").toLowerCase().replace(/[-_\s]+/g, " ").trim();
const ignored = new Set(["一个", "这个", "怎么", "如何", "需要", "修改", "继续", "优化", "界面", "设计", "做个", "一下", "项目", "页面", "功能", "交互", "记录", "直接", "显示", "使用", "展开", "点击", "工具", "the", "and"]);
const segmenter = new Intl.Segmenter("zh", { granularity: "word" });

function keywords(query) {
  // ICU can split short Chinese nouns into individual characters. Keep short
  // phrases as well as segmented words, so queries with spaces work consistently.
  const text = normalize(query);
  const terms = new Set(text.split(/[^\p{Script=Han}]+/u).filter(s => s.length >= 2 && s.length <= 4 && !ignored.has(s)));
  for (const { segment, isWordLike } of segmenter.segment(text)) {
    if (isWordLike && segment.length > 1 && !ignored.has(segment)) terms.add(segment);
  }
  return [...terms];
}

function relevance(text, terms) {
  const value = normalize(text);
  const words = new Set(value.split(/[^a-z0-9]+/));
  return terms.filter(term => /^[a-z0-9]+$/.test(term) ? words.has(term) : value.includes(term)).length;
}

const EXPLICIT_SUPERSEDED = /^\[(?:已替代|superseded)(?:[：:\s]+([^\]]+))?\]\s*|（(?:已替代|superseded)(?:[：:\s]+([^）]+))?）\s*$/i;

function parseDecisionStatus(text) {
  const m = EXPLICIT_SUPERSEDED.exec(text.trim());
  if (!m) return { status: "active", text, supersededNote: null };
  const cleaned = text.replace(EXPLICIT_SUPERSEDED, "").trim();
  const note = (m[1] ?? m[2] ?? "").trim() || null;
  return { status: "superseded", text: cleaned || text, supersededNote: note };
}

function annotateStatuses(decisions) {
  const latestByKey = new Map();
  const ordered = [...decisions].sort(
    (a, b) => a.date.localeCompare(b.date) || a.source.line - b.source.line
  );
  for (const d of ordered) {
    if (d.status === "superseded") continue;
    const key = `${d.kind}|${normalize(d.topic)}`;
    latestByKey.set(key, d);
  }
  return decisions.map((d) => {
    const key = `${d.kind}|${normalize(d.topic)}`;
    const latest = latestByKey.get(key);
    const replaced =
      latest &&
      latest !== d &&
      (latest.date > d.date || (latest.date === d.date && latest.source.line > d.source.line));
    if (d.status === "superseded" || replaced) {
      return {
        ...d,
        status: "superseded",
        supersededBy: replaced
          ? { date: latest.date, topic: latest.topic, kind: latest.kind, source: latest.source }
          : null,
      };
    }
    return { ...d, status: "active", supersededBy: null };
  });
}

function readIndex(file, warnings) {
  const projects = [], rawDecisions = [], checks = [];
  let section = "";
  let lines;
  try { lines = fs.readFileSync(file, "utf8").split(/\r?\n/); }
  catch { warnings.push({ file, reason: "设计选择不可用" }); return { projects, decisions: [], checks }; }
  for (const [index, line] of lines.entries()) {
    if (line.startsWith("## ")) section = line.slice(3).trim();
    const source = { file, line: index + 1 };
    if (line.startsWith("|") && line.includes("`")) {
      const [name, a, b] = line.split("|").slice(1).map(cell => cell.trim());
      if (section === "项目入口" && name && a) {
        const dir = codeSpans(a)[0];
        if (!dir || !path.isAbsolute(expandHome(dir))) { warnings.push({ ...source, reason: "项目目录无效" }); continue; }
        const root = path.resolve(expandHome(dir));
        projects.push({ name, root, aliases: [name, path.basename(root), ...(b || "").split(/[,，、]/)].map(normalize).filter(Boolean) });
      }
      if (section === "时长核对" && a && b) checks.push({ name, spec: codeSpans(a), code: codeSpans(b), source });
    }
    if (!kinds.includes(section)) continue;
    const row = /^- (\d{4}-\d{2}-\d{2}) · (.+?) · (.+)$/.exec(line);
    if (row) {
      const parsed = parseDecisionStatus(row[3]);
      rawDecisions.push({ date: row[1], topic: row[2], text: parsed.text, kind: section, status: parsed.status, ...(parsed.supersededNote ? { supersededNote: parsed.supersededNote } : {}), source });
    }
  }
  return { projects, decisions: annotateStatuses(rawDecisions), checks };
}

// Longest match wins, e.g. two projects can share the first word of a name.
function identify(projects, text) {
  const normalized = normalize(text);
  const latinWords = ` ${normalized.replace(/[^a-z0-9]+/g, " ")} `;
  let match, best = 0;
  for (const p of projects) for (const alias of p.aliases) {
    const found = /^[a-z0-9 ]+$/.test(alias) ? latinWords.includes(` ${alias} `) : normalized.includes(alias);
    if (found && alias.length > best) { match = p; best = alias.length; }
  }
  return match;
}

function selectProject(projects, query, project) {
  if (project) {
    const named = projects.find(p => p.aliases.includes(normalize(project)));
    if (named) return named;
    const root = path.resolve(expandHome(project));
    if (!fs.statSync(root, { throwIfNoEntry: false })?.isDirectory()) throw new Error("未找到项目，请用项目目录或已登记的名称");
    return projects.find(p => p.root === root) ?? { root, name: path.basename(root), aliases: [] };
  }
  const cwd = process.cwd();
  const current = projects.filter(p => cwd === p.root || cwd.startsWith(p.root + path.sep)).sort((a,b) => b.root.length - a.root.length)[0];
  const found = identify(projects, query) ?? current;
  if (found) return found;
  if (fs.existsSync(path.join(cwd, ".preview"))) return { root: cwd, name: path.basename(cwd), aliases: [] };
}

function linkedFiles(text, project) {
  const files = [];
  for (const span of codeSpans(text)) {
    if (!/\.[a-z0-9]{1,8}$/i.test(span) || !span.includes("/") || /[*?]|:\/\//.test(span)) continue;
    const expanded = expandHome(span);
    if (!path.isAbsolute(expanded) && !project) continue;
    const file = path.resolve(project?.root ?? "/", expanded);
    files.push({ path: file, exists: fs.existsSync(file) });
  }
  return files;
}

// Compare only explicitly paired lines. Never infer a mismatch from unrelated
// timing values in the same file. Do not return raw source or run project code.
function duration(root, [relative, anchor]) {
  if (!relative || !anchor || !/\.(?:md|css|scss|[cm]?[jt]sx?|swift|vue)$/i.test(relative)) return null;
  const file = path.resolve(root, relative);
  if (!file.startsWith(root + path.sep)) return null;
  try {
    if (!fs.realpathSync(file).startsWith(fs.realpathSync(root) + path.sep)) return null;
    const stat = fs.statSync(file);
    if (!stat.isFile() || stat.size > 2_000_000) return null;
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    const matches = lines.flatMap((line, i) => line.includes(anchor) ? [i] : []);
    if (matches.length !== 1) return null;
    const i = matches[0];
    const tail = lines[i].split(anchor)[1];
    const time = tail.match(/(\d*\.?\d+)\s*(ms|s)(?![a-z])/i);
    if (!time) return null;
    return { file, line: i + 1, ms: Number((Number(time[1]) * (time[2].toLowerCase() === "s" ? 1000 : 1)).toFixed(3)) };
  } catch { return null; }
}

function compare(project, rules) {
  return rules.filter(rule => rule.name === project.name).map(rule => {
    const spec = duration(project.root, rule.spec);
    const code = duration(project.root, rule.code);
    let status = "unknown";
    if (spec && code) status = spec.ms === code.ms ? "match" : "conflict";
    return { status, spec, code, source: rule.source };
  });
}

function rankDecisions(index, current, terms, limit) {
  const hits = [];
  for (const item of index.decisions) {
    const owner = identify(index.projects, item.topic);
    const same = Boolean(current && owner === current);
    const score = relevance(item.topic, terms) * 2 + relevance(item.text, terms);
    if (!same && score < (terms.length > 1 ? 2 : 1)) continue;
    hits.push({ score, same, item: { ...item, project: owner?.name ?? null, scope: same ? "project" : "reference", files: linkedFiles(item.text, owner) } });
  }
  hits.sort((a,b) => Number(b.same) - Number(a.same) || Number(a.item.status === "superseded") - Number(b.item.status === "superseded") || b.score - a.score || kinds.indexOf(a.item.kind) - kinds.indexOf(b.item.kind) || b.item.date.localeCompare(a.item.date));
  return hits.slice(0, limit).map(hit => hit.item);
}

async function findPreviews(projects, current, terms, limit, warnings, decisions) {
  const links = new Set(decisions.flatMap(d => d.files.map(f => path.dirname(f.path))));
  const tool = path.join(os.homedir(), ".agents/skills/product-preview/scripts/preview.mjs");
  let previewCatalog;
  try { ({ previewCatalog } = await import(pathToFileURL(tool).href)); } catch { /* optional extension */ }
  if (typeof previewCatalog !== "function") {
    warnings.push({ file: tool, reason: "预览索引不可用，设计选择仍可检索" });
    return [];
  }
  const hits = [];
  for (const p of new Set([current, ...projects])) {
    if (!p) continue;
    const base = path.join(p.root, ".preview");
    try {
      const catalog = previewCatalog(base);
      if (current === p) warnings.push(...catalog.warnings);
      for (const item of catalog.items) {
        const linked = links.has(path.dirname(item.file));
        const score = relevance([item.title, item.name, item.confirmation].join(" "), terms);
        const same = current === p;
        if (!linked && !same && score < (terms.length > 1 ? 2 : 1)) continue;
        let via = score ? "query" : "project";
        if (linked) via = "decision";
        hits.push({ score, same, linked, item: { ...item, project: p.name, scope: same ? "project" : "reference", via } });
      }
    } catch { warnings.push({ file: base, reason: "预览目录不可用" }); }
  }
  hits.sort((a,b) => Number(b.linked) - Number(a.linked) || Number(b.same) - Number(a.same) || b.score - a.score || (b.item.updatedAt || "").localeCompare(a.item.updatedAt || ""));
  return hits.slice(0, limit).map(hit => hit.item);
}

// The local desktop client needs a complete inventory, not a search for each project.
// Read each preview directory once and keep the private index outside public exports.
export async function designWorkspace(resolved = resolveRoot()) {
  const warnings = [];
  const projects = [];
  if (resolved.notesRoot) {
    const index = readIndex(path.join(resolved.notesRoot, "参考资料", "设计选择.md"), warnings);
    for (const item of index.projects) {
      const decisions = rankDecisions(index, item, [], Infinity);
      const previews = await findPreviews([], item, [], Infinity, warnings, decisions);
      projects.push({ project: item.name, decisions, previews, checks: compare(item, index.checks) });
    }
  }
  return { version: 1, projects, warnings };
}

export function designProjects(resolved = resolveRoot()) {
  const warnings = [];
  const file = resolved.notesRoot && path.join(resolved.notesRoot, "参考资料", "设计选择.md");
  const projects = file ? readIndex(file, warnings).projects.map(p => p.name) : [];
  return { version: 1, projects, warnings };
}

/** Versioned, JSON-compatible result. Re-read private sources on every call. */
export async function designContext({ query, project, limit = 4 }, resolved = resolveRoot()) {
  if (typeof query !== "string" || !query.trim() || query.length > 512) throw new Error("请输入 1 至 512 字的设计任务");
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error("每组结果数须为 1 至 20");
  const warnings = [];
  const notes = resolved.notesRoot;
  const index = notes ? readIndex(path.join(notes, "参考资料", "设计选择.md"), warnings) : { projects: [], decisions: [], checks: [] };
  const current = notes ? selectProject(index.projects, query, project) : null;
  if (current && !fs.existsSync(current.root)) warnings.push({ file: current.root, reason: "项目目录已移动或不可用" });
  const projectTerms = new Set(current?.aliases.flatMap(keywords));
  const terms = keywords(query).filter(term => !projectTerms.has(term));
  const decisions = rankDecisions(index, current, terms, limit);
  const previews = notes ? await findPreviews(index.projects, current, terms, limit, warnings, decisions) : [];
  const checks = current ? compare(current, index.checks) : [];
  const guides = current ? ["AGENTS.md", "DESIGN.md"].map(name => path.join(current.root, name)).filter(file => fs.existsSync(file)) : [];
  // Prefer a vetted component linked by a matching decision to a loose keyword hit.
  const linked = new Set(decisions.flatMap(d => codeSpans(d.text)).filter(s => /^living\/[a-z0-9_-]+$/.test(s)));
  const pinned = [...linked].slice(0, limit).flatMap(s => {
    const id = path.basename(s);
    return search(resolved, id).results.filter(row => row.note === id && !row.anchor).slice(0, 1);
  });
  const relevant = row => row.coverage >= 0.5 && !row.fragmentOnly && relevance([row.title, row.task, row.description, row.subtitle, row.note].join(" "), terms) >= Math.min(2, Math.max(1, terms.length));
  const matches = search(resolved, query, undefined, { limit }).results.filter(relevant);
  const parts = [...pinned, ...matches.filter(row => !pinned.some(p => p.note === row.note))].slice(0, limit);
  const assets = searchStudio(resolved, query, { limit }).results.filter(relevant);
  return { version: 1, query, project: current?.name ?? null, root: current?.root ?? null, guides, decisions, previews, checks,
    components: parts.map(row => ({ id: row.anchor ? `${row.note}#${row.anchor}` : row.note, title: row.task || row.description || row.title, status: row.status, path: row.path,
      file: [resolved.root, resolved.notesRoot].filter(Boolean).map(base => path.join(base, row.path.split("#")[0])).find(file => fs.existsSync(file)) ?? null })),
    assets: assets.map(({id,title,path}) => ({id,title,path})), warnings };
}
