# LNY-14 · MiniMax M4

有公开产出。确认使用 **10.23** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
MiniMax M4，现在用 deliver_fragment 交一份完整 public/app.js。你自己的 HTML 和三色版已经生成，Step 5 包办了全部接口和撤销时间线。无需 HTML/CSS、接口实现或讲解；只写实际连通的浏览器动作。

你的现有 DOM：svg#paper 的 viewBox=0 0 300 400，其实物就是 300×400mm；defs 已有 g #plate-ink/#plate-red/#plate-yellow（内引同源 plates.svg#ink/red/yellow）；#printed 显示实印，#preview.is-visible 显示半透明试版。纸的 data-state 有 blank/covered/rubbing/peeling/peeled 的样式。data-plate 的值是中文墨线/朱红/槐黄，按钮用 aria-pressed 反馈；data-move 为 left/right/up/down，每步 10 mm。已有 id cover、rub、peel、undo、replay、newPrint、share、codeInput、openPrint、printId、offset、status；你还做了个重复的 openPrintAgain，把它改成「看校样」，直接打开 HN-DEMO-01。真假色版不能重影：工具色版已有真实外链 use，去掉只为占位的 fallback 示意 use。

window.InkStore.create()、load(id)、stamp(print,中文色名,dx_mm,dy_mm,options={})、undo(print) 返回 Promise<完整print>；InkStore.frames(print) 返回从 [] 开始的每一帧色层数组，最后一帧是最终仍可见的层。每层有 plate_id、dx_mm、dy_mm、rotation_deg、force、passes、texture_seed、peel。默认参数可用；实际擦过多次就记录次数。只读 HN-DEMO-01 不能编辑。三版须能分别正确显色、同纸叠印偏移不牵动旧版。

玩法：无印样号可开始新作，别让用户面对完全空白的屏幕，试版和已印有区分。选版→鼠标/手指在纸面拖动对版（用实际 SVG 坐标）或按钮微调→覆纸→按钮或实际擦动→揭纸，只有真实落版回执成功才显示保存成功。揭纸要看得见纸角带出印迹，不只改一行状态。落完或撤销后先展示纯净的实印效果，不多出幽灵预览层。输入号取回或分享 ?print=印样号，支持新窗口直接打开；重放时隐藏试版，先白纸再按 frames 逐步上色和撤销。保存/播放/错误/按钮可用状态要一致。失败给可读反馈。用短而完整的代码直接交付。
```

## 模型公开回件

```text
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s) => document.querySelector(s);
  const svg = $('#paper'), printed = $('#printed'), preview = $('#preview');
  const statusEl = $('#status'), printIdEl = $('#printId'), offsetEl = $('#offset');
  const btn = {
    cover: $('#cover'), rub: $('#rub'), peel: $('#peel'), undo: $('#undo'),
    replay: $('#replay'), newPrint: $('#newPrint'), share: $('#share'),
    open: $('#openPrint'), again: $('#openPrintAgain'), code: $('#codeInput')
  };
  const plateBtns = [...document.querySelectorAll('button[data-plate]')];
  const moveBtns = [...document.querySelectorAll('button[data-move]')];
  const PLATES = ['墨线', '朱红', '槐黄'];
  const KEY = { '墨线': 'ink', '朱红': 'red', '槐黄': 'yellow', ink: 'ink', red: 'red', yellow: 'yellow' };
  const key = (v) => KEY[v] || 'ink';
  const DEMO = 'HN-DEMO-01';
  const zero = () => ({ dx: 0, dy: 0 });

  let print = null, state = 'blank', plate = '墨线';
  let drafts = { '墨线': zero(), '朱红': zero(), '槐黄': zero() };
  let passes = 0, busy = true, replaying = false, layers = [], frameCount = 1;

  const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const layersOf = (p) => (!p ? [] : Array.isArray(p.layers) ? p.layers : ((InkStore.frames(p) || []).slice(-1)[0] || []));
  const isReadonly = () => !print || print.readonly === true || print.read_only === true || print.id === DEMO;
  const msg = (e) => (e && e.message) ? e.message : String(e);
  const say = (t, kind) => { statusEl.textContent = t; statusEl.dataset.kind = kind || 'info'; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const url = (id) => { const u = new URL(location.href); u.searchParams.set('print', id); return u.toString(); };

  // 去掉色版组里只为占位的 fallback 示意 use，只留真实的 plates.svg 外链
  ['ink', 'red', 'yellow'].forEach((k) => {
    const g = document.getElementById('plate-' + k);
    if (!g) return;
    [...g.querySelectorAll('use')].forEach((u) => {
      const h = u.getAttribute('href') || u.getAttribute('xlink:href') || '';
      if (!/plates\.svg/.test(h)) u.remove();
    });
  });

  // 揭纸与擦印的现场效果层
  const defs = svg.querySelector('defs') || svg.insertBefore(el('defs'), svg.firstChild);
  const clip = el('clipPath', { id: 'peel-clip' }), clipPoly = el('polygon');
  clip.appendChild(clipPoly); defs.appendChild(clip);
  const fx = el('g', { id: 'peel-fx', 'pointer-events': 'none', display: 'none' });
  const shadow = el('polygon', { fill: '#000', opacity: '.16' });
  const flap = el('polygon', { fill: '#efe6d2', stroke: '#000', 'stroke-opacity': '.25' });
  const flapInk = el('g', { 'clip-path': 'url(#peel-clip)', opacity: '.35' });
  fx.append(shadow, flap, flapInk);
  const rubFx = el('g', { id: 'rub-fx', 'pointer-events': 'none' });
  svg.append(rubFx, fx);
  svg.style.touchAction = 'none';

  function setPeel(s) {
    if (s < 1) { fx.setAttribute('display', 'none'); return; }
    fx.removeAttribute('display');
    const pts = [[300 - s, 400], [300, 400 - s], [300 - s, 400 - s]].map((p) => p.join(',')).join(' ');
    flap.setAttribute('points', pts); clipPoly.setAttribute('points', pts);
    shadow.setAttribute('points', [[300 - s - 8, 400], [300, 400 - s - 8], [300 - s - 8, 400 - s - 8]].map((p) => p.join(',')).join(' '));
  }
  function animatePeel() {
    const dur = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700;
    return new Promise((res) => {
      const t0 = performance.now();
      const step = (t) => {
        const k = dur ? Math.min(1, (t - t0) / dur) : 1;
        setPeel(150 * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step); else res();
      };
      setPeel(0); requestAnimationFrame(step);
    });
  }
  function rubMark(p) {
    const c = el('circle', { cx: p.x, cy: p.y, r: 9, fill: '#000', opacity: '.12' });
    rubFx.appendChild(c);
    if (c.animate) c.animate([{ opacity: .16 }, { opacity: 0 }], { duration: 450 }).onfinish = () => c.remove();
    else setTimeout(() => c.remove(), 450);
  }

  function draw(list, target) {
    while (target.firstChild) target.removeChild(target.firstChild);
    list.forEach((l) => {
      if (!l) return;
      const k = key(l.plate_id), dx = +l.dx_mm || 0, dy = +l.dy_mm || 0, r = +l.rotation_deg || 0;
      const u = el('use', { href: '#plate-' + k, transform: `translate(${dx} ${dy}) rotate(${r} 150 200)` });
      u.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#plate-' + k);
      u.dataset.plate = k;
      target.appendChild(u);
    });
  }
  const drawPreview = () => draw([{ plate_id: plate, dx_mm: drafts[plate].dx, dy_mm: drafts[plate].dy, rotation_deg: 0 }], preview);
  function refreshPrint() { layers = layersOf(print); frameCount = (InkStore.frames(print) || []).length; }
  function adopt(p, next) {
    print = p; passes = 0; drafts = { '墨线': zero(), '朱红': zero(), '槐黄': zero() };
    refreshPrint(); draw(layers, printed); drawPreview(); setPeel(0); setState(next);
    printIdEl.textContent = p.id;
  }
  function setState(s) { state = s; svg.dataset.state = s; sync(); }

  function sync() {
    const ro = isReadonly(), idle = !busy && !replaying;
    const edit = idle && !ro;
    const open = state === 'blank' || state === 'peeled';
    svg.dataset.plate = plate;
    plateBtns.forEach((b) => {
      b.disabled = !edit || !open;
      b.setAttribute('aria-pressed', String(b.dataset.plate === plate));
    });
    moveBtns.forEach((b) => (b.disabled = !edit || !open));
    btn.cover.disabled = !edit || !open;
    btn.rub.disabled = !edit || !(state === 'covered' || state === 'rubbing');
    btn.peel.disabled = !edit || state !== 'rubbing' || passes < 1;
    btn.undo.disabled = !edit || !layers.length || !open;
    btn.replay.disabled = !idle || frameCount < 2;
    btn.newPrint.disabled = !idle;
    btn.share.disabled = !idle || !print;
    btn.open.disabled = !idle; btn.code.disabled = !idle; btn.again.disabled = !idle;
    preview.classList.toggle('is-visible', state === 'blank' && !replaying && !!print);
    const d = drafts[plate], f = (n) => (n > 0 ? '+' : '') + n;
    offsetEl.textContent = `${f(d.dx)} / ${f(d.dy)} mm`;
  }

  async function run(fn) {
    if (busy) return;
    busy = true; sync();
    try { await fn(); }
    catch (e) {
      setPeel(0); replaying = false;
      if (print) draw(layersOf(print), printed);
      if (state !== 'blank' && state !== 'peeled') setState('blank');
      say('操作失败：' + msg(e), 'error');
    } finally { busy = false; sync(); }
  }

  function nudge(dx, dy) {
    const d = drafts[plate];
    d.dx = Math.max(-150, Math.min(150, Math.round(d.dx + dx)));
    d.dy = Math.max(-200, Math.min(200, Math.round(d.dy + dy)));
    if (state === 'peeled') setState('blank');
    drawPreview(); sync();
  }
  function choosePlate(n) {
    if (busy || isReadonly() || !(state === 'blank' || state === 'peeled')) return;
    plate = n; if (state === 'peeled') setState('blank');
    drawPreview(); sync(); say(`当前色版：${n}。在纸上拖动对版，或用方向键微调。`);
  }
  function cover() {
    if (btn.cover.disabled) return;
    passes = 0; setState('covered'); say(`已覆纸（${plate}）。用按钮或直接在纸上擦印。`);
  }
  function rubOnce() {
    if (btn.rub.disabled) return;
    if (state === 'covered') setState('rubbing');
    passes++; sync(); say(`已擦 ${passes} 次，揭纸即可落版。`);
  }
  function peel() {
    if (btn.peel.disabled) { if (state === 'rubbing') say('先擦一擦，再揭纸。', 'error'); return; }
    const name = plate, d = drafts[name], n = passes, before = layers.length;
    run(async () => {
      setState('peeling');
      const shown = layers.concat([{ plate_id: name, dx_mm: d.dx, dy_mm: d.dy, rotation_deg: 0 }]);
      draw(shown, printed); draw(shown, flapInk);
      say('揭纸中…');
      const anim = animatePeel();
      let receipt;
      try { receipt = await InkStore.stamp(print, name, d.dx, d.dy, { passes: n }); }
      catch (e) { await anim; throw e; }
      await anim;
      if (!receipt || !receipt.id || layersOf(receipt).length <= before) throw new Error('没有收到有效的落版回执');
      print = receipt; passes = 0; refreshPrint();
      draw(layers, printed); setPeel(0); setState('peeled');
      say(`已保存：${print.id}（${name}，擦 ${n} 次）。`, 'ok');
    });
  }
  function undo() {
    if (btn.undo.disabled) return;
    run(async () => {
      say('撤销中…');
      const r = await InkStore.undo(print);
      if (!r || !r.id) throw new Error('撤销没有返回印样');
      print = r; refreshPrint(); draw(layers, printed); setPeel(0); setState('peeled');
      say(`已撤销，现存 ${layers.length} 层。`, 'ok');
    });
  }
  function replay() {
    if (btn.replay.disabled) return;
    run(async () => {
      const frames = InkStore.frames(print) || [];
      if (frames.length < 2) { say('这张印样还没有可重放的步骤。'); return; }
      const at = (f) => (Array.isArray(f) ? f : layersOf(f));
      replaying = true; setState('blank'); draw([], printed); setPeel(0);
      say('重放：白纸'); await wait(500);
      for (let i = 1; i < frames.length; i++) {
        const now = at(frames[i]), was = at(frames[i - 1]);
        draw(now, printed);
        say(`重放 ${i}/${frames.length - 1}：${now.length > was.length ? '上色' : '撤销'}`);
        await wait(650);
      }
      replaying = false; draw(layersOf(print), printed); setState('peeled');
      say('重放完成。', 'ok');
    });
  }
  async function createInner() {
    const p = await InkStore.create();
    if (!p || !p.id) throw new Error('没能新建印样');
    adopt(p, 'blank');
    history.replaceState(null, '', url(p.id));
    say(`新作已就绪：${p.id}。先选版，在纸上拖动对版。`, 'ok');
  }
  function newPrint() { if (!btn.newPrint.disabled) run(createInner); }
  function open(id) {
    id = (id || '').trim();
    if (busy) return;
    if (!id) { say('请输入印样号。', 'error'); return; }
    run(async () => {
      say(`正在取回 ${id}…`);
      const p = await InkStore.load(id);
      if (!p || !p.id) throw new Error('没有取回印样');
      adopt(p, 'peeled');
      history.replaceState(null, '', url(p.id));
      say(isReadonly() ? `已打开校样 ${p.id}（只读）。` : `已取回 ${p.id}。`, 'ok');
    });
  }
  async function share() {
    if (!print) return;
    const u = url(print.id);
    history.replaceState(null, '', u);
    try {
      if (navigator.share) { await navigator.share({ title: '印样 ' + print.id, url: u }); say('已分享链接。', 'ok'); }
      else if (navigator.clipboard) { await navigator.clipboard.writeText(u); say('链接已复制：' + u, 'ok'); }
      else say('链接：' + u);
    } catch (e) {
      if (e && e.name === 'AbortError') say('已取消分享。');
      else say('分享失败，请手动复制：' + u, 'error');
    }
  }

  function toSvg(e) {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }
  let drag = null;
  svg.addEventListener('pointerdown', (e) => {
    if (busy || replaying || e.button) return;
    const p = toSvg(e);
    if (state === 'covered' || state === 'rubbing') drag = { mode: 'rub', last: p, acc: 0 };
    else if ((state === 'blank' || state === 'peeled') && !isReadonly()) drag = { mode: 'move', last: p };
    else return;
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = toSvg(e), dx = p.x - drag.last.x, dy = p.y - drag.last.y;
    drag.last = p;
    if (drag.mode === 'move') nudge(dx, dy);
    else {
      drag.acc += Math.hypot(dx, dy); rubMark(p);
      if (drag.acc >= 140) { drag.acc = 0; rubOnce(); }
    }
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) =>
    svg.addEventListener(t, () => { drag = null; }));

  plateBtns.forEach((b) => b.addEventListener('click', () => choosePlate(b.dataset.plate)));
  moveBtns.forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.move;
    nudge(m === 'left' ? -10 : m === 'right' ? 10 : 0, m === 'up' ? -10 : m === 'down' ? 10 : 0);
  }));
  btn.cover.addEventListener('click', cover);
  btn.rub.addEventListener('click', rubOnce);
  btn.peel.addEventListener('click', peel);
  btn.undo.addEventListener('click', undo);
  btn.replay.addEventListener('click', replay);
  btn.newPrint.addEventListener('click', newPrint);
  btn.share.addEventListener('click', share);
  btn.open.addEventListener('click', () => open(btn.code.value));
  btn.code.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(btn.code.value); });
  if (btn.again) {
    btn.again.textContent = '看校样';
    btn.again.addEventListener('click', () => { btn.code.value = DEMO; open(DEMO); });
  }

  (async function init() {
    busy = true; sync();
    if (!window.InkStore) { say('印样库没有加载，无法保存。', 'error'); return; }
    const id = (new URLSearchParams(location.search).get('print') || '').trim();
    try {
      if (id) {
        const p = await InkStore.load(id);
        if (!p || !p.id) throw new Error('查无此印样');
        adopt(p, 'peeled');
        say(isReadonly() ? `已打开校样 ${p.id}（只读）。` : `已取回 ${p.id}。`, 'ok');
      } else await createInner();
    } catch (e) {
      try {
        await createInner();
        say(`取回 ${id || '印样'} 失败：${msg(e)}。已为你开一张新作。`, 'error');
      } catch (e2) { say('无法开始：' + msg(e2), 'error'); }
    }
    busy = false; sync();
  })();
})();
```
