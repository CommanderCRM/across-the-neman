import { sovetsk } from './sovetsk.js';
import { farmland, relief } from './landscape.js';
import dairy from '../assets/dairy.json';
import sovetskBlocks from '../assets/sovetsk.json';
import data from '../assets/route.json';
import * as T from 'three';

const { path, houses, roads } = data;
const clamp = T.MathUtils.clamp;
const mix = T.MathUtils.lerp;
const PI = Math.PI;
const dist = Math.hypot;

function smooth(index, column, radius) {
  let sum = 0;
  let totalWeight = 0;
  for (let offset = -radius; offset <= radius; offset++) {
    const weight = radius + 1 - Math.abs(offset);
    sum += path[clamp(index + offset, 0, path.length - 1)][column] * weight;
    totalWeight += weight;
  }
  return sum / totalWeight;
}

// Source path rows contain x, y and a cross-section of elevation samples.
const sampleStep = 5;
const leadIn = 100;
const elevationColumn = 12;
const sampleCellSize = 60;
const sampleKeyStride = 1000;
const grid = new Map();
const cell = (x, y) =>
  Math.floor(x / sampleCellSize) * sampleKeyStride + Math.floor(y / sampleCellSize);
const routeSamples = path.map((r, i) => {
  const s = i * sampleStep - leadIn;
  const n = s > 800 && s < 1120 ? 7 : s > 3580 ? 5 : s > 2880 && s < 2990 ? 3 : 2;
  const x = smooth(i, 0, n);
  const y = smooth(i, 1, n);
  let h = smooth(i, elevationColumn, 12);
  h = mix(6 + (h - 6) * 0.47, h, T.MathUtils.smoothstep(s, 1220, 1520));
  // Match the compressed rise and descent to the valley without a second crest.
  const approach =
    10.1 + 3.5 * T.MathUtils.smoothstep(s, 395, 690) - 8 * T.MathUtils.smoothstep(s, 745, 1200);
  h = mix(
    h,
    approach,
    T.MathUtils.smoothstep(s, 295, 400) * (1 - T.MathUtils.smoothstep(s, 1180, 1300)),
  );
  h = mix(h, 10.5, clamp(Math.min((s - 2270) / 210, (3090 - s) / 200), 0, 1));
  h = mix(h, 11.8, T.MathUtils.smoothstep(s, 3850, 3950));
  // A single level junction slab for both overlapping road ribbons at Mikytai.
  h = mix(
    h,
    10.03,
    T.MathUtils.smoothstep(s, 865, 934) * (1 - T.MathUtils.smoothstep(s, 995, 1150)),
  );
  const a = { x, y, h, s, r };
  const key = cell(x, y);
  if (!grid.has(key)) {
    grid.set(key, []);
  }
  grid.get(key).push(a);
  return a;
});
for (let j = 0; j < 4; j++) {
  const heights = routeSamples.map((a, i) =>
    i > 0 && i < routeSamples.length - 1
      ? (routeSamples[i - 1].h + 2 * a.h + routeSamples[i + 1].h) / 4
      : a.h,
  );
  routeSamples.forEach((a, i) => (a.h = heights[i]));
}

function at(s) {
  const i = clamp(s / sampleStep + leadIn / sampleStep, 0, routeSamples.length - 1.001);
  const a = routeSamples[Math.floor(i)];
  const b = routeSamples[Math.floor(i) + 1];
  return { x: mix(a.x, b.x, i % 1), y: mix(a.y, b.y, i % 1), h: mix(a.h, b.h, i % 1) };
}

// Station s follows the compressed road. Positive offset is to the right.
function pos(station, offset = 0) {
  const center = at(station);
  const ahead = at(station + 3);
  const behind = at(station - 3);
  const t = Math.atan2(ahead.x - behind.x, ahead.y - behind.y);
  return { x: center.x + offset * Math.cos(t), y: center.y - offset * Math.sin(t), h: center.h, t };
}

function near(x, y) {
  let bestSquared = 1000000000;
  let closest;
  const originCell = cell(x, y);
  for (let ring = 0; ring <= 10; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) {
          continue;
        }
        const samples = grid.get(originCell + i * sampleKeyStride + j);
        if (samples) {
          for (const sample of samples) {
            const distanceSquared = (x - sample.x) ** 2 + (y - sample.y) ** 2;
            if (distanceSquared < bestSquared) {
              bestSquared = distanceSquared;
              closest = sample;
            }
          }
        }
      }
    }
    if (bestSquared < (sampleCellSize * ring) ** 2) {
      break;
    }
  }
  return [closest, Math.sqrt(bestSquared)];
}

function river(x, y) {
  return 0.525 * x + 0.851 * y + 375 + 7 * Math.sin(x / 110);
}

function ground(x, y) {
  const [road, distance] = near(x, y);
  const h = elevation(x, y, road, distance) + farmland(road, distance) * relief(x, y);
  // Blend across the divide between the river bank and the inland grid.
  if (x < -560 || y < -950 || !road) {
    return h;
  }
  const boundary = Math.max(-460 - x, x - 1640, -860 - y, y - 230);
  const city = mix(road.h, 11.8, T.MathUtils.smoothstep(distance, 5, 55)) - 0.4;
  return mix(
    h,
    city,
    (1 - T.MathUtils.smoothstep(boundary, 0, 50)) *
      T.MathUtils.smoothstep(Math.abs(river(x, y)), 190, 255),
  );
}
function elevation(x, y, a, d) {
  if (!a) {
    return 4;
  }
  // Use one field elevation on either side of the nearest-road divide.
  const valley =
    2.45 +
    0.42 * Math.sin(x / 69) * Math.cos(y / 58) +
    8.2 * (1 - T.MathUtils.smoothstep(y, -1860, -1550));
  if (a.spur) {
    const relief = 0.9 * Math.sin(x / 58) * Math.cos(y / 74) + 1.4 * Math.sin(y / 38);
    const blend = T.MathUtils.smoothstep(d, 65, 330);
    const local =
      mix(a.h - 0.32, 10 + relief, blend) +
      relief * T.MathUtils.smoothstep(d, 12, 65) * (1 - blend);
    return mix(
      local,
      valley,
      T.MathUtils.smoothstep(d, 16, 76) * T.MathUtils.smoothstep(x, -1570, -1300),
    );
  }
  const bank = Math.abs(river(x, y));
  const j = clamp(12 + Math.round(d / 30) * (x < a.x ? -1 : 1), 2, 22);
  let h = mix(a.h - 0.4, clamp(a.r[j], 2, 36), clamp((d - 9) / 35, 0, 1));
  if (a.s < 380 || a.s > 1810) {
    h = mix(a.h - 0.36, h, clamp((d - 36) / 165, 0, 0.58));
  }
  // Across the hairpin the closest station can jump to the opposite slope.
  // Fade both sides to the same broad contour in world coordinates.
  if (a.s < 1500) {
    const contour =
      12.2 -
      7 * T.MathUtils.smoothstep(y, -1920, -1660) +
      0.67 * Math.sin(x / 69) * Math.cos(y / 58);
    const local = mix(a.h - 0.31, contour, T.MathUtils.smoothstep(d, 9, 83));
    h = mix(h, local, 1 - T.MathUtils.smoothstep(a.s, 1170, 1500));
  }
  const ditch =
    T.MathUtils.smoothstep(a.s, 1100, 1250) * (1 - T.MathUtils.smoothstep(a.s, 1910, 2050));
  h -= ditch * 1.35 * T.MathUtils.smoothstep(d, 8, 19);
  // Suppress isolated high samples on the east floodplain. Preserve the roadbed.
  const left = (a.x - x) * 0.87 + (y - a.y) * 0.49;
  const field =
    T.MathUtils.smoothstep(left, 10, 42) *
    T.MathUtils.smoothstep(a.s, 944, 1000) *
    (1 - T.MathUtils.smoothstep(a.s, 1810, 1970));
  const slope = mix(a.h - 0.4, valley, T.MathUtils.smoothstep(d, 10, 52));
  h = mix(h, slope, field);
  if (a.s > 2260 && bank < 197) {
    h = mix(-2, h, clamp((bank - 149) / 48, 0, 1));
  }
  return h;
}

const offices = [
  {
    key: 'postLT',
    company: 'Lietuvos paštas',
    s: 418,
    d: 1,
    name: 'Pagėgiai',
    street: 'Vilniaus g. 26',
    title: 'LIETUVOS PAŠTAS',
    color: '#126258',
  },
  {
    key: 'postRU',
    company: 'Почта России',
    s: 4032,
    d: -1,
    name: 'Советск',
    street: 'Победы, 12',
    title: 'ПОЧТА   238750',
    color: '#274875',
  },
];
const blocks = [];
const edges = [];
const bins = new Map();
const nodes = [];
const mainRoad = [];
const branches = [];

// Local lateral and forward offsets in the road frame. Render as (x, h, -y).
function xy(a, u, z) {
  return {
    x: a.x + u * Math.cos(a.t) + z * Math.sin(a.t),
    y: a.y - u * Math.sin(a.t) + z * Math.cos(a.t),
    h: a.h,
  };
}

function localXY(a, p) {
  const x = p.x - a.x;
  const y = p.y - a.y;
  return [x * Math.cos(a.t) - y * Math.sin(a.t), y * Math.cos(a.t) + x * Math.sin(a.t)];
}

function roadScale(station) {
  return station >= 560 && station < 1812 ? 1 + ((1812 - 418) * (1 / 0.21 - 1)) / (1812 - 560) : 1;
}

function node(p) {
  p.id = nodes.length;
  p.adj = [];
  nodes.push(p);
  return p;
}

function edge(a, b, r, main = false, driveRadius = r) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = dist(dx, dy);
  if (l < 0.01) {
    return;
  }
  // Keep the physical road width for scenery. Only the driving envelope includes shoulders.
  const link = { a, b, dx, dy, l, r, main, driveRadius };
  edges.push(link);
  link.scale = main ? roadScale(a.s) : 1;
  const costMetres = b.spur ? b.metres - (a.metres || 0) : l * link.scale;
  a.adj.push([b, costMetres]);
  b.adj.push([a, costMetres]);
  for (
    let i = Math.floor((Math.min(a.x, b.x) - r - 6) / 20);
    i <= Math.floor((Math.max(a.x, b.x) + r + 6) / 20);
    i++
  ) {
    for (
      let j = Math.floor((Math.min(a.y, b.y) - r - 6) / 20);
      j <= Math.floor((Math.max(a.y, b.y) + r + 6) / 20);
      j++
    ) {
      const k = i * 10000 + j;
      if (!bins.has(k)) {
        bins.set(k, []);
      }
      bins.get(k).push(link);
    }
  }
  return link;
}

function roadCells(x, y) {
  return bins.get(Math.floor(x / 20) * 10000 + Math.floor(y / 20)) || [];
}

function segment(e, x, y) {
  const u = clamp(((x - e.a.x) * e.dx + (y - e.a.y) * e.dy) / (e.l * e.l), 0, 1);
  return [dist(x - e.a.x - u * e.dx, y - e.a.y - u * e.dy), u];
}

function nearest(p) {
  let closest;
  let fraction;
  let distance = Infinity;
  for (const candidate of roadCells(p.x, p.y)) {
    const [gap, projection] = segment(candidate, p.x, p.y);
    if (gap < distance) {
      closest = candidate;
      distance = gap;
      fraction = projection;
    }
  }
  return {
    e: closest,
    u: fraction,
    d: distance,
    h: mix(closest.a.h, closest.b.h, fraction),
    s: mix(closest.a.s, closest.b.s, fraction),
  };
}

for (let i = -50; i <= 4260; i += 2) {
  const b = node({ ...pos(i), s: i });
  if (mainRoad.length) {
    const gate = Math.min(Math.abs(i - 2380), Math.abs(i - 2919)) < 15;
    const bridge = i > 2480 && i < 2890;
    const r = gate ? 3.88 : bridge ? 4.18 : (i > 0 && i < 700) || i > 2970 ? 4.35 : 4.55;
    const limit = gate || bridge ? r : i >= 560 && i < 1830 ? 7.5 : 6.3;
    edge(mainRoad.at(-1), b, r, true, limit);
  }
  mainRoad.push(b);
}
const routeAt = (i) => mainRoad[Math.round((i + 50) / 2)];
for (const o of offices) {
  o.a = routeAt(o.s);
  o.stop = node({ ...xy(o.a, 12 * o.d, 0), s: o.s });
  edge(o.a, o.stop, 6.6);
}

function branch(i, list, end) {
  let a = routeAt(i);
  const line = [a];
  for (const [x, y] of list) {
    const [n, d] = near(x, y);
    const z = ground(x, y);
    if (!n || d > 152) {
      break;
    }
    const b = node({ x, y, h: mix(a.h, z + 0.18, T.MathUtils.smoothstep(d, 4, 26)), s: i });
    edge(a, b, 3.8, false, 6.1);
    line.push(b);
    a = b;
  }
  if (end !== undefined) {
    edge(a, routeAt(end), 3.8, false, 6.1);
    line.push(routeAt(end));
  }
  branches.push(line);
}

branch(0, roads[2][1].slice(1, 4));
branch(0, roads[256][1].slice(1, 3));
// Ease into the return street without the original 1.3 m corner at the verge.
branch(504, [
  [-596.1, -2046.1],
  [-597, -2048.5],
  [-597, -2051],
  [-595, -2060],
  ...roads[255][1].slice(3, 6),
]);
const returnStreet = branches.at(-1);
branch(552, [
  [-588, -1976],
  [-572, -1961],
]);
branch(562, [[-580, -1953]]);
for (const [i, d, l] of [
  [168, 1, 25],
  [352, 1, 16],
  [382, -1, 50],
]) {
  const p = pos(i, d * l);
  branch(i, [[p.x, p.y]]);
}
// Sodų g. meets the return street at its near edge, with no dead-end barrier.
const junction = returnStreet[5];
const start = routeAt(438);
const end = node({ ...junction, id: undefined, adj: [], s: 438 });
edge(start, end, 3.8, false, 6.1);
end.adj.push([junction, 0]);
junction.adj.push([end, 0]);
branches.push([start, end]);
// Both jobs share the same graph. s remains the A12 junction station on side roads.
const farm = [routeAt(720)];
const east = [routeAt(956)];

function extend(line, x, y, h, metres) {
  const a = line.at(-1);
  const l = dist(x - a.x, y - a.y);
  const b = node({ x, y, h, s: a.s, spur: true, metres, along: (a.along || 0) + l });
  edge(a, b, line === farm ? 3.5 : 4.1, false, 7);
  const e = edges.at(-1);
  e.scale = (metres - (a.metres || 0)) / l;
  if (line === east) {
    const key = cell(x, y);
    if (!grid.has(key)) {
      grid.set(key, []);
    }
    grid.get(key).push(b);
  }
  line.push(b);
}

for (let z = 3; z <= 180; z += 3) {
  const a = farm[0];
  const p = xy(a, -z, 9 * Math.sin(z / 34) ** 2);
  extend(farm, p.x, p.y, a.h + 0.7 * T.MathUtils.smoothstep(z, 5, 120), z);
}
const origin = east[0];
for (const [x, y, h, m] of dairy.path.slice(1)) {
  const height = origin.h + (h - dairy.path[0][2]) * 0.44 * T.MathUtils.smoothstep(m, 60, 460);
  extend(east, origin.x + x, origin.y + y, height, m);
}
for (const line of [farm, east]) {
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i + 1] || line[i];
    line[i].t = Math.atan2(b.x - a.x, b.y - a.y);
  }
}
const dairies = [
  {
    key: 'farm',
    icon: 'M',
    company: 'Pieno ūkis',
    name: 'Pagėgiai',
    street: 'Pieno ūkis',
    a: farm.at(-10),
    d: 1,
  },
  {
    key: 'plant',
    icon: 'M',
    company: 'Vilkyškių pieninė',
    name: 'Vilkyškiai',
    street: 'Pieninė',
    a: east.at(-1),
    d: -1,
  },
];
for (const o of dairies) {
  o.stop = node({ ...xy(o.a, 17 * o.d, 0), s: o.a.s });
  edge(o.a, o.stop, 8, false, 8);
  // Pump cabinet on the same side as the hose in dairy.js.
  addBlock(
    [
      [2.98, 18.48],
      [4.1, 18.48],
      [4.1, 19.41],
      [2.98, 19.41],
    ].map(([x, u]) => {
      const p = xy(o.a, u * o.d, -x * o.d);
      return [p.x, p.y];
    }),
  );
  addBlock(
    [
      [-15, 23],
      [15, 23],
      [15, 39],
      [-15, 39],
    ].map(([z, u]) => {
      const p = xy(o.a, u * o.d, z);
      return [p.x, p.y];
    }),
  );
}
// Continue Prano Lukošaičio g. past the gate so the turn is reversible.
const gate = dairies[1].a;
for (let i = 3; i <= 66; i += 3) {
  const q = xy(gate, 0, i);
  extend(east, q.x, q.y, gate.h, gate.metres + i);
  east.at(-1).t = gate.t;
}
export const { streets, yards } = sovetsk({ node, edge, routeAt, branches, xy, addBlock });
const stops = [...offices, ...dairies, ...yards];

// Check long facade edges too. A corner-only check can miss a cross street.
function inStreet(p) {
  return p.some(([x, y], i) => {
    const [u, v] = p[(i + 1) % p.length];
    const steps = Math.max(1, Math.ceil(dist(x - u, y - v) / 3));
    for (let j = 0; j < steps; j++) {
      const X = mix(x, u, j / steps);
      const Y = mix(y, v, j / steps);
      if (roadCells(X, Y).some((e) => segment(e, X, Y)[0] < e.r + (e.street ? 2.55 : 0.55))) {
        return true;
      }
      if (
        yards.some((o) => {
          const [side, z] = localXY(o.a, { x: X, y: Y });
          return (
            side * o.d > 0 && side * o.d < o.depth + 19 && Math.abs(z) < Math.max(16, o.radius + 12)
          );
        })
      ) {
        return true;
      }
    }
    return false;
  });
}

function surfaceHeight(x, y) {
  let h = ground(x, y);
  for (const e of roadCells(x, y)) {
    if (e.main) {
      continue;
    }
    const [d, u] = segment(e, x, y);
    if (d < e.r + 8) {
      h = Math.min(h, mix(e.a.h, e.b.h, u) - 0.26);
    }
  }
  return h;
}

function addBlock(p) {
  const xs = p.map((a) => a[0]);
  const ys = p.map((a) => a[1]);
  blocks.push({
    p,
    x0: Math.min(...xs) - 5,
    x1: Math.max(...xs) + 5,
    y0: Math.min(...ys) - 5,
    y1: Math.max(...ys) + 5,
  });
}

// Facades on the new streets face their own block, independent of the
// station used by the main route for terrain and progress.
const cityLinks = edges.filter((e) => e.street);
export function frontage(x, y) {
  let [q, d] = near(x, y);
  if (x < -560 || y < -950) {
    return [q, d];
  }
  for (const link of cityLinks) {
    const [gap, f] = segment(link, x, y);
    if (gap < d) {
      d = gap;
      q = { x: link.a.x + link.dx * f, y: link.a.y + link.dy * f, s: link.a.s };
    }
  }
  return [q, d];
}
const sites = [];
for (const [levels, p] of [...houses, ...sovetskBlocks]) {
  if (Math.abs(p[0][0] - 897.36) < 0.2 && Math.abs(p[0][1] + 144.7) < 0.2) {
    continue;
  }
  if (Math.abs(p[0][0] + 499.3) < 0.2 && Math.abs(p[0][1] + 2103.7) < 0.2) {
    continue;
  }
  let x = 0;
  let y = 0;
  for (const corner of p) {
    x += corner[0] / p.length;
    y += corner[1] / p.length;
  }
  const [a, d] = near(x, y);
  if (
    !a ||
    // The modelled postal annex occupies part of an OSM block.
    offices.some((o) => {
      const [u, z] = localXY(o.a, { x, y });
      return o.d < 0 && Math.abs(z - 17) < 10 && Math.abs(u * o.d - 19.5) < 10;
    }) ||
    inStreet(p) ||
    (d > 420 && frontage(x, y)[1] > 105) ||
    d < 9 ||
    Math.abs(river(x, y)) < 189 ||
    p.some(([X, Y]) => near(X, Y)[1] < 6.9) ||
    (a.s > 2250 && a.s < 2960 && d < 27)
  ) {
    continue;
  }
  if (
    dist(x - farm.at(-10).x, y - farm.at(-10).y) < 85 ||
    p.some(([x, y]) => roadCells(x, y).some((e) => e.b.spur && segment(e, x, y)[0] < 9))
  ) {
    continue;
  }
  addBlock(p);
  sites.push({ x, y, p, levels, d: frontage(x, y)[1], station: a.s });
}
for (const polygon of dairy.homes) {
  const p = polygon.map(([x, y]) => [x + origin.x, y + origin.y]);
  const x = p.reduce((s, v) => s + v[0], 0) / p.length;
  const y = p.reduce((s, v) => s + v[1], 0) / p.length;
  if (
    inStreet(p) ||
    dist(x - gate.x, y - gate.y) < 100 ||
    p.some(([u, v]) => near(u, v)[1] < 12) ||
    near(x, y)[1] < 14
  ) {
    continue;
  }
  if (Math.max(...p.map(([u, v]) => dist(u - x, v - y))) > 30) {
    continue;
  }
  addBlock(p);
  sites.push({ x, y, p, levels: 1, d: near(x, y)[1], station: 956 });
}
for (const { a, d } of offices) {
  const footprint = function (x, z, w, l) {
    const poly = [];
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const p = xy(a, d * (z + (j * l) / 2), -d * (x + (i * w) / 2));
      poly.push([p.x, p.y]);
    }
    addBlock(poly);
  };
  footprint(0, 24, d === 1 ? 25 : 22, 12);
  if (d === -1) {
    footprint(17, 19.5, 20, 21);
    footprint(-8.6, 13.5, 3.2, 9);
  }
}
// Shared geometry for meshes, atlas footprints and field access.
const rural = [];

function homestead(a, offset, width, depth, station) {
  const center = xy(a, offset, 0);
  const d = Math.sign(offset);
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([u, v]) => {
    const p = xy(a, offset + (u * width) / 2, (v * depth) / 2);
    return [p.x, p.y];
  });
  addBlock(corners);
  const door = xy(a, offset - (d * width) / 2, 0);
  rural.push({
    a,
    offset,
    width,
    depth,
    station,
    center,
    drive: [
      [a.x, a.y],
      [door.x, door.y],
    ],
  });
}

for (const s of [1420, 1720]) {
  for (const offset of [-56, 65]) {
    homestead(pos(s), offset, 13, 8, s);
  }
}
for (const i of [118, 321, 508, 532, 553, 1060, 1255, 1413, 1480]) {
  homestead(east[i], (i % 2 ? 1 : -1) * (29 + (i % 38)), 16 + (i % 20), 10);
}
export {
  rural,
  farm,
  east,
  dairies,
  stops,
  clamp,
  mix,
  PI,
  dist,
  cell,
  routeSamples as P,
  at,
  pos,
  near,
  river,
  ground,
  offices,
  blocks,
  nodes,
  mainRoad,
  branches,
  xy,
  localXY,
  roadScale,
  roadCells,
  nearest,
  routeAt,
  segment,
  surfaceHeight,
  sites,
};

// Match the exact one-metre vertices of the main ribbon. Subsequent
// sections share the bisector of each bend, including their height and UV.
function exitSections(line) {
  const origin = line[0];
  const side = Math.sign(localXY(origin, line[1])[0]);
  const rows = [];
  const point = (p, h = p.h) => [p.x, h, -p.y];
  const mouth = [];
  for (let i = -4; i <= 4; i++) {
    mouth.push(point(pos(origin.s - side * i, side * 4.1)));
  }
  rows.push(mouth);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const c = line[i + 1];
    const dir = (p, q) => Math.atan2(q.x - p.x, q.y - p.y);
    const t = dir(a, b);
    const turn = c ? dir(b, c) - t : 0;
    const half = Math.atan2(Math.sin(turn), Math.cos(turn)) / 2;
    const row = [];
    for (let j = -4; j <= 4; j++) {
      const p = xy({ ...b, t: t + half }, (j * 0.95) / Math.cos(half), 0);
      if (origin.s === 438) {
        // The near curb of the cross street follows the two adjacent segments.
        const k = j < 0 ? 6 : 4;
        const next = returnStreet[k];
        const heading = k === 6 ? dir(junction, next) : dir(next, junction);
        const along = localXY({ ...junction, t: heading }, p)[1];
        const q = xy({ ...junction, t: heading }, -3.8, along);
        row.push(
          point(
            q,
            mix(
              junction.h,
              next.h,
              Math.abs(along) / dist(next.x - junction.x, next.y - junction.y),
            ),
          ),
        );
      } else {
        row.push(point(p));
      }
    }
    rows.push(row);
  }
  return rows;
}

export { exitSections };
