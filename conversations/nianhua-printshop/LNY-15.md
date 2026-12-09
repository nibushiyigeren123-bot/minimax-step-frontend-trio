# LNY-15 · MiniMax M4

达到长度上限，未返回公开内容。确认使用 **12.41** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
MiniMax M4，第一张真印样已走通：桌面印三色、手机按号逐版重放，朱红偏移正确。实际截图中，最后的槐黄把鲤鱼眼睛、鳞纹、莲叶叶脉大半遮没；木版缩略图里旧示意和真实图重影；纸外木桌也沾了偏出去的红墨。揭纸时右上、右下同时有折角，整块新色又在揭开前就显出，数据库还记成左上。请你自己修正这一批前端画面。

用 deliver_fragment 的 source 交一个 JSON 对象（不带围栏），含三段源代码字符串：
1. "render"：完整替换 app.js 从旧的 fallback 清理到 draw 函数结束的区域。外层已有 svg=#paper、printed=#printed、preview=#preview、函数 el(tag,attrs)、key(中文色名)=>ink/red/yellow、NS 常量。你要定义 draw(list,target)、rubMark(p)、setPeel(n)（外部现有调用仅是 setPeel(0) 复位）以及你的揭纸动画。draw 的可见实印 use 保留 data-plate=ink/red/yellow 和正确 mm transform、引用 #plate-ink/red/yellow；让墨线红黄透叠（例如每层 SVG use 使用 multiply，实际顺序留存），不要复印没有落的版。用纸面 path.sheet 的实际 d 对印迹、试版与折页做 clip，移除按钮里的 use[href^="#fallback-"]。揭纸选右上：既有各版留在原位不动，单独把本次新印随对角揭纸前沿从零逐渐显出，阴影/纸背随前沿走，绝不先完整显示新色再在上面盖一小块三角。
2. "peel"：完整替换 function peel()。可用旧闭包里的 btn、plate、drafts[plate].dx/dy、passes、layers、print、run(async()=>...)、setState(s)、say(text,kind)、refreshPrint()、draw(layers,printed) 和 InkStore.stamp(print,plate,dx,dy,options)。后端确认成功才结束保存；动画与实印保持一致，实际写 peel:{corner:"top_right",angle_deg:35}，passes 1–20。换版、撤销和回放仍由外部原动作负责。
3. "css"：若要关闭冲突的旧静态 .peel-flap、.corner-curl 或 peeled 状态移动整张 #printed，用少量 CSS 覆盖，不影响其他布局。目标是只有一处纸角在动，三版正套中鱼眼、红鳞、黄纹和墨线同时可辨认。

不改既有 API 或 DOM ID，不要求任何项目源码作附件。直接交这一批修订的源代码。
```

## 模型公开回件

【没有公开正文或公开工具参数。】
