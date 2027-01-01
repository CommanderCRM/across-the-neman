import { roadCells, segment, stops } from '../src/network.js';
import { terrainAt } from '../src/heights.js';

// Short, terrain-following front boundaries for low-rise homes. Keep the
// entrance clear even where the path is oblique to the street.
export function gardenEdges(districts) {
  const result = [];
  const occupied = new Set();
  for (const [site, edge] of districts.entrances) {
    const { p, x, y, d, levels, station } = site;
    if (
      d < 14 ||
      d > 68 ||
      levels > 3 ||
      stops.some((o) => Math.hypot(o.stop.x - x, o.stop.y - y) < 40)
    ) {
      continue;
    }
    const [u, v] = p[edge];
    const [a, b] = p[(edge + 1) % p.length];
    const span = Math.hypot(a - u, b - v);
    if (span < 7) {
      continue;
    }
    const dx = (a - u) / span;
    const dy = (b - v) / span;
    const offset = Math.sign((u - x) * dy - (v - y) * dx) * Math.min(7, d * 0.28);
    const point = (z) => {
      const X = u + offset * dy + z * dx;
      const Y = v - offset * dx + z * dy;
      return [X, Y, terrainAt(X, Y)].map((n) => +n.toFixed(2));
    };
    const bays = Math.max(1, Math.round(span / 3.3));
    const opening = (span * (Math.floor(bays * 0.5) + 0.5)) / bays;
    for (const side of [-1, 1]) {
      const start = opening + side * 2;
      const end = side < 0 ? Math.max(-1, start - 8) : Math.min(span + 1, start + 8);
      if ((end - start) * side < 2.5) {
        continue;
      }
      const cells = [];
      for (let z = start; (end - z) * side >= 0; z += 0.4 * side) {
        const [X, Y] = point(z);
        const key = Math.floor(X) + '/' + Math.floor(Y);
        if (
          occupied.has(key) ||
          !districts.clear(X, Y) ||
          roadCells(X, Y).some((e) => segment(e, X, Y)[0] < e.driveRadius + 2)
        ) {
          break;
        }
        cells.push(key);
      }
      if (cells.length < 7) {
        continue;
      }
      const left = point(start);
      const right = point(start + side * (cells.length - 1) * 0.4);
      if (Math.abs(left[2] - right[2]) > 0.58) {
        continue;
      }
      cells.forEach((key) => occupied.add(key));
      result.push([left, right, station < 2800 ? 1 : 0]);
    }
  }
  return result;
}
