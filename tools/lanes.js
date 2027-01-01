// Bake neighbourhood cartography once. Only the original truck graph is used by GPS.
import infill from '../assets/infill.json';
import data from '../assets/route.json';
import dairy from '../assets/dairy.json';
import { rural, east, mainRoad, branches, farm, sites, blocks, river } from '../src/network.js';

const length = Math.hypot;

export function project(x, y, [u, v], [a, b]) {
  const dx = a - u;
  const dy = b - v;
  const t = Math.max(0, Math.min(1, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy || 1)));
  return [u + t * dx, v + t * dy];
}

function index() {
  const bins = new Map();
  const key = (x, y) => x * 10000 + y;
  return {
    add(x, y, u, v, r, item) {
      for (
        let i = Math.floor((Math.min(x, u) - r) / 32);
        i <= Math.floor((Math.max(x, u) + r) / 32);
        i++
      ) {
        for (
          let j = Math.floor((Math.min(y, v) - r) / 32);
          j <= Math.floor((Math.max(y, v) + r) / 32);
          j++
        ) {
          const id = key(i, j);
          if (!bins.has(id)) {
            bins.set(id, []);
          }
          bins.get(id).push(item);
        }
      }
    },
    at(x, y) {
      return bins.get(key(Math.floor(x / 32), Math.floor(y / 32))) || [];
    },
  };
}

function inside(x, y, poly) {
  let hit = false;
  let prev = poly.at(-1);
  for (const p of poly) {
    if (prev[1] > y !== p[1] > y && x < p[0] + ((prev[0] - p[0]) * (y - p[1])) / (prev[1] - p[1])) {
      hit = !hit;
    }
    prev = p;
  }
  return hit;
}

// Treat clipped ways as components. Attach streets first, then paths so a
// footpath cannot become the only connection of a service road.
export function connect(lines, roots, occupied, repair = true) {
  const net = index();
  const parent = [0];
  const options = [];
  const root = (i) => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  const cross = ([x, y], [u, v], [p, q]) => (u - x) * (q - y) - (v - y) * (p - x);
  function join(i, j) {
    const a = root(i);
    const b = root(j);
    parent[Math.max(a, b)] = Math.min(a, b);
  }
  function insert(id, w, line) {
    for (let k = 1; k < line.length; k++) {
      const a = line[k - 1];
      const b = line[k];
      if (id) {
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        for (const { i, c, d, width } of net.at(...mid)) {
          if ((i < start && root(i) !== 0) || root(i) === root(id)) {
            continue;
          }
          if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) {
            join(i, id);
            continue;
          }
          for (const [p, u, v] of [
            [a, c, d],
            [b, c, d],
            [c, a, b],
            [d, a, b],
          ]) {
            const q = project(...p, u, v);
            const distance = length(q[0] - p[0], q[1] - p[1]);
            if (distance <= (w + width) / 2) {
              join(i, id);
              break;
            }
            if (repair && distance <= 300) {
              options.push({ i, id, p, q, distance, w: w < 4 ? 2 : 4 });
            }
          }
        }
      }
      net.add(...a, ...b, 320, { i: id, c: a, d: b, width: w });
    }
  }
  for (const p of roots) {
    insert(0, 8, p);
  }
  let start = 0;
  const result = [];
  for (const paths of [false, true]) {
    const batch = lines.filter(([w]) => w < 4 === paths);
    start = parent.length;
    for (const [w, p] of batch) {
      parent.push(parent.length);
      insert(parent.length - 1, w, p);
    }
    options.sort((a, b) => a.distance - b.distance);
    const bridges = [];
    for (const { i, id, p, q, distance, w } of options) {
      if (root(i) === root(id)) {
        continue;
      }
      const dx = (q[0] - p[0]) / distance;
      const dy = (q[1] - p[1]) / distance;
      let clear = true;
      for (let z = 0; z <= distance && clear; z += 0.75) {
        for (const side of [-w / 2, 0, w / 2]) {
          const x = p[0] + dx * z - dy * side;
          const y = p[1] + dy * z + dx * side;
          if (Math.abs(river(x, y)) < 178 || occupied(x, y)) {
            clear = false;
            break;
          }
        }
      }
      if (clear) {
        join(i, id);
        bridges.push([w, [p, q], id]);
      }
    }
    options.length = 0;
    batch.forEach((line, i) => {
      if (!root(start + i)) {
        result.push(line);
      }
    });
    for (const [w, p, id] of bridges) {
      if (!root(id)) {
        result.push([w, p]);
        insert(0, w, p);
      }
    }
  }
  return result;
}

export function lanes() {
  const buildings = index();
  const links = index();
  const curbs = index();
  const lines = [];
  for (const b of blocks) {
    buildings.add(b.x0, b.y0, b.x1, b.y1, 0, b.p);
  }
  const occupied = (x, y) => buildings.at(x, y).some((p) => inside(x, y, p));
  function add(w, p, draw = true) {
    if (draw) {
      lines.push([w, p]);
    }
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1];
      const b = p[i];
      const s = { a, b, w, line: p };
      links.add(...a, ...b, 130, s);
      if (draw) {
        curbs.add(...a, ...b, 6, s);
      }
    }
  }
  const roots = [mainRoad, east, farm, ...branches].map((line) => line.map((p) => [p.x, p.y]));
  for (const line of roots) {
    add(8, line, false);
  }
  const rawLines = rural.map(({ drive }) => [4, drive]);
  // Avoid continuing clipped OSM ways across the river or beyond the modelled towns.
  for (const [w, raw] of [
    ...data.roads,
    ...infill,
    ...dairy.roads.map(([w, p]) => [w, p.map(([x, y]) => [x + east[0].x, y + east[0].y])]),
  ]) {
    let path = [];
    function close() {
      if (path.length > 1) {
        rawLines.push([w, path]);
      }
      path = [];
    }
    for (let i = 1; i < raw.length; i++) {
      const [x, y] = raw[i - 1];
      const [u, v] = raw[i];
      const n = Math.ceil(length(x - u, y - v) / 2);
      for (let j = i === 1 ? 0 : 1; j <= n; j++) {
        const a = +(x + ((u - x) * j) / n).toFixed(1);
        const b = +(y + ((v - y) * j) / n).toFixed(1);
        if (
          Math.abs(river(a, b)) < 178 ||
          (!buildings.at(a, b).length && !nearHouses(a, b)) ||
          occupied(a, b)
        ) {
          close();
          continue;
        }
        const p = [a, b];
        if (path.length > 1 && j > 1) {
          path[path.length - 1] = p;
        } else {
          path.push(p);
        }
      }
    }
    close();
  }
  const network = connect(rawLines, roots, occupied);
  const retained = new Set(network.map(([, p]) => p));
  if (rawLines.some(([, p]) => !retained.has(p))) {
    throw Error('Disconnected local street');
  }
  for (const [w, p] of network) {
    add(w, p);
  }
  // Prefer a usable doorway on a long wall over a shortcut to a corner.
  // Search in passes so that rear courtyards can share an existing approach.
  const entrances = new Map();
  const pending = new Set(sites);
  function visible(start, end) {
    const n = Math.ceil(length(start[0] - end[0], start[1] - end[1]) / 0.6);
    for (let i = 1; i <= n; i++) {
      const x = start[0] + ((end[0] - start[0]) * i) / n;
      const y = start[1] + ((end[1] - start[1]) * i) / n;
      if (occupied(x, y) || Math.abs(river(x, y)) < 170) {
        return false;
      }
    }
    return true;
  }
  for (const limit of [58, 42, 70, 95, 130]) {
    for (const site of pending) {
      const { x, y, p } = site;
      const nearby = links.at(x, y).filter((s) => limit !== 58 || s.w > 1);
      const candidates = [];
      for (let edge = 0; edge < p.length; edge++) {
        const [u, v] = p[edge];
        const [a, b] = p[(edge + 1) % p.length];
        const span = length(a - u, b - v);
        if (span < (limit >= 95 ? 1.6 : 3.1)) {
          continue;
        }
        const bays = Math.max(1, Math.round(span / 3.3));
        const t = (Math.floor(bays * 0.5) + 0.5) / bays;
        const start = [u + (a - u) * t, v + (b - v) * t];
        for (const s of nearby) {
          const end = project(...start, s.a, s.b);
          const dx = end[0] - start[0];
          const dy = end[1] - start[1];
          const d = length(dx, dy);
          if (d > limit || d < 0.01) {
            continue;
          }
          const angle = Math.abs(dx * (a - u) + dy * (b - v)) / (span * d);
          const cost = d + angle * 5 + (span < 7 ? 4 : 0) + (s.w < 4 ? 2 : 0);
          candidates.push({ start, end, d, cost, w: s.w, edge });
        }
      }
      candidates.sort((a, b) => a.cost - b.cost);
      let best = candidates.find((o) => visible(o.start, o.end));
      if (!best && limit >= 95) {
        // A dogleg around the side wall serves enclosed yards without
        // punching through the neighbouring block.
        for (const candidate of candidates.slice(0, limit === 130 ? 150 : 40)) {
          const {
            start: [x, y],
            end: [u, v],
          } = candidate;
          const corners = [];
          if (limit === 130) {
            for (const r of [4, 12, 24, 44]) {
              for (let i = 0; i < 16; i++) {
                const angle = (i * Math.PI) / 8;
                corners.push([x + r * Math.cos(angle), y + r * Math.sin(angle)]);
              }
            }
          }
          const turn = [[x, v], [u, y], ...corners].find(
            (p) =>
              length(p[0] - x, p[1] - y) > 1 &&
              length(p[0] - u, p[1] - v) > 1 &&
              visible([x, y], p) &&
              visible(p, [u, v]),
          );
          if (turn) {
            best = { ...candidate, turn };
            break;
          }
        }
      }
      if (!best) {
        continue;
      }
      const { start, end, d, w, edge } = best;
      if (d > w / 2 + 0.5) {
        add(
          1,
          (best.turn ? [start, best.turn, end] : [start, end]).map((q) =>
            q.map((v) => +v.toFixed(2)),
          ),
        );
      }
      entrances.set(site, edge);
      pending.delete(site);
    }
  }
  function clear(x, y) {
    return (
      !occupied(x, y) &&
      !rural.some(({ drive: [a, b] }) => {
        const [u, v] = project(x, y, a, b);
        return length(x - u, y - v) < 5;
      }) &&
      !curbs.at(x, y).some(({ a, b, w }) => {
        const [u, v] = project(x, y, a, b);
        return length(u - x, v - y) < w / 2 + (w >= 6 ? 1.95 : 0.65);
      })
    );
  }
  return {
    neighbours: (x, y) => curbs.at(x, y),
    lines,
    clear,
    network,
    roots,
    entrances,
    pending,
    connected: sites.length - pending.size,
  };
}

const quarters = index();
for (const { x, y } of sites) {
  quarters.add(x, y, x, y, 93, true);
}

function nearHouses(x, y) {
  return quarters.at(x, y).length > 0;
}
