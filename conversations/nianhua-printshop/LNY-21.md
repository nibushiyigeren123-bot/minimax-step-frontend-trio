# LNY-21 · MiniMax M4

有公开产出。确认使用 **0.25** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
只做绑定校正，交一个两项 JSON 给 deliver_fragment。实际 DOM 没有 #buttons 或 .animating：木版按钮是 .plate；纸状态在 #paper[data-state="peeling"] / #paper[data-state="peeled"]。Step 5 的入参真实拼写是 passes 与 peel:{corner:"top_right",angle_deg:35}。
返回 "css"：完整 CSS，#printed 和 #preview clip-path:url(#printcut)，#printed>use 用 multiply，.plate 下 href 以 #fallback- 开头的 use 隐藏；#paper[data-state="peeled"] #printed 不做 transform；#paper[data-state="peeling"] 和 [data-state="peeled"] 的 .peel-flap 及 .corner-curl 隐藏。
返回 "options"：只写 JS 对象表达式 {passes:Math.min(n,20),peel:{corner:"top_right",angle_deg:35}}。不要其他键或解释。
```

## 模型公开回件

```text
{"css":"#printed,\n#preview {\n  clip-path: url(#printcut);\n}\n\n#printed > use {\n  mix-blend-mode: multiply;\n}\n\n.plate use[href^=\"#fallback-\"] {\n  display: none;\n}\n\n#paper[data-state=\"peeled\"] #printed {\n  transform: none;\n}\n\n#paper[data-state=\"peeling\"] .peel-flap,\n#paper[data-state=\"peeled\"] .peel-flap,\n#paper[data-state=\"peeling\"] .corner-curl,\n#paper[data-state=\"peeled\"] .corner-curl {\n  display: none;\n}\n","options":"{passes:Math.min(n,20),peel:{corner:\"top_right\",angle_deg:35}}"}
```
