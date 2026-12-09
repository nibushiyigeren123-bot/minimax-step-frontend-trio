# LNY-10 · MiniMax M4

有公开产出。确认使用 **10.13** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
你是 MiniMax M4，用 deliver_fragment 的 source 提交自己设计的 public/index.html（全部 CSS 内联；本回合只做布局与样式，不写操作 JS）。作坊名《莲年有余》，一张能让人动手套印的鲤鱼莲叶木版年画。第一眼让版画而不是说明占据视线：主画是一尾回旋的弓背鲤鱼、两片莲叶，墨线朱红槐黄；让版缺口、纸角和工具在桌上各就其位。你决定整页排版、材料感和中文文案，桌面与约390px手机都能操作。不要入口封面或介绍卡片占住首屏。还没印时画面也应有看得清的待印版，而纸上没有假印迹。

为了让你下回合接上行为，提供这些明确的 DOM：纸面内联 SVG id=paper、viewBox="0 0 300 400"，带 defs id=artDefs、g id=printed、g id=preview；印面可触控拖版/擦印，纸角揭起的动效样式由你设计。色版选择用 data-plate="墨线/朱红/槐黄"，精调按钮 data-move="left/right/up/down"（每步10mm）。按钮 id=cover（覆纸）、rub（擦印）、peel（揭纸）、undo、replay、newPrint、openPrint、share；文本框 id=codeInput；状态输出 id=status、印样号 id=printId、当前偏移 id=offset。动作用简洁醒目的控件和状态反馈带路，辅助控件不要盖住画。可加少量你确实需要的元素，请在代码中保持语义清楚。

底部按顺序引用同源 print-store.js（Step 5 已写）和 app.js（下一回合你写）。不调外网字体或图片，纸面留给你同场的 plates.svg。交完整 HTML，不用解释。
```

## 模型公开回件

```text
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#3a2418">
<title>莲年有余 · 套印木版年画作坊</title>
<style>
  :root {
    --table: #3a2418;
    --table-deep: #24150e;
    --wood: #8a5a32;
    --wood-light: #b9834f;
    --wood-cut: #5d371f;
    --paper: #f3ead2;
    --paper-shade: #d9c9a5;
    --ink: #1d1a17;
    --red: #b7352a;
    --yellow: #d9a62c;
    --line: rgba(255, 238, 205, .18);
    --cream: #f6ecd4;
    --muted: #cdbb98;
    --shadow: 0 18px 45px rgba(10, 5, 2, .42);
    --radius: 14px;
    --paper-ratio: .75;
  }

  * { box-sizing: border-box; }

  html { background: var(--table-deep); }

  body {
    margin: 0;
    min-height: 100vh;
    min-height: 100dvh;
    color: var(--cream);
    font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif;
    background:
      radial-gradient(1200px 700px at 18% -10%, rgba(255, 196, 120, .13), transparent 60%),
      radial-gradient(900px 600px at 110% 100%, rgba(0, 0, 0, .35), transparent 62%),
      repeating-linear-gradient(91deg, rgba(255,255,255,.018) 0 2px, transparent 2px 23px),
      repeating-linear-gradient(2deg, rgba(0,0,0,.07) 0 1px, transparent 1px 31px),
      linear-gradient(180deg, #4a2e1d, var(--table) 42%, #2c1a11);
    overflow-x: hidden;
  }

  body::before {
    content: "";
    position: fixed;
    inset: 0;
    pointer-events: none;
    opacity: .5;
    background:
      repeating-linear-gradient(88deg, transparent 0 90px, rgba(20, 9, 4, .2) 91px 92px, transparent 93px 210px),
      repeating-linear-gradient(179deg, transparent 0 150px, rgba(255, 220, 170, .035) 151px 152px, transparent 153px 330px);
    mix-blend-mode: multiply;
  }

  button, input { font: inherit; }

  button {
    color: inherit;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  button:focus-visible,
  input:focus-visible {
    outline: 3px solid #f4d58a;
    outline-offset: 3px;
  }

  .masthead {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 1rem;
    width: min(1500px, 100%);
    margin: 0 auto;
    padding: .7rem clamp(1rem, 2.4vw, 2rem) .45rem;
  }

  .brand {
    display: flex;
    align-items: baseline;
    gap: .8rem;
    min-width: 0;
  }

  .brand h1 {
    margin: 0;
    color: #f8e9c4;
    font-size: clamp(1.55rem, 2.6vw, 2.35rem);
    font-weight: 900;
    letter-spacing: .16em;
    line-height: 1;
    text-shadow: 0 2px 0 rgba(0,0,0,.35);
    white-space: nowrap;
  }

  .brand p {
    margin: 0;
    color: var(--muted);
    font-size: .82rem;
    letter-spacing: .12em;
    white-space: nowrap;
  }

  .seal {
    display: grid;
    place-items: center;
    width: 2.2rem;
    aspect-ratio: 1;
    color: #f8e9c4;
    background: var(--red);
    border: 2px solid rgba(255,255,255,.14);
    border-radius: 5px;
    font-size: .72rem;
    font-weight: 900;
    line-height: 1.05;
    text-align: center;
    transform: rotate(-4deg);
    box-shadow: 0 3px 0 #6f1d17;
  }

  .workbench {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: minmax(320px, 1.08fr) minmax(390px, .92fr);
    gap: clamp(1rem, 2.2vw, 2.2rem);
    align-items: start;
    width: min(1500px, 100%);
    margin: 0 auto;
    padding: .35rem clamp(1rem, 2.4vw, 2rem) 2rem;
  }

  .paper-stage {
    position: relative;
    display: grid;
    place-items: start center;
    min-width: 0;
    padding: clamp(.5rem, 1.4vw, 1.25rem);
  }

  .paper-stage::before {
    content: "";
    position: absolute;
    inset: 4% 7% 1%;
    border: 1px solid rgba(255, 226, 170, .12);
    border-radius: 3px;
    background:
      linear-gradient(90deg, transparent 49.8%, rgba(255, 226, 170, .08) 50%, transparent 50.2%),
      linear-gradient(0deg, transparent 49.8%, rgba(255, 226, 170, .08) 50%, transparent 50.2%);
    transform: rotate(-1.2deg);
  }

  .paper-mat {
    position: relative;
    width: min(100%, 620px, calc((100dvh - 7.2rem) * .75));
    min-width: min(100%, 300px);
    filter: drop-shadow(0 20px 24px rgba(8, 4, 2, .46));
  }

  #paper {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }

  #paper .sheet {
    fill: var(--paper);
    stroke: rgba(96, 67, 33, .35);
    stroke-width: .7;
    transition: fill .5s ease, opacity .5s ease;
  }

  #paper .paper-grain {
    fill: url(#paperFiber);
    opacity: .5;
    pointer-events: none;
  }

  #paper .paper-light {
    fill: url(#paperLight);
    pointer-events: none;
  }

  #paper .sheet-shadow {
    fill: rgba(20, 9, 3, .34);
    transition: transform .7s cubic-bezier(.2, .8, .2, 1), opacity .7s ease;
    transform-origin: 300px 400px;
  }

  #paper .corner-curl,
  #paper .peel-flap {
    opacity: 0;
    pointer-events: none;
    transform-box: fill-box;
    transform-origin: 100% 0;
  }

  #paper .corner-curl {
    opacity: .9;
    transition: opacity .35s ease, transform .55s cubic-bezier(.2, .8, .2, 1);
  }

  #paper .peel-flap {
    transition: opacity .3s ease, transform .8s cubic-bezier(.2, .8, .2, 1);
  }

  #printed,
  #preview {
    transform-box: view-box;
    transform-origin: 150px 200px;
    transition: opacity .45s ease, transform .6s cubic-bezier(.2, .8, .2, 1);
  }

  #printed { isolation: isolate; }
  #preview { opacity: 0; pointer-events: none; }
  #preview.is-visible { opacity: .5; }

  #paper[data-state="covered"] .sheet { fill: #f6edd6; }
  #paper[data-state="covered"] .corner-curl { opacity: 0; transform: scale(.2); }

  #paper[data-state="rubbing"] .sheet {
    animation: paper-rub .28s ease-in-out infinite alternate;
  }

  #paper[data-state="peeling"] .peel-flap,
  #paper[data-state="peeled"] .peel-flap {
    opacity: 1;
    transform: translate(-4px, 5px) rotate(-3deg) scale(1);
  }

  #paper[data-state="peeling"] .corner-curl,
  #paper[data-state="peeled"] .corner-curl {
    opacity: 0;
  }

  #paper[data-state="peeling"] .sheet-shadow,
  #paper[data-state="peeled"] .sheet-shadow {
    transform: translate(-7px, 9px) rotate(-1.5deg);
    opacity: .55;
  }

  #paper[data-state="peeled"] #printed {
    transform: translate(-3px, 2px) rotate(-.5deg);
  }

  @keyframes paper-rub {
    from { transform: translate(0, 0); }
    to { transform: translate(.7px, -.5px); }
  }

  .paper-caption {
    position: absolute;
    left: 0;
    bottom: -.15rem;
    display: flex;
    align-items: center;
    gap: .5rem;
    color: rgba(246, 236, 212, .7);
    font-size: .72rem;
    letter-spacing: .12em;
    transform: rotate(-90deg) translateY(-.3rem);
    transform-origin: left bottom;
    white-space: nowrap;
  }

  .paper-caption::before {
    content: "";
    width: 2.2rem;
    height: 1px;
    background: currentColor;
  }

  .press-side {
    display: grid;
    gap: .85rem;
    min-width: 0;
    padding-top: .35rem;
  }

  .block-rack,
  .control-board,
  .archive-board {
    position: relative;
    border: 1px solid rgba(255, 226, 170, .16);
    border-radius: var(--radius);
    background:
      linear-gradient(180deg, rgba(255,255,255,.055), transparent 40%),
      repeating-linear-gradient(92deg, rgba(255,255,255,.018) 0 2px, transparent 2px 17px),
      rgba(38, 22, 14, .72);
    box-shadow: 0 10px 30px rgba(8, 4, 2, .26), inset 0 1px 0 rgba(255,255,255,.05);
  }

  .block-rack { padding: .8rem; }

  .section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: .75rem;
    margin-bottom: .65rem;
  }

  .section-head h2 {
    margin: 0;
    color: #f3dfb4;
    font-size: .95rem;
    font-weight: 800;
    letter-spacing: .18em;
  }

  .section-head p {
    margin: 0;
    color: var(--muted);
    font-size: .72rem;
    letter-spacing: .08em;
  }

  .plates {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: .65rem;
  }

  .plate {
    position: relative;
    display: grid;
    gap: .42rem;
    min-width: 0;
    padding: .42rem .42rem .5rem;
    border: 2px solid transparent;
    border-radius: 9px;
    background: rgba(0,0,0,.18);
    text-align: left;
    transition: transform .18s ease, border-color .18s ease, background .18s ease;
  }

  .plate:hover { transform: translateY(-2px); }

  .plate[aria-pressed="true"] {
    border-color: #f0cf7c;
    background: rgba(240, 207, 124, .1);
  }

  .plate svg {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 5px;
    box-shadow: 0 5px 10px rgba(0,0,0,.32), inset 0 0 0 1px rgba(255,255,255,.08);
  }

  .plate .wood {
    fill: #a66d3c;
  }

  .plate .wood-grain {
    fill: url(#blockGrain);
    opacity: .55;
  }

  .plate .cut {
    fill: none;
    stroke: rgba(52, 27, 13, .9);
    stroke-width: 3.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .plate .raised { mix-blend-mode: multiply; }

  .plate-name {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: .3rem;
    color: #f6e7c3;
    font-size: .86rem;
    font-weight: 800;
    letter-spacing: .14em;
  }

  .plate-name small {
    color: var(--muted);
    font-size: .62rem;
    font-weight: 400;
    letter-spacing: .04em;
  }

  .swatch {
    width: .78rem;
    aspect-ratio: 1;
    border-radius: 50%;
    border: 1px solid rgba(255,255,255,.35);
    box-shadow: inset 0 0 0 2px rgba(0,0,0,.12);
  }

  .swatch.ink { background: var(--ink); }
  .swatch.red { background: var(--red); }
  .swatch.yellow { background: var(--yellow); }

  .registration {
    position: absolute;
    right: .9rem;
    top: .75rem;
    width: 1.15rem;
    aspect-ratio: 1;
    border: 1px solid rgba(246, 231, 195, .5);
    border-radius: 50%;
  }

  .registration::before,
  .registration::after {
    content: "";
    position: absolute;
    background: rgba(246, 231, 195, .5);
  }

  .registration::before { left: 50%; top: -4px; bottom: -4px; width: 1px; }
  .registration::after { top: 50%; left: -4px; right: -4px; height: 1px; }

  .control-board { padding: .8rem; }

  .action-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: .55rem;
  }

  .action {
    position: relative;
    min-height: 3.35rem;
    padding: .5rem .35rem .45rem;
    border: 1px solid rgba(255, 226, 170, .25);
    border-radius: 10px;
    background:
      linear-gradient(180deg, rgba(255,255,255,.1), transparent 55%),
      #5a3520;
    color: #f8e9c4;
    font-weight: 900;
    letter-spacing: .22em;
    text-indent: .22em;
    box-shadow: 0 3px 0 #2a160d;
    transition: transform .12s ease, box-shadow .12s ease, filter .2s ease;
  }

  .action small {
    display: block;
    margin-top: .2rem;
    color: var(--muted);
    font-size: .6rem;
    font-weight: 400;
    letter-spacing: .08em;
    text-indent: .08em;
  }

  .action:hover { filter: brightness(1.12); }
  .action:active { transform: translateY(2px); box-shadow: 0 1px 0 #2a160d; }

  .action.primary {
    border-color: #e9c66f;
    background:
      linear-gradient(180deg, rgba(255,255,255,.14), transparent 55%),
      var(--red);
    box-shadow: 0 3px 0 #6f1d17;
  }

  .action.primary small { color: #f5d9c9; }

  .action:disabled {
    cursor: not-allowed;
    filter: grayscale(.7) brightness(.62);
  }

  .status-line {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: .7rem;
    align-items: center;
    margin-top: .7rem;
    padding: .55rem .65rem;
    border-left: 3px solid var(--yellow);
    border-radius: 4px 8px 8px 4px;
    background: rgba(0,0,0,.2);
  }

  #status {
    min-width: 0;
    color: #f6e7c3;
    font-size: .82rem;
    line-height: 1.45;
  }

  .readout {
    display: grid;
    justify-items: end;
    gap: .1rem;
    color: var(--muted);
    font-size: .62rem;
    letter-spacing: .08em;
    white-space: nowrap;
  }

  .readout output {
    color: #f3dfb4;
    font-size: .78rem;
    font-weight: 800;
    letter-spacing: .06em;
  }

  .fine-tune {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: .8rem;
    align-items: center;
    margin-top: .75rem;
  }

  .fine-tune h3,
  .archive-board h3 {
    margin: 0;
    color: #f3dfb4;
    font-size: .82rem;
    letter-spacing: .14em;
  }

  .fine-tune p {
    margin: .2rem 0 0;
    color: var(--muted);
    font-size: .66rem;
    line-height: 1.45;
  }

  .nudge {
    display: grid;
    grid-template-columns: repeat(3, 2.55rem);
    grid-template-rows: repeat(2, 2.3rem);
    gap: .28rem;
  }

  .nudge button,
  .tool-button {
    border: 1px solid rgba(255, 226, 170, .22);
    border-radius: 8px;
    background: rgba(255,255,255,.06);
    color: #f6e7c3;
    transition: background .15s ease, transform .12s ease;
  }

  .nudge button:hover,
  .tool-button:hover { background: rgba(255,255,255,.13); }
  .nudge button:active,
  .tool-button:active { transform: translateY(1px); }

  .nudge [data-move="up"] { grid-column: 2; grid-row: 1; }
  .nudge [data-move="left"] { grid-column: 1; grid-row: 2; }
  .nudge [data-move="down"] { grid-column: 2; grid-row: 2; }
  .nudge [data-move="right"] { grid-column: 3; grid-row: 2; }

  .nudge button::before {
    display: block;
    font-size: 1rem;
    line-height: 1;
  }

  .nudge [data-move="up"]::before { content: "↑"; }
  .nudge [data-move="right"]::before { content: "→"; }
  .nudge [data-move="down"]::before { content: "↓"; }
  .nudge [data-move="left"]::before { content: "←"; }

  .archive-board { padding: .8rem; }

  .archive-form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: .5rem;
    margin-top: .55rem;
  }

  #codeInput {
    width: 100%;
    min-width: 0;
    padding: .55rem .65rem;
    border: 1px solid rgba(255, 226, 170, .24);
    border-radius: 8px;
    background: rgba(246, 236, 212, .92);
    color: #2a1a10;
    font-family: ui-monospace, "SFMono-Regular", Consolas, monospace;
    font-size: .86rem;
    letter-spacing: .08em;
    text-transform: uppercase;
  }

  #codeInput::placeholder {
    color: #8a7351;
    text-transform: none;
  }

  .tool-row {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: .45rem;
    margin-top: .6rem;
  }

  .tool-button {
    min-height: 2.5rem;
    padding: .3rem .2rem;
    font-size: .72rem;
    letter-spacing: .08em;
  }

  #openPrint {
    min-width: 4.4rem;
    border-color: rgba(233, 198, 111, .55);
    background: rgba(233, 198, 111, .13);
    font-weight: 800;
    letter-spacing: .14em;
  }

  .tools {
    position: relative;
    min-height: 4.6rem;
    margin-top: .75rem;
    border-top: 1px dashed rgba(255, 226, 170, .18);
  }

  .baren {
    position: absolute;
    left: 1rem;
    bottom: .15rem;
    width: 3.8rem;
    aspect-ratio: 1;
    border-radius: 50%;
    background:
      radial-gradient(circle at 42% 38%, rgba(255,255,255,.18), transparent 28%),
      repeating-radial-gradient(circle, #5b3a22 0 3px, #4a2e1b 3px 7px);
    box-shadow: 0 8px 10px rgba(0,0,0,.35), inset 0 0 0 4px #2f1b10;
    transform: rotate(-8deg);
  }

  .baren::before {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    width: 1.5rem;
    height: .62rem;
    border-radius: 1rem;
    background: #c79a5f;
    box-shadow: 0 2px 0 #7a5129;
    transform: translate(-50%, -50%);
  }

  .brush {
    position: absolute;
    left: 6.3rem;
    bottom: .75rem;
    width: 6.8rem;
    height: .62rem;
    border-radius: .4rem;
    background: linear-gradient(180deg, #c99a5e, #8b5d31);
    box-shadow: 0 5px 7px rgba(0,0,0,.3);
    transform: rotate(-4deg);
  }

  .brush::before {
    content: "";
    position: absolute;
    left: -1.5rem;
    top: -.2rem;
    width: 1.7rem;
    height: 1rem;
    border-radius: .2rem .8rem .8rem .2rem;
    background: linear-gradient(90deg, #17130f, #3a2a1c);
  }

  .knife {
    position: absolute;
    right: 1.2rem;
    bottom: .7rem;
    width: 6.2rem;
    height: .5rem;
    border-radius: .3rem;
    background: linear-gradient(180deg, #b9854d, #7d4f29);
    box-shadow: 0 5px 7px rgba(0,0,0,.3);
    transform: rotate(5deg);
  }

  .knife::before {
    content: "";
    position: absolute;
    left: -2rem;
    top: -.12rem;
    width: 2.2rem;
    height: .72rem;
    background: linear-gradient(135deg, #f1ead8, #9f9a8c);
    clip-path: polygon(0 50%, 100% 0, 100% 100%);
  }

  .tool-note {
    position: absolute;
    right: 0;
    top: .45rem;
    color: rgba(205, 187, 152, .72);
    font-size: .62rem;
    letter-spacing: .1em;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  @media (max-width: 900px) {
    .workbench {
      grid-template-columns: 1fr;
      gap: .8rem;
    }

    .paper-stage { padding-inline: 0; }

    .paper-mat {
      width: min(100%, 470px, calc((100dvh - 6.2rem) * .75));
    }

    .press-side { padding-top: 0; }
  }

  @media (max-width: 520px) {
    .masthead {
      align-items: center;
      padding: .55rem .8rem .25rem;
    }

    .brand { gap: .5rem; }
    .brand h1 { font-size: 1.45rem; }
    .brand p { display: none; }
    .seal { width: 1.9rem; font-size: .62rem; }

    .workbench {
      gap: .65rem;
      padding: .2rem .7rem 1.2rem;
    }

    .paper-stage { padding: .15rem 0 .5rem; }

    .paper-mat {
      width: min(100%, 390px, calc((100dvh - 5.3rem) * .75));
      min-width: 0;
    }

    .paper-caption { display: none; }

    .block-rack,
    .control-board,
    .archive-board {
      padding: .65rem;
      border-radius: 11px;
    }

    .section-head { margin-bottom: .5rem; }
    .section-head p { display: none; }
    .plates { gap: .4rem; }
    .plate { padding: .3rem .3rem .38rem; gap: .3rem; }
    .plate-name { font-size: .74rem; letter-spacing: .08em; }
    .plate-name small { display: none; }

    .action { min-height: 3.1rem; font-size: .86rem; }
    .action small { font-size: .55rem; }

    .status-line {
      grid-template-columns: 1fr;
      gap: .3rem;
    }

    .readout {
      grid-template-columns: auto auto;
      justify-content: start;
      justify-items: start;
      gap: .2rem .7rem;
    }

    .fine-tune {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .nudge {
      grid-template-columns: repeat(3, 2.7rem);
      grid-template-rows: repeat(2, 2.45rem);
    }

    .tool-row { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .tool-button { font-size: .66rem; letter-spacing: 0; }
    .tools { min-height: 4.1rem; }
    .knife { right: .4rem; }
  }

  @media (max-width: 350px) {
    .action small { display: none; }
    .tool-row { grid-template-columns: repeat(3, 1fr); }
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .01ms !important;
    }
  }
</style>
</head>
<body>
  <header class="masthead">
    <div class="brand">
      <h1>莲年有余</h1>
      <p>木版年画套印作坊</p>
    </div>
    <div class="seal" aria-hidden="true">莲年<br>有余</div>
  </header>

  <main class="workbench">
    <section class="paper-stage" aria-label="印纸">
      <div class="paper-mat">
        <svg id="paper" viewBox="0 0 300 400" role="img" aria-labelledby="paperTitle paperDesc" data-state="blank">
          <title id="paperTitle">待印的年画纸</title>
          <desc id="paperDesc">纸上尚无印迹。覆纸、擦印后，鲤鱼与莲叶将在这里显出。</desc>
          <defs id="artDefs">
            <linearGradient id="paperLight" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#fffaf0" stop-opacity=".7"/>
              <stop offset=".55" stop-color="#fffaf0" stop-opacity="0"/>
              <stop offset="1" stop-color="#8a6a3c" stop-opacity=".16"/>
            </linearGradient>
            <pattern id="paperFiber" width="23" height="19" patternUnits="userSpaceOnUse">
              <path d="M1 4c4-2 7 2 11 0M9 14c3 2 6-1 10 1M18 2c1 2 2 3 4 4" fill="none" stroke="#a58d61" stroke-width=".35" opacity=".55"/>
              <circle cx="4" cy="12" r=".45" fill="#8d764d" opacity=".4"/>
              <circle cx="16" cy="8" r=".35" fill="#8d764d" opacity=".35"/>
            </pattern>
            <pattern id="blockGrain" width="40" height="14" patternUnits="userSpaceOnUse">
              <path d="M0 3c9-3 17 3 28 0s9-1 12-1M0 10c7 2 13-2 21 0s12 2 19-1" fill="none" stroke="#5b3419" stroke-width=".8"/>
            </pattern>
            <filter id="softPrint" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="8" result="noise"/>
              <feDisplacementMap in="SourceGraphic" in2="noise" scale=".7" xChannelSelector="R" yChannelSelector="G"/>
            </filter>

            <!-- 同场 plates.svg 的三块色版；印纸上的 printed / preview 留给 app.js 调用 -->
            <g id="plate-ink"><use href="plates.svg#ink"/></g>
            <g id="plate-red"><use href="plates.svg#red"/></g>
            <g id="plate-yellow"><use href="plates.svg#yellow"/></g>

            <!-- 待印版台上的木刻示意；plates.svg 载入后与其叠合 -->
            <g id="fallback-yellow">
              <path d="M74 258c-8-49 16-91 63-98 38-6 74 15 84 48 10 35-11 67-47 77-39 11-91-2-100-27Z"/>
              <path d="M40 111c-3-34 22-58 54-57 34 1 58 25 55 54-3 31-31 52-63 50-27-2-44-20-46-47Z"/>
              <path d="M92 203c-5-44 27-83 72-86 47-3 86 31 83 75-3 45-41 77-86 74-42-3-65-27-69-63Z" opacity=".82"/>
            </g>
            <g id="fallback-red">
              <path d="M118 178c8-27 35-43 64-34 25 8 37 34 29 58-9 27-38 42-66 33-27-8-36-32-27-57Z"/>
              <path d="M164 235c17-6 36 3 42 20-13 8-31 8-45-1-7-5-6-14 3-19Z"/>
              <path d="M58 84c13-13 34-16 51-7-5 16-20 27-37 27-12 0-20-8-14-20Z"/>
              <path d="M105 181c15-10 33-9 47 1-8 14-23 20-39 16-9-3-13-10-8-17Z"/>
            </g>
            <g id="fallback-ink" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
              <path d="M57 244c-22-31-18-77 11-103 31-28 82-29 113-2 28 24 35 65 17 97-18 31-56 46-91 38-18-4-35-14-50-30Z" stroke-width="5"/>
              <path d="M77 216c-6-34 10-66 39-80 30-14 67-6 87 19 20 26 19 60 1 85-19 26-54 36-84 24-18-7-34-23-43-48Z" stroke-width="2.2"/>
              <path d="M72 174c-19-9-31-27-33-48 18 3 34 14 43 30M184 150c18-18 42-24 63-17-9 20-27 33-49 36M196 214c23 4 41 20 48 42-22 1-42-10-54-28" stroke-width="4"/>
              <path d="M96 137c9 9 22 9 31 0M127 128c9 9 22 9 31 0M156 137c9 9 22 9 31 0M89 168c9 9 22 9 31 0M120 159c9 9 22 9 31 0M151 168c9 9 22 9 31 0M101 198c9 9 22 9 31 0M132 189c9 9 22 9 31 0M163 198c9 9 22 9 31 0" stroke-width="2"/>
              <circle cx="105" cy="190" r="5" fill="currentColor" stroke="none"/>
              <path d="M91 198c-13 5-20 15-21 28M97 203c-4 14-1 25 8 34" stroke-width="2"/>
              <path d="M40 112c-4-35 22-60 55-58 34 2 57 27 53 56-4 30-32 50-63 47-26-3-42-20-45-45Z" stroke-width="4"/>
              <path d="M93 57c-2 27-1 55 2 97M93 58c-17 14-31 31-40 50M94 60c17 13 31 29 40 47M93 82c-10 4-19 11-27 20M94 84c10 4 20 10 28 19" stroke-width="2"/>
              <path d="M72 258c-9-49 15-92 63-99 39-6 76 16 85 49 10 35-11 68-47 78-39 11-91-2-101-28Z" stroke-width="4"/>
              <path d="M151 160c1 39 0 79-3 124M151 162c-24 14-45 34-60 58M152 163c25 12 46 30 61 53M150 190c-16 5-30 14-42 27M150 192c17 4 32 13 45 26" stroke-width="2"/>
              <path d="M26 334c20-8 40-8 60 0s40 8 60 0 40-8 60 0 40 8 68-2M48 362c18-6 36-6 54 0s36 6 54 0 36-6 54 0" stroke-width="2.4"/>
            </g>
          </defs>

          <path class="sheet-shadow" d="M9 10 291 7 294 391 8 394Z"/>
          <path class="sheet" d="M7 8 151 6 293 9 295 201 292 392 152 394 6 391 8 202Z"/>
          <path class="paper-grain" d="M7 8 151 6 293 9 295 201 292 392 152 394 6 391 8 202Z"/>
          <path class="paper-light" d="M7 8 151 6 293 9 295 201 292 392 152 394 6 391 8 202Z"/>

          <!-- 尚无印迹：两个图层保持为空 -->
          <g id="printed" filter="url(#softPrint)"></g>
          <g id="preview" filter="url(#softPrint)"></g>

          <g class="corner-curl">
            <path d="M293 9 268 10c10 4 16 12 18 24 2-9 5-17 7-23Z" fill="#cdbb93"/>
            <path d="M293 9 268 10c10 4 16 12 18 24" fill="none" stroke="#8f7a55" stroke-width=".7"/>
          </g>
          <g class="peel-flap">
            <path d="M293 9 236 11c8 31 27 55 58 66 1-24 1-47-1-68Z" fill="#e4d6b4"/>
            <path d="M293 9 236 11c8 31 27 55 58 66" fill="none" stroke="#9a845c" stroke-width=".8"/>
            <path d="M244 20c10 22 26 39 47 49" fill="none" stroke="#fff8e6" stroke-width="1.2" opacity=".7"/>
          </g>
        </svg>
        <div class="paper-caption" aria-hidden="true">纸角留白 · 对版十字</div>
      </div>
    </section>

    <aside class="press-side" aria-label="套印操作台">
      <section class="block-rack" aria-labelledby="platesTitle">
        <div class="section-head">
          <h2 id="platesTitle">待印版</h2>
          <p>先墨线，后朱红、槐黄</p>
        </div>
        <span class="registration" aria-hidden="true"></span>
        <div class="plates">
          <button class="plate" type="button" data-plate="墨线" aria-pressed="true">
            <svg viewBox="0 0 300 400" aria-hidden="true">
              <rect class="wood" width="300" height="400" rx="7"/>
              <rect class="wood-grain" width="300" height="400" rx="7"/>
              <path class="cut" d="M14 14h20M14 14v20M286 14h-20M286 14v20M14 386h20M14 386v-20M286 386h-20M286 386v-20"/>
              <use class="raised" href="#fallback-ink" color="#17130f"/>
              <use class="raised" href="plates.svg#ink"/>
            </svg>
            <span class="plate-name"><span><i class="swatch ink"></i> 墨线</span><small>线版</small></span>
          </button>

          <button class="plate" type="button" data-plate="朱红" aria-pressed="false">
            <svg viewBox="0 0 300 400" aria-hidden="true">
              <rect class="wood" width="300" height="400" rx="7"/>
              <rect class="wood-grain" width="300" height="400" rx="7"/>
              <path class="cut" d="M14 14h20M14 14v20M286 14h-20M286 14v20M14 386h20M14 386v-20M286 386h-20M286 386v-20"/>
              <use class="raised" href="#fallback-red" fill="#a52e24"/>
              <use class="raised" href="plates.svg#red" fill="#a52e24"/>
            </svg>
            <span class="plate-name"><span><i class="swatch red"></i> 朱红</span><small>色版</small></span>
          </button>

          <button class="plate" type="button" data-plate="槐黄" aria-pressed="false">
            <svg viewBox="0 0 300 400" aria-hidden="true">
              <rect class="wood" width="300" height="400" rx="7"/>
              <rect class="wood-grain" width="300" height="400" rx="7"/>
              <path class="cut" d="M14 14h20M14 14v20M286 14h-20M286 14v20M14 386h20M14 386v-20M286 386h-20M286 386v-20"/>
              <use class="raised" href="#fallback-yellow" fill="#d3a02a"/>
              <use class="raised" href="plates.svg#yellow" fill="#d3a02a"/>
            </svg>
            <span class="plate-name"><span><i class="swatch yellow"></i> 槐黄</span><small>色版</small></span>
          </button>
        </div>
      </section>

      <section class="control-board" aria-labelledby="pressTitle">
        <div class="section-head">
          <h2 id="pressTitle">动手套印</h2>
          <p>每一步只管当前这一版</p>
        </div>

        <div class="action-row">
          <button class="action" id="cover" type="button">覆纸<small>纸落版上</small></button>
          <button class="action primary" id="rub" type="button">擦印<small>来回擦实</small></button>
          <button class="action" id="peel" type="button">揭纸<small>掀起纸角</small></button>
        </div>

        <div class="status-line">
          <output id="status" role="status" aria-live="polite">待覆纸 · 墨线版已就位</output>
          <div class="readout">
            <span>印样号 <output id="printId">—</output></span>
            <span>当前偏移 <output id="offset">0, 0 mm</output></span>
          </div>
        </div>

        <div class="fine-tune">
          <div>
            <h3>精调版位</h3>
            <p>每步 10 mm。墨线对准纸角十字，再叠色版。</p>
          </div>
          <div class="nudge" role="group" aria-label="版位精调，每步十毫米">
            <button type="button" data-move="up" aria-label="向上移动十毫米"></button>
            <button type="button" data-move="left" aria-label="向左移动十毫米"></button>
            <button type="button" data-move="down" aria-label="向下移动十毫米"></button>
            <button type="button" data-move="right" aria-label="向右移动十毫米"></button>
          </div>
        </div>
      </section>

      <section class="archive-board" aria-labelledby="archiveTitle">
        <div class="section-head">
          <h2 id="archiveTitle">收存印样</h2>
          <p>凭印样号可再取回</p>
        </div>
        <div class="archive-form">
          <label class="sr-only" for="codeInput">印样号</label>
          <input id="codeInput" name="code" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="输入印样号">
          <button class="tool-button" id="openPrint" type="button">取回</button>
        </div>
        <div class="tool-row">
          <button class="tool-button" id="undo" type="button">撤销</button>
          <button class="tool-button" id="replay" type="button">重放</button>
          <button class="tool-button" id="newPrint" type="button">新印</button>
          <button class="tool-button" id="share" type="button">分享</button>
          <button class="tool-button" id="openPrintAgain" type="button" aria-label="打开印样">打开</button>
        </div>
        <div class="tools" aria-hidden="true">
          <span class="baren"></span>
          <span class="brush"></span>
          <span class="knife"></span>
          <span class="tool-note">擦子 · 棕刷 · 刻刀</span>
        </div>
      </section>
    </aside>
  </main>

  <script src="print-store.js"></script>
  <script src="app.js"></script>
</body>
</html>
```
