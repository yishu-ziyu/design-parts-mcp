# 光丝字形着色器（`<dp-pro-threads>`）

用单次全屏 WebGL2 片元着色器把任意 A–Z 短词或全字母表实时织成数千根流动光丝，附带 9 套色板、7 套氛围预设、短词输入、播放暂停、速度调节与无 WebGL 矢量回退。

## 来源与许可

- 上游项目：`kubai087/pro-threads`（https://github.com/kubai087/pro-threads）
- 在线演示：https://www.kubai.design/pro-threads/
- 许可协议：MIT License（完整原文见同目录 [`LICENSE`](LICENSE)，`Copyright (c) 2026 Kubai087`）
- 移植说明：完整保留原 MIT 项目的 A–Z 光丝字形几何（`letters.js`）、9 套色板（`palettes.js`）、氛围预设参数（`wallpaper.js`）与 WebGL2 片元着色器（`shader.js`），合并为单文件零依赖原生 Web Component，并新增可换肤控制底栏与无 WebGL2 矢量降级渲染。

## 机制拆解

1. **丝片几何打包**：每个字母拆成 1–4 块带中缝的丝片（M/W 为三列），两端按 `bendAt(t) = 1 - sqrt(1 - (1 - t)^2.6)` 缓入弯折成 `arch / dome / taper / sweep / wedge / foot / round` 七类端点，连同彩色光纤位置一起打包进一张 `24 × 32` 的 `RGBA32F` 浮点纹理。
2. **解析反求光丝**：因为每块丝片横向偏移在丝编号 `psi` 上呈线性变化，片元着色器可直接反求当前像素位于第几根光丝并求屏幕导数做 1px 抗锯齿，缩放任意尺寸都不会发虚。
3. **多层光效合成**：叠加四采样细丝亮度、明暗衰减曲线、缓慢呼吸与左右光浪、边缘细高光、游走暖/冷彩纤，以及底端暖色收尾辉光。
4. **省电与优雅降级**：使用 `IntersectionObserver` 与 `visibilitychange` 离屏停绘，像素比上限 `1.75`，帧率上限 `60fps`；在无 WebGL2、上下文丢失或 `fallback` 模式下，使用同一套丝片与色板数据绘制静态矢量字形，不抛控制台报错。

## 用法

```html
<script type="module" src="component/dp-pro-threads.js"></script>
<dp-pro-threads text="STUDIO" palette="chroma" speed="1.6"></dp-pro-threads>
```

| 属性 | 取值 | 默认 |
|---|---|---|
| `text` | 最多 10 个 A–Z、0 或空格 | `PRO` |
| `view` | `word` / `alphabet` | `word` |
| `palette` | `xdr-blue` / `graphite` / `ember` / `chroma` / `violet` / `ocean` / `aurora` / `rose-gold` / `paper` | `xdr-blue` |
| `effect` | `original` / `calm` / `lively` / `silk` / `fine-wire` / `glow` / `low-light` | `original` |
| `speed` | `0`–`4`（`0` 为静止） | `1.6` |
| `paused` | 布尔属性，存在即暂停 | 无 |
| `chromeless` | 布尔属性，隐藏下方控制栏仅留画布 | 无 |
| `theme` | `light` / `dark` | `light` |
| `reduced-motion` | 布尔属性，定格绘制静态一帧 | 无 |
| `fallback` | 布尔属性，强制显示矢量静态回退 | 无 |

外部可通过 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 为组件外框与控制栏换肤；调用 `el.replay()` 可复位时间轴并恢复播放。

## 和原版的差距

- **聚焦核心壁纸与字形**：本零件移植了原版的 A–Z 光丝字形、9 套色板、7 套氛围预设与完整 WebGL2 光丝着色器，并改为单文件内嵌执行（原版 `<pro-threads>` 依赖 iframe 指向远端托管站点）。
- **精简了壁纸工具功能**：未包含原版的 Tweakpane 全量高级调参面板、手机尺寸预设、多切片 16K PNG 导出、URL 持久化与 5 个 3D Hero 场景（圆环/黑洞/透视/莫比乌斯环/隧道）。
- **新增组件化能力**：补充了随 `--dp-*` 换肤的内置精简控制栏、深浅双主题适配以及无 WebGL2 时的矢量静态丝片回退。
