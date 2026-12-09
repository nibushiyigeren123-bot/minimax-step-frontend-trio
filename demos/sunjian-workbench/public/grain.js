window.joineryMaterials = function (id) {
  const seed = String(id || 'A').charCodeAt(0) * 1.37;
  const tone = [0, -0.07, 0.06, -0.13]['ABCD'.indexOf(id)] || 0;
  const rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const paint = (c, pixel) => {
    const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), d = im.data;
    for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) {
      const k = pixel(x, y), r = 214 * k, gg = 181 * k, b = 132 * k;
      d[i] = r; d[i + 1] = gg; d[i + 2] = b * (0.97 + 0.03 * k); d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  };
  const sideCanvas = canvas(512, 256), endCanvas = canvas(256, 256);
  const sideMap = paint(sideCanvas, (x, y) => {
    const u = x / sideCanvas.width * Math.PI * 2, v = y / sideCanvas.height * Math.PI * 2;
    const drift = 5 * Math.sin(u + seed) + 2 * Math.sin(3 * u + seed * 2);
    const growth = Math.pow(0.5 + 0.5 * Math.sin((y + drift) * 0.21 + Math.sin(v * 2 + seed)), 7);
    const fibre = rnd(Math.floor(x / 46), y) * 0.07 + 0.035 * Math.sin(y * 1.9 + 2 * Math.sin(u * 2));
    return 1 + tone - 0.17 * growth - fibre;
  });
  const endMap = paint(endCanvas, (x, y) => {
    const dx = x - 128 - 34 * Math.sin(seed), dy = y - 128 + 27 * Math.cos(seed * 1.7), a = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy) + 3 * Math.sin(a * 5 + seed) + 2 * Math.sin(a * 11);
    const ring = Math.pow(0.5 + 0.5 * Math.sin(r * 0.52 + seed), 9);
    const ray = 0.035 * Math.pow(0.5 + 0.5 * Math.sin(a * 46 + r * 0.05), 12);
    return 1 + tone - 0.21 * ring - ray - 0.06 * rnd(x, y);
  });
  const side = new THREE.MeshStandardMaterial({ map: sideMap, roughness: 0.52, metalness: 0 });
  const end = new THREE.MeshStandardMaterial({ map: endMap, roughness: 0.68, metalness: 0 });
  return { side, end };
};