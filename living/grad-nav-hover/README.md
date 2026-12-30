# 悬停加粗不撑宽的导航（`<dp-grad-nav-hover>`）

## 来源

- 做法参考：https://x.com/gabriell_lab/status/2113978631127253395 （帖内给出 `a:hover { font-variation-settings: "GRAD" 150; }`）。
- 未使用原帖的视频帧、配图、品牌名或文案。舞台上的风景是本库用 SVG 自绘，"Fieldnote" 是虚构名称。

## 许可

- 组件与舞台代码：本库自写，MIT。
- 内嵌字体：Roboto Flex，`Copyright 2017 The Roboto Flex Project Authors (https://github.com/TypeNetwork/Roboto-Flex)`，**SIL Open Font License 1.1**，全文见 `component/OFL-RobotoFlex.txt`，组件文件头也带一份。该版权行没有声明保留字体名。
- 字体取自 https://github.com/google/fonts/tree/main/ofl/robotoflex 。用 fontTools 裁剪：固定 opsz 14、wdth 100、slnt 0，wght 限 400–700，GRAD 限 0–150，只留基本拉丁字符与常用标点。字体部分继续按 OFL 分发，不可单独出售。

## 实测

裁剪后的字体中，"HomeProductsResources" 总字宽在 GRAD 0 和 150 时同为 23084 单位；字重 700 时为 24462。

## 和原版的差距

- 原版画面是油画背景与它自己的标志、导航字体；这里换成自绘风景、虚构名称和 Roboto Flex。自绘背景的笔触和层次明显比油画简单。
- 原帖没有给过渡时长，160ms 是本库定的。
- 原版没有虚线参照和挤动读数，是本库为了让差别看得见加的。
- Products / Resources 的箭头只是外观，组件不带下拉菜单。
- 内嵌字体没有中文字形。中文链接用 0.35px 描边近似加粗，观感不如真正的 GRAD 轴。
- 未在触屏真机和 Safari、Firefox 上验证。
