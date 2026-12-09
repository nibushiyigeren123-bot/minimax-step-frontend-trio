(() => {
  'use strict';

  // 《榫间》事件绑定与动作反馈（不含 DOM 渲染：读数交给 joineryReadout）
  const AXES = ['x', 'y', 'z'];
  const AXIS_CN = { x: 'X', y: 'Y', z: 'Z' };
  const DEFAULT = { piece: 'A', axis: 'x', sign: 1 };
  const COMPLETE = '四件已拆开 · 木件归案';

  const $ = (s) => document.querySelector(s);
  const canvas = $('#scene');
  const probe = $('#probe');

  let puzzle = null;
  let scene = null;
  let gameId = null;
  let state = null;
  let sel = { ...DEFAULT };
  let busy = false;      // 动作在途时忽略重复点击
  let probeSeq = 0;      // 试推柄的过期回执丢弃
  let showingProbe = false;

  const dirOf = (s) => AXES.map((a) => (s.axis === a ? s.sign : 0));
  const pieceOf = (id) => state && state.pieces.find((p) => p.id === id);
  const positions = () => Object.fromEntries(state.pieces.map((p) => [p.id, p.position]));
  const takenIds = () => state.pieces.filter((p) => p.status === 'taken').map((p) => p.id);
  const dirCN = (s) => `${AXIS_CN[s.axis]} 向${s.sign > 0 ? '正' : '负'}`;

  function reasonOf(value) {
    let detail = value;
    if (value && typeof value === 'object') {
      detail = value.message ?? value.error ?? value.detail ?? value.reason ??
        value.response?.data?.message ?? value.response?.data?.error;
    }
    if (detail == null || detail === '') return '';
    if (typeof detail === 'string') return detail;
    try { return JSON.stringify(detail); } catch (err) { return String(detail); }
  }

  function contactCN(world) {
    const xyz = world && world.length != null
      ? Array.from(world).slice(0, 3)
      : [world && world.x, world && world.y, world && world.z];
    return xyz.map((n) => String(Number(n))).join(', ');
  }

  function paint(message, blocked) {
    scene.update(positions(), takenIds(), sel.piece, sel.axis);
    joineryReadout(state, sel, message, !!blocked);
  }

  function showStartFailure(message) {
    if (state && scene) {
      try {
        paint(message, true);
        return;
      } catch (err) { /* 状态或场景不完整时仍把原因直接写入状态栏 */ }
    }
    $('#status').textContent = message;
  }

  // 受阻：标记挡件接触面，中文信息留下；步数由服务回执决定，这里不另计。
  function markBlocked(b, verb) {
    const axis = AXES.includes(b.axis) ? b.axis : sel.axis;
    const sign = b.sign < 0 ? -1 : b.sign > 0 ? 1 : sel.sign;
    paint(
      `${verb}受阻：${sel.piece} 沿 ${AXIS_CN[axis]} 向${sign > 0 ? '正' : '负'}被 ${b.blocker_id} 挡住，` +
      `接触格 (${contactCN(b.contact_world)})`,
      true,
    );
    scene.blocked(sel.piece, b.blocker_id, b.contact_world, axis, sign);
  }

  // ---------- 推 / 取 / 撤销：一律以服务回执为准 ----------
  async function send(action, verb, done) {
    if (!state || busy || (action !== 'undo' && !sel.piece)) return;
    busy = true;
    endProbe();
    const moving = { ...sel };
    const before = pieceOf(moving.piece)?.position;
    try {
      const res = action === 'undo'
        ? await JoineryAPI.act(gameId, 'undo', null, null)
        : await JoineryAPI.act(gameId, action, sel.piece, dirOf(sel));
      if (res.state) state = res.state;

      if (res.ok) {
        if (action === 'take') {
          const next = state.pieces.find((p) => p.status === 'locked');
          sel = { ...sel, piece: next ? next.id : null };
          paint(next ? done : COMPLETE, false);
        } else {
          // 最后一件被取出后选中项为空；撤销后恢复一个仍可选的木件。
          const current = pieceOf(sel.piece);
          if (!current || current.status === 'taken') {
            const next = state.pieces.find((p) => p.status === 'locked');
            if (next) sel = { ...sel, piece: next.id };
          }
          paint(done, false);
        }
        if (action === 'push' || action === 'take') {
          scene.travel(moving.piece, before, moving.axis, moving.sign, action);
        }
      } else if (res.blocked) {
        markBlocked(res.blocked, verb);
      } else {
        const reason = reasonOf(res);
        paint(`${verb}未生效${reason ? `：${reason}` : ''}`, true);
      }
    } catch (err) {
      const reason = reasonOf(err) || String(err);
      paint(`${verb}失败：${reason}`, true);
    } finally {
      busy = false;
    }
  }

  // ---------- 试推柄：只读 preview，幅度就是 input 的 0..1 ----------
  async function onProbe() {
    if (!state) return;
    const v = Math.min(1, Math.max(0, Number(probe.value) || 0));
    probe.style.setProperty('--fill', `${v * 100}%`);
    const seq = ++probeSeq;
    const s = { ...sel };
    if (!s.piece || v <= 0) {
      endProbe();
      return;
    }

    let res;
    try {
      res = await JoineryAPI.act(gameId, 'preview', s.piece, dirOf(s));
    } catch (err) {
      if (seq === probeSeq) {
        scene.preview(s.piece, s.axis, 0);
        paint(`试推预览失败：${reasonOf(err) || String(err)}`, true);
      }
      return;
    }
    if (seq !== probeSeq) return; // 柄已松开或已换件

    if (!res.ok) {
      showingProbe = false;
      // 受阻不拿接触面反推可动距离：预览只能归零，定位交给 scene.blocked。
      scene.preview(s.piece, s.axis, 0);
      if (res.blocked) markBlocked(res.blocked, '试推');
      else {
        const reason = reasonOf(res);
        paint(`此处无法试推${reason ? `：${reason}` : ''}`, true);
      }
      return;
    }

    const signed = s.sign * v;
    showingProbe = true;
    paint(`试推 ${s.piece}：${dirCN(s)} ${signed.toFixed(2)}`, false);
    scene.preview(s.piece, s.axis, signed);
  }

  // 松开立即归零，清掉预览；不调用动作接口，因此不算步。
  function endProbe() {
    probeSeq++;
    if (probe) { probe.value = 0; probe.style.setProperty('--fill', '0%'); }
    if (scene && state) scene.preview(sel.piece, sel.axis, 0);
    if (showingProbe) {
      showingProbe = false;
      joineryReadout(state, sel, '试推已归零，本次不计步', false);
    }
  }

  // ---------- 选择 ----------
  function select(id) {
    const piece = state && pieceOf(id);
    if (!piece || piece.status === 'taken') return;
    endProbe();
    sel = { ...sel, piece: id };
    paint(`已选中 ${id}，${dirCN(sel)}`, false);
  }

  function setAxis(axis) {
    if (!state || !AXES.includes(axis)) return;
    endProbe();
    sel = { ...sel, axis };
    paint(`轴向改为 ${dirCN(sel)}`, false);
  }

  function setSign(sign) {
    if (!state) return;
    endProbe();
    sel = { ...sel, sign: sign > 0 ? 1 : -1 };
    paint(`方向改为 ${dirCN(sel)}`, false);
  }

  // ---------- 开局 / 重开 ----------
  async function start(isRestart) {
    busy = true;
    try {
      if (!puzzle) puzzle = await JoineryAPI.puzzle();
      if (!scene) scene = createJoineryScene(canvas, puzzle, (id) => select(id));
      const game = await JoineryAPI.create();
      if (!game || !game.game_id || !game.state || !Array.isArray(game.state.pieces)) {
        throw new Error(reasonOf(game) || '开局回执不完整');
      }
      gameId = game.game_id;
      state = game.state;
      const first = pieceOf(DEFAULT.piece) ? DEFAULT.piece : state.pieces[0].id;
      sel = { ...DEFAULT, piece: first };
      endProbe();
      scene.home();
      paint(isRestart ? '已重开：选中 A，X 向正' : '选中 A，X 向正', false);
    } catch (err) {
      showStartFailure(`开局失败：${reasonOf(err) || String(err)}`);
    } finally {
      busy = false;
    }
  }

  // ---------- 绑定 ----------
  document.querySelectorAll('button[data-piece]').forEach((b) =>
    b.addEventListener('click', () => select(b.dataset.piece)));
  document.querySelectorAll('button[data-axis]').forEach((b) =>
    b.addEventListener('click', () => setAxis(b.dataset.axis)));
  document.querySelectorAll('button[data-sign]').forEach((b) =>
    b.addEventListener('click', () => setSign(Number(b.dataset.sign))));

  $('#push').addEventListener('click', () => send('push', '推入', `已推入 ${sel.piece}：${dirCN(sel)}`));
  $('#extract').addEventListener('click', () => send('take', '取出', `已取出 ${sel.piece}`));
  $('#undo').addEventListener('click', () => send('undo', '撤销', '已撤销一步'));
  $('#home').addEventListener('click', () => scene && scene.home());
  $('#restart').addEventListener('click', () => !busy && start(true));

  probe.addEventListener('input', onProbe);
  probe.addEventListener('change', endProbe);
  ['pointerup', 'pointercancel', 'touchend', 'blur'].forEach((ev) =>
    probe.addEventListener(ev, endProbe));

  start(false);
})();
