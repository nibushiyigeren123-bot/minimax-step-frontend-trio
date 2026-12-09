# LNY-20 · MiniMax M4

达到长度上限，保留截断片段。确认使用 **6.36** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
只交一个短函数 function animatePeel()，用 deliver_fragment 返回 JS 函数源代码，无说明。调用时原来印好的图层在 #printed，printed.lastElementChild 是刚要揭出的新 SVG use。不要重画任何图层。
函数应立刻给这一块新 use 加 SVG clipPath（userSpaceOnUse），0%面积从右上 (300,0) 起，约700毫秒内一条对角前沿扫过整张 300×400 纸，到100%再移除 clip。用一条有明暗的窄折痕跟着前沿移动，折痕裁在 url(#printcut) 纸边内，结束移除；旧图层始终原样。尊重 reduced motion。返回 Promise 供现有流程 await。可用作用域内变量 svg、printed、defs、NS、el(tag,attrs)。折痕自己建，旧 #peel-fx 会保持隐藏。只做这一个20至40行的函数。
```

## 模型公开回件

```text
{"source": "function animatePeel() {\n  return new Promise(done => {\n    const use = printed.lastElementChild;\n    const id = `peel-${Date.now()}-${Math.random().toString(36).slice(2)}`;\n    const clip = el('clipPath', { id, clipPathUnits: 'userSpaceOnUse' });\n    const area = el('polygon');\n    const grad = el('linearGradient', { id: `${id}-g`, gradientUnits: 'userSpaceOnUse' });\n    const fold = el('g', { 'clip-path': 'url(#printcut)', 'pointer-events': 'none' });\n    const band = el('polygon', { fill: `url(#${id}-g)` });\n    const old = use.getAttribute('clip-path');\n    const pts = a => a.map(v => v.join(',')).join(' ');\n    const cleanup = () => {\n      use.removeAttribute('clip-path');\n      if (old
```
