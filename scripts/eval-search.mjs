// eval-search.mjs — 用固定的任务词检查搜索：前 3 条里有没有能直接用的。
// tune 用来调搜索，holdout 不参与调参，用来发现过拟合。gap 是库里确实没有的类型。
// real 来自真实调用记录（~/.local/state/design-parts/calls.jsonl，2026-11 至 12 月）。
// 另报两个噪声指标：结果条数中位数；前 3 条里「只靠二字片段沾上」的比例。
// 只对活资料有意义：DESIGN_NOTES_PATH=<活资料根目录> npm run eval
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveRoot, search } from "../server/library.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const groups = JSON.parse(fs.readFileSync(path.join(here, "search-eval.json"), "utf8"));
const FLOOR = JSON.parse(fs.readFileSync(path.join(here, "search-eval-floor.json"), "utf8"));
const root = resolveRoot();

const totals = [];
let top3 = 0;
let fragmentOnly = 0;

// 片段：查询里三字以上中文词的二字切片。命中的只有片段，说明这条是顺带沾上的。
function isFragment(m, tokens) {
  return tokens.some((t) => t.length >= 3 && t !== m && t.includes(m) && /\p{Script=Han}/u.test(t));
}

function run(name, cases) {
  const scored = cases.filter((c) => !c.gap);
  const misses = [];
  let hits = 0;
  for (const c of scored) {
    const res = search(root, c.q);
    totals.push(res.total);
    const tokens = c.q.toLowerCase().split(/\s+/);
    const first = res.results.slice(0, 3);
    for (const r of first) {
      top3++;
      if ((r.matched ?? []).every((m) => isFragment(m, tokens))) fragmentOnly++;
    }
    const top = first.map((r) => r.note);
    if (top.some((n) => c.any.includes(n))) hits++;
    else misses.push(`  没命中「${c.q}」：${[...new Set(top)].join(", ") || "无结果"}`);
  }
  const gaps = cases.length - scored.length;
  console.log(`${name}: ${hits}/${scored.length}，另有 ${gaps} 个库里没有的类型`);
  if (misses.length) console.log(misses.join("\n"));
  return hits;
}

const t = run("tune", groups.tune);
const h = run("holdout", groups.holdout);
const r = run("real", groups.real ?? []);

totals.sort((a, b) => a - b);
const median = totals[Math.floor(totals.length / 2)];
console.log(`\n噪声：结果条数中位数 ${median}；前 3 条只靠片段沾上 ${fragmentOnly}/${top3}`);

const below = [
  t < FLOOR.tune && `tune ${t}/${FLOOR.tune}`,
  h < FLOOR.holdout && `holdout ${h}/${FLOOR.holdout}`,
  FLOOR.real !== undefined && r < FLOOR.real && `real ${r}/${FLOOR.real}`,
].filter(Boolean);
if (below.length) {
  console.error(`低于基线：${below.join("，")}`);
  process.exit(1);
}
