window.animateJoineryMove = function (group, from, dir, to, otherBox, kind) {
  var raf = 0, done = false, start = null;
  var fromW = from.clone(), toW = to.clone();
  var dirW = dir.clone().normalize(), tmp = new THREE.Vector3();
  var isTake = kind === 'take';
  var duration = isTake ? 850 : 250;

  function put(world) {
    if (group.parent) {
      group.parent.updateWorldMatrix(true, false);
      group.position.copy(group.parent.worldToLocal(tmp.copy(world)));
    } else {
      group.position.copy(world);
    }
    group.updateMatrixWorld(true);
  }
  function stop() {
    done = true;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    put(toW);
  }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function part(t, a, b) {
    return smooth(Math.max(0, Math.min(1, (t - a) / (b - a))));
  }

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    stop();
    return stop;
  }

  var slide = 1, exit, exitUp, toUp;
  if (isTake) {
    put(fromW);
    var box = new THREE.Box3().setFromObject(group, true);
    if (otherBox && !otherBox.isEmpty() && box.intersectsBox(otherBox)) {
      var axis = Math.abs(dirW.x) >= Math.abs(dirW.y) &&
        Math.abs(dirW.x) >= Math.abs(dirW.z) ? 0 :
        Math.abs(dirW.y) >= Math.abs(dirW.z) ? 1 : 2;
      var need = dirW.getComponent(axis) < 0 ?
        box.max.getComponent(axis) - otherBox.min.getComponent(axis) :
        otherBox.max.getComponent(axis) - box.min.getComponent(axis);
      slide = Math.max(1, need + 1e-3);
    }
    exit = fromW.clone().addScaledVector(dirW, slide);
    exitUp = exit.clone(); exitUp.y += 0.2;
    toUp = toW.clone(); toUp.y += 0.2;
  }

  function frame(now) {
    if (done) return;
    if (start === null) start = now;
    var t = Math.min(1, (now - start) / duration), p;
    if (!isTake) {
      p = fromW.clone().lerp(toW, smooth(t));
    } else if (t < 0.4) {
      p = fromW.clone().addScaledVector(dirW, slide * smooth(t / 0.4));
    } else if (t < 0.54) {
      p = exit.clone().lerp(exitUp, part(t, 0.4, 0.54));
    } else if (t < 0.8) {
      p = exitUp.clone().lerp(toUp, part(t, 0.54, 0.8));
    } else {
      p = toUp.clone().lerp(toW, part(t, 0.8, 1));
    }
    put(p);
    if (t < 1) raf = window.requestAnimationFrame(frame);
    else stop();
  }

  raf = window.requestAnimationFrame(frame);
  return stop;
};