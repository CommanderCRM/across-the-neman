import {
  white,
  dark,
  red,
  wood,
  green,
  amber,
  blue,
  steel,
  iron,
  rust,
  concrete,
  metals,
} from './palette.js';
import { seededRandom } from './random.js';
import { weatheredMetal } from './materials.js';
import * as T from 'three';
import { pos } from './network.js';

const rand = seededRandom(17);

function tex(w, h, paint, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'));
  const m = new T.CanvasTexture(c);
  m.colorSpace = T.SRGBColorSpace;
  if (repeat) {
    m.wrapS = m.wrapT = T.RepeatWrapping;
  }
  m.anisotropy = 4;
  return m;
}

function noise(c, w, h, n) {
  for (let j = 0; j < n; j++) {
    c.fillStyle = rand() < 0.52 ? '#00000012' : '#ffffff21';
    c.fillRect(rand() * w, rand() * h, rand() * 3, rand() * 2);
  }
}

function mat(map) {
  return new T.MeshLambertMaterial({ map, side: T.DoubleSide });
}

const plain = (c) => new T.MeshLambertMaterial({ color: c, side: T.DoubleSide });
const rng = seededRandom(9823);

const lamps = [];
const warmGlass = new T.MeshStandardMaterial({
  color: 0xffe6aa,
  emissive: 0xffc880,
  emissiveIntensity: 0.42,
});

function createKit(scene) {
  const cube = new T.BoxGeometry();
  const cone = new T.ConeGeometry(0.5, 1, 7);
  const wheel = new T.CylinderGeometry(0.5, 0.5, 1, 14);
  const mats = new Map();
  const batch = new Map();
  function group(parent, x = 0, y = 0, z = 0) {
    const groupRoot = new T.Group();
    parent.add(groupRoot);
    groupRoot.position.set(x, y, z);
    return groupRoot;
  }
  // Static objects in the scene share geometry and material batches. Children
  // of moving groups keep a local transform until consolidate() runs.
  function box(
    parent,
    color,
    x,
    y,
    z,
    width,
    height,
    depth,
    geometry = cube,
    rotateZ = 0,
    rotateX = 0,
  ) {
    const transform = new T.Object3D();
    transform.position.set(x, y, z);
    transform.scale.set(width, height, depth);
    transform.rotation.set(rotateX, 0, rotateZ);
    if (parent === scene && typeof color === 'number') {
      let key = Math.floor(z / 120) + '/' + Math.floor(x / 120) + '/' + geometry.id;
      if (metals.has(color)) {
        key += '/metal';
      }
      if (!batch.has(key)) {
        batch.set(key, [geometry, []]);
      }
      transform.updateMatrix();
      batch.get(key)[1].push([transform.matrix, color]);
      return;
    }
    let material = color;
    if (typeof color === 'number') {
      if (!mats.has(color)) {
        mats.set(
          color,
          metals.has(color)
            ? weatheredMetal(color)
            : new T.MeshStandardMaterial({
                color,
                roughness: color === dark ? 0.21 : 0.66,
                metalness: color === dark ? 0.37 : 0.11,
              }),
        );
      }
      material = mats.get(color);
    }
    const part = new T.Mesh(geometry, material);
    part.position.copy(transform.position);
    part.scale.copy(transform.scale);
    part.rotation.copy(transform.rotation);
    part.castShadow = part.receiveShadow = true;
    parent.add(part);
    return part;
  }
  function label(p, txt, x, y, z, w, h, bg = '#154982', fg = 'white') {
    const cv = document.createElement('canvas');
    cv.width = 768;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 256);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 9;
    ctx.strokeRect(12, 12, 744, 232);
    ctx.fillStyle = fg;
    ctx.font = 'bold 132px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, 384, 137, 694);
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return box(p, new T.MeshBasicMaterial({ map }), x, y, z, w, h, 0.06);
  }
  const roadside = new Map();
  function road(s, o = 0) {
    const section = Math.floor(s / 90);
    if (!roadside.has(section)) {
      roadside.set(section, group(scene));
    }
    const p = pos(s, o);
    const a = group(roadside.get(section), p.x, p.h, -p.y);
    a.rotation.y = -p.t;
    return a;
  }
  function mesh(vertices, uv, indices, material) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const surface = new T.Mesh(geometry, material);
    surface.receiveShadow = true;
    scene.add(surface);
    return surface;
  }
  function beam(x, y, z, X, Y, Z, w, c, l = w) {
    const a = new T.Object3D();
    a.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2);
    const dir = new T.Vector3(X - x, Y - y, Z - z);
    a.scale.set(w, dir.length() + 0.01, l);
    a.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    a.updateMatrix();
    let k = Math.floor(z / 110) + 'b' + Math.floor(x / 110);
    if (metals.has(c)) {
      k += '/metal';
    }
    if (!batch.has(k)) {
      batch.set(k, [cube, []]);
    }
    batch.get(k)[1].push([a.matrix, c]);
  }
  function along(s, t, o, h, w, c, depth = w) {
    const a = pos(s, o);
    const b = pos(t, o);
    beam(a.x, a.h + h, -a.y, b.x, b.h + h, -b.y, w, c, depth);
  }
  function pole(s, o, h, w, c, base = 0) {
    const a = pos(s, o);
    box(scene, c, a.x, a.h + base + h / 2, -a.y, w, h, w);
  }
  const walls = new Map();
  function quad(k, m, points, w, h, offset = 0, along = 0) {
    if (!walls.has(k)) {
      walls.set(k, [[], [], [], m]);
    }
    const [v, u, f] = walls.get(k);
    const n = v.length / 3;
    v.push(...points.flat());
    u.push(offset, along, offset + w, along, offset + w, along + h, offset, along + h);
    f.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const drum = new T.CylinderGeometry(0.5, 0.5, 1, 16);
  const orb = new T.SphereGeometry(0.5, 16, 12);
  function fixture(parent, geometry, material, x, y, z) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  function rod(parent, c, u, v, r) {
    const a = new T.Vector3(...u);
    const b = new T.Vector3(...v);
    const mid = a.clone().lerp(b, 0.5);
    const dir = b.sub(a);
    const obj = box(parent, c, mid.x, mid.y, mid.z, r, dir.length(), r, drum);
    obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    return obj;
  }
  function consolidate(root) {
    root.updateWorldMatrix(true, true);
    const bins = new Map();
    const inv = root.matrixWorld.clone().invert();
    root.traverseVisible((o) => {
      if (!o.isMesh || o.isInstancedMesh) {
        return;
      }
      const key = o.geometry.id + '/' + o.material.id;
      if (!bins.has(key)) {
        bins.set(key, []);
      }
      bins.get(key).push(o);
    });
    for (const arr of bins.values()) {
      if (arr.length < 3) {
        continue;
      }
      const a = new T.InstancedMesh(arr[0].geometry, arr[0].material, arr.length);
      arr.forEach((o, j) => {
        a.setMatrixAt(j, new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        o.removeFromParent();
      });
      a.castShadow = a.receiveShadow = true;
      root.add(a);
    }
  }
  function flush(onWall) {
    // All road fixtures have their final transforms and gate state at this point.
    for (const root of roadside.values()) {
      consolidate(root);
    }
    roadside.clear();
    for (const [key, args] of walls) {
      const m = mesh(...args);
      onWall?.(key, m);
      m.castShadow = true;
    }
    for (const [key, [g, arr]] of batch) {
      const m = new T.InstancedMesh(
        g,
        metals.has(arr[0][1]) ? weatheredMetal(0xffffff) : new T.MeshStandardMaterial(),
        arr.length,
      );
      m.userData.detailOnly = String(key).startsWith('front');
      if (String(key).startsWith('frontCity')) {
        m.userData.detailRange = 105;
      }
      arr.forEach(([a, c], i) => {
        m.setMatrixAt(i, a);
        m.setColorAt(i, new T.Color(c));
      });
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }
    batch.clear();
    walls.clear();
  }
  return {
    cube,
    cone,
    wheel,
    batch,
    group,
    box,
    label,
    road,
    mesh,
    beam,
    along,
    pole,
    drum,
    orb,
    fixture,
    rod,
    consolidate,
    quad,
    flush,
  };
}

export {
  white,
  dark,
  red,
  wood,
  green,
  amber,
  blue,
  rand,
  tex,
  noise,
  mat,
  plain,
  rng,
  steel,
  iron,
  rust,
  concrete,
  lamps,
  warmGlass,
  createKit,
};
