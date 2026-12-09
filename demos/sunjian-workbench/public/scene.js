window.createJoineryScene = function createJoineryScene(canvas, puzzle, onPick) {
  var T = window.THREE;
  var ids = ['A', 'B', 'C', 'D'];
  var bench = makeJoineryBench(canvas);
  var renderer = bench.renderer;
  var scene = bench.scene;
  var camera = bench.camera;

  var homeTarget = new T.Vector3(3, 2, -2);
  var homePosition = camera.position.clone();
  var homeDistance = homePosition.distanceTo(homeTarget);

  var source = puzzle && puzzle.pieces !== undefined ? puzzle.pieces : puzzle;
  var woods = {};
  var localBounds = {};
  var restPositions = {};
  var anchors = {};
  var removedIds = {};
  var previewing = null;
  var selectedId = null;
  var selectedMaterials = [];
  var marker = null;
  var hasUpdated = false;
  var stopMotion = null;

  function read(map, id) {
    if (!map) return undefined;
    return typeof map.get === 'function' ? map.get(id) : map[id];
  }

  function pieceFor(id, index) {
    var piece = read(source, id);
    if (piece !== undefined) return piece;
    if (source && typeof source.find === 'function') {
      piece = source.find(function (p) {
        return p && (p.id === id || p.key === id || p.name === id);
      });
      if (piece !== undefined) return piece;
    }
    return source && typeof source === 'object' ? source[index] : undefined;
  }

  ids.forEach(function (id, index) {
    var group = makeJoineryWood(pieceFor(id, index));
    group.userData.joineryId = id;
    group.updateMatrixWorld(true);
    localBounds[id] = new T.Box3().setFromObject(group);
    restPositions[id] = new T.Vector3();
    anchors[id] = [0, 0, 0];
    woods[id] = group;
    scene.add(group);
  });

  var orbit = joineryOrbit(canvas, camera, function (clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var x = typeof clientX === 'object' ? clientX.clientX : clientX;
    var y = typeof clientX === 'object' ? clientX.clientY : clientY;
    if (!x || !y || !rect.width || !rect.height) return;

    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    var ndc = new T.Vector2(
      ((x - rect.left) / rect.width) * 2 - 1,
      -((y - rect.top) / rect.height) * 2 + 1
    );
    var raycaster = new T.Raycaster();
    raycaster.setFromCamera(ndc, camera);
    var hits = raycaster.intersectObjects(ids.map(function (id) {
      return woods[id];
    }), true);

    if (!hits.length) return;
    var object = hits[0].object;
    while (object && object.userData.joineryId === undefined) object = object.parent;
    if (object && typeof onPick === 'function') onPick(object.userData.joineryId);
  });

  function axisIndex(axis) {
    if (typeof axis === 'number') return axis;
    var name = String(axis).toLowerCase();
    return name === 'x' ? 0 : name === 'y' ? 1 : 2;
  }

  function dataToThree(p) {
    return new T.Vector3(p[0], p[2], -p[1]);
  }

  function axisVector(axis, scale) {
    var i = axisIndex(axis);
    return i === 0
      ? new T.Vector3(scale, 0, 0)
      : i === 1
        ? new T.Vector3(0, 0, -scale)
        : new T.Vector3(0, scale, 0);
  }

  function isRemoved(removed, id) {
    if (!removed) return false;
    if (typeof removed.has === 'function') return removed.has(id);
    if (Array.isArray(removed)) return removed.indexOf(id) !== -1;
    return !!removed[id];
  }

  function placeRemoved() {
    ids.forEach(function (id) {
      if (removedIds[id]) restPositions[id].copy(bench.tray.dock(id, localBounds[id]));
    });
  }

  function restorePreview() {
    if (!previewing) return;
    woods[previewing].position.copy(restPositions[previewing]);
    previewing = null;
  }

  function warmMaterial(material, cache) {
    if (cache.has(material)) return cache.get(material);
    var warm = material.clone();
    if (warm.color) warm.color.lerp(new T.Color(0xd98a3a), 0.28);
    if (warm.emissive) {
      warm.emissive.set(0x8a4510);
      warm.emissiveIntensity = 0.5;
    }
    cache.set(material, warm);
    return warm;
  }

  function setSelected(id) {
    if (selectedId === id) return;

    selectedMaterials.forEach(function (entry) {
      entry.mesh.material = entry.material;
    });
    selectedMaterials = [];
    selectedId = id;

    if (!woods[id]) return;
    var cache = new Map();
    woods[id].traverse(function (object) {
      if (!object.isMesh || !object.material) return;
      selectedMaterials.push({ mesh: object, material: object.material });
      object.material = Array.isArray(object.material)
        ? object.material.map(function (m) { return warmMaterial(m, cache); })
        : warmMaterial(object.material, cache);
    });
  }

  function clearMarker() {
    if (!marker) return;
    scene.remove(marker);
    marker.traverse(function (object) {
      if (object.geometry) object.geometry.dispose();
      if (object.material) object.material.dispose();
    });
    marker = null;
  }

  function fit(immediate) {
    scene.updateMatrixWorld(true);
    var box = new T.Box3();
    ids.forEach(function (id) {
      box.expandByObject(woods[id]);
    });
    if (box.isEmpty()) return;

    var center = box.getCenter(new T.Vector3());
    camera.updateMatrixWorld();
    var right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    var up = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    var back = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 2);
    var tanV = Math.tan(T.MathUtils.degToRad(camera.fov || 45) / 2);
    var tanH = tanV * camera.aspect;
    var distance = homeDistance;

    for (var x = 0; x < 2; x++) {
      for (var y = 0; y < 2; y++) {
        for (var z = 0; z < 2; z++) {
          var corner = new T.Vector3(
            x ? box.max.x : box.min.x,
            y ? box.max.y : box.min.y,
            z ? box.max.z : box.min.z
          ).sub(center);
          var towardCamera = corner.dot(back);
          distance = Math.max(
            distance,
            Math.abs(corner.dot(right)) / tanH + towardCamera,
            Math.abs(corner.dot(up)) / tanV + towardCamera
          );
        }
      }
    }
    orbit.frame(center, distance * 1.08, immediate);
  }

  function resize() {
    var width = Math.max(1, canvas.clientWidth || canvas.width || 1);
    var height = Math.max(1, canvas.clientHeight || canvas.height || 1);
    if (renderer.setPixelRatio) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    }
    if (renderer.setSize) renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (hasUpdated) fit(false);
  }

  function update(positions, removed, selected, axis) {
    if (stopMotion) { stopMotion(); stopMotion = null; }
    clearMarker();
    restorePreview();
    var reframe = !hasUpdated || ids.some(function (id) {
      return !!removedIds[id] !== isRemoved(removed, id);
    });

    ids.forEach(function (id) {
      var anchor = read(positions, id);
      if (anchor) anchors[id] = [anchor[0], anchor[1], anchor[2]];
      removedIds[id] = isRemoved(removed, id);
      restPositions[id].copy(dataToThree(anchors[id]));
    });

    placeRemoved();
    ids.forEach(function (id) {
      woods[id].position.copy(restPositions[id]);
    });
    setSelected(selected);
    if (reframe) fit(!hasUpdated);
    hasUpdated = true;
  }

  function travel(id, before, axis, sign, kind) {
    var others = new T.Box3();
    ids.forEach(function (other) {
      if (other !== id && !removedIds[other]) others.expandByObject(woods[other]);
    });
    stopMotion = animateJoineryMove(woods[id], dataToThree(before), axisVector(axis, sign),
      restPositions[id], others, kind);
  }

  function preview(id, axis, signedUnits) {
    if (!woods[id]) return;
    restorePreview();
    if (!signedUnits) return;

    woods[id].position
      .copy(dataToThree(anchors[id]))
      .add(axisVector(axis, signedUnits));
    previewing = id;
  }

  function blocked(id, other, cell, axis, sign) {
    var c = Array.isArray(cell) ? cell : [cell.x, cell.y, cell.z];
    var i = axisIndex(axis);
    var direction = sign < 0 ? -1 : 1;
    var center = [c[0] + 0.5, c[1] + 0.5, c[2] + 0.5];
    center[i] -= 0.5 * direction;

    var target = dataToThree(center);
    var normal = axisVector(axis, direction);
    clearMarker();

    marker = new T.Mesh(
      new T.RingGeometry(0.27, 0.42, 40),
      new T.MeshBasicMaterial({
        color: 0xff5a1f,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.96,
        depthTest: false,
        depthWrite: false,
        toneMapped: false
      })
    );
    marker.position.copy(target);
    marker.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal);
    marker.renderOrder = 999;
    scene.add(marker);
    orbit.contact(target, normal);
  }

  function home() {
    if (hasUpdated) fit(true);
    else orbit.frame(homeTarget, homeDistance, true);
  }

  resize();
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) {
    new ResizeObserver(resize).observe(canvas);
  }

  function render() {
    requestAnimationFrame(render);
    orbit.tick();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(render);

  return {
    update: update,
    preview: preview,
    travel: travel,
    blocked: blocked,
    home: home
  };
};
