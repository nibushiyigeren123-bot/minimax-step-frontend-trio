# LNY-13 · Step 5

有公开产出。确认使用 **0.15** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
请用 deliver_fragment 交一个约 9 行的 JS 对象方法 frames(print) { ... }。你上一版只遍历 print.events；这里 events 根本没有实印、只有撤销，必须把 print.versions 和 print.events 两个数组展开到同一时间线，再按 revision 升序处理。每个有 plates 数组的项是实印，用其 version 作 Map 的键存下 plates；否则是撤销，按 undo_version 从 Map 删除。先输出一个空帧，每处理一项就把 Map 当前全部数组铺平成一个新帧。不要依赖 events.length，也不要维护第二个 Set。

对照：versions=[{version:1,revision:1,plates:[{plate_id:"墨线"}]},{version:2,revision:2,plates:[{plate_id:"朱红"}]}]，events=[{revision:3,type:"undo",undo_version:2}]，应得到四帧：空→墨→墨红→墨。请交代码，不附解释。
```

## 模型公开回件

```text
frames(print) {
  const timeline = [
    ...print.versions.map(item => ({ ...item, printed: true })),
    ...print.events.map(item => ({ ...item, printed: false }))
  ].sort((a, b) => a.revision - b.revision);
  const active = new Map();
  const frames = [[]];
  for (const item of timeline) {
    if (item.printed && Array.isArray(item.plates)) {
      active.set(item.version, item.plates);
    } else {
      active.delete(item.undo_version);
    }
    frames.push([...active.values()].flat());
  }
  return frames;
}
```
