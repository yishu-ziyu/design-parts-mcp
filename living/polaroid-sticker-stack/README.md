# 拍立得贴纸堆（`<dp-polaroid-sticker-stack>`）

## 来源与许可

- 交互形态参考：X 收藏演示（`https://x.com/i/status/2119767506093232191`；无公开代码与许可声明）。
- 实现说明：仅吸收「拍立得出片显影 → 裁成白边贴纸 → 收集堆自由叠放」的交互构思；组件源码、六套原创矢量插画（南岸灯塔、黑胶音轨、窗台松影、午后浓萃、晴日骑行、窗边折光）与贴纸物理手感均从零原创编写，零外部依赖。

## 机制拆解

1. **快门与闪光微反馈**：点击机身主色快门或按 `Space` 触发快门下沉（`scale(0.93)`）、顶灯 340ms 暖光闪爆与镜头光圈轻缩，同步推进底部计数显示。
2. **匀速出片与化学显影**：白边相纸从暗槽口以 `560ms cubic-bezier(0.22, 1, 0.36, 1)` 滑出，随后由暗灰模糊态（`blur(13px) saturate(0.06) brightness(0.30)`）伴随斜向柔光渐显为清晰彩色矢量画面；支持「经典白边 / 暖纸胶片 / 黑白银盐」三档相纸与快/标/慢三档显影速度。
3. **裁成白边贴纸与抛物线飞落**：显影完成后「裁成白边贴纸」按钮亮起，点击后按相纸与画板实时坐标计算抛物线轨迹（`460ms easeOutCubic`，中段抬升 `46px`），将带厚白边轮廓的贴纸送入收集堆并轻弹落定。
4. **可拖动、可微旋、可点置顶**：收集堆画板内每张贴纸均支持指针拖拽（抬升 `scale(1.06)` 并随水平速度 `±7°` 轻倾）、点击即置顶、拖拽右上角旋钮或底栏 `↺ / ↻` 按钮微旋，并支持「清空重拍」一键复位。
5. **键盘、读屏与减弱动效**：支持 `Space` 拍片、贴纸聚焦后方向键移位、`[` / `]` 旋转与 `Enter` 置顶；所有状态切换通过 `aria-live` 播报；开启 `reduced-motion` 后跳过闪光、慢显与飞落动画，直接呈现终态。

## 用法

```html
<script type="module" src="./component/dp-polaroid-sticker-stack.js"></script>
<dp-polaroid-sticker-stack film="classic" develop="normal"></dp-polaroid-sticker-stack>
```

- 属性：`film`（`classic` / `warm` / `mono`）、`develop`（`fast` / `normal` / `slow`）、`theme`（`light` / `dark`）、`reduced-motion`。
- 事件：`dp-shoot`、`dp-develop`、`dp-sticker-add`、`dp-sticker-move`、`dp-clear`。
- 方法：`shoot()`、`cutSticker()`、`clearStack()`、`replay()`。

## 和原版演示的差距

- 原版偏重移动端真实拍照与 AI 抠图贴纸收集体验；本组件将其提炼为零依赖、开箱即用的 Web Component 交互零件，内置六幅原创几何矢量场景与对应白边贴纸轮廓，同时完整接入 `--dp-*` 主题令牌、桌面双栏/移动单栏自适应与键盘无障碍操作。
