window.makeJoineryWood = function (piece) {
  var occupied = new Set();
  piece.voxels.forEach(function (v) {
    occupied.add(v[0] + ',' + v[1] + ',' + v[2]);
  });

  var parts = [
    { positions: [], normals: [], uvs: [], indices: [] }, // side
    { positions: [], normals: [], uvs: [], indices: [] }  // end
  ];

  function addFace(part, corners, normal) {
    var start = part.positions.length / 3;

    corners.forEach(function (p) {
      part.positions.push(p[0], p[1], p[2]);
      part.normals.push(normal[0], normal[1], normal[2]);

      if (normal[0] !== 0) {
        part.uvs.push(p[2] / 5, p[1] / 5);
      } else if (normal[1] !== 0) {
        part.uvs.push(p[0] / 5, p[2] / 5);
      } else {
        part.uvs.push(p[0] / 5, p[1] / 5);
      }
    });

    part.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  piece.voxels.forEach(function (v) {
    var x = v[0], y = v[1], z = v[2];
    var x0 = x, x1 = x + 1;
    var y0 = z, y1 = z + 1;
    var z0 = -y - 1, z1 = -y;
    var side = parts[0], end = parts[1];

    if (!occupied.has((x + 1) + ',' + y + ',' + z)) {
      addFace(end, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]);
    }
    if (!occupied.has((x - 1) + ',' + y + ',' + z)) {
      addFace(end, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
    }
    if (!occupied.has(x + ',' + y + ',' + (z + 1))) {
      addFace(side, [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [0, 1, 0]);
    }
    if (!occupied.has(x + ',' + y + ',' + (z - 1))) {
      addFace(side, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
    }
    if (!occupied.has(x + ',' + (y + 1) + ',' + z)) {
      addFace(side, [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], [0, 0, -1]);
    }
    if (!occupied.has(x + ',' + (y - 1) + ',' + z)) {
      addFace(side, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
    }
  });

  var positions = [], normals = [], uvs = [], indices = [];
  var geometry = new THREE.BufferGeometry();
  var offset = 0;

  parts.forEach(function (part, materialIndex) {
    Array.prototype.push.apply(positions, part.positions);
    Array.prototype.push.apply(normals, part.normals);
    Array.prototype.push.apply(uvs, part.uvs);
    part.indices.forEach(function (i) { indices.push(i + offset); });

    if (part.indices.length) {
      geometry.addGroup(indices.length - part.indices.length, part.indices.length, materialIndex);
    }
    offset += part.positions.length / 3;
  });

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  var materials = window.joineryMaterials(piece.id);
  var group = new THREE.Group();
  var mesh = new THREE.Mesh(geometry, [materials.side, materials.end]);
  mesh.castShadow = mesh.receiveShadow = true;
  var edgeGeo = new THREE.EdgesGeometry(mesh.geometry, 20);
  var edgeMat = new THREE.LineBasicMaterial({ color: 0x4a2c17, transparent: true, opacity: 0.36 });
  var edge = new THREE.LineSegments(edgeGeo, edgeMat);
  edge.raycast = function () {};
  mesh.add(edge);
  group.add(mesh);
  return group;
};
