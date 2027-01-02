import { streets, routeAt, xy, mix, stops, east, farm, branches, mainRoad } from './network.js';

// Closed figure eight. The same junction occurs twice, once on each road.
// All positions, speeds and clearances use local metres and seconds.
export const junction = routeAt(3866);
const braking = 4.2;
const print = stops.find((o) => o.key === 'print').a;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const bearing = (a, b) => Math.atan2(b.x - a.x, b.y - a.y);
const interpolate = (a, b, u) => ({
  x: mix(a.x, b.x, u),
  y: mix(a.y, b.y, u),
  h: mix(a.h, b.h, u),
});
function circuit() {
  const street = (name) => streets.find((line) => line.street === name);
  const bauman = streets.find((line) => line.includes(print));
  const tal = street('Талаха');
  const kom = street('Комсомольская');
  const school = street('Школьная');
  const karl = street('Карла Либкнехта');
  const gon = street('Гончарова');
  const main = [];
  for (let s = 3940; s > 3794; s -= 6) {
    main.push(routeAt(s));
  }
  return [
    ...tal,
    ...kom.slice(-3),
    ...school.slice(1, 3),
    ...karl.slice(2, 4).reverse(),
    ...gon.slice(0, 3).reverse(),
    ...main,
    ...bauman.slice().reverse(),
  ];
}

function lane(nodes, route = 'centre', open = false) {
  // Round the centreline before shifting to the right. This keeps both
  // directions concentric even on the tight turn at the print shop.
  const path = [];
  const point = (i) => nodes[(i + nodes.length) % nodes.length];
  for (let i = 0; i < nodes.length; i++) {
    const a = point(i - 1);
    const b = point(i);
    const c = point(i + 1);
    const limit = roadSpeed(b);
    if (open && (i === 0 || i === nodes.length - 1)) {
      const t = i === 0 ? bearing(b, c) : bearing(a, b);
      path.push({ ...xy({ ...b, t }, 1.82, 0), t, limit });
      continue;
    }
    const length = Math.min(8, dist(a, b) * 0.46, dist(b, c) * 0.46);
    const start = interpolate(b, a, length / dist(a, b));
    const end = interpolate(b, c, length / dist(b, c));
    const steps = Math.abs(Math.sin(bearing(a, b) - bearing(b, c))) < 0.08 ? 2 : 16;
    for (let n = 0; n < steps; n++) {
      const u = n / steps;
      const from = interpolate(start, b, u);
      const to = interpolate(b, end, u);
      const t = bearing(from, to);
      path.push({ ...xy({ ...interpolate(from, to, u), t }, 1.82, 0), t, limit });
    }
  }
  let total = 0;
  let main;
  let side;
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    p.s = total;
    if (open && i === path.length - 1) {
      p.turn = 0;
      break;
    }
    const q = path[(i + 1) % path.length];
    const l = dist(p, q);
    p.turn = Math.atan2(Math.sin(q.t - p.t), Math.cos(q.t - p.t));
    p.limit = Math.min(p.limit, Math.sqrt((2.6 * l) / Math.max(0.00001, Math.abs(p.turn))));
    total += l;
  }
  function at(s) {
    if (open && s >= total) {
      return { ...path.at(-1) };
    }
    s = open ? Math.max(s, 0) : ((s % total) + total) % total;
    let lo = 0;
    let hi = path.length;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (path[m].s <= s) {
        lo = m;
      } else {
        hi = m;
      }
    }
    const a = path[lo];
    const b = path[hi % path.length];
    const u = (s - a.s) / ((b.s || total) - a.s);
    return { ...interpolate(a, b, u), t: a.t + u * a.turn, limit: a.limit };
  }
  for (let s = 0; route === 'centre' && s < total; s += 0.25) {
    const p = at(s);
    if (dist(p, junction) > 4) {
      continue;
    }
    const onMain = Math.abs(Math.cos(p.t)) > 0.7;
    const prev = onMain ? main : side;
    if (prev === undefined || dist(p, junction) < dist(at(prev), junction)) {
      if (onMain) {
        main = s;
      } else {
        side = s;
      }
    }
  }
  // Back-propagate curve speed limits once along the closed lane.
  // Two passes cover the seam between the last and first metre.
  const limits = Float32Array.from({ length: Math.ceil(total) }, (_, i) => at(i).limit);
  for (let i = 2 * limits.length - 1; i >= 0; i--) {
    const j = i % limits.length;
    const next = open && j === limits.length - 1 ? limits[j] : limits[(j + 1) % limits.length];
    limits[j] = Math.min(limits[j], Math.sqrt(next * next + 2 * braking));
  }
  // Attach the closest lane station to each junction encounter. A
  // circuit may visit the same physical node on two different headings.
  const crossings = [];
  const samples = new Map();
  for (let s = 0; s < total; s += 2) {
    const p = at(s);
    for (const node of junctions) {
      const distance = dist(p, node);
      if (distance > 6) {
        continue;
      }
      let entry = samples.get(node);
      if (!entry || s - entry.s > 15) {
        entry = { node, s, distance };
        crossings.push(entry);
        samples.set(node, entry);
      }
      if (distance < entry.distance) {
        Object.assign(entry, { s, distance });
      }
    }
  }
  for (const entry of crossings) {
    const from = at(entry.s - 10);
    const to = at(entry.s + 10);
    entry.t = from.t;
    entry.turn = Math.atan2(Math.sin(to.t - from.t), Math.cos(to.t - from.t));
    entry.priority = Math.abs(Math.cos(entry.t - entry.node.t)) > 0.8;
  }
  return { at, total, main, side, limits, open, route, crossings };
}

const trunk = new Set(mainRoad);
const eastern = new Set(east.slice(1));
function roadSpeed(node) {
  if (eastern.has(node)) {
    const d = node.along;
    return (d > 1850 && d < 2750) || d > east.at(-1).along - 980 ? 10 : 17;
  }
  if (!trunk.has(node)) {
    return 10;
  }
  if (node.s >= 2300 && node.s <= 2970) {
    return 7.5;
  }
  return node.s > 600 && node.s < 1860 ? 16 : 10;
}
const junctions = [438, 504, 720, 956, 3020, 3376, 3634, 3783, 3866, 3958, 4178].map(routeAt);
for (const line of streets) {
  for (const p of line) {
    if (
      junctions.some((j) => dist(p, j) < 24) ||
      p.adj.length < 3 ||
      stops.some((o) => o.a === p)
    ) {
      continue;
    }
    const i = line.indexOf(p);
    const t = bearing(line[Math.max(i - 1, 0)], line[Math.min(i + 1, line.length - 1)]);
    junctions.push({ x: p.x, y: p.y, h: p.h, t });
  }
}
const nodes = circuit();
export const lanes = [lane(nodes), lane(nodes.slice().reverse())];

const trunkSection = (start, end) =>
  mainRoad.filter(
    (p) =>
      p.s >= start &&
      p.s <= end &&
      (p.s === start || p.s === end || (p.s % 6 === 0 && p.s > start + 8 && p.s < end - 8)),
  );
const byName = (name) => streets.filter((line) => line.street === name);
const [gagarin, station] = byName('Гагарина');
const [west] = byName('Мамина-Сибиряка');
const [park] = byName('Карла Либкнехта');
const [gon] = byName('Гончарова');
const [school] = byName('Школьная');
const [kom] = byName('Комсомольская');
const [student] = byName('Студенческая');
const [shev] = byName('Шевченко');
const [market] = byName('Тимирязева');
const [red] = byName('Красная');
const [nevsky] = byName('Александра Невского');
const [rail] = byName('Вокзальная');
const returnStreet = branches.find((line) => line[0] === routeAt(504));
const spur = east.filter((p, i) => i === 0 || (i > 4 && i % 3 === 0) || i === east.length - 1);
function pair(route, points, open = true) {
  return [lane(points, route, open), lane(points.slice().reverse(), route, open)];
}
export const routes = [
  ...lanes,
  ...pair('A12', trunkSection(-42, 4248)),
  ...pair('141', [
    ...farm
      .slice()
      .reverse()
      .filter((p, i) => i % 5 === 0),
    ...trunkSection(738, 956),
    ...spur.slice(1),
  ]),
  ...pair('station', [
    ...red.slice().reverse(),
    ...market.slice(0, -1).reverse(),
    ...shev.slice(0, -1).reverse(),
    ...trunkSection(3040, 3634),
    ...gagarin.slice(1),
    ...station.slice(1),
    ...nevsky.slice(1),
    ...rail.slice(1),
  ]),
  ...pair(
    'school',
    [
      ...west,
      ...park.slice(1, 3),
      gon.at(-1),
      ...student.slice(1),
      ...school.slice(0, -1).reverse(),
      ...kom.slice(0, -1).reverse(),
      ...gagarin.slice(0, -1).reverse(),
      ...trunkSection(3392, 3618).reverse(),
    ],
    false,
  ),
  ...pair(
    'Pagegiai',
    [
      ...trunkSection(438, 504).filter((p) => p.s === 504 || p.s <= 486),
      { ...returnStreet[3], x: returnStreet[3].x - 2 },
      returnStreet[5],
    ],
    false,
  ),
];
