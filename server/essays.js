// essays.js — 读取并校验 living/essays/manifest.json 中的 Studio 交互文章清单。
// 文章采用独立清单声明，不再向 studio-assets.js 硬编码追加；缺失源文件的条目会自动跳过并告警。
import fs from "node:fs";
import path from "node:path";

/**
 * 读取 Studio 文章列表（只读、零副作用）。
 * resolved 为 resolveRoot() 的返回值；快照模式下不存在清单时平稳返回空数组。
 */
export function collectEssays(resolved, onWarn = () => {}) {
  const manifestPath = path.join(resolved.livingDir, "essays", "manifest.json");
  if (!fs.existsSync(manifestPath)) return [];

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch (err) {
    onWarn(`文章清单解析失败 (${manifestPath}): ${err.message}`);
    return [];
  }

  const list = Array.isArray(parsed?.essays) ? parsed.essays : [];
  const essays = [];
  for (const item of list) {
    if (!item?.id || !item?.title || !item?.href) {
      onWarn(`文章清单跳过字段不完整的条目: ${JSON.stringify(item?.id ?? item)}`);
      continue;
    }
    let absPath = null;
    if (item.sourceFile) {
      const roots = [resolved.root, resolved.notesRoot].filter(Boolean);
      for (const r of roots) {
        const candidate = path.resolve(r, item.sourceFile);
        if (candidate.startsWith(r + path.sep) && fs.existsSync(candidate)) {
          absPath = candidate;
          break;
        }
      }
      if (!absPath) {
        onWarn(`文章源文件不存在，已跳过: ${item.id} (${item.sourceFile})`);
        continue;
      }
    } else if (item.kind === "route") {
      absPath = path.join(resolved.livingDir, "index.html");
    }

    essays.push({
      id: `essay:${item.id}`,
      slug: item.id,
      issue: item.issue ?? "",
      title: item.title,
      summary: item.summary ?? "",
      topic: item.topic ?? "设计研究",
      status: item.status ?? "已成文",
      date: item.date ?? "",
      readingTime: item.readingTime ?? "",
      slices: item.slices ?? "",
      kind: item.kind ?? "page",
      href: item.href,
      url: item.url ?? item.href,
      sourceFile: item.sourceFile ?? null,
      absPath,
      relatedParts: Array.isArray(item.relatedParts) ? item.relatedParts : [],
      tags: Array.isArray(item.tags) ? item.tags : [],
      publicSafe: Boolean(item.publicSafe),
      provenance: item.provenance ?? {
        tier: "own",
        label: "自研文章",
        author: "本机写作",
        url: null,
        boundary: "请核验出处后再对外公开",
      },
    });
  }
  return essays;
}
