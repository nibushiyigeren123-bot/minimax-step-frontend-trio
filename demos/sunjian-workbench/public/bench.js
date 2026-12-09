window.makeJoineryBench = function (canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd9d2c4);

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 100);
  camera.aspect = (canvas.clientWidth || canvas.width) / (canvas.clientHeight || canvas.height);
  camera.position.set(8.4, 3.5, 3.9);
  camera.lookAt(3, 0.15, -2);

  scene.add(new THREE.HemisphereLight(0xfff4e2, 0x8f8676, 1.35));

  const sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
  sun.position.set(-1, 13, 9);
  sun.target.position.set(7, -0.5, -2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -13;
  sun.shadow.camera.right = sun.shadow.camera.top = 13;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 42;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  const tray = dressJoineryBench(scene);
  return { renderer, scene, camera, tray };
};
