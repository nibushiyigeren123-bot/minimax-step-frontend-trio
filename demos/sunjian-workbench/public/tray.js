window.dressJoineryBench = function (scene) {
  const group = new THREE.Group();
  group.name = 'joineryBenchDressing';
  scene.add(group);

  const material = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({
    color, roughness, metalness: 0
  });
  const wood = material(0xcdbd9f);
  const pale = material(0xd9cdb6);
  const mark = material(0x9a8a72, 0.95);
  const box = (w, h, d, x, y, z, mat, cast = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const TOP = -1.1, X0 = -3.4, X1 = 19.2, Z0 = -7.4, Z1 = 2.8;
  const W = X1 - X0, D = Z1 - Z0, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
  box(W, 0.3, D, CX, TOP - 0.15, CZ, wood);
  box(W - 0.7, 0.34, 0.16, CX, TOP - 0.47, Z0 + 0.38, pale);
  box(W - 0.7, 0.34, 0.16, CX, TOP - 0.47, Z1 - 0.38, pale);
  box(0.16, 0.34, D - 0.9, X0 + 0.38, TOP - 0.47, CZ, pale);
  box(0.16, 0.34, D - 0.9, X1 - 0.38, TOP - 0.47, CZ, pale);
  for (const x of [X0 + 0.42, X1 - 0.42]) for (const z of [Z0 + 0.42, Z1 - 0.42]) {
    box(0.34, 3.6, 0.34, x, TOP - 2.1, z, pale);
  }

  // 两条案边支撑：只托住原小板边缘，中间下移通道保持空置。
  for (const x of [-0.12, 6.12]) {
    box(0.16, 0.12, 3.5, x, -0.06, -2, pale);
    box(0.2, 0.08, 3.5, x, TOP + 0.04, -2, pale);
    for (const z of [-3.48, -0.52]) box(0.16, 0.98, 0.16, x, -0.61, z, pale);
    box(0.3, 0.006, 0.5, x, TOP + 0.003, -3.48, mark, false);
    box(0.3, 0.006, 0.5, x, TOP + 0.003, -0.52, mark, false);
  }

  // 案侧固定的 2×2 陈列槽：前排平件，后排立件。
  const slots = Object.freeze({
    A: Object.freeze([9.65, -0.45]),
    D: Object.freeze([15.85, -0.45]),
    B: Object.freeze([9.65, -5.80]),
    C: Object.freeze([15.85, -5.80])
  });
  for (const [x, z] of Object.values(slots)) {
    box(1.7, 0.004, 0.025, x, TOP + 0.002, z - 0.86, mark, false);
    box(1.7, 0.004, 0.025, x, TOP + 0.002, z + 0.86, mark, false);
    box(0.025, 0.004, 1.7, x - 0.86, TOP + 0.002, z, mark, false);
    box(0.025, 0.004, 1.7, x + 0.86, TOP + 0.002, z, mark, false);
  }

  // 前缘低对比刻尺。
  box(6, 0.004, 0.02, 3, TOP + 0.002, Z1 - 0.2, mark, false);
  for (let i = 0; i <= 12; i++) {
    box(0.02, 0.004, i % 2 ? 0.12 : 0.22, i * 0.5, TOP + 0.002, Z1 - 0.2 - (i % 2 ? 0.06 : 0.11), mark, false);
  }

  group.userData.tableTop = { min: [X0, TOP, Z0], max: [X1, TOP, Z1] };
  return {
    dock(id, localBounds) {
      const slot = slots[id];
      if (!slot) throw new Error('Unknown joinery dock: ' + id);
      const center = localBounds.getCenter(new THREE.Vector3());
      return new THREE.Vector3(slot[0] - center.x, TOP - localBounds.min.y, slot[1] - center.z);
    }
  };
};
