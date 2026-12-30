import { readFileSync, existsSync, mkdirSync, copyFileSync, lstatSync, renameSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const target = resolve(root, "preview/public/notes");
const catalog = JSON.parse(readFileSync(resolve(root, "preview/src/data/library.json")));
const files = execFileSync("git", ["ls-files", "-z", "--", "library/living"], {cwd:root, encoding:"utf8", maxBuffer:8388608})
  .split("\0").filter(Boolean).filter(file => lstatSync(resolve(root,file)).isFile());
const prefix = "library/living/";
const pages = catalog.map(n => n.href).filter(Boolean);
for (const href of pages) {
  const path = new URL(href,"http://localhost").pathname;
  if (!path.startsWith("/notes/") || !files.includes(prefix + path.slice(7))) throw new Error("找不到示例 " + href);
}
// Only use a fresh destination. Never replace a developer's existing public files.
if (existsSync(target)) throw new Error("请先移走已有的 preview/public/notes 再重新生成。");
const stage = target + ".stage";
mkdirSync(stage);
for (const file of files) {
  const dest = resolve(stage,file.slice(prefix.length));
  mkdirSync(dirname(dest),{recursive:true});
  copyFileSync(resolve(root,file),dest);
}
renameSync(stage,target);
console.log("已准备 " + pages.length + " 个示例入口");
