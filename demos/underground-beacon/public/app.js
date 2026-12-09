(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const root = $('#instrument');
  const els = {
    phase: $('#phase'), turn: $('#turn'), known: $('#known'), alarm: $('#alarm'),
    notice: $('#notice'), coords: $('#coords'), gameId: $('#gameId'),
    restart: $('#restart'), replay: $('#replay'), prev: $('#prev'), next: $('#next'),
    live: $('#live'), frameIndex: $('#frameIndex')
  };
  const moveButtons = [...document.querySelectorAll('button[data-dir]')];
  const rightButton = moveButtons.find((button) => button.dataset.dir === 'R');
  const scope = createBeaconScope($('canvas'));
  const PHASE = { explore: '探索中', return: '返程中', won: '成功', lost: '失联' };
  const KEY_DIR = { ArrowUp: 'U', ArrowRight: 'R', ArrowDown: 'D', ArrowLeft: 'L' };

  let ownId = null;
  let shownId = null;
  let liveFrame = null;
  let frames = null;
  let frameIndex = 0;
  let mode = 'live';
  let generation = 0;
  let creating = false;
  let queue = Promise.resolve();
  const heldKeys = new Set();

  const enqueue = (task) => { queue = queue.then(task, task); };
  const idOf = (value) => (value == null ? null : String(value));
  const terminal = (frame) => !!frame && (frame.phase === 'won' || frame.phase === 'lost');
  const validFrame = (frame) => !!frame
    && Array.isArray(frame.pos) && frame.pos.length === 2
    && Array.isArray(frame.rows) && Array.isArray(frame.visible)
    && typeof frame.turn === 'number'
    && typeof frame.event === 'string'
    && Object.prototype.hasOwnProperty.call(PHASE, frame.phase)
    && (frame.alarm === null || Number.isFinite(frame.alarm));
  const validResult = (result) => !!result && result.id != null && validFrame(result.frame);

  function setControls() {
    $('#transport').hidden = mode !== 'replay';
    const canMove = mode === 'live' && !!ownId && !!liveFrame && !terminal(liveFrame) && !creating;
    moveButtons.forEach((button) => { button.disabled = !canMove; });
    els.restart.disabled = creating;
    els.replay.disabled = creating || shownId == null;
    els.prev.disabled = mode !== 'replay' || !frames || frameIndex <= 0;
    els.next.disabled = mode !== 'replay' || !frames || frameIndex >= frames.length - 1;
    els.live.disabled = mode !== 'replay' || creating;
  }

  function showBlank() {
    root.dataset.mode = mode;
    delete root.dataset.phase;
    els.phase.textContent = '待机';
    els.turn.textContent = '—';
    els.known.textContent = '—';
    els.alarm.textContent = '—';
    els.coords.textContent = '—';
    els.gameId.textContent = '—';
    els.frameIndex.textContent = '—';
    setControls();
  }

  function render(frame, nextMode) {
    mode = nextMode;
    scope.draw(frame, mode === 'live');
    root.dataset.phase = frame.phase;
    root.dataset.mode = mode;
    els.phase.textContent = PHASE[frame.phase];
    els.turn.textContent = frame.turn;
    els.known.textContent = frame.known;
    els.coords.textContent = frame.pos.map(v => String(v).padStart(2, '0')).join(' / ');
    els.alarm.textContent = frame.alarm === null ? '—' : frame.alarm;
    els.notice.textContent = frame.turn === 0 && mode === 'live' ? '先向右探一步，寻找控制室 C。' : frame.event;
    els.gameId.textContent = shownId;
    els.gameId.href = '?run=' + encodeURIComponent(shownId);
    els.gameId.title = `把 ?run=${encodeURIComponent(shownId)} 发给别人`;
    els.frameIndex.textContent = mode === 'replay' ? `${frameIndex} / ${frames.length - 1}` : '实况';
    setControls();
  }

  function errorText(error) {
    const raw = error && error.message ? String(error.message).replace(/\s+/g, ' ') : '';
    if (error instanceof TypeError || /failed to fetch|network|网络/i.test(raw)) return '网络连接失败';
    if (error && error.status === 404) return '编号无效或记录不存在';
    return raw ? `后台错误（${raw}）` : '未知错误';
  }

  function showError(action, error, replaying = false) {
    const invalid = replaying && (error && error.status === 404
      || /not.?found|invalid|不存在|无效/i.test(error && error.message ? error.message : ''));
    els.notice.textContent = `${action}失败：${invalid ? '编号无效或记录不存在' : errorText(error)}`;
  }

  async function newGame() {
    if (creating) return;
    creating = true;
    const epoch = ++generation;
    setControls();
    try {
      const result = await BeaconAPI.create();
      if (!validResult(result)) throw new Error('后台返回的数据无效');
      if (epoch !== generation) return;
      ownId = shownId = idOf(result.id);
      liveFrame = result.frame;
      frames = null;
      frameIndex = 0;
      creating = false;
      render(liveFrame, 'live');
      if (rightButton) rightButton.focus({ preventScroll: true });
    } catch (error) {
      if (epoch === generation) {
        creating = false;
        showError('新开', error);
        setControls();
      }
    }
  }

  function requestMove(dir) {
    if (mode !== 'live' || creating || !ownId || !liveFrame || terminal(liveFrame)) return;
    const epoch = generation;
    const id = ownId;
    enqueue(async () => {
      if (epoch !== generation || mode !== 'live' || !liveFrame || terminal(liveFrame)) return;
      try {
        const result = await BeaconAPI.move(id, dir);
        if (!validResult(result) || idOf(result.id) !== id) throw new Error('后台返回的数据无效');
        if (epoch !== generation) return;
        liveFrame = result.frame;
        render(liveFrame, 'live');
      } catch (error) {
        if (epoch === generation) showError('移动', error);
      }
    });
  }

  function requestReplay(id) {
    if (id == null || creating) return;
    const epoch = generation;
    enqueue(async () => {
      if (epoch !== generation) return;
      try {
        const result = await BeaconAPI.replay(id);
        if (!result || result.id == null || !Array.isArray(result.frames) || !result.frames.length
          || !result.frames.every(validFrame)) throw new Error('后台返回的数据无效');
        if (epoch !== generation) return;
        shownId = idOf(result.id);
        frames = result.frames;
        frameIndex = 0;
        if (shownId === ownId) liveFrame = frames[frames.length - 1];
        render(frames[0], 'replay');
      } catch (error) {
        if (epoch === generation) showError('回放', error, true);
      }
    });
  }

  moveButtons.forEach((button) => {
    button.title = { U: '向上走一步', R: '向右探一步', D: '向下走一步', L: '向左走一步' }[button.dataset.dir];
    button.addEventListener('click', () => requestMove(button.dataset.dir));
  });

  window.addEventListener('keydown', (event) => {
    const dir = KEY_DIR[event.key];
    if (!dir || event.ctrlKey || event.altKey || event.metaKey) return;
    const target = event.target;
    const button = target && target.closest ? target.closest('button') : null;
    if (button && !button.dataset.dir) return;
    if (target && target.closest && target.closest('input,textarea,select,[contenteditable="true"]')) return;
    event.preventDefault();
    if (event.repeat || heldKeys.has(event.key)) return;
    heldKeys.add(event.key);
    requestMove(dir);
  });
  window.addEventListener('keyup', (event) => heldKeys.delete(event.key));
  window.addEventListener('blur', () => heldKeys.clear());

  els.restart.addEventListener('click', newGame);
  els.replay.addEventListener('click', () => requestReplay(shownId));
  els.prev.addEventListener('click', () => {
    if (mode !== 'replay' || !frames || frameIndex <= 0) return;
    frameIndex -= 1;
    render(frames[frameIndex], 'replay');
  });
  els.next.addEventListener('click', () => {
    if (mode !== 'replay' || !frames || frameIndex >= frames.length - 1) return;
    frameIndex += 1;
    render(frames[frameIndex], 'replay');
  });
  els.live.addEventListener('click', () => {
    if (mode !== 'replay') return;
    if (ownId && liveFrame) {
      frames = null;
      frameIndex = 0;
      render(liveFrame, 'live');
    } else {
      newGame();
    }
  });

  const params = new URLSearchParams(location.search);
  if (params.has('run')) {
    mode = 'replay';
    showBlank();
    requestReplay(params.get('run'));
  } else {
    showBlank();
    newGame();
  }
})();
