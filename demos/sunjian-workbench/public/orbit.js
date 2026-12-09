/* 《榫间》Orbit 运镜：window.joineryOrbit(canvas, camera, onTap)
 * → { frame(target, radius, immediate), contact(target, normal), tick() }
 * 约定 Y 轴朝上；不含渲染循环，由外部每帧调用 tick()。 */
(function () {
  'use strict';
  const AZ0 = 0.62;      // 默认轴测：方位约 35°
  const EL0 = 0.56;      // 俯角约 32°，比等轴测略低，案面更显温润
  const EL_MAX = 1.48;   // 俯仰上限 ±85°，避开万向翻转
  const TILT = 0.38;     // contact 机位偏离法线约 22°
  const ROT = 0.0055;    // 拖拽：每像素弧度
  const ZOOM = 0.0012;   // 滚轮：每单位 deltaY 的对数缩放
  const DAMP = 10;       // 阻尼速率 (1/s)
  const TAP_SLOP = 5;    // px，超过即算拖拽而非点按
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const near = (a, b) => b + Math.atan2(Math.sin(a - b), Math.cos(a - b)); // 离 b 最近的 a 等价角

  window.joineryOrbit = function (canvas, camera, onTap) {
    const cur = { target: new THREE.Vector3(), az: AZ0, el: EL0, r: 6 };
    const goal = { target: new THREE.Vector3(), az: AZ0, el: EL0, r: 6 };
    const n = new THREE.Vector3(), t = new THREE.Vector3(), d = new THREE.Vector3();
    let base = 6;                     // frame 给定的基准距离；contact 沿用它，不会贴脸放大
    let last = performance.now();
    let drag = null;

    function settle(k) {
      cur.target.lerp(goal.target, k);
      cur.az += (goal.az - cur.az) * k;
      cur.el += (goal.el - cur.el) * k;
      cur.r += (goal.r - cur.r) * k;
      const ce = Math.cos(cur.el);
      camera.position.set(
        cur.target.x + cur.r * ce * Math.sin(cur.az),
        cur.target.y + cur.r * Math.sin(cur.el),
        cur.target.z + cur.r * ce * Math.cos(cur.az));
      camera.up.set(0, 1, 0);
      camera.lookAt(cur.target);
      camera.updateMatrixWorld();     // 同帧内别的模块即可用 Raycaster
    }

    const api = {
      // 初始化 / 取出 / 复位：回到默认轴测机位
      frame(target, radius, immediate) {
        if (radius > 0) base = radius;
        goal.target.copy(target);
        goal.az = near(AZ0, cur.az);
        goal.el = EL0;
        goal.r = base;
        if (immediate) settle(1);
        return api;
      },
      // 接触面机位：沿法线外侧、略偏一点，看清面而不放大，四件锁区域仍可辨
      contact(target, normal) {
        goal.target.copy(target);
        goal.r = base;
        n.copy(normal);
        if (n.lengthSq() < 1e-12) return api;
        n.normalize();
        const ce = Math.cos(cur.el);
        d.set(ce * Math.sin(cur.az), Math.sin(cur.el), ce * Math.cos(cur.az)); // 当前由中心指向相机
        t.copy(d).addScaledVector(n, -d.dot(n));   // 相机现在的偏向，过渡最短
        if (t.lengthSq() < 0.01) {                 // 正落在法线轴上：取固定偏向
          t.set(0, 1, 0);
          if (Math.abs(n.y) > 0.9) t.set(1, 0, 0);
          t.addScaledVector(n, -t.dot(n));
        }
        t.normalize();
        d.copy(n).multiplyScalar(Math.cos(TILT)).addScaledVector(t, Math.sin(TILT));
        goal.el = clamp(Math.asin(d.y), -EL_MAX, EL_MAX);
        goal.az = near(Math.atan2(d.x, d.z), cur.az);
        return api;
      },
      tick() {
        const now = performance.now();
        const dt = clamp((now - last) / 1000, 0, 0.05);
        last = now;
        settle(1 - Math.exp(-DAMP * dt));
      }
    };

    // 指针：拖拽环绕，点击不拖则回调（触屏同样可用）
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (drag) { drag.moved = true; return; }    // 第二指：不算点按
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < TAP_SLOP) return;
      drag.moved = true;
      goal.az -= (e.clientX - drag.x) * ROT;
      goal.el = clamp(goal.el + (e.clientY - drag.y) * ROT, -EL_MAX, EL_MAX);
      drag.x = e.clientX;
      drag.y = e.clientY;
    });
    const end = (e, tap) => {
      if (!drag || e.pointerId !== drag.id) return;
      const hit = tap && !drag.moved;
      drag = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      if (hit && typeof onTap === 'function') onTap(e.clientX, e.clientY);
    };
    canvas.addEventListener('pointerup', e => end(e, true));
    canvas.addEventListener('pointercancel', e => end(e, false));
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      goal.r = clamp(goal.r * Math.exp(clamp(e.deltaY * unit, -240, 240) * ZOOM), base * 0.4, base * 2.4);
    }, { passive: false });

    return api;
  };
})();
