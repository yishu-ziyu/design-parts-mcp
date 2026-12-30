# 第一屏预览

给人看的那一页。打开先看到标题和两块正在动的零件（回答卡片、轻按反馈按钮），下面是库里全部条目。点一条再进入单条页。

这些文件来自预览里的页面，还没有接到 `site/` 和分发构建上。`library.json` 由 `library/INDEX.md` 生成。单条页要能打开 `library/living/<name>/` 里的原页。

在仓库根目录运行 `node scripts/prepare-preview.mjs`，再把预览接入前端。该命令逐条核对目录中的页面，并将 Git 跟踪的示例和依赖复制到预览静态目录 `public/notes/`。前端应以 `preview/public` 为静态根目录。重新生成前先移走旧的生成目录。
