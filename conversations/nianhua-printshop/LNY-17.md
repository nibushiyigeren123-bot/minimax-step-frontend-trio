# LNY-17 · MiniMax M4

有公开产出。确认使用 **0.52** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
MiniMax M4，这里是你的页面处理精确对版的最后几个小替换，不涉及画面风格。用 deliver_fragment 交一个 JSON 对象，值均为 JS 片段字符串：
- "dragStart"：替换 pointerdown 中 drag = { mode:'move',last:p } 这一条赋值，记录 pointerdown 的 SVG 点和当时 drafts[plate] 的位移。后续单次小移动不应每帧累计取整。
- "dragMove"：替换 pointermove 里 if (drag.mode === 'move') nudge(dx,dy) 这一段。nudge 是增量函数且会取整；请用当前 p 相对起点的总位移加最初版位，减当前 drafts[plate].dx/dy，把差送给 nudge。后面已有 else 擦印分支，因此返回完整 if 语句，不带 else。快拖慢拖同一个起止点都应得到一样的偏移。
- "onOpenFailure"：用于初始化按 URL 按号取回时 catch(e) 内，仅用 say 展示真实错误、建议检查号码或点「新印」，不自动新建另一作品/改地址。该 catch 之后已有 busy=false;sync()，新印与取回按钮可用。
- "rubIncrement"：替换 passes++，封顶 20（服务允许的擦印次数）。
别发整份源码，不需要附件。请保持上述键名。
```

## 模型公开回件

```text
{"dragStart":"drag = { mode:'move', last:p, x0:p.x, y0:p.y, dx0:(drafts[plate] && drafts[plate].dx) || 0, dy0:(drafts[plate] && drafts[plate].dy) || 0 };","dragMove":"if (drag.mode === 'move') nudge(drag.dx0 + (p.x - drag.x0) - drafts[plate].dx, drag.dy0 + (p.y - drag.y0) - drafts[plate].dy);","onOpenFailure":"say('取回失败：' + (e && e.message ? e.message : String(e)) + '。请检查号码，或点「新印」新建作品。');","rubIncrement":"passes = Math.min(20, passes + 1);"}
```
