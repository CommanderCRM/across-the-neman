import { terrainAt } from './heights.js';
import { manifest } from './resources.js';
import gps from '../assets/gps.json';
import { Water } from 'three/addons/objects/Water.js';
import * as T from 'three';
import { branches, localXY, rural, xy, mix, PI, pos, ground } from './network.js';
import { scene } from './engine.js';
import { dark, tex, plain, rng } from './primitives.js';
import { box, mesh, beam, pole } from './shared.js';
import { plant, reeds } from './vegetation.js';
import { snow, asphalt, verge, bank } from './materials.js';

function ribbon(start, end, width, h, m, off = 0) {
  if (end - start > 96) {
    for (let i = start; i < end; i += 96) {
      ribbon(i, Math.min(end, i + 96), width, h, m, off);
    }
    return;
  }
  const v = [];
  const u = [];
  const f = [];
  for (let i = start; i <= end; i++) {
    for (const d of [-1, 1]) {
      const extra =
        m === verge ? 1.5 * T.MathUtils.smoothstep(Math.min(i - 540, 1850 - i), 0, 20) : 0;
      const p = pos(i, off + d * (width / 2 + extra));
      v.push(p.x, p.h + h, -p.y);
      u.push((d + 1) / 2, i / 13);
    }
    const k = v.length / 3;
    if (i > start) {
      f.push(k - 4, k - 3, k - 2, k - 2, k - 3, k - 1);
    }
  }
  mesh(v, u, f, m);
}

// The terrain mask lies under the raised shoulders. Bridge that gap
// with a flared gravel ramp and bury its end in the same masked surface.
for (const { a, offset, station } of rural) {
  const side = Math.sign(offset);
  const v = [];
  const uv = [];
  const faces = [];
  for (const r of [4.1, 7.5, 9, 10, 11, 12, 13, 14]) {
    for (const z of [side, -side]) {
      const p = xy(a, r * side, z * (2 + Math.max(0, 7.5 - r) * 0.36));
      const groundY = terrainAt(p.x, p.y);
      const h =
        r <= 7.5
          ? a.h + (station ? 0 : 0.012) - 0.01
          : Math.max(groundY + 0.04, mix(a.h - 0.01, groundY, (r - 7.5) / 6.5));
      v.push(p.x, r === 14 ? groundY - 0.09 : h, -p.y);
      uv.push(z === side ? 0 : 1, r / 9);
    }
    const k = v.length / 3;
    if (k > 2) {
      faces.push(k - 4, k - 3, k - 1, k - 4, k - 1, k - 2);
    }
  }
  mesh(v, uv, faces, verge);
}

function embankment(start, end, d) {
  const v = [];
  const uv = [];
  const faces = [];
  for (let i = start; i <= end; i++) {
    const width = 6 + 1.5 * T.MathUtils.smoothstep(Math.min(i - 540, 1850 - i), 0, 20);
    const outer = pos(i, d * (width + 5));
    const drop = Math.min(-0.24, terrainAt(outer.x, outer.y) - outer.h - 0.36);
    for (let j = 0; j <= 2; j++) {
      const p = pos(i, d * (width + j * 2.5));
      const k = v.length / 3;
      v.push(p.x, p.h + mix(-0.07, drop, j === 1 ? 0.36 : j / 2), -p.y);
      uv.push(p.x / 29, p.y / 29);
      if (i > start && j) {
        faces.push(k - 4, k - 3, k, k, k - 1, k - 4);
      }
    }
  }
  mesh(v, uv, faces, snow);
}

for (const [start, end] of [
  [-75, 2485],
  [2891, 4270],
]) {
  for (const d of [-1, 1]) {
    for (let i = start; i < end; i += 96) {
      embankment(i, Math.min(end, i + 96), d);
    }
  }
}
ribbon(-75, 4270, 8.2, 0, asphalt);
ribbon(-75, 4270, 12, -0.07, verge);
for (const d of [-1, 1]) {
  ribbon(2486, 2891, 1.2, 0.1, plain(0xb9b8b2), d * 4.8);
}
const waveMap = tex(512, 512, (g) => {
  const pixels = g.createImageData(512, 512);
  for (let i = 0; i < 512; i++) {
    for (let j = 0; j < 512; j++) {
      const x = (i * PI) / 256;
      const y = (j * PI) / 256;
      const k = (i + j * 512) * 4;
      pixels.data.set(
        [
          128 + 13 * Math.sin(13 * x + 5 * y + 3 * Math.sin(9 * y)) + 6 * Math.cos(21 * x - 11 * y),
          128 +
            18 * Math.cos(28 * y + 4 * x + Math.sin(8 * x) * 2 + Math.cos(17 * x + 12 * y) * 1.5) +
            11 * Math.cos(y * 41 + 8 * x + Math.sin(13 * y - 11 * x) * 3),
          252,
          255,
        ],
        k,
      );
    }
  }
  g.putImageData(pixels, 0, 0);
});
waveMap.colorSpace = T.NoColorSpace;
const riverPlane = new Water(new T.PlaneGeometry(2000, 335), {
  textureWidth: 512,
  textureHeight: 384,
  waterNormals: waveMap,
  waterColor: 0x264452,
  sunColor: 0xfff1de,
  sunDirection: new T.Vector3(0.8, 0.45, -0.65).normalize(),
  distortionScale: 1.55,
  fog: true,
});
// Reuse the projected mirror texture between updates. Rebuild immediately
// on a camera change, teleport or change to the sky.
const reflect = riverPlane.onBeforeRender;
const reflectedAt = new T.Vector3();
const direction = new T.Quaternion();
const skyColor = new T.Color();
let reflectedTime = -Infinity;
riverPlane.onBeforeRender = function (renderer, world, camera) {
  const now = this.userData.clock;
  if (
    now - reflectedTime < 1 / 24 &&
    camera.position.distanceToSquared(reflectedAt) < 4 &&
    camera.quaternion.angleTo(direction) < 0.06 &&
    skyColor.equals(world.fog.color)
  ) {
    this.material.uniforms.eye.value.copy(camera.position);
    return;
  }
  reflectedTime = now;
  reflectedAt.copy(camera.position);
  direction.copy(camera.quaternion);
  skyColor.copy(world.fog.color);
  const before = renderer.info.render.calls;
  reflect.call(this, renderer, world, camera);
  this.userData.mirrorCalls = renderer.info.render.calls - before;
};
riverPlane.rotation.order = 'YXZ';
riverPlane.rotation.x = -PI / 2;
riverPlane.rotation.y = -0.553;
riverPlane.position.set(0, 1.75, 441);
riverPlane.material.uniforms.size.value = 3.3;
scene.add(riverPlane);
const flatRiver = new T.Mesh(
  riverPlane.geometry,
  new T.MeshStandardMaterial({
    color: 0x688190,
    roughness: 0.36,
    metalness: 0.18,
    normalMap: waveMap,
    normalScale: new T.Vector2(0.29, 0.29),
  }),
);
flatRiver.position.copy(riverPlane.position);
flatRiver.quaternion.copy(riverPlane.quaternion);
scene.add(flatRiver);
waveMap.repeat.set(78, 13);
const ice = new T.InstancedMesh(
  new T.CylinderGeometry(0.49, 0.53, 0.105, 7),
  new T.MeshStandardMaterial({ color: 0xd9e5e9, roughness: 0.58 }),
  126,
);
const slab = new T.Object3D();
for (let i = 0; i < 126; i++) {
  const u = Math.sin(i * 74.93) * 238;
  const r = (i % 2 ? 1 : -1) * (110 + 42 * Math.abs(Math.sin(i * 31.23)));
  slab.position.set(0.851 * u + 0.525 * r, 1.77, 441 + 0.525 * u - 0.851 * r);
  slab.scale.set(1.4 + 3.1 * Math.abs(Math.cos(i * 456)), 1, 1 + 2.35 * Math.abs(Math.sin(i * 32)));
  slab.rotation.y = i * 3.48;
  slab.updateMatrix();
  ice.setMatrixAt(i, slab.matrix);
}
scene.add(ice);
const mouths = branches.map(([a, b]) => [a.s, Math.sign(localXY(a, b)[0])]);
for (const d of [-1, 1]) {
  const v = [];
  const u = [];
  const f = [];
  for (let i = -42; i < 3950; i++) {
    const city = i < 390 || i > 1880;
    const skip =
      Math.abs(i - 1420) < 5 ||
      Math.abs(i - 1720) < 5 ||
      Math.abs(i - 720) < 7 ||
      city ||
      Math.abs(i - 418) < 13 ||
      manifest.openings.main.some(([s, side, r]) => side === d && Math.abs(s - i) <= r + 1) ||
      mouths.some(([s, side]) => side === d && Math.abs(i - s) <= 6) ||
      gps.cross.some(([t, e, w]) => e === d && Math.abs(i - t) < w / 2 + 3) ||
      (i > 2220 && i < 2990) ||
      (i > 3570 && i < 3700) ||
      (i > 920 && i < 1020);
    const k = v.length / 3;
    const h = skip
      ? -0.85
      : (city ? 0.1 : 0.22) *
        (0.68 + 0.46 * Math.sin(i * 0.22) + 0.35 * Math.cos(i * 0.085) + rng() * 0.29);
    for (let j = 0; j < 4; j++) {
      const p = pos(i, d * ([4.32, 4.91, 5.63, 6.45][j] + rng() * 0.24));
      v.push(p.x, p.h + [-0.096, h * 0.74, h, -0.69][j], -p.y);
      u.push(j * 0.087, i / 13);
      if (i > -42 && j > 0) {
        const l = k + j;
        f.push(l - 5, l - 4, l, l, l - 1, l - 5);
      }
    }
    if (!skip && i % 2 === 0 && rng() < (city ? 0.12 : 0.65)) {
      const p = pos(i, d * (6.3 + rng() * 3.4));
      const base = ground(p.x, p.y);
      for (let j = 0; j < 3; j++) {
        const reedHeight = 0.24 + rng() * 0.53;
        plant(
          reeds,
          p.x,
          base + 0.43 * reedHeight,
          -p.y,
          reedHeight * 1.55,
          reedHeight,
          j * 1.1,
          0.08,
        );
      }
    }
  }
  mesh(v, u, f, bank);
}
for (let i = -40; i < 3950; i += 4) {
  if (
    i === 720 ||
    (i > 3590 && i < 3680) ||
    i > 3880 ||
    (i > 925 && i < 1015) ||
    (i > 2220 && i < 2990)
  ) {
    continue;
  }
  for (const d of [-1, 1]) {
    if (
      i % 40 === 0 &&
      i > 455 &&
      i < 1810 &&
      !mouths.some(([s, side]) => side === d && Math.abs(i - s) <= 6)
    ) {
      pole(i, d * 5.2, 0.96, 0.13, 0xe5e2d9);
      pole(i, d * 5.2, 0.18, 0.14, 0x272829, 0.64);
    }
  }
}
const powerLine = [];
for (let s = 45; s <= 2205; s += 45) {
  if (s !== 720) {
    powerLine.push(s === 495 ? 486 : s === 540 ? 532 : s);
  }
}
for (let index = 0; index < powerLine.length - 1; index++) {
  const i = powerLine[index];
  pole(i, -9, 9, 0.21, 0x69625b, -1);
  const a = pos(i, -9);
  box(scene, dark, a.x, a.h + 7.65, -a.y, 2.4, 0.1, 0.13);
  for (const j of [-0.9, 0, 0.9]) {
    const b = pos(powerLine[index + 1], -9);
    for (let k = 0; k < 6; k++) {
      const q = k / 6;
      const r = (k + 1) / 6;
      beam(
        mix(a.x, b.x, q) + j,
        mix(a.h, b.h, q) + 7.8 - Math.sin(q * PI),
        -mix(a.y, b.y, q),
        mix(a.x, b.x, r) + j,
        mix(a.h, b.h, r) + 7.8 - Math.sin(r * PI),
        -mix(a.y, b.y, r),
        0.028,
        0x292a2c,
      );
    }
  }
}
export { snow, ribbon, riverPlane, ice, flatRiver, waveMap };
