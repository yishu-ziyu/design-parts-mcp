# 磨砂玻璃文件夹扇（`<dp-glass-folder-fan>`）

磨砂玻璃文件夹朝指针倾斜，点开后文件像手牌一样扇形展开；可以抽出一张放到最前面，也可以上锁。

## 来源与许可

- **交互灵感**：Himanshu Hingorani（@himanshubuildss）公开帖子 https://x.com/himanshubuildss/status/2131334752519258532 （2026-12-11）。
- **代码**：本目录代码与卡面矢量图案全部为看画面后从零自写。没有打开或复制原作者及其组件站（scrolltide.co，许可未核实）的代码，没有放入原帖截图、视频帧、照片、品牌标识或原文案。
- **许可**：随本仓库的 LICENSE。
- **核验记录**：2026-12-31 只读打开原帖，逐帧看视频。

## 用法

```html
<script type="module" src="./dp-glass-folder-fan.js"></script>
<dp-glass-folder-fan heading="采风相册" tone="sand"
  items='[{"title":"沙丘傍晚","meta":"RAW · 24 MB","art":"dunes"}]'></dp-glass-folder-fan>
```

- `tone`：sand / sage / night。`action`：open（默认，加号转成叉）/ lock / none。`label="top"` 把名称放到右上。
- `items`：第 0 项在最上层。`art` 可选 dunes、salt、note、bloom、lanes、harbour、wave、cover、swatch、leaf；传 `src` + `alt` 则用自己的图。
- 事件：`dp-toggle`、`dp-select`、`dp-lock`。方法：`open()`、`close()`、`select(i)`。
- 元素顶部预留 116px 给扇形，左右会各探出约 40px，三个并排时间距留 64px 以上。

## 和原版的差距

- 原版卡面是照片，这里是手写矢量插画，质感和细节明显少一些。
- 原版称有「真实折射」；这里是背景模糊加饱和、渐变高光和描边，没有像素位移折射（需要位移可看库里的 liquid-glass，仅部分浏览器支持）。
- 文件夹外形、尺寸比例、扇形角度和缓动是按视频画面目测的，不是源码数值。
- 原版夜间文件夹里的音频卡能否播放无法从画面判断；这里的波形只是静态图案。
