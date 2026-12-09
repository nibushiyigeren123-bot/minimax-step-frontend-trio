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
  };
})();
