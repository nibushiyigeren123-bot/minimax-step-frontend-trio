window.createBeaconScope = function (canvas) {
  const ctx = canvas.getContext('2d');
  const VIEW_ROWS = 9, VIEW_COLS = 11;
  let last;
  let animation = 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function paint(frame, progress = 1) {
    const ROWS = frame.rows.length, COLS = frame.rows[0].length;
    const box = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio;
    const pw = Math.round(box.width * dpr), ph = Math.round(box.height * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nr = Math.min(VIEW_ROWS, ROWS), nc = Math.min(VIEW_COLS, COLS);
    const r0 = clamp(frame.pos[0] - Math.floor(nr / 2), 0, ROWS - nr);
    const c0 = clamp(frame.pos[1] - Math.floor(nc / 2), 0, COLS - nc);
    const size = Math.max(1, Math.floor(Math.min(box.width / nc, box.height / nr)));
    const x = Math.floor((box.width - nc * size) / 2);
    const y = Math.floor((box.height - nr * size) / 2);

    ctx.fillStyle = '#0b1016';
    ctx.fillRect(0, 0, box.width, box.height);

    const visible = frame.visible && new Set(frame.visible.map(([r, c]) => r * COLS + c));
    for (let row = r0; row < r0 + nr; row++) {
      for (let col = c0; col < c0 + nc; col++) {
        const ch = frame.rows[row][col];
        const vis = visible ? visible.has(row * COLS + col) : undefined;
        window.beaconTile(ctx, x + (col - c0) * size, y + (row - r0) * size,
          size, ch, vis, row, col, frame);
      }
    }
    const view = { x, y, size, r0, c0, nr, nc };
    window.beaconOverlay(ctx, view, frame);
    window.beaconPulse(ctx, view, frame, progress);
  }

  window.addEventListener('resize', () => last && paint(last));

  return {
    draw(frame, live) {
      if (animation) cancelAnimationFrame(animation);
      const moved = live && last && frame.turn === last.turn + 1;
      last = frame;
      if (!moved || reduced.matches) { paint(frame); return; }
      const start = performance.now();
      const tick = now => {
        const progress = Math.min(1, Math.max(0, (now - start) / 380));
        paint(frame, progress);
        if (progress < 1) animation = requestAnimationFrame(tick);
      };
      tick(start);
    }
  };
};
