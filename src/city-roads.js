import { streets, roadCells, segment, routeAt, xy, mix, pos } from './network.js';
import { terrainAt } from './heights.js';
import { verge, asphaltSide, snow } from './materials.js';
import { createKit, plain } from './primitives.js';

const concrete = plain(0x918e85);
export const roadMaterials = [concrete, asphaltSide, snow, verge];

// Sector ownership follows the midpoint, so no road is painted twice.
export function cityRoads(scene, { roads: ids = [], fans = [], ramps = [] }) {
  if (!ids.length && !fans.length && !ramps.length) {
    return;
  }
  const { mesh, quad, beam, box, drum, flush } = createKit(scene);
  const level = 0.021;
  // A single UV frame across each junction keeps the shader's snowy
  // road edges off the internal diagonals of the triangulation.
  if (fans.length) {
    const vertices = [];
    const uv = [];
    const faces = [];
    for (const { center, points } of fans) {
      const offset = vertices.length / 3;
      for (const [x, h, z] of [center, ...points]) {
        vertices.push(x, h + level, z);
        uv.push(0.5 + (x - center[0]) / 21, (z - center[2]) / 8);
      }
      for (let i = 0; i < points.length; i++) {
        faces.push(offset, offset + 1 + i, offset + 1 + ((i + 1) % points.length));
      }
    }
    mesh(vertices, uv, faces, asphaltSide);
  }
  for (const [kind, x, y, h, t, d, edge, width, gap, s] of ramps) {
    const a = { x, y, h, t };
    const material = width === 6 ? asphaltSide : verge;
    let prev;
    for (const offset of [edge, 5.9, 7.6, 9, 10.5, 12, 14]) {
      const half = width / 2 + (gap - width / 2) * Math.max(0, (8 - offset) / (8 - edge)) ** 2;
      const row = [-d, d].map((side) => {
        const z = side * half;
        const p = kind === 'main' ? pos(s + z, d * offset) : xy(a, d * offset, z);
        const ground = terrainAt(p.x, p.y);
        const grade = mix(
          p.h + (kind === 'city' ? level : 0.005),
          ground - 0.09,
          Math.max(0, (offset - 7.6) / 6.4),
        );
        return [p.x, grade, -p.y];
      });
      if (prev) {
        for (let i = 0; i < 2; i++) {
          const lower = ([x, h, z]) => [x, Math.min(h - 0.06, terrainAt(x, -z) - 0.26), z];
          quad('rampEdge', verge, [prev[i], row[i], lower(row[i]), lower(prev[i])], 0.32, 0.19);
        }
        quad('ramp' + width, material, [...prev, row[1], row[0]], width / 6, 0.27, 0, offset / 6);
      }
      prev = row;
    }
  }
  for (const [id, index, [head, tail], windows] of ids) {
    const line = streets[id];
    const a = line[index - 1];
    const b = line[index];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const t = Math.atan2(b.x - a.x, b.y - a.y);
    // Adjacent strips share their bisector, including kerbs on bends.
    const prev = line[index - 2];
    const nextNode = line[index + 1];
    const first = prev ? Math.tan((t - Math.atan2(a.x - prev.x, a.y - prev.y)) / 2) : 0;
    const lastJoint = nextNode
      ? Math.tan((Math.atan2(nextNode.x - b.x, nextNode.y - b.y) - t) / 2)
      : 0;
    const point = (z, u, h) => {
      // Project each endpoint onto the through lane, including oblique joins.
      const root =
        z === start && a === routeAt(a.s) ? a : z === end && b === routeAt(b.s) ? b : null;
      if (root) {
        const outward = root === a ? 1 : -1;
        const side = Math.sign(Math.sin(t - root.t) * outward);
        const q = pos(root.s - side * outward * u, side * 4.1);
        return [q.x, q.h + h - level, -q.y];
      }
      const along = z === 0 ? u * first : z === length ? length - u * lastJoint : z;
      const p = xy({ ...a, t }, u, along);
      return [p.x, mix(a.h, b.h, Math.max(0, Math.min(1, z / length))) + h, -p.y];
    };
    const strip = (key, mat, start, end, u, v, h, H = h) => {
      quad(
        key,
        mat,
        [point(start, u, h), point(start, v, H), point(end, v, H), point(end, u, h)],
        mat === asphaltSide ? 1 : Math.hypot(v - u, H - h) / 6,
        (end - start) / 6,
        0,
        start / 6,
      );
    };
    // Continue the pavement across corner wedges. Keep the central through road clear.
    const start = head || (a === routeAt(a.s) ? 4.1 : prev ? 0 : -3.72);
    const end = tail
      ? length - tail
      : b === routeAt(b.s)
        ? length - 4.1
        : nextNode
          ? length
          : length + 3.72;

    strip('road', asphaltSide, start, end, -3.7, 3.7, level);
    const clear = (z, u, pad) => {
      if (windows.some(([at, d, gap]) => Math.sign(u) === d && Math.abs(z - at) < gap + 1.5)) {
        return false;
      }
      const [x, , Z] = point(z, u, 0);
      return !roadCells(x, -Z).some(
        (e) => e.street !== line.street && segment(e, x, -Z)[0] < e.r + pad,
      );
    };
    for (const side of [-1, 1]) {
      const curb = side * 3.7;
      strip('walk', concrete, start, end, curb, curb, -1.2, level);
      for (let z = Math.max(0, start); z < Math.min(end, length); z += 3) {
        const next = Math.min(length, end, z + 3);
        if (!clear((z + next) / 2, curb, 2.1)) {
          continue;
        }
        strip('walk', concrete, z, next, curb, side * 5.95, 0.128);
        strip('walk', concrete, z, next, curb, curb, level, 0.13);
        strip('walk', concrete, z, next, side * 5.95, side * 5.95, 0.13, -1.6);
        const crest = 0.18 + 0.115 * Math.sin(z * 0.21 + index) ** 2;
        strip('snow', snow, z, next, side * 4, side * 4.33, 0.13, crest);
        strip('snow', snow, z, next, side * 4.33, side * 4.73, crest, 0.13);
        if (z % 36 === 12) {
          for (let j = 0; j < 7; j++) {
            beam(
              ...point(z + j * 0.085, side * 3.18, 0.047),
              ...point(z + j * 0.085, side * 3.63, 0.047),
              0.052,
              0x444340,
            );
          }
        }
      }
    }
    const [X, H, Z] = point(length * 0.48, -1.3, level);
    if (length > 36 && clear(length * 0.48, -1.3, 3)) {
      box(scene, 0x494544, X, H, Z, 0.66, 0.024, 0.66, drum);
    }
    let last = null;
    for (let z = 14; z < length - 9; z += 32) {
      if (!clear(z, 5.53, 2)) {
        last = null;
        continue;
      }
      const [x, y, v] = point(z, 5.53, 0);
      box(scene, 0x827f76, x, y + 3.2, v, 0.2, 8.8, 0.2);
      beam(...point(z, 4.7, 7.23), ...point(z, 6.32, 7.23), 0.103, 0x49423b);
      for (const offset of [5, 6]) {
        box(scene, 0xb6b6ad, ...point(z, offset, 7.38), 0.105, 0.22, 0.105);
        if (last !== null) {
          for (let j = 0; j < 4; j++) {
            const wire = (n) =>
              point(last + n * 8, offset, 7.43 - 0.56 * Math.sin((n * Math.PI) / 4));
            beam(...wire(j), ...wire(j + 1), 0.027, 0x343233);
          }
        }
      }
      last = z;
    }
  }
  flush();
}
