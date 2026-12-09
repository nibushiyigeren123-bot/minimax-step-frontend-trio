# LNY-19 · MiniMax M4

有公开产出。确认使用 **0.71** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
只交三个很短的片段，不重写页面。用 deliver_fragment 返回 JSON：
“defs”：SVG 的一个 clipPath，id="printcut"，里面的 path 就用现成纸边 d="M7 8 151 6 293 9 295 201 292 392 152 394 6 391 8 202Z"。主持会插到纸上已有的 defs。
“css”：给 #printed 和 #preview 应用这个边缘裁切；让 #printed > use 各层用 multiply 印墨混合，让最后的黄不再涂掉墨线；隐藏按钮里 href 以 #fallback- 开头的 use，消除板台双影；取消 peeled 状态下 #printed 的 transform；动画和成品态隐藏旧静态 .peel-flap，动画时隐藏旧 .corner-curl。只写必要 CSS。
“options”：InkStore.stamp 的 JS 参数对象表达式，记录真实的右上揭角 35 度和擦印次数 n（至多20）。键名请用普通英文双引号 "defs","css","options"。
```

## 模型公开回件

```text
{"defs":"<clipPath id=\"printcut\"><path d=\"M7 8 151 6 293 9 295 201 292 392 152 394 6 391 8 202Z\"/></clipPath>","css":"#printed,#preview{clip-path:url(#printcut)}#printed>use{mix-blend-mode:multiply}#buttons use[href^=\"#fallback-\"]{display:none}#printed.peeled{transform:none}.animating .peel-flap,.done .peel-flap,.animating .corner-curl{display:none}","options":"{\"corner\":\"top-right\",\"angle\":35,\"rubs\":Math.min(n,20)}"}
```
