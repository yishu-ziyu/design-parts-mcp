/**
 * <dp-stream-text-styles> · AI 流式文字的五种出现方式（柔边 / 解码 / 像素拖尾 / 模糊入场 / 上浮）
 * 交互思路参考 https://x.com/Kubai087/status/2132276886772269225 的演示视频；
 * 代码、示例文案、图标与背景渐变均为本库自写，未取用原作任何代码或素材。零依赖。
 *
 * 属性：effect(soft|decode|pixel|blur|rise) theme(dark) locale(zh|en) layout(compare)
 *       controls(none) speed unit(letter|word|phrase) text prompt reduced-motion
 * 事件：dp-stream-done、dp-effect-change  方法：replay() finish()
 */

// 每行参数：[键, 名称zh, 名称en, 最小, 最大, 步长, 默认, 单位zh, 单位en]
const EFFECTS = {
  soft: { zh: "柔边", en: "Soft edge", unit: "letter",
    dzh: "一段彩色渐变走在文字前面，让正在长出来的那一端是软的。", den: "A band of colour leads the text, so the growing end never looks cut.",
    params: [["edge", "边宽", "Edge", 2, 40, 1, 18, " 字", " chars"], ["tint", "着色", "Tint", 0, 100, 1, 85, "%", "%"], ["hues", "色跨", "Colours", 0, 240, 5, 140, "°", "°"]] },
  decode: { zh: "解码", en: "Decode", unit: "letter",
    dzh: "末尾几个字先用浅色替身快速跳动，再落定成正文。适合代理与代码场景。", den: "The last few characters flicker as faint stand-ins before settling. Good for agents and code.",
    params: [["tail", "尾长", "Tail", 1, 40, 1, 7, " 字", " chars"], ["flicker", "跳动", "Flicker", 20, 220, 5, 55, " ms", " ms"], ["strength", "浓度", "Strength", 10, 100, 1, 55, "%", "%"]] },
  pixel: { zh: "像素拖尾", en: "Pixel trail", unit: "letter",
    dzh: "新字先是浅色像素块，抖落几粒碎屑，然后变清晰。", den: "New characters land as pale pixels, shed a few specks, then sharpen.",
    params: [["width", "宽度", "Width", 1, 12, 1, 8, " 字", " chars"], ["pixel", "像素", "Pixel", 1, 5, 1, 3, " px", " px"], ["tone", "淡度", "Tone", 0, 100, 1, 45, "%", "%"], ["particles", "碎屑", "Particles", 0, 8, 1, 2, " 粒", " each"]] },
  blur: { zh: "模糊入场", en: "Blur in", unit: "letter",
    dzh: "每个字在落点上由虚到实。安静，适合当默认。", den: "Each character comes into focus where it lands. A quiet default.",
    params: [["duration", "时长", "Duration", 100, 1200, 20, 400, " ms", " ms"], ["blur", "模糊", "Blur", 0, 8, 0.5, 1.5, " px", " px"]] },
  rise: { zh: "上浮", en: "Rise", unit: "phrase",
    dzh: "整句带一点虚焦浮到位置上。适合简短回复。", den: "Each phrase rises into place with a light blur. Best for short replies.",
    params: [["duration", "时长", "Duration", 100, 1200, 20, 500, " ms", " ms"], ["distance", "距离", "Distance", 0, 10, 1, 2, " px", " px"]] },
};
const ORDER = Object.keys(EFFECTS);
const SPEED = ["speed", "速度", "Speed", 10, 320, 5, 110, " 字/秒", " ch/s"];

const COPY = {
  zh: { prompt: "帮我写一段雨夜书店的开头。",
    answer: "雨下到第三天，书店的灯还亮着。老周把湿透的门垫翻了个面，又把窗台上的薄荷往里挪了挪。快打烊时门铃响了，一个浑身是水的女孩站在门口，问这里有没有一本二十年前的潮汐表。他想了想，说有，在最里面那一排。",
    think: "思考中", follow: "继续追问", replay: "重播", reset: "恢复默认参数", compare: "五种并排", single: "单看一种", unit: "单位", letter: "逐字", word: "逐词", phrase: "逐句", stop: "停止生成", tabs: "出现方式" },
  en: { prompt: "Write the opening of a story about a late-night bookshop.",
    answer: "It had rained for three days, and the bookshop lamp was still on. Mr. Zhou flipped the soaked doormat and nudged the mint further along the sill. Near closing time the bell rang: a girl, dripping wet, asked whether he still had a tide table from twenty years ago. He thought for a moment, then pointed to the last shelf.",
    think: "Thinking", follow: "Ask a follow-up", replay: "Replay", reset: "Reset parameters", compare: "Compare all", single: "Single view", unit: "Unit", letter: "Letter", word: "Word", phrase: "Phrase", stop: "Stop", tabs: "Reveal style" },
};

const CJK = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}，。、；：！？（）「」『』《》…]/u;
const PUNCT = /^[\s,.;:!?，。、；：！？…」』）)'"”’]+$/;
const LATIN_STAND = "abcdefghiklnoprstvxz0123456789+=*:;!|<>/";
const CJK_STAND = "一二十丁七八九人入力刀又三于土士工才寸大万口山川己已巳干千亏";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const weigh = (c) => (CJK.test(c) ? 2 : 1); // 一个汉字按两个西文字符计时，中英读起来节奏接近

function segment(text, granularity) {
  if (globalThis.Intl && Intl.Segmenter) return [...new Intl.Segmenter("zh", { granularity }).segment(text)].map((s) => s.segment);
  return granularity === "word" ? text.match(/\p{sc=Han}|\s+|[^\s\p{sc=Han}]+/gu) || [] : [...text];
}
const TITLE = /(?:^|[^\p{L}])(?:Mrs?|Ms|Dr|Prof|St)\.\s*$/u;
// 按句读切开；称谓缩写（Mr.）和数字、网址里的点（3.5）不算断句
function phrases(text, marks) {
  const out = [];
  for (const p of text.match(new RegExp("[^" + marks + "]*[" + marks + "]+\\s*|[^" + marks + "]+", "g")) || [text]) {
    const last = out.at(-1);
    if (last && (TITLE.test(last) || (/[.,:]$/.test(last) && /^[a-z0-9]/i.test(p)))) out[out.length - 1] += p;
    else out.push(p);
  }
  return out;
}
// 标点和空格并到前一块，避免行首出现标点
function glue(parts) {
  const out = [];
  for (const p of parts) {
    if (out.length && PUNCT.test(p)) out[out.length - 1] += p;
    else out.push(p);
  }
  return out;
}

class Stream {
  constructor(box, text, effect, unit) {
    this.effect = effect;
    this.box = box;
    box.textContent = "";
    const flow = document.createElement("div");
    flow.className = "flow";
    flow.setAttribute("aria-hidden", "true");
    const sr = document.createElement("span");
    sr.className = "sr";
    sr.textContent = text;
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("aria-hidden", "true");
    box.append(sr, flow, this.canvas);
    this.flow = flow;
    this.chars = [];
    let cost = 0;
    // 换行单元：西文按词，中文按词组，标点跟着前一个
    for (const w of glue(segment(text, "word"))) {
      const word = document.createElement("span");
      word.className = "w";
      flow.append(word);
      for (const c of segment(w, "grapheme")) {
        if (/^\s+$/.test(c)) {
          flow.append(document.createTextNode(c));
        } else {
          const el = document.createElement("span");
          el.className = "c";
          el.textContent = c;
          word.append(el);
          this.chars.push({ el, c, start: cost, due: cost, born: 0, state: 0 });
        }
        cost += weigh(c);
      }
    }
    this.group(text, unit);
  }

  group(text, unit) {
    if (unit === "letter") return;
    const parts = unit === "word" ? glue(segment(text, "word")) : phrases(text, ",.;:!?，。；：！？");
    let at = 0, i = 0;
    for (const p of parts) {
      let end = at;
      for (const c of segment(p, "grapheme")) end += weigh(c);
      // 整块到齐才出现
      while (i < this.chars.length && this.chars[i].start < end) this.chars[i++].due = end;
      at = end;
    }
  }

  fit() {
    const dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    this.w = this.box.offsetWidth;
    this.h = this.flow.offsetHeight + 24;
    this.canvas.width = Math.ceil(this.w * dpr);
    this.canvas.height = Math.ceil(this.h * dpr);
    this.canvas.style.width = this.w + "px";
    this.canvas.style.height = this.h + "px";
    this.ctx = this.canvas.getContext("2d");
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  settle(ch) {
    ch.state = 2;
    ch.el.className = "c on";
    ch.el.removeAttribute("style");
    delete ch.el.dataset.s;
  }

  // 返回 true 表示整段已经落定
  frame(head, now, p) {
    const e = this.effect;
    if (e === "pixel" && this.ctx) this.ctx.clearRect(0, 0, this.w, this.h);
    let done = true;
    for (let i = 0; i < this.chars.length; i++) {
      const ch = this.chars[i];
      if (ch.state === 2) continue;
      const over = head - ch.due;
      if (over <= 0) { done = false; continue; }
      if (!ch.born) ch.born = now;
      const s = ch.el.style;
      if (e === "blur" || e === "rise") {
        const t = clamp((now - ch.born) / p.duration);
        const k = 1 - Math.pow(1 - t, 3);
        ch.el.className = "c on";
        s.opacity = k.toFixed(3);
        s.filter = "blur(" + ((1 - k) * (e === "blur" ? p.blur : 2.5)).toFixed(2) + "px)";
        if (e === "rise") s.transform = "translateY(" + ((1 - k) * p.distance).toFixed(2) + "px)";
        if (t >= 1) this.settle(ch); else done = false;
        continue;
      }
      const a = over / (e === "soft" ? p.edge : e === "decode" ? p.tail : p.width);
      if (a >= 1) { this.settle(ch); continue; }
      done = false;
      if (e === "soft") {
        const hue = (330 - p.hues * a + 360) % 360;
        const mix = (p.tint * (1 - Math.pow(a, 2.2))).toFixed(1);
        ch.el.className = "c on";
        s.color = "color-mix(in srgb, hsl(" + hue.toFixed(0) + " 48% 50%) " + mix + "%, var(--_ink))";
        s.opacity = clamp(0.06 + a * 1.35).toFixed(3);
      } else if (e === "decode") {
        const tick = Math.floor(now / p.flicker);
        const set = CJK.test(ch.c) ? CJK_STAND : LATIN_STAND;
        ch.el.className = "c scr";
        ch.el.dataset.s = set[Math.abs(tick * 31 + i * 17 + ((tick * i) % 13)) % set.length];
        s.setProperty("--_h", (325 - 115 * a).toFixed(0));
        s.setProperty("--_o", clamp((p.strength / 100) * (0.55 + 0.6 * a)).toFixed(3));
      } else {
        this.drawPixel(ch, i, a, p);
      }
    }
    return done;
  }

  drawPixel(ch, i, a, p) {
    const el = ch.el, ctx = this.ctx;
    if (!ctx) return;
    const x = el.offsetLeft, y = el.offsetTop, w = el.offsetWidth, h = el.offsetHeight;
    const block = a < 0.45 ? p.pixel : a < 0.75 ? Math.max(1, p.pixel - 1) : 1;
    const alpha = clamp(1 - (p.tone / 100) * (1.15 - a * 0.5), 0.1, 1);
    ctx.fillStyle = this.ink;
    ctx.globalAlpha = alpha;
    if (block > 1) {
      // 低分辨率重画字形，再按整块放大
      const off = this.off || (this.off = document.createElement("canvas"));
      const ow = (off.width = Math.max(1, Math.ceil(w / block)));
      const oh = (off.height = Math.max(1, Math.ceil(h / block)));
      const o = off.getContext("2d", { willReadFrequently: true });
      o.scale(1 / block, 1 / block);
      o.font = this.font;
      o.textBaseline = "middle";
      o.fillText(ch.c, 0, h / 2);
      const d = o.getImageData(0, 0, ow, oh).data;
      for (let py = 0; py < oh; py++)
        for (let px = 0; px < ow; px++)
          if (d[(py * ow + px) * 4 + 3] > 64) ctx.fillRect(x + px * block, y + py * block, block, block);
    } else {
      ctx.font = this.font;
      ctx.textBaseline = "middle";
      ctx.fillText(ch.c, x, y + h / 2);
    }
    for (let n = 0; n < p.particles; n++) {
      const seed = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453;
      const r = seed - Math.floor(seed), r2 = (r * 97) % 1;
      ctx.globalAlpha = clamp((1 - a) * 0.9) * (1 - p.tone / 200);
      const size = Math.max(1, p.pixel * 0.5);
      ctx.fillRect(x + r * w + (r2 - 0.5) * 6 * a, y + 4 - a * (5 + r2 * 9), size, size);
    }
    ctx.globalAlpha = 1;
  }

  all() {
    this.chars.forEach((c) => this.settle(c));
    this.ctx?.clearRect(0, 0, this.w, this.h);
  }
}

const ICON = {
  plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>',
  up: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3.5M4 7l4-4 4 4"/></svg>',
  stop: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="4" width="8" height="8" rx="2" class="solid"/></svg>',
  play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z"/></svg>',
  undo: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 5.5A4.6 4.6 0 1 1 3.4 8M3.5 3v3h3"/></svg>',
};

const CSS = `
:host{display:block;container-type:inline-size;width:100%;max-width:748px;margin:0 auto;
  --_surface:var(--dp-surface,#fff);--_subtle:var(--dp-surface-subtle,#f6f6f8);--_ink:var(--dp-ink,#141416);
  --_muted:var(--dp-muted,#8b8b93);--_line:var(--dp-line,rgba(20,20,30,.07));--_accent:var(--dp-accent,#4a9df5);
  font-family:var(--dp-font,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Noto Sans SC",sans-serif);
  -webkit-font-smoothing:antialiased;text-align:left}
:host([theme="dark"]){--_surface:var(--dp-surface,#1b1b1f);--_subtle:var(--dp-surface-subtle,#26262b);--_ink:var(--dp-ink,#ececf0);
  --_muted:var(--dp-muted,#8a8a93);--_line:var(--dp-line,rgba(255,255,255,.08))}
*{box-sizing:border-box;margin:0;padding:0}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
button:focus-visible,input:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
svg .solid{fill:currentColor;stroke:none}
.root{background:#0e0e10;border-radius:var(--dp-radius,20px);overflow:hidden}
.hero{padding:55px 56px 68px;background-color:#0e0e10;background-repeat:no-repeat;background-image:
  linear-gradient(180deg,transparent 56%,rgba(14,14,16,.38) 71%,rgba(14,14,16,.82) 83%,#0e0e10 93%),
  radial-gradient(56% 36% at 50% -2%,#47100a 0%,#7c2a14 46%,transparent 100%),
  radial-gradient(34% 30% at 80% 0%,#8a78b8 0%,transparent 100%),
  radial-gradient(52% 70% at 0% 24%,#6fb0ea 0%,transparent 100%),
  radial-gradient(52% 70% at 100% 24%,#88c2ee 0%,transparent 100%),
  linear-gradient(180deg,#96705f 0%,#c3d8e8 40%,#3a536b 76%,#0e0e10 92%);
  box-shadow:inset 0 -2px 0 #0e0e10}
.card{position:relative;display:flex;flex-direction:column;height:527px;border-radius:22px;padding:84px 22px 22px;color:var(--_ink);
  background:radial-gradient(70% 45% at 100% 0%,color-mix(in srgb,#8f9cff 12%,transparent),transparent),var(--_surface);
  box-shadow:0 24px 60px -24px rgba(0,0,0,.45)}
.top{position:absolute;top:28px;left:22px;right:26px;display:flex;justify-content:space-between;align-items:center;gap:8px}
.pill,.seg-lang{background:var(--_subtle);border-radius:99px;font-size:12px;font-weight:600;color:var(--_muted)}
.pill{padding:7px 12px}
.seg-lang{display:flex;padding:3px}
.seg-lang button{padding:4px 9px;border-radius:99px}
.seg-lang button[aria-pressed="true"]{background:var(--_surface);color:var(--_ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.scroll{flex:1;min-height:0;overflow:auto;scrollbar-width:none;display:flex;flex-direction:column}
.prompt{align-self:flex-end;flex:none;max-width:88%;margin-right:17px;padding:12px 18px;font-size:17px;line-height:23px;border-radius:21px 21px 5px 21px;
  background:color-mix(in srgb,var(--_ink) 7%,var(--_surface))}
.reply{padding:28px 30px 0 17px;font-size:16.5px;line-height:26px}
.think{display:flex;align-items:center;gap:10px;color:var(--_muted);font-size:15px}
.think i{width:14px;height:14px;border-radius:50%;border:1.8px solid transparent;border-top-color:var(--_ink);border-right-color:var(--_ink);animation:spin .8s linear infinite}
.think b{font-weight:500;background:linear-gradient(90deg,var(--_muted) 35%,var(--_ink) 50%,var(--_muted) 65%) 0 0/250% 100%;
  -webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 1.6s linear infinite}
@keyframes spin{to{transform:rotate(1turn)}}
@keyframes shine{from{background-position:100% 0}to{background-position:-50% 0}}
.box{position:relative;max-width:548px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.flow{white-space:pre-wrap}
.w{display:inline-block;white-space:pre}
.c{display:inline-block;opacity:0}
.c.on{opacity:1}
.c.scr{opacity:1;position:relative;color:transparent}
.c.scr::after{content:attr(data-s);position:absolute;left:50%;top:1px;transform:translateX(-50%);color:hsl(var(--_h) 85% 58%);opacity:var(--_o)}
canvas{position:absolute;left:0;top:0;pointer-events:none}
.composer{flex:none;display:flex;align-items:center;gap:14px;height:50px;margin-top:10px;padding:0 6px 0 17px;border-radius:99px;
  background:var(--_subtle);border:1px solid var(--_line);color:var(--_muted);font-size:14.5px}
.composer span{flex:1;overflow:hidden;white-space:nowrap}
.send{flex:none;width:37px;height:37px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--_ink) 16%,var(--_surface));color:var(--_surface)}
.send.busy{background:var(--_ink)}
.rows{display:flex;flex-direction:column}
.row{display:grid;grid-template-columns:76px minmax(0,1fr);gap:10px;padding:10px 4px;border-top:1px solid var(--_line);font-size:13.5px;line-height:21px}
.row>button{align-self:start;text-align:left;font-size:12px;line-height:21px;font-weight:600;color:var(--_muted)}
.row>button[aria-pressed="true"]{color:var(--_ink)}
:host([layout="compare"]) .card{height:auto;min-height:527px;padding-top:70px}
:host([layout="compare"]) .reply{padding:0}
:host([layout="compare"]) .prompt,:host([layout="compare"]) .composer{display:none}

.panel{padding:2px 28px 30px;color:#f3f3f5}
.tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));padding:2px;border-radius:10px;background:#1f1f22;border:1px solid #2c2c31}
.tabs button,.units button{height:34px;border-radius:8px;font-size:13px;font-weight:600;color:#98989f;white-space:nowrap}
.tabs button[aria-selected="true"],.units button[aria-pressed="true"]{background:#46464b;color:#fff}
.body{display:grid;grid-template-columns:minmax(0,272fr) minmax(0,382fr);gap:38px;margin-top:20px;min-height:208px}
h3{font-size:28px;line-height:34px;letter-spacing:-.02em;font-weight:700}
.desc{margin-top:8px;font-size:14px;line-height:20px;color:#b4b4bb}
.actions{display:flex;gap:8px;margin-top:22px}
.actions button{height:31px;min-width:31px;border-radius:8px;border:1px solid #2e2e33;background:#1d1d20;display:flex;align-items:center;justify-content:center;gap:7px;font-size:13px;font-weight:600;padding:0 9px;transition:transform .14s ease-out,background-color .14s ease-out}
.actions button:active{transform:scale(.96)}
.actions svg{width:13px;height:13px}
.sliders{display:flex;flex-direction:column;gap:12px}
.line{display:grid;grid-template-columns:62px minmax(0,1fr) 62px;gap:12px;align-items:center;height:24px;font-size:12px;font-weight:600;color:#9d9da4}
.line output{text-align:right;color:#f3f3f5;font-variant-numeric:tabular-nums;white-space:nowrap}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:28px;background:transparent;cursor:pointer}
input[type=range]::-webkit-slider-runnable-track{height:21px;border-radius:6px;border:1px solid #2c2c31;background:linear-gradient(90deg,#55555a var(--_p),#1f1f22 var(--_p))}
input[type=range]::-moz-range-track{height:21px;border-radius:6px;border:1px solid #2c2c31;background:linear-gradient(90deg,#55555a var(--_p),#1f1f22 var(--_p))}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:8px;height:28px;margin-top:-4.5px;border-radius:3px;border:0;background:#f4f4f6;box-shadow:0 1px 4px rgba(0,0,0,.5)}
input[type=range]::-moz-range-thumb{width:8px;height:28px;border-radius:3px;border:0;background:#f4f4f6}
.units{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-column:2/4;background:#1f1f22;border:1px solid #2c2c31;border-radius:8px;padding:1px}
.units button{height:24px;font-size:12px;border-radius:6px}
@media (hover:hover) and (pointer:fine){
  .tabs button:hover,.units button:hover,.row>button:hover{color:var(--_accent)}
  .actions button:hover{background:#29292d}
}
@container (max-width:620px){
  .hero{padding:18px 12px 34px}
  .card{height:500px;padding:70px 14px 14px}
  .top{top:18px;left:14px;right:16px}
  .prompt{margin-right:4px;font-size:15px}
  .reply{padding:22px 6px 0;font-size:15px;line-height:24px}
  .panel{padding:2px 14px 22px}
  .tabs button{font-size:11.5px}
  .body{grid-template-columns:minmax(0,1fr);gap:22px}
}
@media (prefers-reduced-motion:reduce){.think i,.think b{animation:none}.actions button{transition:none}}
:host([reduced-motion]) .think i,:host([reduced-motion]) .think b{animation:none}
:host([reduced-motion]) .actions button{transition:none}
`;

class DpStreamTextStyles extends HTMLElement {
  static get observedAttributes() { return ["effect", "locale", "layout", "controls", "speed", "unit", "text", "prompt", "reduced-motion"]; }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.effect = "soft";
    this.speed = SPEED[6];
    this.values = {};
    this.units = {};
    ORDER.forEach((k) => this.resetValues(k));
    this.streams = [];
    this.raf = 0;
    this.timer = 0;
    this.media = matchMedia("(prefers-reduced-motion: reduce)");
    this.shadowRoot.addEventListener("click", (ev) => this.onClick(ev));
    this.shadowRoot.addEventListener("input", (ev) => this.onInput(ev));
    this.shadowRoot.addEventListener("change", (ev) => ev.target.dataset.p && this.replay(true));
    this.shadowRoot.addEventListener("keydown", (ev) => this.onKey(ev));
    this.onMedia = () => this.replay();
  }

  resetValues(k) {
    this.values[k] = Object.fromEntries(EFFECTS[k].params.map((r) => [r[0], r[6]]));
    this.units[k] = EFFECTS[k].unit;
  }

  get reduced() { return this.hasAttribute("reduced-motion") || this.media.matches; }
  get locale() { return this.getAttribute("locale") === "en" ? "en" : "zh"; }
  get compare() { return this.getAttribute("layout") === "compare"; }
  get text() { return this.getAttribute("text") || COPY[this.locale].answer; }
  set text(v) { this.setAttribute("text", v); }

  connectedCallback() {
    this.readAttrs();
    this.render();
    this.media.addEventListener("change", this.onMedia);
    let width = 0;
    this.ro = new ResizeObserver(() => {
      if (this.offsetWidth === width) return;
      width = this.offsetWidth;
      this.streams.forEach((s) => s.fit());
    });
    this.ro.observe(this);
    this.replay();
  }

  disconnectedCallback() {
    this.halt();
    this.ro?.disconnect();
    this.media.removeEventListener("change", this.onMedia);
  }

  attributeChangedCallback(name, old, val) {
    if (old === val || !this.shadowRoot.firstChild) return;
    this.readAttrs(name);
    this.render();
    this.replay();
  }

  // 只应用这次改动的属性，避免切语言时把用户刚选的效果和速度盖回去
  readAttrs(changed) {
    const read = (n) => (!changed || changed === n ? this.getAttribute(n) : null);
    const e = read("effect");
    if (Object.hasOwn(EFFECTS, e)) this.effect = e;
    const s = parseFloat(read("speed"));
    if (s > 0) this.speed = clamp(s, SPEED[3], SPEED[4]);
    const u = read("unit");
    if (["letter", "word", "phrase"].includes(u)) this.units[this.effect] = u;
  }

  render() {
    const lang = this.locale, t = COPY[lang], zh = lang === "zh";
    const root = this.shadowRoot;
    const focused = root.activeElement?.dataset?.key;
    const e = this.effect, def = EFFECTS[e];
    const slider = (r, v) => {
      const unit = zh ? r[7] : r[8];
      return '<label class="line"><span>' + (zh ? r[1] : r[2]) + '</span><input type="range" data-key="p-' + r[0] + '" data-p="' + r[0] + '" data-unit="' + unit + '" min="' + r[3] + '" max="' + r[4] + '" step="' + r[5] + '" value="' + v + '" style="--_p:' + ((v - r[3]) / (r[4] - r[3])) * 100 + '%"><output>' + v + unit + "</output></label>";
    };
    const panel = '<div class="panel"><div class="tabs" role="tablist" aria-label="' + t.tabs + '">' +
      ORDER.map((k) => '<button role="tab" data-key="t-' + k + '" data-tab="' + k + '" aria-selected="' + (k === e) + '" tabindex="' + (k === e ? 0 : -1) + '">' + EFFECTS[k][lang] + "</button>").join("") +
      '</div><div class="body" role="tabpanel"><div><h3>' + def[lang] + '</h3><p class="desc">' + (zh ? def.dzh : def.den) + "</p>" +
      '<div class="actions"><button data-key="replay" data-act="replay">' + ICON.play + t.replay + '</button><button data-key="reset" data-act="reset" aria-label="' + t.reset + '" title="' + t.reset + '">' + ICON.undo + "</button></div></div>" +
      '<div class="sliders">' + def.params.map((r) => slider(r, this.values[e][r[0]])).join("") +
      '<div class="line" role="group" aria-label="' + t.unit + '"><span>' + t.unit + '</span><div class="units">' +
      ["letter", "word", "phrase"].map((u) => '<button data-key="u-' + u + '" data-u="' + u + '" aria-pressed="' + (this.units[e] === u) + '">' + t[u] + "</button>").join("") +
      "</div></div>" + slider(SPEED, this.speed) + "</div></div></div>";
    root.innerHTML = "<style>" + CSS + "</style>" +
      '<div class="root"><div class="hero"><div class="card">' +
      '<div class="top"><button class="pill" data-key="cmp" data-act="compare">' + (this.compare ? t.single : t.compare) + "</button>" +
      '<div class="seg-lang"><button data-key="en" data-lang="en" aria-pressed="' + !zh + '">EN</button><button data-key="zh" data-lang="zh" aria-pressed="' + zh + '">中文</button></div></div>' +
      '<div class="scroll"><div class="prompt"></div><div class="reply"></div></div>' +
      '<div class="composer">' + ICON.plus + "<span>" + t.follow + '</span><button class="send" data-key="send" data-act="send"></button></div>' +
      "</div></div>" + (this.getAttribute("controls") === "none" ? "" : panel) + "</div>";
    root.querySelector(".prompt").textContent = this.getAttribute("prompt") || t.prompt;
    if (focused) root.querySelector('[data-key="' + focused + '"]')?.focus({ preventScroll: true });
    this.syncActions();
  }

  onClick(ev) {
    const b = ev.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.tab) this.select(d.tab);
    else if (d.u) { this.units[this.effect] = d.u; this.render(); this.replay(true); }
    else if (d.lang) this.setAttribute("locale", d.lang);
    else if (d.act === "compare") this.compare ? this.removeAttribute("layout") : this.setAttribute("layout", "compare");
    else if (d.act === "replay") this.replay();
    else if (d.act === "reset") { this.resetValues(this.effect); this.speed = SPEED[6]; this.render(); this.replay(); }
    else if (d.act === "send") this.busy ? this.finish() : this.replay();
  }

  select(k) {
    this.effect = k;
    this.render();
    this.replay();
    this.dispatchEvent(new CustomEvent("dp-effect-change", { bubbles: true, composed: true, detail: { effect: k } }));
  }

  onInput(ev) {
    const i = ev.target, key = i.dataset.p;
    if (!key) return;
    const v = Number(i.value);
    if (key === "speed") this.speed = v;
    else this.values[this.effect][key] = v;
    i.style.setProperty("--_p", ((v - i.min) / (i.max - i.min)) * 100 + "%");
    i.nextElementSibling.textContent = v + i.dataset.unit;
  }

  onKey(ev) {
    const tab = ev.target.dataset?.tab;
    if (!tab || ev.target.getAttribute("role") !== "tab") return;
    const i = ORDER.indexOf(tab), n = ORDER.length;
    const next = { ArrowRight: ORDER[(i + 1) % n], ArrowLeft: ORDER[(i + n - 1) % n], Home: ORDER[0], End: ORDER[n - 1] }[ev.key];
    if (!next) return;
    ev.preventDefault();
    this.select(next);
    this.shadowRoot.querySelector('[data-tab="' + next + '"]').focus();
  }

  halt() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    this.raf = this.timer = 0;
  }

  syncActions() {
    const send = this.shadowRoot.querySelector(".send");
    if (!send) return;
    const t = COPY[this.locale];
    send.classList.toggle("busy", !!this.busy);
    send.innerHTML = this.busy ? ICON.stop : ICON.up;
    send.setAttribute("aria-label", this.busy ? t.stop : t.replay);
  }

  // skipThink：调参后重播时不再演一遍"思考中"
  replay(skipThink = false) {
    const reply = this.shadowRoot.querySelector(".reply");
    if (!reply) return;
    this.halt();
    this.streams = [];
    this.busy = !this.reduced;
    this.syncActions();
    if (this.reduced || skipThink || this.compare) return this.begin(reply);
    reply.innerHTML = '<div class="think" role="status"><i></i><b></b></div>';
    reply.querySelector("b").textContent = COPY[this.locale].think;
    this.timer = setTimeout(() => this.begin(reply), 1100);
  }

  begin(reply) {
    this.timer = 0;
    reply.textContent = "";
    const addStream = (parent, text, effect) => {
      const box = document.createElement("div");
      box.className = "box";
      parent.append(box);
      this.streams.push(new Stream(box, text, effect, this.units[effect]));
    };
    if (this.compare) {
      // 并排时只放前两句，保证五段能同屏看到
      const short = phrases(this.text, ".。!！?？").slice(0, 2).join("").trim();
      for (const k of ORDER) {
        const row = document.createElement("div");
        row.className = "row";
        const name = document.createElement("button");
        name.dataset.tab = name.dataset.key = k;
        name.setAttribute("aria-pressed", String(k === this.effect));
        name.textContent = EFFECTS[k][this.locale];
        row.append(name);
        reply.append(row);
        addStream(row, short, k);
      }
    } else {
      addStream(reply, this.text, this.effect);
    }
    for (const s of this.streams) {
      const cs = getComputedStyle(s.flow);
      s.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
      s.ink = cs.color;
      s.fit();
    }
    if (this.reduced) return this.finish();
    let head = 0, last = performance.now();
    const scroller = this.shadowRoot.querySelector(".scroll");
    const tick = (now) => {
      head += clamp((now - last) / 1000, 0, 0.1) * this.speed;
      last = Math.max(last, now);
      let done = true;
      for (const s of this.streams) if (!s.frame(head, now, this.values[s.effect])) done = false;
      if (!this.compare) scroller.scrollTop = scroller.scrollHeight;
      if (done) this.finish();
      else this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  finish() {
    this.halt();
    const reply = this.shadowRoot.querySelector(".reply");
    // 还在"思考中"就按停止：直接给出整段
    if (!this.streams.length && reply) {
      this.begin(reply);
      return this.finish();
    }
    this.streams.forEach((s) => s.all());
    this.busy = false;
    this.syncActions();
    this.dispatchEvent(new CustomEvent("dp-stream-done", { bubbles: true, composed: true, detail: { effect: this.compare ? "all" : this.effect } }));
  }
}

if (!customElements.get("dp-stream-text-styles")) customElements.define("dp-stream-text-styles", DpStreamTextStyles);
