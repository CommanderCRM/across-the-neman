import { manifest } from './resources.js';
import { rural, east, farm, dairies, xy, ground, PI, surfaceHeight } from './network.js';
import { scene } from './engine.js';
import { walk, paving } from './streets.js';
import { quad, box, group, road, mesh, drum, cube, orb, rod, consolidate } from './shared.js';
import { asphaltSide, asphalt, verge, yard, snow } from './materials.js';
import { steel, white, dark, amber, warmGlass } from './primitives.js';
import { plate } from './signage.js';

function village(i) {
  return (i >= 630 && i <= 906) || (i >= east.length - 318 && i < east.length - 38);
}

// Shared cross sections keep both shoulders joined on bends.
function pave(line, half, material) {
  if (line === east) {
    const { vertices, uv, faces } = manifest.fork;
    mesh(vertices, uv, faces, asphaltSide);
  }
  for (let i = 0, end; i < line.length - 1; i = end) {
    end = Math.min(line === east && !i ? 8 : i + 40, line.length - 1);
    for (const [inner, outer, mat] of [
      [-half, half, material],
      [-7, -half, verge],
      [half, 7, verge],
      [-12, -7, snow],
      [7, 12, snow],
    ]) {
      if (line === farm && mat === verge && inner !== -half) {
        continue;
      }
      const v = [];
      const uv = [];
      const faces = [];
      const first =
        line === east && !i ? (mat === material ? manifest.fork.join : inner < 0 ? 1 : 4) : i;
      for (let j = first; j <= end; j++) {
        // The gravel spur ends at the edge of the sealed lane.
        const a =
          line === farm && j < 2
            ? { ...xy(line[0], -4.1, 0), t: line[0].t - PI / 2, along: 4.1 }
            : line[j];
        for (const off of [inner, outer]) {
          const edge = Math.abs(off);
          const p = xy(a, line === farm && edge === 7 ? Math.sign(off) * half : off, 0);
          const h =
            edge === 12
              ? Math.min(a.h - 0.3, surfaceHeight(p.x, p.y) - 0.45)
              : a.h +
                (edge === 7
                  ? line === farm
                    ? 0
                    : -0.09
                  : mat === verge && line === east
                    ? -0.035
                    : 0.012);
          // Inside settlements the pavement covers the shoulder. Let the
          // textured terrain meet its outer curb instead of burying driveways.
          v.push(
            p.x,
            edge >= 7 && line === east && village(j)
              ? Math.min(h, surfaceHeight(p.x, p.y) - 0.35)
              : h,
            -p.y,
          );
          if (mat === snow) {
            uv.push(p.x / 29, p.y / 29);
          } else {
            uv.push(off === inner ? 0 : 1, a.along / 13);
          }
        }
        const k = v.length / 3;
        if (j > first) {
          faces.push(k - 4, k - 3, k - 1, k - 4, k - 1, k - 2);
        }
      }
      mesh(v, uv, faces, mat === asphalt && !i ? asphaltSide : mat);
    }
  }
}

pave(east, 4.1, asphalt);
pave(farm, 3.55, verge);
for (let i = 1; i < east.length - 1; i++) {
  if (!village(i) || !village(i + 1)) {
    continue;
  }
  for (const d of [-1, 1]) {
    const blocked = (j) =>
      manifest.openings.east.some(
        ([z, side, r]) =>
          side === d && Math.abs(z - (east[j].along + east[j + 1].along) / 2) < r + 1,
      );
    if (blocked(i)) {
      continue;
    }
    const key = Math.floor(i / 40) + '/' + d;
    const p = (j, u, h) => {
      const a = xy(east[j], u * d, 0);
      return [a.x, a.h + h, -a.y];
    };
    quad(
      'pavement' + key,
      walk,
      [p(i, 4.1, 0.12), p(i, 6.32, 0.12), p(i + 1, 6.32, 0.12), p(i + 1, 4.1, 0.12)],
      0.52,
      0.68,
    );
    for (const u of [4.1, 6.32]) {
      quad(
        'curb' + key,
        paving,
        [p(i, u, 0.12), p(i + 1, u, 0.12), p(i + 1, u, -0.92), p(i, u, -0.92)],
        1,
        1,
      );
    }
    for (const j of [i, i + 1]) {
      if (!village(j + (j === i ? -1 : 1)) || blocked(j === i ? i - 1 : i + 1)) {
        quad(
          'curb' + key,
          paving,
          [p(j, 4.1, 0.12), p(j, 6.32, 0.12), p(j, 6.32, -0.92), p(j, 4.1, -0.92)],
          1,
          1,
        );
      }
    }
  }
}

function local(a) {
  const root = group(scene, a.x, a.h, -a.y);
  root.rotation.y = -a.t;
  return root;
}

function board(root, text, x, w, kind = 'name') {
  const town = kind === 'town';
  for (const d of [-1, 1]) {
    box(root, steel, x + d * w * 0.31, 1, 0, 0.082, 3.05, 0.082, drum);
  }
  plate(
    root,
    text,
    x,
    2.24,
    0.105,
    w,
    0.73,
    town ? '#e7e6d9' : '#194b78',
    town ? '#282826' : '#efefdd',
    kind,
  );
}

board(road(893, 7.4), '↑  VILKYŠKIAI   13', 0, 4.1);
const exit = local(farm[39]);
exit.rotation.y += PI;
board(exit, '141   ←   VILKYŠKIAI', 5, 4.2);
for (const [i, t] of [
  [67, '141    VILKYŠKIAI   12'],
  [630, 'LUMPĖNAI'],
  [930, '141   VILKYŠKIAI    6'],
  [east.length - 318, 'VILKYŠKIAI'],
  [east.length - 65, '←   PIENINĖ'],
]) {
  board(
    local(east[i]),
    t,
    7.8,
    t.length > 12 ? 4.1 : 3.3,
    t === 'VILKYŠKIAI' || t === 'LUMPĖNAI' ? 'town' : 'name',
  );
}
for (let j = 12; j < east.length - 260; j += 14) {
  if (village(j)) {
    continue;
  }
  const a = east[j];
  for (const d of [-1, 1]) {
    if (rural.some((r) => r.a === a && Math.sign(r.offset) === d)) {
      continue;
    }
    const p = xy(a, 5.8 * d, 0);
    box(scene, white, p.x, a.h + 0.36, -p.y, 0.135, 1.08, 0.135);
    box(scene, dark, p.x, a.h + 0.69, -p.y, 0.146, 0.19, 0.146);
    box(scene, d > 0 ? amber : white, p.x, a.h + 0.69, -p.y, 0.151, 0.078, 0.151);
  }
}

// Pairs of long farm buildings, with pitched snow-covered roofs and rows of windows.
function barn(a, w, l) {
  const root = local(a);
  box(root, 0xb0a18a, 0, 1.24, 0, w, 5.2, l);
  box(root, 0x726963, 0, 0.29, 0, w + 0.1, 1, l + 0.1);
  for (const d of [-1, 1]) {
    box(root, 0xd7d5cb, 0, 4.58, d * l * 0.25, w + 1, 0.26, l * 0.56, cube, 0, d * 0.31);
    for (let x = -w / 2 + 2; x < w / 2 - 1; x += 3) {
      box(root, 0x544e42, x, 2.2, d * (l / 2 + 0.03), 1.82, 1.35, 0.14);
      box(root, 0x667074, x, 2.2, d * (l / 2 + 0.1), 1.6, 1.15, 0.06);
      box(root, 0xddd7c1, x, 2.2, d * (l / 2 + 0.15), 0.065, 1.15, 0.07);
    }
    box(root, 0x665342, d * (w / 2 + 0.03), 1.58, 0, 0.12, 3.3, 4);
  }
  consolidate(root);
}

for (const { a, station, center: p, width, depth } of rural) {
  if (!station) {
    barn({ ...p, t: a.t, h: ground(p.x, p.y) }, width, depth);
  }
}
for (const line of [east, farm]) {
  const end = local(line.at(-1));
  for (const x of [-3, 3]) {
    box(end, steel, x, 0.54, -3, 0.12, 1.28, 0.12);
  }
  for (let j = -7; j <= 7; j++) {
    box(end, j % 2 ? white : 0x9e302a, j * 0.51, 0.98, -3, 0.51, 0.28, 0.13);
  }
  consolidate(end);
}
for (let i = 0; i < 2; i++) {
  const { a, d } = dairies[i];
  const root = local(a);
  root.rotation.y -= (d * PI) / 2;
  const b = (...args) => box(root, ...args);
  const top = i ? 9.8 : 6.3;
  const green = i ? 0x466775 : 0x446455;
  b(yard, 0, -0.22, -13, 16, 0.5, 20);
  b(i ? 0xc1bba6 : 0xb29b81, 0, top / 2 - 1, -31, 30, top + 2, 16);
  b(steel, 0, 0.46, -22.95, 30, 1.04, 0.2);
  b(0xceccc2, 0, top, -31, 30.9, 0.36, 16.9);
  for (let x = -13; x <= 13; x += 3.25) {
    for (let y = 2.6; y < top - 1; y += 4) {
      if (Math.abs(x) < 4.5) {
        continue;
      }
      b(green, x, y, -22.9, 2.39, 1.93, 0.13);
      b(0x40525c, x, y, -22.81, 2.2, 1.78, 0.07);
      b(white, x, y, -22.75, 0.073, 1.78, 0.06);
      b(white, x, y + 0.31, -22.75, 2.2, 0.06, 0.06);
    }
  }
  for (const x of [-2.7, 2.7]) {
    b(amber, x, 0.055, -17, 0.14, 0.032, 10);
    b(steel, x, 1.95, -21.6, 0.18, 4, 0.18);
    b(amber, x, 0.67, -21.55, 0.28, 1.3, 0.28);
    for (const h of [0.46, 0.91]) {
      b(dark, x, h, -21.55, 0.29, 0.2, 0.29);
    }
  }
  for (const z of [-12, -22]) {
    b(amber, 0, 0.055, z, 5.51, 0.032, 0.14);
  }
  b(green, 0, 4.1, -21.6, 7.2, 0.24, 3.4);
  b(warmGlass, 0, 3.95, -21, 2.2, 0.09, 0.31);
  for (let j = 0; j < 20; j++) {
    b(j % 2 ? 0x707872 : 0x797f76, 0, 0.1 + j * 0.19, -22.84, 4.4, 0.19, 0.13);
  }
  plate(
    root,
    i ? 'VILKYŠKIŲ PIENINĖ' : 'PAGĖGIŲ ŪKIS',
    0,
    5.36,
    -22.75,
    8.73,
    1.04,
    '#28556a',
    undefined,
    'bay',
  );
  plate(
    root,
    i ? 'PIENO PRIĖMIMAS' : 'PIENO PUNKTAS',
    0,
    4.12,
    -19.81,
    4.91,
    0.64,
    '#28556a',
    undefined,
    'bay',
  );
  // Stainless transfer pipe, pump cabinet, hand wheel and hose beside the marked bay.
  b(green, 3.54, 0.99, -18.95, 1.1, 2.05, 0.91);
  b(white, 3.54, 1.42, -18.47, 0.76, 0.53, 0.07);
  for (const [u, v] of [
    [
      [3.55, 2, -19],
      [3.55, 3.4, -19],
    ],
    [
      [3.55, 3.4, -19],
      [3.55, 3.4, -23],
    ],
    [
      [3.1, 1, -19],
      [2.5, 1, -19],
    ],
  ]) {
    rod(root, steel, u, v, 0.17);
  }
  b(0xa03728, 2.6, 1.19, -19, 0.3, 0.06, 0.3, drum);
  for (let j = 0; j < 14; j++) {
    const h = (j * PI) / 7;
    const point = (t) => [3.58 + 0.45 * Math.sin(t), 0.78 + 0.54 * Math.cos(t), -18.42];
    rod(root, dark, point(h), point(h + PI / 7), 0.082);
  }
  for (const x of [-19, -25, i ? -31 : 20]) {
    const h = i ? 12 : 8;
    b(0xadb2ad, x, h * 0.5 - 1, -27, 5.2, h + 2, 5.2, drum);
    b(0xd5d4cb, x, h, -27, 5.2, 1.53, 5.2, orb);
    for (let j = 1; j < h; j += 2) {
      b(steel, x, j, -27, 5.29, 0.12, 5.29, drum);
    }
    rod(root, steel, [x, h + 0.89, -27], [x, h + 0.89, -22], 0.16);
    rod(root, steel, [x, h + 0.89, -22], [x, 0.4, -22], 0.16);
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const x = side * (8.6 + j * 2.7);
      b(steel, x, 0.64, -9, 0.15, 2.6, 0.15);
      b(0x929087, x + side * 1.35, 0.8, -9, 2.61, 1.68, 0.16);
    }
  }
  if (!i) {
    for (const z of [-42, 40]) {
      barn({ ...xy(a, 34, z), t: a.t, h: a.h }, 34, 10);
    }
  } else {
    b(0x974f39, 10, 12, -38, 2, 26, 2, drum);
    for (let h = 16; h < 26; h += 4) {
      b(white, 10, h, -38, 2.04, 1.85, 2.04, drum);
    }
  }
  consolidate(root);
}
