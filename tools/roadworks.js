// Meet the rendered edge of a raised road, rather than its GPS centreline.
// Cut real gaps through curbs, fences and roadside snow for side streets.
import { Vector2, ShapeUtils } from 'three';
import {
  east,
  pos,
  xy,
  localXY,
  roadCells,
  segment,
  stops,
  rural,
  streets,
  routeAt,
  mix,
} from '../src/network.js';

export function approaches(districts) {
  const openings = { main: [], east: [], city: {} };
  const ramps = [];
  function scan(key, points, edge, spacing, windows) {
    for (const side of [-1, 1]) {
      let start = -1;
      let width = 0;
      for (let i = 0; i <= points.length; i++) {
        const a = points[i];
        let w = 0;
        if (a && (!a.main || a.s < 2220 || a.s > 2990)) {
          const p = xy(a, side * 8.6, 0);
          for (const lane of districts.neighbours(p.x, p.y)) {
            if (lane.w < 4 || rural.some((r) => r.drive === lane.line)) {
              continue;
            }
            const [u, z] = localXY(a, { x: lane.a[0], y: lane.a[1] });
            const [v, t] = localXY(a, { x: lane.b[0], y: lane.b[1] });
            if (Math.abs(v - u) < 0.48 * Math.hypot(v - u, t - z) || Math.abs(v - u) < 0.001) {
              continue;
            }
            const f = (side * 8.6 - u) / (v - u);
            if (f < 0 || f > 1 || Math.abs(mix(z, t, f)) > lane.w / 2 + spacing * 0.48) {
              continue;
            }
            w = Math.max(w, lane.w);
          }
        }
        if (w) {
          if (start < 0) {
            start = i;
          }
          width = Math.max(width, w);
          continue;
        }
        if (start < 0) {
          continue;
        }
        const mid = Math.floor((start + i - 1) / 2);
        const q = points[mid];
        const p = xy(q, side * 8, 0);
        const across = roadCells(p.x, p.y).some(
          (e) =>
            (!q.street || e.street !== q.street) &&
            !e.main &&
            !e.b.spur &&
            segment(e, p.x, p.y)[0] < e.r + 4,
        );
        const reserved =
          stops.some((o) => Math.hypot(o.a.x - p.x, o.a.y - p.y) < 20) ||
          rural.some((o) => Math.hypot(o.a.x - p.x, o.a.y - p.y) < 13);
        const gap = Math.max(width / 2 + 1.6, ((i - start) * spacing) / 2 + 0.75);
        if (
          !across &&
          !reserved &&
          gap < 10 &&
          mid * spacing >= gap &&
          (points.length - mid - 1) * spacing >= gap &&
          (!q.main ||
            ![155, 1930, 3160, 3450, 3733, 720, 956].some((s) => Math.abs(s - q.s) < 12)) &&
          !windows.some(([z, d, r]) => side === d && Math.abs(q.distance - z) < r + gap)
        ) {
          windows.push([q.distance, side, gap]);
          ramps.push([key, q.x, q.y, q.h, q.t, side, edge, width, gap, q.distance]);
        }
        start = -1;
        width = 0;
      }
    }
  }
  scan(
    'main',
    Array.from({ length: 4309 }, (_, i) => ({
      ...pos(i - 49),
      main: true,
      s: i - 49,
      distance: i - 49,
    })),
    4.1,
    1,
    openings.main,
  );
  scan(
    'east',
    east.map((a) => ({ ...a, distance: a.along ?? 0 })),
    4.1,
    3,
    openings.east,
  );
  streets.forEach((line, id) => {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1];
      const b = line[i];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      const t = Math.atan2(b.x - a.x, b.y - a.y);
      const points = Array.from({ length: Math.floor(length) }, (_, z) => ({
        ...xy({ ...a, t }, 0, z),
        t,
        h: mix(a.h, b.h, z / length),
        street: line.street,
        distance: z,
      }));
      const windows = [];
      scan('city', points, 3.7, 1, windows);
      if (windows.length) {
        openings.city[id + '/' + i] = windows;
      }
    }
  });
  return { openings, ramps };
}

// Every arm of a common junction ends on a chord. The central fan owns
// the asphalt between those chords, including the corners of T junctions.
export function junctions() {
  const nodes = new Map();
  streets.forEach((line, id) => {
    for (let i = 1; i < line.length; i++) {
      for (const end of [0, 1]) {
        const a = line[i - 1 + end];
        const b = line[i - end];
        if (a === routeAt(a.s)) {
          continue;
        }
        if (!nodes.has(a)) {
          nodes.set(a, []);
        }
        nodes.get(a).push({
          id,
          i,
          end,
          b,
          angle: Math.atan2(b.y - a.y, b.x - a.x),
          length: Math.hypot(b.x - a.x, b.y - a.y),
        });
      }
    }
  });
  const cuts = {};
  const fans = [];
  for (const [a, arms] of nodes) {
    if (new Set(arms.map((r) => r.id)).size < 2) {
      continue;
    }
    arms.sort((a, b) => a.angle - b.angle);
    const points = [];
    for (const [j, arm] of arms.entries()) {
      const prev = arms[(j + arms.length - 1) % arms.length];
      const turn = (arm.angle - prev.angle + 2 * Math.PI) % (2 * Math.PI);
      // Extend the outside of an elbow to the meeting point of the kerbs.
      if (turn > Math.PI) {
        const m = prev.angle + turn / 2;
        const length = 3.7 / Math.sin(turn / 2);
        points.push([a.x + length * Math.cos(m), a.h, -a.y - length * Math.sin(m)]);
      }
      const { id, i, end, b, length, angle } = arm;
      const r = Math.min(7, length * 0.44);
      (cuts[id + '/' + i] ??= [0, 0])[end] = r;
      for (const d of [-3.7, 3.7]) {
        points.push([
          a.x + r * Math.cos(angle) - d * Math.sin(angle),
          mix(a.h, b.h, r / length),
          -a.y - r * Math.sin(angle) - d * Math.cos(angle),
        ]);
      }
    }
    fans.push({ center: [a.x, a.h, -a.y], points });
  }
  return { fans, cuts };
}

// The fork at Mikytai is nearly tangential. Clip it against the actual
// one-metre vertices of the A12 instead of stacking two paved ribbons.
export function makeFork() {
  const edge = 4.1;
  const start = east[0].s;
  const join = 5;
  const uv = [];
  const points = [];
  for (let s = start - 1; s <= start + 16; s++) {
    const p = pos(s, -edge);
    points.push([p.x, p.h, -p.y]);
    const f = (s - start + 1) / 17;
    uv.push(0.08 + 0.84 * f, (f * east[4].along) / 13);
  }
  function corner(i, offset) {
    const p = xy(east[i], offset, 0);
    points.push([p.x, p.h + 0.012, -p.y]);
    uv.push(offset < 0 ? 0 : 1, east[i].along / 13);
  }
  for (let i = 4; i <= join; i++) {
    corner(i, edge);
  }
  for (let i = join; i > 0; i--) {
    corner(i, -edge);
  }
  const contour = points.map(([x, , z]) => new Vector2(x, -z));
  const faces = ShapeUtils.triangulateShape(contour, []).flat();
  const area = faces.reduce((sum, id, i) => {
    if (i % 3) {
      return sum;
    }
    const a = contour[id];
    const b = contour[faces[i + 1]];
    const c = contour[faces[i + 2]];
    return sum + Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) * 0.5;
  }, 0);
  if (!area || Math.abs(area - Math.abs(ShapeUtils.area(contour))) > 0.001) {
    throw new Error('Invalid fork surface');
  }
  return { join, faces, vertices: points.flat(), uv };
}
