window.beaconOverlay = function (ctx, view, frame) {
  const s = view.size, x0 = view.x, y0 = view.y;
  const X = c => x0 + (c - view.c0) * s, Y = r => y0 + (r - view.r0) * s;
  const tone = { explore: '#7dffcf', return: '#ffb347', won: '#d9ffe8', lost: '#ff6a5c' }[frame.phase] || '#7dffcf';
  const seen = new Set(), cols = new Set(), rows = new Set();
  for (const [r, c] of frame.visible || []) {
    seen.add(r + ',' + c);
    if (r >= view.r0 && r < view.r0 + view.nr && c >= view.c0 && c < view.c0 + view.nc) {
      if (c % 5 === 0) cols.add(c);
      if (r % 5 === 0) rows.add(r);
    }
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, view.nc * s, view.nr * s);
  ctx.clip();
  ctx.strokeStyle = ctx.fillStyle = tone;
  ctx.shadowColor = tone;
  ctx.shadowBlur = 3;
  ctx.lineCap = 'square';

  // The scan square is fixed in map coordinates, never re-centred on the LCD.
  const [pr, pc] = frame.pos, w = 5 * s, sx = X(pc - 2), sy = Y(pr - 2);
  const k = Math.min(s, w / 4);
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 1;
  ctx.strokeRect(sx, sy, w, w);
  ctx.globalAlpha = 0.95;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const [ax, ay, dx, dy] of [[sx, sy, 1, 1], [sx + w, sy, -1, 1],
    [sx, sy + w, 1, -1], [sx + w, sy + w, -1, -1]]) {
    ctx.moveTo(ax + dx * k, ay); ctx.lineTo(ax, ay); ctx.lineTo(ax, ay + dy * k);
  }
  ctx.stroke();

  // Four diagonal ticks leave the centre free for an underlying T ring or C box.
  const cx = X(pc) + s / 2, cy = Y(pr) + s / 2, a = s * 0.30, b = s * 0.43;
  ctx.beginPath();
  for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    ctx.moveTo(cx + dx * a, cy + dy * a); ctx.lineTo(cx + dx * b, cy + dy * b);
  }
  ctx.stroke();

  // Edge graduations are emitted once, and only for columns/rows actually seen.
  const fs = Math.max(8, Math.min(11, s * 0.3));
  ctx.font = fs + 'px monospace';
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.7;
  ctx.textBaseline = 'top';
  for (const c of cols) {
    ctx.beginPath(); ctx.moveTo(X(c) + s / 2, y0); ctx.lineTo(X(c) + s / 2, y0 + 4); ctx.stroke();
    ctx.fillText(String(c), X(c) + 3, y0 + 4);
  }
  ctx.textBaseline = 'bottom';
  for (const r of rows) {
    ctx.beginPath(); ctx.moveTo(x0, Y(r) + s / 2); ctx.lineTo(x0 + 4, Y(r) + s / 2); ctx.stroke();
    ctx.fillText(String(r), x0 + 6, Y(r) + s - 2);
  }
  ctx.restore();
};