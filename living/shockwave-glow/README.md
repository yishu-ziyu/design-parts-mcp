# 冲击波光环与边界折射余辉（`<dp-shockwave-glow>`）

## 来源与许可

- **机制参考**：`@Kubai087` 的 Vibe Design Tips #013（https://vibedesign.tips/013-shockwave-glow/）
- **实现说明**：参考其中的指数波前时间曲线、四环高斯色带与深浅双调色板、统一单透镜弯曲公式、1px 线框独立捕获亮缘与 60px 边界玻璃倒角折射思路。全部 WebGL2 片元着色器、双层离屏捕获、2D 回退渲染、交互画布与参数控制条均由本库原创编写，零外部依赖，随本仓库许可分发。

## 机制拆解

1. **双入口触发与顶栏隔离**：点击内容区任意处从落点释放圆形冲击波，按 `Space` 或点底部胶囊从画布底边外推出宽弧光波；顶部工具栏位于裁切区外，始终清晰不受遮挡。
2. **静止零消耗与实时双层捕获**：平时画布隐藏、无 `requestAnimationFrame` 循环；触发瞬间根据当前真实 DOM 几何位置与 `--dp-*` 主题计算色生成「内容层」与「1px 白色线框掩码层」两张纹理，换肤后折射色与实时界面完全一致。
3. **单通道 WebGL2 光学着色器**：
   - 指数扩散 `1 − 2⁻⁹ᵗ` 搭配非对称强度包络 `min(1, t / 0.03) × (1 − t^2.2)`；
   - 四条高斯色带平滑融合，浅色下混合着色、深色下按滤色（screen）增亮；
   - 统一透镜形变 `2.33 × z × exp(−z²)` 并按可调色散系数微距偏移红蓝采样，近边 56px 平滑归零保住边角笔直；
   - 在形变后的坐标采样线框掩码，让 1px 描边与分隔线随波峰亮起；
   - 在左右与底边 60px 内施加玻璃倒角内拉与 `exp(−d/7)` 边界余辉。
4. **双级降级**：不支持 WebGL2 时自动回退透明 2D 多环光晕；开启 `reduced-motion` 或系统减弱动效时关闭弯曲与色散，改为 600ms 原地半透明柔和微光淡入淡出。

## 用法

```html
<script type="module" src="component/dp-shockwave-glow.js"></script>
<dp-shockwave-glow palette="aurora" speed="1" width="110" dispersion="45"></dp-shockwave-glow>
```

属性：`palette`（`aurora` | `halo` | `frost` | `spark`）、`speed`（`0.5`–`2.0`）、`width`（`60`–`180`）、`dispersion`（`0`–`100`）、`theme="dark"`、`reduced-motion`。

方法：`trigger(xRatio, yRatio, mode)`、`replay()`。事件：`dp-shockwave-trigger`。

## 和原版的差距

- 原版演示包含可弹簧展开为多行工具栏的 AI 输入药丸；本零件聚焦「点击落点 / 空格弧波 + 可调波速/波宽/色散/配色」的通用冲击波组件，保留底部轻按压胶囊作为弧波入口。
- 原版通过页面整页截图或实验性 HTML-in-Canvas 获取底层图像；本零件通过实时读取自身 Shadow DOM 几何与计算样式在零外部库前提下合成双层纹理，在所有现代浏览器里都能开箱即用且完美响应 `--dp-*` 换肤。
