# LNY-08 · Step 5

有公开产出。确认使用 **1.23** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
你是 Step 5，M4 写整页时没能一次交稿，需要你把自己后端的接口压成一个能直接用的薄客户端。只写 public/print-store.js；不用 DOM、画图、布局或设计。交一个 javascript 代码块，接真接口，不做本地伪存档。以 window.InkStore 暴露：
create()、load(id)、stamp(print,plate_id,dx_mm,dy_mm,options={})、undo(print)，都异步返回完整 print（写后 GET）；frames(print) 同步返回从空数组开始、按 revision 将实印与撤销逐个应用后的可见色层列表数组，最后一帧就是当前成画。每个色层保留其后端 plate 字段。stamp 每次仅一块，自动算历史实印下一个 version，为没传的 force、passes、rotation_deg、texture_seed、peel 给合法默认值，可覆写。错误直接抛可读 Error。300×400 mm，一格 10 mm；HN-DEMO-01 保持只读。你已有的契约和真实演示件作为附件。给 M4 的说明最多两行。
```

## 随任务送出的附件

- [接口交接.txt](attachments/接口交接.txt)
- [公开印样.json](attachments/公开印样.json)

## 模型公开回件

````text
```javascript
(function () {
  "use strict";

  const API = "/api/prints";
  const READ_ONLY = "HN-DEMO-01";
  const DEFAULTS = {
    force: 0.8,
    passes: 1,
    rotation_deg: 0,
    texture_seed: 42,
    peel: { corner: "top_left", angle_deg: 35 }
  };

  function ensureObject(value, name) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`${name} 必须是对象`);
    }
    return value;
  }

  function ensureWritable(id) {
    if (id === READ_ONLY) throw new Error(`${READ_ONLY} 是只读演示件，不能修改`);
  }

  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(path, {
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...(options.headers || {})
        }
      });
    } catch (error) {
      throw new Error(`无法连接服务器：${error.message}`);
    }

    let data;
    try {
      data = await response.json();
    } catch (_) {
      throw new Error(`服务器返回了无法解析的响应（HTTP ${response.status}）`);
    }

    if (!response.ok || data.ok === false) {
      const detail = data && data.error;
      throw new Error(
        detail && detail.message
          ? `${detail.message}${detail.code ? `（${detail.code}）` : ""}`
          : `请求失败（HTTP ${response.status}）`
      );
    }
    return data;
  }

  async function getPrint(id) {
    if (typeof id !== "string" || !id.trim()) throw new Error("印样号不能为空");
    const data = await request(`${API}/${encodeURIComponent(id)}`);
    ensureObject(data.print, "服务器返回的 print");
    return data.print;
  }

  function normalizeOptions(options) {
    const supplied = options == null ? {} : ensureObject(options, "options");
    const merged = { ...DEFAULTS, ...supplied };
    merged.peel = {
      ...DEFAULTS.peel,
      ...(supplied.peel == null ? {} : ensureObject(supplied.peel, "peel"))
    };

    if (typeof merged.force !== "number" || !Number.isFinite(merged.force) ||
        merged.force < 0 || merged.force > 1) {
      throw new Error("force 必须是 0 到 1 之间的数字");
    }
    if (!Number.isInteger(merged.passes) || merged.passes < 1) {
      throw new Error("passes 必须是正整数");
    }
    if (typeof merged.rotation_deg !== "number" || !Number.isFinite(merged.rotation_deg)) {
      throw new Error("rotation_deg 必须是有限数字");
    }
    if (!Number.isInteger(merged.texture_seed)) {
      throw new Error("texture_seed 必须是整数");
    }
    if (!["top_left", "top_right", "bottom_left", "bottom_right"].includes(merged.peel.corner)) {
      throw new Error("peel.corner 不合法");
    }
    if (typeof merged.peel.angle_deg !== "number" || !Number.isFinite(merged.peel.angle_deg) ||
        merged.peel.angle_deg < 0 || merged.peel.angle_deg > 180) {
      throw new Error("peel.angle_deg 必须是 0 到 180 之间的数字");
    }
    return merged;
  }

  function visibleLayers(print) {
    let layers = [];
    if (!print || !Array.isArray(print.versions) || !Array.isArray(print.events)) {
      throw new Error("print 数据不完整");
    }
    const timeline = [
      ...print.versions.map(item => ({ revision: item.revision, type: "stamp", item })),
      ...print.events.map(item => ({ revision: item.revision, type: "undo", item }))
    ].sort((a, b) => a.revision - b.revision);

    for (const entry of timeline) {
      if (!entry || !Number.isFinite(entry.revision)) throw new Error("历史记录缺少合法 revision");
      if (entry.type === "stamp") {
        if (!Array.isArray(entry.item.plates)) throw new Error("实印记录缺少 plates");
        for (const plate of entry.item.plates) {
          ensureObject(plate, "色层");
          layers.push({ ...plate, peel: plate.peel ? { ...plate.peel } : plate.peel });
        }
      } else {
        const undoVersion = entry.item && (entry.item.undo_version ?? entry.item.version);
        if (undoVersion == null) throw new Error("撤销记录缺少 undo_version");
        const index = layers.findLastIndex(layer => layer.version === undoVersion);
        if (index >= 0) layers.splice(index, 1);
      }
    }
    return layers;
  }

  window.InkStore = {
    async create(options = {}) {
      const body = options == null ? {} : ensureObject(options, "options");
      const data = await request(API, {
        method: "POST",
        body: JSON.stringify(body.artwork_version == null ? {} : {
          artwork_version: body.artwork_version
        })
      });
      return getPrint(data.print.id);
    },

    load(id) {
      return getPrint(id);
    },

    async stamp(print, plate_id, dx_mm, dy_mm, options = {}) {
      ensureObject(print, "print");
      const id = print.id;
      ensureWritable(id);
      if (typeof plate_id !== "string" || !plate_id.trim()) throw new Error("plate_id 不能为空");
      for (const [value, name] of [[dx_mm, "dx_mm"], [dy_mm, "dy_mm"]]) {
        if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${name} 必须是有限数字`);
      }
      const normalized = normalizeOptions(options);
      const version = Math.max(0, ...(print.versions || []).map(item => item.version)) + 1;
      await request(`${API}/${encodeURIComponent(id)}/versions`, {
        method: "POST",
        body: JSON.stringify({
          version,
          plates: [{
            plate_id,
            dx_mm,
            dy_mm,
            force: normalized.force,
            passes: normalized.passes,
            rotation_deg: normalized.rotation_deg,
            texture_seed: normalized.texture_seed,
            peel: normalized.peel
          }]
        })
      });
      return getPrint(id);
    },

    async undo(print) {
      ensureObject(print, "print");
      ensureWritable(print.id);
      await request(`${API}/${encodeURIComponent(print.id)}/undo`, {
        method: "POST",
        body: JSON.stringify({ expected_revision: print.revision })
      });
      return getPrint(print.id);
    },

    frames(print) {
      ensureObject(print, "print");
      const revision = Number.isInteger(print.revision) ? print.revision : 0;
      const frames = [[]];
      const timeline = [
        ...(print.versions || []).map(item => ({ revision: item.revision, type: "stamp", item })),
        ...(print.events || []).map(item => ({ revision: item.revision, type: "undo", item }))
      ].sort((a, b) => a.revision - b.revision);

      let layers = [];
      for (const entry of timeline) {
        const next = visibleLayers({
          versions: entry.type === "stamp" ? [entry.item] : [],
          events: entry.type === "undo" ? [entry.item] : []
        });
        // Replay from scratch through this revision to preserve version identity.
        layers = visibleLayers({
          versions: print.versions.filter(v => v.revision <= entry.revision),
          events: print.events.filter(e => e.revision <= entry.revision)
        });
        if (!Array.isArray(next)) throw new Error("色层重放失败");
        frames[entry.revision] = layers.map(layer => ({
          ...layer,
          peel: layer.peel ? { ...layer.peel } : layer.peel
        }));
      }
      for (let i = 1; i <= revision; i++) {
        if (!frames[i]) frames[i] = frames[i - 1].map(layer => ({
          ...layer,
          peel: layer.peel ? { ...layer.peel } : layer.peel
        }));
      }
      frames.length = revision + 1;
      return frames;
    }
  };
})();
```
M4：所有写操作后自动 GET 完整 print；`frames(print)` 从空帧按 revision 重放，末帧即当前成画。调用 `await InkStore.create()/load(id)/stamp(...)/undo(print)`，错误直接抛可读 Error。
````
