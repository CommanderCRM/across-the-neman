import * as T from 'three';
import { PI, dist, near, ground, roadCells, segment } from './network.js';
import { scene } from './engine.js';
import { tex, rng } from './primitives.js';
import { maps } from './resources.js';

const bareGeo = new T.CylinderGeometry(0.13, 0.5, 1, 3, 1, true);
const twigGeo = new T.PlaneGeometry(1, 1);
const trunkGeo = new T.CylinderGeometry(0.13, 0.5, 1, 7);
const bark = new T.MeshLambertMaterial({ map: maps.bark_willow_Diffuse });

function card(draw) {
  const map = tex(
    512,
    512,
    (c) => {
      c.clearRect(0, 0, 512, 512);
      draw(c);
    },
    false,
  );
  return new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.31,
    alphaToCoverage: false,
  });
}

const twigs = [0, 1, 2].map((n) =>
  card((c) => {
    c.lineCap = 'round';
    function branch(x, y, angle, len, w, level) {
      const u = x + len * Math.sin(angle);
      const v = y - len * Math.cos(angle);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.strokeStyle = level > 1 ? '#514740' : '#6b5b54';
      c.lineWidth = w;
      c.stroke();
      if (level < 1) {
        return;
      }
      const a = angle * (n === 1 ? 0.59 : 0.88);
      branch(
        u,
        v,
        a + (rng() - 0.5) * 0.49,
        len * (0.68 + rng() * 0.13),
        Math.max(1.25, w * 0.68),
        level - 1,
      );
      for (const d of level % 2 ? [-1, 1] : [rng() > 0.5 ? 1 : -1]) {
        const f = 0.44 + rng() * 0.56;
        branch(
          x + (u - x) * f,
          y + (v - y) * f,
          a + d * (0.22 + rng() * 0.64),
          len * (0.52 + rng() * 0.28),
          Math.max(1.1, w * 0.52),
          level - 1,
        );
      }
    }
    branch(256, 512, 0, 134, 10, 5);
  }),
);
const fir = card((c) => {
  c.strokeStyle = '#39352d';
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(256, 510);
  c.lineTo(256, 27);
  c.stroke();
  for (let i = 0; i < 190; i++) {
    // Boughs share tiers, leaving gaps between the lower whorls.
    const tier = Math.floor(i / 10);
    const y = 402 - tier * 20.8 + Math.sin(i * 4.3) * 5;
    const r = (y * 0.42 + 4) * (0.54 + rng() * 0.44 + 0.17 * Math.sin(tier * 4.4 + (i % 2) * 2));
    const d = i % 2 ? 1 : -1;
    const H = r * (rng() * 0.23 + 0.12);
    for (let j = 0; j < 68; j++) {
      const q = rng();
      const x = 256 + d * r * q;
      const v = y + q * H - q * q * q * H * 0.55;
      c.strokeStyle = ['#354339', '#233734', '#53645c', '#45554b', '#283d32'][
        Math.floor(rng() * 5)
      ];
      c.lineWidth = 2 + rng() * 4;
      c.beginPath();
      c.moveTo(x, v);
      c.lineTo(x + d * (2 + rng() * 12), v + rng() * 16 - 3);
      c.stroke();
      if (rng() > 0.72) {
        c.fillStyle = '#bdc7c5';
        c.fillRect(x, v - 1, 4 + rng() * 10, 2 + rng() * 3);
      }
    }
  }
});
const reeds = card((c) => {
  for (let i = 0; i < 44; i++) {
    const x = 96 + rng() * 320;
    const y = 55 + rng() * 440;
    const X = x + (rng() - 0.5) * 220;
    c.strokeStyle = ['#a9906c', '#806b4f', '#b9a784', '#71624c'][i % 4];
    c.lineWidth = 1 + rng() * 4;
    c.beginPath();
    c.moveTo(x, 512);
    c.quadraticCurveTo(x, y + 130, X, y);
    c.stroke();
    if (i % 6 === 0) {
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(X, y);
      c.lineTo(X + (X - x) * 0.16, y - 36);
      c.stroke();
    }
  }
});

function planter(parent, random) {
  const forest = new Map();
  function addPlant(m, x, y, z, w, h, angle, tilt = 0, roll = 0, g = twigGeo) {
    const a = new T.Object3D();
    a.position.set(x, y, z);
    a.scale.set(w, h, w);
    a.rotation.order = 'YXZ';
    a.rotation.set(tilt, angle, roll);
    a.updateMatrix();
    const k = Math.floor(x / 160) + '/' + Math.floor(z / 160) + '/' + m.id;
    if (!forest.has(k)) {
      forest.set(k, [m, g, []]);
    }
    forest.get(k)[2].push(a.matrix);
  }
  function tree(x, y, h, beltHeight) {
    if (beltHeight !== undefined) {
      // Two crossed silhouettes and one tapered stem per distant tree.
      addPlant(bark, x, beltHeight + h * 0.25, -y, h * 0.028, h * 0.54, 0, 0, 0, trunkGeo);
      const mat = Math.sin(x / 48 + y / 33) > 0.42 ? fir : twigs[1];
      for (const a of [0, PI / 2]) {
        addPlant(mat, x, beltHeight + h * 0.58, -y, h * 0.78, h * 0.94, a + x, 0, 0);
      }
      return;
    }
    if (roadCells(x, y).some((e) => segment(e, x, y)[0] < Math.max(e.r + 2, e.driveRadius + 0.4))) {
      return;
    }
    const b = ground(x, y) - 0.51;
    const z = -y;
    const type = Math.floor(random() * 3);
    const slim = type === 1;
    const nearby = near(x, y)[1] < 36;
    if (!nearby && Math.sin(x * 0.044 + y * 0.018) > 0.51) {
      for (let j = 0; j < 3; j++) {
        addPlant(fir, x, b + h * 0.5, z, h * 0.67, h, (j * PI) / 3);
      }
      return;
    }
    const height = h * (slim ? 1.09 : 1);
    const radius = Math.min(nearby ? 2.45 : 5, height * (slim ? 0.13 : 0.21));
    addPlant(
      bark,
      x,
      b + height * 0.34,
      z,
      0.036 * height,
      height * 0.69,
      random() * 6,
      0,
      0,
      trunkGeo,
    );
    for (let i = 0; i < (nearby ? 13 : 7); i++) {
      const a = i * 2.39 + type;
      const t = i / (nearby ? 13 : 7);
      const r = radius * (0.54 + random() * 0.54) * (1 - 0.6 * t);
      const Y = b + height * (0.19 + t * 0.44);
      const X = x + Math.sin(a) * r;
      const Z = z + Math.cos(a) * r;
      const H = Y + height * (0.11 + 0.13 * random());
      const len = dist(X - x, H - Y, Z - z);
      const a1 = new T.Object3D();
      a1.position.set((x + X) / 2, (H + Y) / 2, (Z + z) / 2);
      a1.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(X - x, H - Y, Z - z).normalize(),
      );
      a1.scale.set(h * 0.013, len, h * 0.013);
      a1.updateMatrix();
      const key = Math.floor(x / 160) + '/' + Math.floor(z / 160) + '/' + bark.id;
      forest.get(key)[2].push(a1.matrix);
      if (nearby && i < 7) {
        // Fork above the first third of each main limb.
        const fork = new T.Object3D();
        const start = new T.Vector3((x + X) * 0.5, (Y + H) * 0.5, (z + Z) * 0.5);
        const end = new T.Vector3(
          X + r * 0.44 * Math.cos(a),
          H + height * 0.09,
          Z - r * 0.44 * Math.sin(a),
        );
        const delta = end.clone().sub(start);
        fork.position.lerpVectors(start, end, 0.5);
        fork.scale.set(h * 0.007, delta.length(), h * 0.007);
        fork.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
        fork.updateMatrix();
        forest.get(key)[2].push(fork.matrix);
        addPlant(
          twigs[type],
          end.x,
          end.y + height * 0.102,
          end.z,
          height * 0.26,
          height * 0.25,
          a,
        );
      }
      if (nearby && i % 2 === 0) {
        for (const j of [-1, 1]) {
          const u = x + (X - x) * 0.55;
          const v = z + (Z - z) * 0.55;
          const aa = a + 0.69 * j;
          const ww = height * 0.23;
          addPlant(
            twigs[type],
            u + Math.sin(aa) * ww * 0.25,
            Y + (H - Y) * 0.55 + ww * 0.4,
            v + Math.cos(aa) * ww * 0.25,
            ww,
            ww,
            aa - 1.57,
            0,
            -0.55,
          );
        }
      }
      const w = height * (0.36 - 0.12 * t);
      const theta = slim ? 0.23 : 0.47;
      for (let j = 0; j < (nearby ? 2 : 1); j++) {
        const rot = a - j * 1.57;
        const tilt = j ? 0 : theta;
        const roll = j ? -theta : 0;
        addPlant(
          twigs[type],
          X + Math.sin(a) * w * 0.44 * Math.sin(theta),
          H + w * 0.41 * Math.cos(theta),
          Z + Math.cos(a) * w * 0.44 * Math.sin(theta),
          w * (slim ? 0.78 : 1.04),
          w,
          rot,
          tilt,
          roll,
        );
      }
    }
  }
  function flushPlants() {
    for (const [m, g, arr] of forest.values()) {
      const a = new T.InstancedMesh(g, m, arr.length);
      arr.forEach((v, i) => a.setMatrixAt(i, v));
      a.castShadow = a.receiveShadow = true;
      if (g === trunkGeo) {
        a.userData.tree = { high: g, low: bareGeo };
      }
      parent.add(a);
    }
    forest.clear();
  }
  return { plant: addPlant, tree, finish: flushPlants };
}

const { plant, finish } = planter(scene, rng);
export { plant, finish, planter, reeds, twigs, fir, bark, twigGeo, trunkGeo, bareGeo };
