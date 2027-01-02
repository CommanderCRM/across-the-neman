import { bridgeJoints } from './world-config.js';
import { plate } from './signage.js';
import * as T from 'three';
import { PI, pos } from './network.js';
import {
  white,
  dark,
  red,
  blue,
  tex,
  noise,
  plain,
  rng,
  steel,
  iron,
  concrete,
  lamps,
  warmGlass,
} from './primitives.js';
import {
  cube,
  group,
  box,
  road,
  along,
  pole,
  drum,
  orb,
  fixture,
  rod,
  consolidate,
} from './shared.js';
import { ribbon } from './terrain.js';

for (const d of [-1, 1]) {
  for (let i = 2486; i < 2886; i += 4) {
    pole(i, d * 5.25, 1.18, 0.096, iron, 0.1);
    for (const h of [0.31, 0.73, 1.24]) {
      along(i, i + 4, d * 5.25, h, 0.07, iron);
    }
    for (let j = 1; j <= 9; j++) {
      pole(i + j * 0.4, d * 5.25, 0.9, 0.026, iron, 0.31);
    }
    for (const h of [-0.24, -0.91]) {
      along(i, i + 4, d * 5.19, h, 0.42, concrete);
    }
    along(i, i + 4, d * 4.86, -0.61, 0.39, iron);
    along(i, i + 4, d * 4.15, 0.12, 0.19, 0xc0beba);
    for (const h of [-1.4, -1.85]) {
      along(i, i + 4, d * 4.02, h, 0.44, d < 0 ? 0x754b36 : 0x43535b);
    }
    if (i % 8 === 6) {
      for (const y of [-0.74, -1.34, -1.93]) {
        along(i, i + 1, d * 4.05, y, 0.55, steel);
      }
    }
  }
  // Reflectors, kerb scuppers and small snow ridges along the bridge.
  for (let s = 2490; s < 2884; s += 8) {
    along(s, s + 6, d * 4.94, 0.18, 0.21, 0xc3c6c2);
    along(s, s + 0.74, d * 3.89, 0.008, 0.23, 0x494944, 0.018);
    for (let k = 0; k < 6; k++) {
      along(s + k * 0.125, s + k * 0.125 + 0.044, d * 3.89, 0.023, 0.24, iron, 0.015);
    }
    if ((s - 2490) % 24 === 0) {
      pole(s, d * 5.25, 0.34, 0.16, iron, 0.75);
      pole(s - 0.09, d * 5.25, 0.21, 0.098, d === 1 ? 0xae3727 : 0xd9d3ba, 0.815);
    }
  }
  for (let i = 2496; i < 2882; i += 38) {
    const a = road(i, d * 5.07);
    box(a, 0x596562, 0, 4.52, 0, 0.148, 9.25, 0.148, drum);
    box(a, 0x48544d, 0, 0.94, 0, 0.28, 1.9, 0.28, drum);
    rod(a, steel, [0, 8.8, 0], [-d * 1.04, 9.69, 0], 0.115);
    rod(a, steel, [-d * 1.04, 9.69, 0], [-d * 2.7, 9.86, 0], 0.103);
    rod(a, steel, [0, 8.25, 0], [-d * 1.44, 9.72, 0], 0.051);
    box(a, 0x596363, -d * 2.85, 9.84, 0, 1.48, 0.29, 0.47, orb);
    lamps.push(box(a, warmGlass, -d * 2.85, 9.73, 0, 1.31, 0.2, 0.39, orb));
  }
}
for (let span = 0; span < bridgeJoints.count; span++) {
  const i = bridgeJoints.first + span * bridgeJoints.spacing;
  const a = road(i);
  box(a, 0x96948f, 0, -5.7, 0, 11.4, 8.6, 2.52);
  for (const d of [-1, 1]) {
    box(a, concrete, d * 5.68, -5.7, 0, 2.56, 8.6, 2.56, drum);
    box(a, 0x55575a, d * 5.65, -8.7, 0, 2.69, 1.18, 2.69, drum);
  }
  box(a, 0x787975, 0, -1.68, 0, 13.4, 1.15, 3.54);
  box(a, 0x5f625e, 0, -2.32, 0, 13, 0.22, 3.21);
  box(a, dark, 0, 0.014, 0, 8.15, 0.018, 0.13);
  for (const z of [-0.12, 0.12]) {
    box(a, 0x777679, 0, 0.019, z, 8.14, 0.014, 0.063);
  }
}
ribbon(2486, 2891, 10.6, -1.2, plain(steel));
for (const d of [-1, 1]) {
  const a = road(2715, d * 4.98);
  for (let j = 0; j < 12; j++) {
    box(a, [0xe0dbcd, 0x323838][j % 2], 0, 0.15 + 0.22 * j, 0, 0.22, 0.22, 0.22);
  }
  box(a, 0x343d3a, 0, 2.7, 0, 0.3, 0.16, 0.3);
  plate(a, 'RU', 0, 2.06, 0.15, 0.57, 0.34, '#295182');
}
const portal = road(2888);
const cast = 0x42483f;
const cap = 0xbfb5a4;
const sill = 0x999184;
const granite = 0x706c67;
const stoneMap = tex(1024, 1024, (g) => {
  g.fillStyle = '#807c73';
  g.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 16; j++) {
    for (let i = -1; i < 8; i++) {
      const x = i * 128 + (j % 2) * 64;
      const y = j * 64;
      g.fillStyle = ['#b9b1a3', '#b0a898', '#b6ad9c', '#afa798', '#bdb3a3'][Math.floor(rng() * 5)];
      g.fillRect(x + 1, y + 1, 126, 62);
      g.fillStyle = '#e4dac74a';
      g.fillRect(x + 1, y + 1, 126, 2);
    }
  }
  for (let j = 0; j < 1100; j++) {
    g.fillStyle = '#4b45391a';
    g.fillRect(rng() * 1024, rng() * 1024, rng() * 8, rng() * 103);
  }
  noise(g, 1024, 1024, 244000);
});
const ashlar = new T.MeshStandardMaterial({
  map: stoneMap,
  roughness: 0.92,
  bumpMap: stoneMap,
  bumpScale: 0.07,
});
const copper = new T.MeshStandardMaterial({ color: 0x384948, metalness: 0.36, roughness: 0.64 });

function turned(a, mat, rings, y = 0) {
  return fixture(
    a,
    new T.LatheGeometry(
      rings.map(([r, h]) => new T.Vector2(r, h)),
      32,
    ),
    typeof mat === 'number' ? plain(mat) : mat,
    0,
    y,
    0,
  );
}

function polygon(a, points, deep, c, z) {
  const sh = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const geo = new T.ExtrudeGeometry(sh, { depth: deep, bevelEnabled: false });
  if (c === ashlar) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / 10, uv.getY(i) / 10);
    }
  }
  return fixture(a, geo, typeof c === 'number' ? plain(c) : c, 0, 0, z);
}

function arc(a, x, y, rx, ry, z, t, c, start = 0, end = PI) {
  const path = new T.CatmullRomCurve3(
    Array.from({ length: 29 }, (_, i) => {
      const u = start + ((end - start) * i) / 28;
      return new T.Vector3(x + rx * Math.cos(u), y + ry * Math.sin(u), z);
    }),
  );
  return fixture(a, new T.TubeGeometry(path, 34, t, 7, false), plain(c), 0, 0, 0);
}

const opening = [];
for (let j = 0; j <= 48; j++) {
  const t = (PI * j) / 48;
  opening.push([5.1 * Math.cos(t), 4.3 + 4.38 * Math.sin(t)]);
}
polygon(
  portal,
  [...opening, [-5.7, 4.3], [-5.7, 12.32], [5.7, 12.32], [5.7, 4.3]],
  4.6,
  ashlar,
  -2.3,
);
for (const d of [-1, 1]) {
  const a = group(portal, 7.36 * d, 0, 0);
  box(a, ashlar, 0, 6.69, 0, 4.53, 13.42, 4.7);
  for (const y of [0.57, 1.46, 4.28, 8.99, 11.64, 12.76, 13.22]) {
    box(a, y < 2 ? granite : sill, 0, y, 0, 4.95, y < 1 ? 1.26 : 0.29, 5.08);
    box(a, y < 1 ? granite : cap, 0, y + 0.19, 0, 5.04, 0.12, 5.2);
  }
  for (let face = 0; face < 4; face++) {
    const wall = group(a);
    wall.rotation.y = (face * PI) / 2;
    for (const X of [-1.8, 1.8]) {
      box(wall, cap, X, 7.31, 2.39, 0.4, 11.47, 0.22);
      for (let k = 0; k < 15; k++) {
        box(wall, sill, X, 1.85 + k * 0.75, 2.505, 0.46, 0.046, 0.09);
      }
    }
    for (const y of [2.77, 6.24, 10.11]) {
      const u = y === 6.24 ? 1.12 : 0.6;
      const w = y === 6.24 ? 0.52 : 0.32;
      box(wall, 0x383731, 0, y, 2.375, w * 2, u * 2, 0.1);
      arc(wall, 0, y + u, w, w, 2.44, 0.095, cap);
      box(wall, cap, 0, y - u - 0.09, 2.46, w * 2 + 0.48, 0.19, 0.3);
      for (const x of [-w, w]) {
        box(wall, cap, x, y, 2.43, 0.13, u * 2, 0.2);
      }
      for (const j of [-0.15, 0.15]) {
        box(wall, cast, j, y, 2.456, 0.04, u * 2, 0.046);
      }
    }
    for (let k = -3; k <= 3; k++) {
      box(wall, sill, k * 0.52, 12.48, 2.4, 0.22, 0.36, 0.25);
    }
  }
  turned(a, copper, [
    [2.56, 13.32],
    [2.67, 13.64],
    [2.35, 13.76],
    [2.12, 14.01],
    [1.75, 14.66],
    [1.44, 15.08],
    [1.26, 15.38],
    [1.32, 15.52],
    [0.87, 15.67],
  ]);
  turned(a, cap, [
    [1.32, 15.46],
    [1.39, 15.64],
    [1.12, 15.8],
    [1.02, 17.09],
    [1.28, 17.2],
    [1.32, 17.39],
  ]);
  for (let j = 0; j < 10; j++) {
    const q = group(a);
    q.rotation.y = j * 0.2 * PI;
    box(q, 0x343b38, 0, 16.42, 1.075, 0.32, 1.06, 0.079);
  }
  turned(a, copper, [
    [1.37, 17.36],
    [1.15, 17.58],
    [1.02, 17.92],
    [0.56, 18.42],
    [0.4, 18.81],
    [0.22, 19.1],
    [0.32, 19.21],
    [0.13, 19.5],
    [0.04, 20.23],
    [0, 20.26],
  ]);
  box(a, 0x887859, 0, 20.35, 0, 0.38, 0.38, 0.38, orb);
  box(a, cast, 0, 20.84, 0, 0.054, 0.91, 0.054);
  for (const z of [-2, 2]) {
    for (const x of [-2, 2]) {
      box(a, sill, x, 13.66, z, 0.52, 0.67, 0.52);
      box(a, cap, x, 14.11, z, 0.58, 0.67, 0.58, orb);
    }
  }
  const flank = group(portal, 11.7 * d, 0, 0);
  box(flank, ashlar, 0, 2.31, 0, 4.3, 5, 4.3);
  box(flank, granite, 0, 0.55, 0, 4.45, 1.12, 4.43);
  box(flank, cap, 0, 4.92, 0, 4.58, 0.38, 4.53);
  box(flank, 0x343a36, 0, 1.86, 2.18, 1.84, 3.75, 0.12);
  arc(flank, 0, 3.7, 1, 0.83, 2.28, 0.15, cap);
  box(flank, sill, 0, 5.56, 0, 0.97, 1, 0.97);
  box(flank, cap, 0, 6.18, 0, 1.12, 1.28, 1.12, orb);
}
for (const face of [0, PI]) {
  const a = group(portal);
  a.rotation.y = face;
  for (let k = 0; k < 33; k++) {
    const t = ((k + 0.5) * PI) / 33;
    const pts = [];
    for (const [dir, r] of [
      [-1, 0],
      [1, 0],
      [1, 0.81],
      [-1, 0.81],
    ]) {
      const z = t + dir * 0.0467;
      pts.push([(5.12 + r) * Math.cos(z), 4.3 + (4.39 + r) * Math.sin(z)]);
    }
    polygon(a, pts, 0.31, k % 3 === 0 ? 0xa9a092 : cap, 2.3);
  }
  arc(a, 0, 4.3, 5.99, 5.23, 2.54, 0.12, sill);
  arc(a, 0, 4.3, 5.19, 4.44, 2.58, 0.098, 0xcac0ae);
  for (const y of [9.78, 11.93, 12.38]) {
    box(a, cap, 0, y, 2.43, 10.55, 0.18, 0.4);
  }
  for (const d of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      box(a, granite, d * (1.9 + 0.34 * j), 11.63, 2.46, 0.16, 0.35, 0.28);
    }
    for (let j = 0; j < 4; j++) {
      arc(a, d * (2.33 + j * 0.66), 10.79, 0.43, 0.45, 2.49, 0.072, sill, PI, 2 * PI);
    }
    arc(a, d * 2.58, 12.63, 1.23, 0.8, 2.51, 0.19, cap);
    box(a, cap, d * 3.86, 12.69, 2.46, 0.52, 0.67, 0.55);
    box(a, cap, d * 3.86, 13.21, 2.46, 0.61, 0.73, 0.61, orb);
  }
  polygon(
    a,
    [
      [-2.8, 12.4],
      [-1.95, 13],
      [-1.45, 13.84],
      [0, 14.46],
      [1.45, 13.84],
      [1.95, 13],
      [2.8, 12.4],
    ],
    0.63,
    ashlar,
    1.97,
  );
  arc(a, 0, 12.52, 1.9, 1.68, 2.68, 0.22, cap);
  box(a, 0x8e8477, 0, 11.32, 2.72, 3.36, 3.62, 0.45, orb);
  box(a, 0xa69e90, 0, 11.32, 2.81, 2.92, 3.26, 0.39, orb);
  for (const d of [-1, 1]) {
    for (const y of [10.26, 12.38]) {
      box(a, cast, d * 0.69, y, 3.01, 0.072, 0.072, 0.062, orb);
    }
  }
  box(a, sill, 0, 14.48, 2.31, 0.7, 0.5, 0.75);
  box(a, cap, 0, 14.91, 2.31, 0.61, 0.64, 0.61, orb);
}
consolidate(portal);
const gates = [2380, 2919].map((s, i) => {
  const a = road(s);
  const aprons = group(a);
  aprons.rotation.y = -a.rotation.y;
  // Concrete inspection aprons beside both carriageways. Recessed
  // drainage slots and expansion seams stop at the edge of the lane.
  for (const d of [-1, 1]) {
    for (let j = -3; j <= 4; j++) {
      const s0 = s + j * 4;
      const q = pos(s0 + 2, d * 6.4);
      const panel = group(aprons, q.x - a.position.x, q.h - a.position.y, -q.y - a.position.z);
      panel.rotation.y = -q.t;
      box(panel, 0x888780, 0, -0.31, 0, 4.52, 0.59, 3.98);

      along(s0, s0 + 3.95, d * 8.64, 0.025, 0.18, 0xb7b5ab, 0.24);
      along(s0, s0 + 3.95, d * 4.61, 0.003, 0.18, 0x4c4945, 0.035);
      if (j % 2 === 0) {
        for (let k = 0; k < 8; k++) {
          along(s0 + k * 0.11, s0 + k * 0.11 + 0.047, d * 4.61, 0.026, 0.26, steel, 0.025);
        }
      }
    }
  }
  consolidate(aprons);
  const arm = group(a, 4.14, 1.08, 0);
  const staff = group(a);
  const cover = group(a);
  const metal = i ? 0x455b70 : 0x37534b;
  const paint = i ? 0xc0c1ba : 0xc6ab88;
  const glass = 0x354650;
  const alum = 0xc6c7bf;
  const len = i ? 7.5 : 15;
  if (!i) {
    for (const d of [-1, 1]) {
      box(cover, metal, 4.21 * d, 7.53, 3, 8.67, 0.27, len, cube, -d * 0.144);
      box(cover, 0xb7bfbb, 4.21 * d, 7.71, 3, 8.66, 0.08, len, cube, -d * 0.144);
      box(cover, metal, 4.21 * d, 7.52, 3 + len / 2, 8.72, 0.44, 0.2, cube, -d * 0.144);
      for (let z = -4; z <= 10; z += 2) {
        box(cover, steel, d * 4.19, 7.27, z, 8.61, 0.19, 0.11, cube, -d * 0.144);
      }
    }
    for (const z of [-3.4, 3, 9.6]) {
      box(cover, metal, 0, 6.51, z, 15.2, 0.21, 0.17);
      for (let e = -6; e <= 6; e += 2) {
        box(
          cover,
          metal,
          e,
          6.99,
          z,
          0.086,
          1.46 - Math.abs(e) * 0.125,
          0.105,
          cube,
          e % 4 ? 0.73 : -0.73,
        );
      }
    }
    for (const x of [-3, 0, 3]) {
      box(cover, metal, x, 7.23, 10.15, 0.082, 0.14, 1.04);
    }
    plate(cover, 'LIETUVOS  RESPUBLIKA', 0, 7.34, 10.69, 7.67, 0.91, '#254439', undefined, 'state');
    plate(
      cover,
      'LIETUVOS RESPUBLIKA',
      0,
      7.34,
      -4.74,
      7.67,
      0.91,
      '#254439',
      undefined,
      'state',
    ).rotation.y = PI;
    for (const x of [-3, 0, 3]) {
      box(cover, metal, x, 7.23, -4.05, 0.082, 0.14, 1.34);
    }
  } else {
    for (const d of [-1, 1]) {
      box(cover, 0x526576, d * 6.28, 5.21, 3, 4.42, 0.3, 11);
      box(cover, 0xd3cfc6, d * 6.28, 5.41, 3, 4.55, 0.12, 11.06);
      for (const z of [-1.6, 7.84]) {
        box(cover, steel, d * 7.7, 2.52, z, 0.17, 5.13, 0.17);
      }
      plate(cover, d > 0 ? 'ВЪЕЗД' : 'ВЫЕЗД', d * 6.17, 4.79, 8.57, 3.19, 0.63, '#2c4156');
    }
    box(cover, steel, 0, 6.83, -0.4, 14, 0.18, 0.21);
    box(cover, steel, 0, 7.94, -0.4, 14, 0.18, 0.21);
    for (let j = -6; j <= 6; j++) {
      box(cover, steel, j, 7.38, -0.4, 0.09, 1.52, 0.12, cube, j % 2 ? 0.74 : -0.74);
    }
    plate(
      cover,
      'РОССИЙСКАЯ ФЕДЕРАЦИЯ',
      0,
      7.39,
      -0.59,
      9.1,
      1.04,
      '#263e5a',
      undefined,
      'state',
    ).rotation.y = PI;
    plate(cover, 'РОССИЙСКАЯ  ФЕДЕРАЦИЯ', 0, 7.39, -0.21, 9.1, 1.04, '#263e5a', undefined, 'state');
  }
  for (const d of [-1, 1]) {
    for (const postZ of i ? [-0.4] : [-3.4, 9.6]) {
      box(a, metal, d * 6.92, i ? 3.91 : 3.31, postZ, 0.24, i ? 8 : 6.73, 0.24);
      box(a, 0x787874, d * 6.92, 0.47, postZ, 0.59, 1.37, 0.59);
      box(a, metal, d * 6.21, i ? 6.22 : 5.86, postZ, 2.06, 0.17, 0.18, cube, -d * 0.69);
    }
    const b = group(a, d * 5.58, 0, d === 1 ? 4.7 : 1.75);
    box(b, 0x767676, 0, -0.17, 0, 2.63, 0.73, 10.2);
    box(b, paint, 0, 1.54, 0, 2.19, 2.76, 5.22);
    box(b, metal, 0, 0.53, 0, 2.24, 0.68, 5.32);
    for (let j = 0; j < 10; j++) {
      box(b, i ? 0x99978c : 0x866d51, 0, 0.84 + j * 0.051, 0, 2.24, 0.016, 5.34);
    }
    const pane = new T.MeshStandardMaterial({
      color: i ? 0x435362 : 0x3f5152,
      metalness: 0.31,
      roughness: 0.18,
    });
    box(b, pane, 0, 1.97, 0, 2.28, 1.21, 5.36);
    for (const x of [-1.12, -0.38, 0.38, 1.12]) {
      box(b, alum, x, 1.98, 2.7, 0.044, 1.22, 0.04);
    }
    for (let windowZ = -2.63; windowZ < 2.8; windowZ += 0.88) {
      box(b, alum, 0, 1.97, windowZ, 2.31, 1.22, 0.055);
    }
    for (const h of [1.32, 2.29, 2.61]) {
      box(b, alum, 0, h, 0, 2.34, 0.056, 5.46);
    }
    box(b, steel, 0, 3.01, 0, 2.59, 0.18, 5.81);
    box(b, 0xd6d2c8, 0, 3.14, 0, 2.62, 0.1, 5.85);
    box(b, metal, -d * 1.17, 1.43, -1.85, 0.1, 2.4, 1.02);
    box(b, glass, -d * 1.24, 1.94, -1.85, 0.08, 0.92, 0.82);
    box(b, 0x8c8a83, -d * 1.31, 1.32, 0.82, 0.59, 0.09, 1.53);
    box(b, 0xe7ddc6, -d * 0.67, 1.71, 2.73, 0.43, 0.58, 0.023);
    for (let j = 0; j < 6; j++) {
      box(b, 0x615953, -d * 0.67, 1.88 - j * 0.055, 2.75, 0.31, 0.015, 0.022);
    }
    plate(b, i ? 'ТАМОЖНЯ' : 'MUITINĖ', 0, 2.77, 2.754, 1.81, 0.286, i ? '#324861' : '#325340');
    box(b, warmGlass, 0, 2.91, 2.86, 1.98, 0.052, 0.11);
    const z = i ? 8.57 : 10.58;
    if (!i) {
      for (const x of [-1, 1]) {
        box(cover, steel, d * 2.44 + x, 6.5, z - 0.11, 0.048, 0.88, 0.056);
      }
    }
    if (!i) {
      plate(cover, d === 1 ? 'IŠVYKIMAS' : 'ĮVAŽIAVIMAS', d * 2.44, 6.18, z, 3.29, 0.62, '#30484b');
    }
    for (let j = 0; j < 9; j++) {
      box(a, j % 2 ? 0x585852 : 0xc1baad, d * 4.28, 0.13, 2 + j * 1.19, 0.25, 0.24, 1.18);
    }
    for (let j = 0; j < 7; j++) {
      box(a, steel, d * 8.15, 0.88, j * 3 - 5, 0.08, 2.61, 0.08);
      if (j < 6) {
        for (const h of [0.3, 1.1, 2.04]) {
          box(a, metal, d * 8.15, h, j * 3 - 3.5, 0.064, 0.06, 3);
        }
      }
    }
  }
  for (const d of [-1, 1]) {
    const side = group(a, d * 5.36, 0, 13);
    box(side, steel, 0, 1.08, -0.14, 0.07, 2.66, 0.07);
    box(side, 0xb7b5ac, 0, 0.07, 0, 0.56, 0.47, 0.56);
    const disc = new T.CylinderGeometry(0.5, 0.5, 1, 8);
    box(side, 0xe3ddd1, 0, 2.42, 0, 0.92, 0.07, 0.92, disc, 0, PI / 2);
    box(side, 0xa82d21, 0, 2.42, 0.045, 0.84, 0.05, 0.84, disc, 0, PI / 2);
    const plaque = plate(side, 'STOP', 0, 2.42, 0.078, 0.61, 0.24, '#ae3025');
    plaque.visible = true;
    side.userData.daySign = true;
  }
  const f = group(a, 8.35, 0, 11);
  box(f, steel, 0, 4.5, 0, 0.088, 9.5, 0.088);
  (i ? [white, blue, red] : [0xd7ac39, 0x34604c, 0x9a4036]).forEach((c, j) =>
    box(f, c, 1.03, 8.84 - j * 0.41, 0, 2.06, 0.41, 0.035),
  );
  box(a, 0xa89b80, 4.14, 0.6, 0, 0.45, 1.31, 0.53);
  for (let j = 0; j < 8; j++) {
    box(arm, j % 2 ? 0xd4cdc1 : 0x9b372d, -0.257 - j * 0.514, 0, 0, 0.514, 0.109, 0.115);
  }
  box(a, steel, 4.2, 1.72, 0.41, 0.092, 3.54, 0.092);
  box(a, 0x22292c, 4.2, 3.12, 0.54, 0.42, 0.89, 0.34);
  const light = new T.MeshBasicMaterial();
  const spare = new T.MeshBasicMaterial();
  box(a, light, 4.2, 2.93, 0.74, 0.28, 0.28, 0.1, orb);
  box(a, spare, 4.2, 3.32, 0.74, 0.28, 0.28, 0.1, orb);
  for (const h of [3.51, 3.11]) {
    box(a, 0x202426, 4.2, h, 0.79, 0.38, 0.035, 0.28);
  }
  box(a, 0xd3cfc1, 2.13, 0.027, 3.12, 3.85, 0.024, 0.38);
  const coat = i ? 0x39463d : 0x394b48;
  staff.position.set(4.09, 0.14, 8.05);
  staff.rotation.y = -0.83;
  for (const d of [-1, 1]) {
    box(staff, 0x1f2827, d * 0.12, 0.43, 0, 0.17, 0.84, 0.23);
    box(staff, 0x1a1b19, d * 0.12, 0.13, 0.06, 0.21, 0.23, 0.33);
    box(staff, coat, d * 0.3, 1.26, 0, 0.16, 0.4, 0.24, cube, d * 0.14);
  }
  box(staff, coat, 0, 1.11, 0, 0.47, 0.74, 0.34);
  box(staff, 0x242624, 0, 1.05, 0, 0.49, 0.078, 0.36);
  box(staff, 0xb09272, 0, 1.66, 0, 0.28, 0.38, 0.28, orb);
  box(staff, 0x333632, 0, 1.82, 0, 0.37, 0.15, 0.37, drum);
  box(staff, 0x252828, 0, 1.79, 0.15, 0.33, 0.06, 0.21);
  const elbow = group(staff, -0.32, 1.18, 0);
  box(elbow, coat, 0, -0.17, 0, 0.16, 0.38, 0.18);
  box(elbow, 0x201e1c, 0, -0.4, 0, 0.15, 0.18, 0.17);
  const baton = group(elbow, 0, -0.41, 0.03);
  for (let j = 0; j < 6; j++) {
    box(baton, j % 2 ? 0xd4cfc5 : 0x222522, 0, 0, 0.092 * j, 0.048, 0.048, 0.094);
  }
  box(staff, coat, 0.28, 1.12, 0.14, 0.16, 0.18, 0.38);
  const blind = group(a);
  for (const d of [-1, 1]) {
    const z = d === 1 ? 4.7 : 1.75;
    box(blind, dark, d * 5.58, 1.97, z + 2.78, 2.38, 1.27, 0.1);
    box(blind, 0x6a716c, d * 4.38, 1.97, z, 0.105, 1.27, 5.24);
    for (let j = 0; j < 12; j++) {
      box(blind, 0x89908d, d * 5.58, 1.39 + j * 0.106, z + 2.86, 2.36, 0.063, 0.078);
    }
  }
  consolidate(blind);
  consolidate(cover);
  return {
    s,
    signs: a.children.filter((c) => c.userData.daySign),
    arm,
    staff,
    blind,
    elbow,
    light,
    spare,
    cover,
    angle: 0,
    timer: 0,
    ok: false,
  };
});

function office(s, d, ru) {
  const a = road(s, d);
  const width = ru ? 11 : 9;
  const len = ru ? 18 : 14;
  const top = ru ? 6.39 : 3.58;
  const cladding = ru ? 0xc1b9a5 : 0xb78764;
  const frame = ru ? 0x846956 : 0x435f53;
  box(a, cladding, 0, top * 0.5 - 0.4, 0, width, top + 0.8, len);
  box(a, granite, 0, 0.2, 0, width + 0.14, 1.1, len + 0.14);
  for (let j = 0; j < 4; j++) {
    const side = group(a);
    side.rotation.y = j * PI * 0.5;
    const w = j % 2 ? len : width;
    const z = (j % 2 ? width : len) * 0.5;
    for (let h = 1; h < top; h += 0.245) {
      box(side, ru ? 0xaea694 : 0x9b785e, 0, h, z + 0.01, w, 0.012, 0.02);
    }
    const n = Math.floor(w / 2.5);
    for (let k = 0; k < n; k++) {
      for (const y of ru ? [1.98, 4.82] : [1.93]) {
        const x = ((k + 0.5) * w) / n - w * 0.5;
        if (k === 1 && y < 3) {
          box(side, frame, x, 1.22, z + 0.08, 1.58, 2.52, 0.16);
          box(side, 0x354244, x, 1.75, z + 0.19, 1.17, 1.02, 0.08);
          box(side, frame, x, 2.72, z + 0.62, 2.19, 0.18, 1.56);
          for (let m = 0; m < 3; m++) {
            box(side, granite, x, 0.19 - 0.12 * m, z + 0.25 + m * 0.32, 1.98, 0.25, 0.6);
          }
          continue;
        }
        box(side, 0xe3dccf, x, y, z + 0.05, 1.73, 1.76, 0.14);
        box(side, (k + Math.floor(y)) % 4 ? 0x425057 : 0xb69b75, x, y, z + 0.15, 1.52, 1.55, 0.08);
        box(side, frame, x, y, z + 0.21, 0.06, 1.61, 0.08);
        box(side, frame, x, y + 0.31, z + 0.21, 1.56, 0.06, 0.08);
        box(side, 0xafa99c, x, y - 0.91, z + 0.19, 1.9, 0.12, 0.43);
      }
    }
    if (ru) {
      box(side, 0x90897f, 0, 3.32, z + 0.1, w + 0.23, 0.15, 0.25);
    }
    box(side, frame, 0, top - 0.11, z + 0.11, w + 0.15, 0.23, 0.26);
  }
  if (ru) {
    box(a, 0x787777, 0, top + 0.16, 0, width + 0.61, 0.3, len + 0.61);
    box(a, 0xc4c5c6, 0, top + 0.38, 0, width + 0.58, 0.14, len + 0.55);
  } else {
    for (const e of [-1, 1]) {
      box(a, frame, e * 2.35, top + 0.96, 0, 5.61, 0.24, len + 0.72, cube, -e * 0.41);
    }
    for (const z of [len / 2, -len / 2]) {
      polygon(
        a,
        [
          [-4.5, top],
          [0, top + 2.03],
          [4.5, top],
        ],
        0.14,
        cladding,
        z - 0.07,
      );
    }
    box(a, 0x875340, 2.7, top + 1.6, -3.3, 0.77, 3.34, 0.9);
  }
  box(a, steel, -1, top + 2.21, 0, 0.06, 5.2, 0.06);
  for (const h of [3.51, 3.98, 4.49]) {
    box(a, steel, -1, top + h, 0, 1.67, 0.045, 0.045);
  }
  plate(
    a,
    ru ? 'СОВЕТСК' : 'PANEMUNĖ',
    0,
    ru ? 3.29 : 3.11,
    len * 0.5 + 0.32,
    5.21,
    0.74,
    ru ? '#264259' : '#304c42',
  );
  consolidate(a);
}

office(2366, 14, false);
office(2916, -16, true);
for (const [s, d] of [
  [2380, 1],
  [2919, -1],
]) {
  const a = road(s);
  for (let j = 0; j < 4; j++) {
    const x = d * (9.6 + j * 2.12);
    box(a, concrete, x, 0.39, 14, 1.93, 0.75, 0.49);
    for (const k of [-0.54, 0.54]) {
      box(a, 0x444543, x + k, 0.43, 14.26, 0.24, 0.68, 0.028, cube, 0.5);
    }
  }
  for (const x of [-10.2, 10.2]) {
    box(a, steel, x, 5, 0, 0.175, 10.2, 0.175, drum);
    box(a, steel, x, 9.91, 0, 1.81, 0.12, 0.17);
    for (const e of [-1, 1]) {
      box(a, cast, x + e * 0.54, 9.57, 0, 0.58, 0.52, 0.36, cube, 0, 0.36);
      box(a, warmGlass, x + e * 0.54, 9.52, 0.19, 0.49, 0.42, 0.04, cube, 0, 0.36);
    }
  }
}
for (let i = 2250; i < 2370; i += 3) {
  pole(i, 6, 0.86, 0.12, steel);
  along(i, i + 3, 6, 0.71, 0.12, 0x848786);
}
for (const g of gates) {
  g.arm.rotation.z = -1.55;
  g.staff.visible = false;
  g.blind.visible = true;
  for (const stop of g.signs) {
    stop.visible = false;
  }
  g.spare.color.set(0x371e18);
  g.light.color.set(0x18342b);
}
