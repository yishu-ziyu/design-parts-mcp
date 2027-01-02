# AI 生图点阵等待与显影（`<dp-image-gen-loading>`）

## 来源与许可

- **机制来源**：Vibe Design Tips 第 024 期 [024 Image Loading](https://vibedesign.tips/024-image-loading/)（作者 `@Kubai087`）。
- **原创实现说明**：本零件仅吸收 024 期的交互节奏、9×9 点阵与显影算法思路及默认参数体系；组件源码、WebGL2 双通道着色器、Canvas 2D 自动回退引擎、三幅程序化 Canvas 插画（「玻璃温室」「陶土光庭」「穹顶天文台」）与示例文案均由本库完全原创自写，不依赖任何外链图片或原作源码，随本仓库许可分发。

## 机制拆解

1. **三阶段连贯状态机**
   - **构图采样中（点阵呼吸等待）**：同心圆角画框中以 20px 方阵排布点阵，支持 9 种呼吸形态（fBm 呼吸、静态颗粒、水波涟漪、双螺旋、螺旋臂、烟雾域扭、正弦等离子、斜向光带、六角雪花），边缘暗角柔和收敛。
   - **逐层去噪细化**：等待后半段点阵逐步吸收图像最粗 mipmap 层的潜色，视觉上提前过渡到成图色调。
   - **光学显影落定**：按 `cubic-bezier(0.16, 1, 0.3, 1)` 在默认 1400ms 内通过 9 种显影方式（半调生长、逆向去噪、鱼眼透镜、波纹拉开、螺旋扫入、噪点溶解、干涉波纹、自上流式、晶格绽放）入场；同步叠加 10% 微放大回落、mipmap 硬件模糊对焦、盒缘与前沿玻璃折射、仅发生在位移处的红蓝微色散，以及半调/去噪/晶格专属的四色径向冲击波。
2. **双通道低开销管线**
   - **Pass 1**：每颗点只求值一次，写入 `cols × rows` 极小离屏纹理（`uDotTex`），绝不逐像素计算噪声。
   - **Pass 2**：全分辨率合成点阵、深色模式下的 `3×3` 邻域无接缝高斯光晕与双层反向旋转边缘光，以及光学显影结果。落定且主题切换结束后自动停止 `requestAnimationFrame`，零 GPU 空转。
   - 若运行环境无 WebGL2，自动无缝降级到内置 Canvas 2D 多级金字塔渲染器。
3. **体验细节与无障碍**
   - 顶栏状态行采用 `96px` 双向位移动画高光窗（1.7s 循环），全程走 GPU `transform` 不触发文字重排重绘。
   - 等待时长 `≤ 300ms` 自动跳过点阵直接平滑淡入，防止加载态闪烁；支持模拟失败定格并一键重试。
   - 支持暂停与滑轨拖拽定格任意中间帧，随时细查每一帧的折射、色散与去噪过程。
   - 完整兼容 `theme="dark"`（480ms 平滑交叉淡变）、`--dp-*` 外部主题换肤与 `reduced-motion`（静态点阵 + 200ms 轻淡入）。

## 用法

```html
<script type="module" src="component/dp-image-gen-loading.js"></script>
<dp-image-gen-loading pattern="fbm" reveal="halftone" aspect="4:3" wait="2200"></dp-image-gen-loading>
```

### 属性与方法

- 属性：`pattern`、`reveal`、`aspect`（`4:3` / `1:1` / `3:4` / `16:9`）、`wait`（毫秒）、`reveal-duration`（毫秒）、`scene`（`0` / `1` / `2`）、`locale`（`zh` / `en`）、`theme`（`light` / `dark`）、`reduced-motion`、`controls`（`full` / `compact` / `none`）。
- 方法：`replay()`、`regenerate()`、`pause()`、`resume()`、`seek(0..1)`、`simulateError()`。
- 事件：`dp-phase-change`、`dp-complete`、`dp-config-change`。

## 和原版演示的差异

- 原版演示面向摄影成图并附带双排连线选型画廊；本零件聚焦可嵌入业务界面的单卡 Web Component，将三幅成图改为纯 Canvas 程序化自绘插画（免外链、随画幅重绘零裁切），并新增三阶段进度滑轨与暂停定格检查、画幅比例切换及失败冻结重试演示。
- 配色与字体完全消费 `--dp-*` 语义令牌，可直接随宿主产品换肤。
