# LNY-22 · MiniMax M4

有公开产出。确认使用 **0.61** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
用 deliver_fragment 只交 function animatePeel() 的完整 JavaScript，小而简单，不要渐变和复杂的折页几何。外层已禁止同时揭两次，可以用固定 id=liftOne。变量 svg、printed、defs、el(标签,属性) 已有；新色是 printed.lastElementChild。
用一个 clipPath 和一个三角 path 裁新色；另建一条浅棕线，clip 在 url(#printcut)。从右上角更新约 700ms：d=710*t，三角路径为 M300 0 H(300-d) L300 d Z，线为 M(300-d) 0 L300 d。开始同步画 t=0，再用 requestAnimationFrame 前进，结束删临时节点及新色的 clip-path，resolve。减少动态时直接返回已完成 Promise。不改旧层。请写十几行可运行 JS，不写设计说明。
```

## 模型公开回件

```text
function animatePeel() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  return new Promise(resolve => {
    const color = printed.lastElementChild, clip = el('clipPath', { id: 'liftOne' });
    const triangle = el('path', { d: 'M300 0 H300 L300 0 Z' });
    const line = el('path', { d: 'M300 0 L300 0', fill: 'none', stroke: '#c9a27e', 'clip-path': 'url(#printcut)' });
    clip.append(triangle); defs.append(clip); printed.append(line);
    color.setAttribute('clip-path', 'url(#liftOne)');
    const start = performance.now(), draw = t => {
      const d = 710 * t;
      triangle.setAttribute('d', `M300 0 H${300 - d} L300 ${d} Z`);
      line.setAttribute('d', `M${300 - d} 0 L300 ${d}`);
    };
    draw(0);
    const frame = now => {
      const t = Math.min((now - start) / 700, 1);
      draw(t);
      if (t < 1) return requestAnimationFrame(frame);
      clip.remove(); line.remove(); color.removeAttribute('clip-path'); resolve();
    };
    requestAnimationFrame(frame);
  });
}
```
