import { nodes, stops, sites, streets, roadCells, segment, localXY, xy } from '../src/network.js';
import { fleet, freeDrive } from '../src/orders.js';
import { vehicle, free } from '../src/physics.js';
import { connect } from './lanes.js';
import { terrainAt } from '../src/heights.js';

export function signedWedges({ center: [x, , z], points }) {
  return points.map(([u, , v], i) => {
    const [a, , b] = points[(i + 1) % points.length];
    return (u - x) * (z - b) - (z - v) * (a - x);
  });
}

export function inspectGraph(graph) {
  const errors = [];
  let maxGrade = 0;
  const reached = new Set([graph[0]]);
  for (const a of reached) {
    const adjacent = new Set();
    for (const [b, cost] of a.adj) {
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      // Different station references at the same physical junction can
      // share one zero-cost link. No height change is allowed across it.
      const alias = distance === 0 && cost === 0 && a.h === b.h && a.s !== b.s && a !== b;
      const grade = alias ? 0 : Math.abs(a.h - b.h) / distance;
      if (
        !Number.isFinite(grade) ||
        grade > 0.1 ||
        !Number.isFinite(cost) ||
        (!alias && cost <= 0)
      ) {
        errors.push(['grade or cost', a.id, b.id]);
      }
      if (adjacent.has(b) || !b.adj.some(([node]) => node === a)) {
        errors.push(['duplicate or asymmetric edge', a.id, b.id]);
      }
      if (Number.isFinite(grade)) {
        maxGrade = Math.max(grade, maxGrade);
      }
      reached.add(b);
      adjacent.add(b);
    }
  }
  if (reached.size !== graph.length) {
    errors.push(['unreachable nodes', graph.length - reached.size]);
  }
  return { errors, maxGradePercent: +(maxGrade * 100).toFixed(2), reachable: reached.size };
}

export function audit({ districts, works, intersections }, regions) {
  const graph = inspectGraph(nodes);
  const { errors } = graph;
  const local = connect(districts.network, districts.roots, null, false);
  if (local.length !== districts.network.length) {
    errors.push(['isolated ways', districts.network.length - local.length]);
  }
  for (const { p, x, y } of sites) {
    const hit = p.some(([a, b], i) => {
      const [u, v] = p[(i + 1) % p.length];
      const steps = Math.max(1, Math.ceil(Math.hypot(u - a, v - b) / 0.5));
      for (let j = 0; j < steps; j++) {
        const X = a + ((u - a) * j) / steps;
        const Y = b + ((v - b) * j) / steps;
        if (roadCells(X, Y).some((e) => segment(e, X, Y)[0] < e.r - 0.01)) {
          return true;
        }
      }
      return false;
    });
    if (hit) {
      errors.push(['facade in roadway', x, y]);
    }
  }
  for (const fan of intersections.fans) {
    if (!signedWedges(fan).every((n) => n > 0)) {
      errors.push(['overlapping junction', fan.center]);
    }
  }
  for (const [key, [a, b]] of Object.entries(intersections.cuts)) {
    const [id, i] = key.split('/').map(Number);
    const p = streets[id][i - 1];
    const q = streets[id][i];
    if (a + b >= Math.hypot(p.x - q.x, p.y - q.y)) {
      errors.push(['overlapping cuts', key]);
    }
  }
  const counts = {};
  for (const [kind, x, y, h, t, d, , width, gap] of works.ramps) {
    counts[kind] = (counts[kind] ?? 0) + 1;
    for (const z of [-width / 2, 0, width / 2]) {
      const p = xy({ x, y, h, t }, 14 * d, z);
      if (!(gap >= width / 2 && Math.abs(terrainAt(p.x, p.y) - h) < 1.6)) {
        errors.push(['steep driveway', x, y]);
      }
    }
  }
  let tests = 0;
  for (const [model] of fleet) {
    for (const o of stops) {
      vehicle(freeDrive(model, o.key));
      const [u, z] = localXY(o.a, o.stop);
      const n = Math.ceil(Math.hypot(u, z) * 2);
      for (let i = 0; i <= n; i++) {
        const q = xy(o.a, (u * i) / n, (z * i) / n);
        if (!free(q.x, q.y, o.a.t - (o.d * Math.PI) / 2)) {
          errors.push(['yard blocked', o.key, model, i]);
          break;
        }
      }
      tests++;
    }
  }
  const missing = [...districts.pending].map((o) => [o.x, o.y]);
  return {
    ...graph,
    buildings: sites.length,
    access: districts.connected,
    missing,
    localWays: local.length,
    lines: districts.lines.length,
    junctions: intersections.fans.length,
    ramps: counts,
    plots: regions.reduce((n, r) => n + (r.pack.gardens?.length ?? 0), 0),
    sectors: regions.length,
    yardChecks: tests,
  };
}
