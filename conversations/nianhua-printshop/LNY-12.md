# LNY-12 · Step 5

有公开产出。确认使用 **0.26** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
Step 5，客户端有一个会直接影响 M4 的回放问题：你把色层摊平时只留下 plate，但撤销找的是其父实印的 version，因而撤掉槐黄后仍会显示槐黄。请仅交替换 InkStore 对象中 frames(print) 方法的完整 javascript 代码块。输入 print.versions 是 {version,revision,plates:[...]}，print.events 是 {type:"undo",revision,undo_version}；正常修订号连续。用一个按实印 version 保存整组 plates 的 Map，把实印和撤销按 revision 合并顺次走一遍，输出 [空帧,...每个revision的可见层数组]，undo 要把目标 version 的所有层移掉。保留原始 plate 字段且不改输入。旧的 visibleLayers 辅助函数我们会直接移除，不需要其他接口和说明。
```

## 模型公开回件

````text
```javascript
frames(print) {
  const revisions = new Map(print.events.map(event => [event.revision, event]));
  const platesByVersion = new Map();
  const visibleByVersion = new Set();
  const frames = [[]];

  for (let revision = 1; revision <= print.events.length; revision++) {
    const event = revisions.get(revision);

    if (event.type === "undo") {
      platesByVersion.delete(event.undo_version);
      visibleByVersion.delete(event.undo_version);
    } else {
      const version = event.version;
      const plates = print.versions
        .filter(item => item.version === version)
        .flatMap(item => item.plates);

      if (!platesByVersion.has(version)) {
        platesByVersion.set(version, plates);
        visibleByVersion.add(version);
      }
    }

    const visible = [];
    for (const version of visibleByVersion) {
      for (const plate of platesByVersion.get(version)) {
        visible.push({ ...plate });
      }
    }
    frames.push(visible);
  }

  return frames;
}
```
````
