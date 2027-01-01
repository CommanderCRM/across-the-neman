import { manifest } from './resources.js';
import { sedan } from './sedan.js';
import { plate } from './signage.js';
import { stalls } from './architecture.js';
import * as T from 'three';
import { masonry, tileRoof } from './facades.js';
import {
  exitSections,
  rural,
  PI,
  dist,
  at,
  pos,
  ground,
  offices,
  branches,
  routeAt,
  localXY,
  roadCells,
  segment,
} from './network.js';
import { scene } from './engine.js';
import {
  white,
  dark,
  red,
  wood,
  amber,
  rand,
  tex,
  noise,
  mat,
  plain,
  rng,
  steel,
  lamps,
  warmGlass,
} from './primitives.js';
import { drum, cube, group, box, road, along, pole, consolidate, quad } from './shared.js';
import { asphaltSide, yard, snow } from './materials.js';

function officeBuilding(o) {
  const { d } = o;
  const lt = d === 1;
  const root = road(o.s);
  root.rotation.y -= (d * PI) / 2;
  const exterior = masonry(lt);
  const roof = tileRoof.clone();
  roof.map = tileRoof.map.clone();
  roof.map.repeat.set(4.5, 1.45);
  roof.map.needsUpdate = true;
  if (lt) {
    exterior.map.repeat.set(3.2, 1.45);
  }
  function building(x, z, w, l, top) {
    const wall = exterior;
    const trim = 0xe7d8ba;
    box(root, wall, x, top / 2 - 0.32, -z, w, top + 0.64, l);
    box(root, 0x645d56, x, 0.11, -z, w + 0.14, 0.63, l + 0.14);
    box(root, 0xbec5c8, x, top, -z, w + 0.55, 0.27, l + 0.54);
    box(root, trim, x, top - 0.45, -z, w + 0.25, 0.19, l + 0.24);
    const f = -z + l / 2;
    for (const side of [-1, 1]) {
      const corner = x + side * (w / 2 - 0.32);
      box(root, trim, corner, top / 2, f + 0.04, 0.52, top - 0.58, 0.14);
      box(root, steel, corner - side * 0.47, top / 2, f + 0.18, 0.115, top, 0.115);
      for (let k = 1; k < top; k += 2.4) {
        box(root, 0x423e37, corner - side * 0.47, k, f + 0.18, 0.17, 0.08, 0.2);
      }
      if (lt) {
        const end = new T.BufferGeometry();
        const g = x + (side * w) / 2;
        end.setAttribute(
          'position',
          new T.Float32BufferAttribute([g, top, f, g, top, f - l, g, top + 3.1, -z], 3),
        );
        end.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0.5, 0, 0.25, 0.5], 2));
        end.computeVertexNormals();
        const cap = new T.Mesh(end, exterior);
        cap.castShadow = cap.receiveShadow = true;
        root.add(cap);
        const span = l / 2 + 0.44;
        box(
          root,
          roof,
          x,
          top + 1.55,
          -z + (side * span) / 2,
          w + 0.73,
          0.19,
          Math.hypot(span, 3.1),
          cube,
          0,
          side * Math.atan2(3.1, span),
        );
      }
    }
    if (lt) {
      box(root, 0x734937, x, top + 3.12, -z, w + 0.82, 0.27, 0.25);
      for (const side of [-1, 1]) {
        box(root, exterior, x + side * 8, top + 2.6, -z + 1, 0.89, 2.7, 0.89);
        box(root, 0xbfc2bf, x + side * 8, top + 4, -z + 1, 1.12, 0.19, 1.12);
      }
    }
    // Side elevations face the street and the receiving yard.
    for (const side of [-1, 1]) {
      const wing = group(root, x + (side * w) / 2, 0, -z);
      wing.rotation.y = (side * PI) / 2;
      for (const y of [2.28, 5.75]) {
        for (let u = 1.75; u < l - 1; u += 3.18) {
          const xx = u - l / 2;
          box(wing, trim, xx, y, 0.07, 1.61, 2.06, 0.16);
          box(wing, 0x414f55, xx, y, 0.17, 1.41, 1.87, 0.07);
          box(wing, trim, xx, y, 0.23, 0.074, 1.9, 0.05);
          box(wing, trim, xx, y + 0.4, 0.23, 1.44, 0.067, 0.05);
          box(wing, 0xcac7b7, xx, y - 1.04, 0.18, 1.84, 0.12, 0.43);
        }
      }
    }
    box(root, trim, x, 4.04, f + 0.05, w, 0.17, 0.21);
    for (let j = 1.6; j < w; j += 3.2) {
      for (const y of [2.28, 5.75]) {
        if (y < top && !(z === 24 && Math.abs(x + j - w / 2) < 5.4)) {
          const u = x + j - w / 2;
          box(root, trim, u, y, f + 0.08, 1.72, 2.1, 0.19);
          box(
            root,
            [0x374247, 0x566064, 0x2d353b, 0x475159][Math.floor(j + y * 2) % 4],
            u,
            y,
            f + 0.2,
            1.46,
            1.89,
            0.1,
          );
          box(root, 0xe3e1d6, u, y - 1.08, f + 0.18, 1.97, 0.115, 0.45);
          box(root, trim, u, y + 1.11, f + 0.15, 2, 0.14, 0.31);
          if (Math.floor(j + y) % 3 !== 0) {
            box(root, 0x9d9480, u - 0.53, y - 0.31, f + 0.255, 0.33, 1.23, 0.018);
          }
          box(root, trim, u, y, f + 0.26, 0.068, 1.92, 0.05);
          box(root, trim, u, y + 0.38, f + 0.26, 1.48, 0.065, 0.05);
        }
      }
    }
  }
  building(0, 24, lt ? 25 : 22, 12, 8.35);
  if (!lt) {
    building(17, 19.5, 20, 21, 8.35);
    building(-8.6, 13.5, 3.2, 9, 8.35);
    plate(root, 'ПОЧТА', 17, 3.8, -8.77, 4.35, 0.86, '#203b5a', undefined, 'post');
    plate(root, 'улица Победы|12', 24.85, 3.48, -8.89, 2.38, 0.54, '#21446d', undefined, 'address');
    box(root, 0x384551, 17, 1.52, -8.8, 2.8, 3, 0.24);
  }
  box(root, yard, 0, -0.074, -10.9, 13.85, 0.16, 14);
  box(root, 0x273333, 0, 1.96, -17.83, 5.49, 4, 0.34);
  for (let j = 0; j < 20; j++) {
    box(root, j % 2 ? 0x788786 : 0x859391, 0, 0.19 * j + 0.14, -17.6, 5, 0.175, 0.1);
  }
  for (const x of [-2.9, 2.9]) {
    box(root, 0x30312e, x, 0.68, -16.9, 0.26, 1.42, 0.26);
    for (const y of [0.42, 0.99]) {
      box(root, amber, x, y, -16.9, 0.28, 0.24, 0.28);
    }
    box(root, amber, x, 0.032, -11.67, 0.116, 0.036, 10);
  }
  box(root, amber, 0, 0.033, -6.7, 5.92, 0.04, 0.12);
  box(root, steel, 0, 4.52, -16.65, 7.5, 0.18, 2.7);
  box(root, warmGlass, 0, 4.35, -15.58, 3.46, 0.11, 0.21);
  const enamel = lt ? '#244e40' : '#203b5a';
  plate(
    root,
    lt ? 'LIETUVOS PAŠTAS' : 'ПОЧТА  238750',
    0,
    5.86,
    -17.91,
    lt ? 7.46 : 6.62,
    1.06,
    enamel,
    undefined,
    'post',
  );
  if (lt) {
    plate(
      root,
      'Vilniaus g.|26',
      -10.08,
      3.55,
      -17.87,
      2.26,
      0.53,
      '#edefe6',
      '#252a27',
      'address',
    );
  }
  plate(root, lt ? 'SIUNTOS' : 'ПРИЁМ', 0, 4.48, -15.24, 3.48, 0.63, enamel, undefined, 'bay');
  for (let j = 0; j < 3; j++) {
    box(root, wood, 4.3 + j * 0.58, 0.56, -16, 1.04, 1.13, 1.1);
  }
  const pole2 = road(o.s + 7 * d, d * 5.45);
  box(pole2, steel, 0, 1.4, 0, 0.105, 3, 0.105);
  for (const j of [0, 1]) {
    const face = group(pole2);
    face.rotation.y = j * PI;
    plate(
      face,
      (lt ? 'PAŠTAS' : 'ПОЧТА') + ((j ? -d : d) > 0 ? '  →' : '  ←'),
      0,
      2.62,
      0.14,
      2.26,
      0.53,
      enamel,
      undefined,
      'pointer',
    );
  }
  consolidate(root);
}

const paving = plain(0x858483);
const walk = mat(
  tex(512, 512, (g) => {
    g.fillStyle = '#aaa9a1';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 512; i += 64) {
      for (let j = 0; j < 512; j += 64) {
        g.fillStyle = 'rgba(50,49,47,' + rng() * 0.17 + ')';
        g.fillRect(i, j, 63, 63);
      }
    }
    noise(g, 512, 512, 26000);
  }),
);
const junctions = [];
for (const line of branches) {
  for (const [a, b] of [
    [line[0], line[1]],
    [line.at(-1), line.at(-2)],
  ]) {
    if (a === routeAt(a.s)) {
      junctions.push([a.s, Math.sign(localXY(a, b)[0]), line.street ? 11 : 8, '']);
    }
  }
}
for (const [s, d, r] of manifest.openings.main) {
  junctions.push([s, d, 2 * r - 4, '']);
}
junctions.push(...offices.map((o) => [o.s, o.d, 16, '']));

function gap(s, d, pad = 0) {
  return junctions.some(([t, e, w]) => e === d && Math.abs(s - t) < w / 2 + 2 + pad);
}

for (const d of [-1, 1]) {
  for (const [start, end] of [
    [-45, 352],
    [1830, 2220],
    [2974, 4180],
  ]) {
    for (let i = start; i < end; i++) {
      if (gap(i, d)) {
        continue;
      }
      const a = pos(i, d * 4.22);
      const b = pos(i + 1, d * 4.22);
      const u = pos(i, d * 6.86);
      const w = pos(i + 1, d * 6.86);
      const row = (p, z) => [p.x, p.h + z, -p.y];
      quad(
        'walk' + Math.floor(i / 120),
        walk,
        [row(a, 0.116), row(u, 0.116), row(w, 0.116), row(b, 0.116)],
        0.51,
        0.25,
      );
      for (const [p, q] of [
        [a, b],
        [u, w],
      ]) {
        quad(
          'edge' + Math.floor(i / 120),
          paving,
          [row(p, -0.64), row(q, -0.64), row(q, 0.12), row(p, 0.12)],
          1,
          1,
        );
      }
      if (i === start || gap(i - 1, d)) {
        quad('cap', paving, [row(a, -0.68), row(u, -0.68), row(u, 0.116), row(a, 0.116)], 1, 1);
      }
      if (i === end - 1 || gap(i + 1, d)) {
        quad('cap', paving, [row(b, -0.68), row(w, -0.68), row(w, 0.116), row(b, 0.116)], 1, 1);
      }
      if (i % 2 === 0 && !gap(i + 1, d)) {
        along(i, i + 1.95, d * 4.22, 0.09, 0.16, 0xb5b3ad);
      }
      if (i % 3 === 0 && i < 2180 && !gap(i, d, 4) && i % 61 < 38) {
        const o = d * 8.15;
        pole(i, o, 1.58, 0.15, 0x635548, -0.45);
        for (const h of [0.3, 0.97]) {
          along(i, i + 3, o, h, 0.09, 0x695a4c);
        }
        for (let j = 0; j < 10; j++) {
          pole(i + j * 0.3, o, 1.17, 0.145, i % 2 ? 0x948275 : 0x73685e, -0.19);
        }
      }
    }
  }
}
for (const line of branches) {
  if (line[0].s < 400 || line[0].s > 600) {
    continue;
  }
  const rows = exitSections(line);
  const key = 'exit' + line[0].s;
  let offset = 0;
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1];
    const b = rows[i];
    const length = dist(b[4][0] - a[4][0], b[4][2] - a[4][2]) / 7;
    for (let j = 0; j < 8; j++) {
      quad(key, asphaltSide, [a[j], a[j + 1], b[j + 1], b[j]], 1 / 8, length, j / 8, offset);
    }
    offset += length;
  }
}
// A low snow-covered median separates the two carriageways.
{
  const edge = (s, j) => exitSections(branches.find(([a]) => a.s === s)).map((r) => r[j]);
  const left = edge(552, 0);
  const right = edge(562, 8);
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const lift = ([x, h, z]) => [x, h + 0.14, z];
  const split =
    dist(left[1][0] - left[0][0], left[1][2] - left[0][2]) /
    dist(left[2][0] - left[0][0], left[2][2] - left[0][2]);
  right.splice(1, 0, lerp(right[0], right[1], split));
  for (let i = 1; i < left.length; i++) {
    const a = left[i - 1];
    const b = right[i - 1];
    const c = right[i];
    const d = left[i];
    quad('island', snow, [a, b, c, d].map(lift), 0.1, dist(a[0] - d[0], a[2] - d[2]) / 29);
    for (const [p, q] of [[a, d], [c, b], i === 1 ? [b, a] : [d, c]]) {
      quad('kerb', paving, [p, q, lift(q), lift(p)], 1, 0.2);
    }
  }
}
for (const a of branches) {
  if (a.street) {
    continue;
  }
  if (a[0].s < 400 || a[0].s > 600) {
    for (let i = 1; i < a.length; i++) {
      const b = a[i - 1];
      const c = a[i];
      const row = (p, d) => {
        if (p === routeAt(p.s)) {
          const side = Math.sign(localXY(p, c)[0]);
          const q = pos(p.s - side * d, side * 4.1);
          return [q.x, q.h, -q.y];
        }
        const j = a.indexOf(p);
        const next = a[j + 1];
        const prev = a[j - 1];
        const start = Math.atan2(p.x - prev.x, p.y - prev.y);
        const turn = next ? Math.atan2(next.x - p.x, next.y - p.y) - start : 0;
        const half = Math.atan2(Math.sin(turn), Math.cos(turn)) / 2;
        const r = d / Math.max(0.5, Math.cos(half));
        return [p.x + r * Math.cos(start + half), p.h + 0.019, -p.y + r * Math.sin(start + half)];
      };
      quad(
        'branch' + b.id,
        asphaltSide,
        [row(b, -3.8), row(b, 3.8), row(c, 3.8), row(c, -3.8)],
        1,
        dist(c.x - b.x, c.y - b.y) / 7,
      );
    }
  }
}
for (const s of [155, 1930, 3160, 3450, 3733]) {
  const a = road(s, 8.2);
  const c = s < 2200 ? 0x4c6561 : 0x565e6a;
  box(a, 0x928e87, 0, -0.17, 0, 3.8, 0.51, 6.6);
  box(a, c, 0, 2.76, 0, 3.64, 0.18, 6.46);
  box(a, 0xbbbdbb, 0, 2.87, 0, 3.71, 0.08, 6.52);
  for (const z of [-2.93, 2.93]) {
    for (const x of [-1.46, 1.46]) {
      box(a, c, x, 1.4, z, 0.115, 2.67, 0.115);
    }
    box(a, 0x849493, 0.35, 1.33, z, 2.12, 2.18, 0.083);
  }
  box(a, 0x819194, 1.46, 1.38, 0, 0.1, 2.34, 5.95);
  box(a, 0x805a42, 0.79, 0.53, 0, 0.59, 0.14, 4.55);
  for (const z of [-1.9, 1.9]) {
    box(a, c, 0.79, 0.29, z, 0.11, 0.52, 0.52);
  }
  box(a, c, -1.69, 1.5, 4.04, 0.075, 3.3, 0.075);
  for (let j = 0; j < 2; j++) {
    const side = group(a, -1.69, 2.73, 4.04);
    side.rotation.y = j * PI;
    plate(side, s < 2400 ? 'LT' : 'RU', 0, 0, 0.112, 0.72, 1.03, '#165096', undefined, 'bus');
  }
  box(a, 0x929896, -1.69, 1.66, 4.04, 0.38, 0.53, 0.12);
  box(a, 0xd4d0b9, -1.69, 1.66, 4.112, 0.32, 0.46, 0.03);
  for (let j = 0; j < 7; j++) {
    box(a, 0x4d5656, -1.69, 1.82 - 0.048 * j, 4.134, 0.26, 0.009, 0.012);
  }
}
for (const i of [141, 326, 1915, 2055, 3080, 3190, 3434, 3760, 3880]) {
  for (let j = -5; j <= 5; j++) {
    const a = road(i);
    box(
      a,
      0xcac7b7,
      0.69 * j,
      0.024,
      0,
      0.365,
      0.012,
      3.15,
      cube,
      0,
      Math.atan((at(i + 2).h - at(i - 2).h) / 4),
    );
  }
}
for (const { station: s, offset: o } of rural) {
  if (s) {
    const a = road(s, o);
    a.position.y = ground(a.position.x, -a.position.z);
    box(a, 0x574332, -Math.sign(o) * 6.52, 1, 0, 0.1, 2.2, 1.3);
    box(a, 0x947b68, 0, 1.7, 0, 13, 4, 8);
    for (const d of [-1, 1]) {
      box(a, 0xc0beba, 0, 4.4, d * 2, 14, 0.32, 4.8, cube, 0, d * 0.37);
    }
    for (let j = -4; j <= 4; j += 4) {
      box(a, dark, j, 1.8, 4.01, 1.3, 1.6, 0.1);
    }
  }
}

function sign(s, offset, text, w, h, kind = 'name', reverse = false) {
  const root = road(s, offset);
  if (reverse) {
    root.rotation.y += PI;
  }
  const y = 1.84 + h / 2;
  // Rear frame behind the sheet, including the clamps.
  const steelGrey = 0x8c9391;
  const face = group(root, 0, y, 0);
  face.rotation.z = 0.006 * Math.sin(s);
  face.rotation.y = -0.055;
  plate(
    face,
    text,
    0,
    0,
    0,
    w,
    h,
    kind === 'town' ? '#f0efe6' : '#174e87',
    kind === 'town' ? '#191f23' : '#f5f4e8',
    kind,
  );
  for (const d of [-1, 1]) {
    const x = d * w * 0.266;
    const base = ground(root.position.x, -root.position.z) - root.position.y - 0.36;
    box(
      root,
      steelGrey,
      x,
      (base + y + 0.31 * h) / 2,
      -0.25,
      0.092,
      y + 0.31 * h - base,
      0.092,
      drum,
    );
    for (const k of [-1, 1]) {
      box(face, 0x646e6f, x, k * h * 0.29, -0.166, 0.152, 0.073, 0.29);
    }
    box(
      face,
      steelGrey,
      kind === 'arrow' ? -0.18 : 0,
      d * h * 0.29,
      -0.058,
      w - (kind === 'arrow' ? 0.78 : 0.19),
      0.056,
      0.059,
    );
  }
}

sign(36, 6.85, 'SOVETSK   9', 2.94, 0.76);
sign(314, 6.65, 'A12   /   141', 2.48, 0.68);
sign(840, 7.7, 'SOVETSK', 3.65, 1.91, 'diagram');
sign(937, 7.32, 'SOVETSK', 3.58, 0.81, 'arrow');
sign(1830, 7, 'PANEMUNĖ', 2.94, 0.8, 'town');
sign(2230, 7, 'MUITINĖ   150 m', 3.23, 0.7);
sign(2470, 6.5, 'NEMUNAS', 2.41, 0.7);
sign(3000, 6.6, 'СОВЕТСК', 2.86, 0.8, 'town');
sign(2897, -6.7, 'НЕМАН', 2.26, 0.68, 'name', true);
sign(2220, -7, 'PANEMUNĖ', 2.94, 0.8, 'town', true);
sign(591, -7, 'PAGĖGIAI', 2.82, 0.8, 'town', true);
for (let i = 0; i < 3780; i += 37) {
  if ((i > 2310 && i < 2430) || i > 3590 || (i > 390 && i < 1980) || (i > 2450 && i < 2960)) {
    continue;
  }
  if (gap(i, 1, 1) || Math.abs(i - 36) < 4 || Math.abs(i - 3000) < 5) {
    continue;
  }
  const a = road(i, 5.75);
  box(a, 0x596062, 0, 3.8, 0, 0.15, 8.2, 0.15);
  box(a, steel, -1, 7.95, 0, 2.12, 0.11, 0.14, cube, -0.23);
  lamps.push(box(a, warmGlass, -2.16, 8.11, 0, 1, 0.18, 0.4));
}
// Fixed stalls sit behind the pavement, outside the driveable shoulder.
for (const [station, name, paint] of stalls) {
  const stall = road(station, 9.25);
  stall.rotation.y -= PI / 2;
  box(stall, 0x645e52, 0, -0.17, 0, 4.52, 0.68, 2.88);
  box(stall, paint, 0, 1.45, 0, 4.25, 2.68, 2.63);
  box(stall, 0xd4c9ad, 0, 1.59, 1.35, 3.83, 1.58, 0.11);
  box(stall, 0x34414b, 0, 1.59, 1.43, 3.65, 1.42, 0.09);
  for (let j = -1; j <= 1; j++) {
    box(stall, 0xd9d3be, j * 0.92, 1.59, 1.5, 0.075, 1.43, 0.07);
  }
  for (let j = 0; j < 2; j++) {
    for (let k = 0; k < 8; k++) {
      box(
        stall,
        [0x94846c, 0x788591, 0xbfaf8f, 0x8c5346][(k + j * 3) % 4],
        k * 0.45 - 1.6,
        1.09 + j * 0.46,
        1.49,
        0.33,
        0.32,
        0.022,
      );
    }
  }
  box(stall, 0xaaa799, 0, 0.81, 1.56, 4.12, 0.11, 0.5);
  box(stall, 0x383c3e, 0, 2.93, 0.15, 4.92, 0.17, 3.52);
  box(stall, 0xd4d3cc, 0, 3.05, 0.15, 4.94, 0.09, 3.5);
  plate(stall, name, 0, 2.59, 1.51, 4, 0.5, paint, '#fff2cf', 'shop');
}
for (let i = 0; i < 36; i++) {
  const s = i < 10 ? 12 + i * 32 : i < 17 ? 1970 + (i - 10) * 38 : 3020 + (i - 17) * 39;
  if ((s > 3570 && s < 3690) || (s > 275 && s < 325)) {
    continue;
  }
  const d = rand() < 0.52 ? -1 : 1;
  const p = pos(s, d * 9.85);
  const a = road(s, d * 9.85);
  if (
    (d > 0 && stalls.some(([t]) => Math.abs(t - s) < 6)) ||
    roadCells(p.x, p.y).some((e) => !e.main && segment(e, p.x, p.y)[0] < e.r + 3) ||
    gap(s, d, 4) ||
    [155, 1930, 3160, 3450, 3733].some((t) => Math.abs(t - s) < 8)
  ) {
    continue;
  }
  a.position.y = ground(p.x, p.y);
  const c = [0x747975, 0x7d4237, 0x374651, 0xb8b3a5, 0x474440][i % 5];
  sedan(a, c);
}
for (const o of offices) {
  officeBuilding(o);
}
for (const line of branches) {
  if (line.street || line[0].s === 438) {
    continue;
  }
  const end = line.at(-1);
  const start = line.at(-2);
  const t = Math.atan2(end.x - start.x, end.y - start.y);
  const barrier = group(scene, end.x, end.h, -end.y);
  barrier.rotation.y = -t;
  for (const d of [-1, 1]) {
    box(barrier, steel, d * 2.83, 0.56, -3.85, 0.13, 1.3, 0.14);
  }
  for (let j = 0; j < 13; j++) {
    box(barrier, j % 2 ? white : red, (j - 6) * 0.54, 0.9, -3.85, 0.54, 0.27, 0.11);
  }
}
export { gap, walk, paving };
