# 光栅卡（`<dp-lenticular-card>`）

## 来源与许可

- 观感参考：X @nono_ai_archive，https://x.com/nono_ai_archive/status/2129161358646317428（2026-12-05 发布的演示视频，2026-12-31 查看）。
- 原帖没有源码。这里的实现方式是看视频后推测的。
- 代码和四组画面都是本库自写，按仓库 LICENSE（MIT）分发；不含原作的源码、截图、插画、文案或署名。

## 用法

```html
<script type="module" src="./component/dp-lenticular-card.js"></script>
<dp-lenticular-card art="cat"></dp-lenticular-card>
<dp-lenticular-card src-a="day.jpg" src-b="night.jpg" heading="日与夜"></dp-lenticular-card>
```

属性：`art`（cat / bloom / night / aura）、`src-a`、`src-b`、`pitch`、`max-tilt`、`track="page"`、`heading`、`theme="dark"`、`reduced-motion`。
事件 `dp-change { value, art }`；方法 `replay()`。

## 和原版的差距

- 画面是自绘的扁平插画，完成度和丰富度不如原版；原版有更多张卡。
- 原版部分画面像是多帧连续动作，这里每张卡只有两幅。
- 原版倾斜幅度看起来更大、透视更强；这里默认收在 20°，可调。
- 周围小卡是静态虚化缩略图，没有原版的漂浮景深和换卡过场。
- 标题、说明文字和署名没有照搬。
