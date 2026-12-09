(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var FILM = [6, 10, 12]; // 未显影的底片

  // 冷磷光 / 琥珀磷光；lost 时地形退成冷灰，只在 T/C 上留局部暖色报警
  var PAL = {
    explore: { ph: [118, 228, 202], hot: [198, 255, 240], gain: 1.0, alarm: null },
    'return': { ph: [255, 184, 82], hot: [255, 220, 150], gain: 1.0, alarm: null },
    won: { ph: [168, 248, 224], hot: [230, 255, 247], gain: 1.2, alarm: null },
    lost: { ph: [112, 146, 142], hot: [150, 182, 176], gain: 0.6, alarm: [255, 90, 56] }
  };

  function rgba(c, a) {
    a = a < 0 ? 0 : a > 1 ? 1 : a;
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')';
  }

  // 只用于颗粒与底光的确定性微差，不生成任何地形
  function hash(row, col, salt) {
    var h = Math.imul(row | 0, 374761393) ^ Math.imul(col | 0, 668265263) ^ Math.imul(salt | 0, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function beaconTile(ctx, x, y, size, ch, vis, row, col, frame) {
    if (!ctx || !(size > 0)) return;

    var s = size;
    var cx = x + s / 2;
    var cy = y + s / 2;
    var pal = PAL[(frame && frame.phase) || 'explore'] || PAL.explore;
    var fresh = !!vis;
    var g = pal.gain;
    var keep = fresh ? 1 : 0.26; // 旧迹：保留，但显著变淡
    var mark = ch === 'T' || ch === 'C';
    var known = ch === '#' || ch === '.' || mark;
    var lw = Math.max(1, s * 0.045);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, s, s);
    ctx.clip();

    ctx.fillStyle = rgba(FILM, 1);
    ctx.fillRect(x, y, s, s);

    if (!known) {
      // 未知：乳剂未显影，只留极淡的定位点，不铺底
      ctx.fillStyle = rgba(pal.ph, fresh ? 0.22 : 0.12);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(0.6, s * 0.024), 0, TAU);
      ctx.fill();
      ctx.restore();
      return;
    }

    var a = keep * g;
    var ink = mark && pal.alarm ? pal.alarm : pal.ph;
    var hot = mark && pal.alarm ? pal.alarm : pal.hot;

    if (fresh) {
      // 扫窗内的磷光底
      var wash = ctx.createRadialGradient(cx, cy, s * 0.08, cx, cy, s * 0.78);
      wash.addColorStop(0, rgba(pal.ph, 0.11 * g));
      wash.addColorStop(1, rgba(pal.ph, 0.025 * g));
      ctx.fillStyle = wash;
      ctx.fillRect(x, y, s, s);
    }

    if (ch === '#') {
      // 墙：微抬的版基 + 受光/背光边 + 斜刻纹（跨格连续）
      ctx.fillStyle = rgba(pal.ph, (0.1 + 0.03 * hash(row, col, 1)) * a);
      ctx.fillRect(x, y, s, s);

      ctx.lineCap = 'butt';
      ctx.lineWidth = lw;
      ctx.strokeStyle = rgba(pal.hot, 0.55 * a);
      ctx.beginPath();
      ctx.moveTo(x + lw / 2, y + s);
      ctx.lineTo(x + lw / 2, y + lw / 2);
      ctx.lineTo(x + s, y + lw / 2);
      ctx.stroke();

      ctx.strokeStyle = rgba(FILM, 0.9);
      ctx.beginPath();
      ctx.moveTo(x + s - lw / 2, y);
      ctx.lineTo(x + s - lw / 2, y + s - lw / 2);
      ctx.lineTo(x, y + s - lw / 2);
      ctx.stroke();

      var step = s / 4;
      ctx.lineWidth = Math.max(1, s * 0.034);
      ctx.strokeStyle = rgba(pal.ph, 0.66 * a);
      ctx.beginPath();
      for (var i = 0; i <= 8; i++) {
        var o = i * step;
        if (o <= s) {
          ctx.moveTo(x + o, y);
          ctx.lineTo(x, y + o);
        } else {
          ctx.moveTo(x + s, y + o - s);
          ctx.lineTo(x + o - s, y + s);
        }
      }
      ctx.stroke();
    } else {
      // 通道：暗点阵（跨格对齐），带一点荧光颗粒
      var n = s >= 30 ? 4 : 3;
      var pitch = s / n;
      var rad = Math.max(0.7, s * 0.03);
      var da = (mark ? 0.26 : 0.5) * a;
      for (var j = 0; j < n; j++) {
        for (var k = 0; k < n; k++) {
          var grain = 0.75 + 0.5 * hash(row * 8 + j, col * 8 + k, 2);
          ctx.fillStyle = rgba(pal.ph, da * grain);
          ctx.beginPath();
          ctx.arc(x + (k + 0.5) * pitch, y + (j + 0.5) * pitch, rad, 0, TAU);
          ctx.fill();
        }
      }
    }

    if (mark) {
      var ga = (fresh ? 1 : 0.32) * g;
      ctx.shadowColor = rgba(hot, 0.85 * ga);
      ctx.shadowBlur = fresh ? s * 0.16 : s * 0.05;
      ctx.lineJoin = 'miter';
      ctx.lineWidth = Math.max(1.25, s * 0.06);
      ctx.strokeStyle = rgba(hot, ga);

      if (ch === 'T') {
        // 双环：中心留空，不是探员
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.3, 0, TAU);
        ctx.stroke();
        ctx.lineWidth = Math.max(1, s * 0.045);
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.15, 0, TAU);
        ctx.stroke();
      } else {
        // 方框：四边中点向内的卡扣
        var h = s * 0.26;
        var t = s * 0.07;
        ctx.strokeRect(cx - h, cy - h, h * 2, h * 2);
        ctx.lineWidth = Math.max(1, s * 0.04);
        ctx.beginPath();
        ctx.moveTo(cx, cy - h);
        ctx.lineTo(cx, cy - h + t);
        ctx.moveTo(cx, cy + h);
        ctx.lineTo(cx, cy + h - t);
        ctx.moveTo(cx - h, cy);
        ctx.lineTo(cx - h + t, cy);
        ctx.moveTo(cx + h, cy);
        ctx.lineTo(cx + h - t, cy);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      if (pal.alarm) {
        // 报警：只在标记格四角加暖色括号
        var q = s * 0.06;
        var e = s * 0.2;
        ctx.lineWidth = Math.max(1, s * 0.04);
        ctx.strokeStyle = rgba(pal.alarm, fresh ? 0.9 : 0.6);
        ctx.beginPath();
        ctx.moveTo(x + q, y + q + e);
        ctx.lineTo(x + q, y + q);
        ctx.lineTo(x + q + e, y + q);
        ctx.moveTo(x + s - q - e, y + q);
        ctx.lineTo(x + s - q, y + q);
        ctx.lineTo(x + s - q, y + q + e);
        ctx.moveTo(x + s - q, y + s - q - e);
        ctx.lineTo(x + s - q, y + s - q);
        ctx.lineTo(x + s - q - e, y + s - q);
        ctx.moveTo(x + q + e, y + s - q);
        ctx.lineTo(x + q, y + s - q);
        ctx.lineTo(x + q, y + s - q - e);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  window.beaconTile = beaconTile;
})();
