window.beaconPulse = function (ctx, v, f, t) {
  const row = f.pos[0], col = f.pos[1];
  const cx = v.x + (col - v.c0 + 0.5) * v.size;
  const cy = v.y + (row - v.r0 + 0.5) * v.size;
  const back = f.phase === 'return';
  const tint = back ? '#ffc46b' : '#dcfff2';
  ctx.save();
  if (t < 1) {
    const c0 = Math.max(v.c0, col - 2), c1 = Math.min(v.c0 + v.nc, col + 3);
    const r0 = Math.max(v.r0, row - 2), r1 = Math.min(v.r0 + v.nr, row + 3);
    if (c1 > c0 && r1 > r0) {
      const x0 = v.x + (c0 - v.c0) * v.size, x1 = v.x + (c1 - v.c0) * v.size;
      const y0 = v.y + (r0 - v.r0) * v.size, y1 = v.y + (r1 - v.r0) * v.size;
      ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
      ctx.globalAlpha = 0.34; ctx.strokeStyle = tint;
      ctx.lineWidth = Math.max(1, v.size * 0.07);
      ctx.shadowColor = tint; ctx.shadowBlur = v.size * 0.5;
      const y = y0 + (y1 - y0) * Math.max(0, t);
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }
  const s = v.size * 0.16;
  ctx.beginPath();
  ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy + s * 0.9);
  ctx.lineTo(cx, cy + s * 0.28); ctx.lineTo(cx - s, cy + s * 0.9);
  ctx.closePath();
  ctx.fillStyle = tint; ctx.fill();
  ctx.lineWidth = Math.max(1, v.size * 0.045);
  ctx.strokeStyle = 'rgba(8,20,24,.85)'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
};
