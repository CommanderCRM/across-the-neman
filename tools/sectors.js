import { boundary, farmland } from '../src/landscape.js';
import {
  terrainCoverage,
  sectorSize as size,
  patchSize,
  cellsPerPatch,
  cellSize,
  heightUnitsPerMetre,
} from '../src/world-config.js';
import { seededRandom } from '../src/random.js';
import { gardenEdges } from './gardens.js';
import { approaches, junctions, makeFork } from './roadworks.js';
import { lanes } from './lanes.js';
import route from '../assets/route.json';
import addresses from '../assets/addresses.json';
import {
  streets,
  east,
  river,
  blocks,
  dairies,
  roadCells,
  segment,
  near,
  ground,
  pos,
  sites,
  surfaceHeight,
} from '../src/network.js';

// Grid aligned to four 120 m terrain patches per side. Heights use integer millimetres.
export const districts = lanes();
export const works = approaches(districts);
export const intersections = junctions();
export const fork = makeFork();

export function bake() {
  const tags = new Map(addresses.map(([p, name, no]) => [route.houses[p][1], [name, no]]));
  const regions = new Map();
  const rand = seededRandom(17);
  function region(x, y) {
    const u = Math.floor(x / size);
    const v = Math.floor(y / size);
    const id = 'zone_' + u + '_' + v;
    if (!regions.has(id)) {
      regions.set(id, {
        meta: { id, x: u * size, y: v * size, size },
        pack: { seed: 1000 + u * 40 + v, tiles: [], cover: [], trees: [], homes: [] },
      });
    }
    return regions.get(id).pack;
  }
  for (const fence of gardenEdges(districts)) {
    (region(fence[0][0], fence[0][1]).gardens ??= []).push(fence);
  }
  for (const fan of intersections.fans) {
    const [x, , z] = fan.center;
    (region(x, -z).fans ??= []).push(fan);
  }
  for (const ramp of works.ramps) {
    (region(ramp[1], ramp[2]).ramps ??= []).push(ramp);
  }
  streets.forEach((line, id) => {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1];
      const b = line[i];
      const sector = region((a.x + b.x) / 2, (a.y + b.y) / 2);
      (sector.roads ??= []).push([
        id,
        i,
        intersections.cuts[id + '/' + i] ?? [0, 0],
        works.openings.city[id + '/' + i] ?? [],
      ]);
    }
  });
  const { corridorBounds, districts: extensions, radius } = terrainCoverage;
  const bounds = [corridorBounds, ...extensions];
  const start = (key) =>
    patchSize * Math.floor(Math.min(...bounds.map((rect) => rect[key])) / patchSize);
  const end = (key) => Math.max(...bounds.map((rect) => rect[key]));
  for (let x = start('west'); x < end('east'); x += patchSize) {
    for (let y = start('north'); y < end('south'); y += patchSize) {
      const inTown = extensions.some(
        (r) => x < r.east && x + patchSize > r.west && y < r.south && y + patchSize > r.north,
      );
      if (!inTown && near(x + patchSize / 2, y + patchSize / 2)[1] > radius) {
        continue;
      }
      const heights = [];
      const fields = [];
      for (let j = 0; j <= cellsPerPatch; j++) {
        for (let i = 0; i <= cellsPerPatch; i++) {
          fields.push(Math.round(255 * farmland(...near(x + cellSize * i, y + cellSize * j))));
          heights.push(
            Math.round(surfaceHeight(x + cellSize * i, y + cellSize * j) * heightUnitsPerMetre),
          );
        }
      }
      region(x, y).tiles.push([x, y, heights, fields]);
    }
  }
  function tree(x, y, h) {
    if (
      roadCells(x, y).some(
        (e) => (e.b.spur || e.street) && segment(e, x, y)[0] < Math.max(10, e.r + 3),
      ) ||
      dairies.some((o) => Math.hypot(x - o.a.x, y - o.a.y) < 69)
    ) {
      return;
    }
    region(x, y).trees.push([x, y, h].map((n) => +n.toFixed(3)));
  }
  for (let i = -40; i < 3950; i += 4) {
    if ((i > 3590 && i < 3680) || i > 3880 || (i > 925 && i < 1015) || (i > 2220 && i < 2990)) {
      continue;
    }
    for (const d of [-1, 1]) {
      if (rand() < (i < 400 || i > 1900 ? 0.25 : 0.12)) {
        const p = pos(i, d * (10.8 + rand() * 4));
        if (near(p.x, p.y)[1] > 6) {
          tree(p.x, p.y, 6 + rand() * 7);
        }
      }
      if (i > 340 && i < 1880) {
        for (let j = 0; j < 2; j++) {
          const p = pos(i, d * (45 + rand() * 210));
          if (near(p.x, p.y)[1] > 20 && Math.sin(i / 46) > -0.25) {
            tree(p.x, p.y, 6 + rand() * 8);
          }
        }
      }
    }
  }
  for (let j = 0; j < 116; j++) {
    const x = rand() * 840 - 420;
    const y = (177 - 375 - 0.525 * x) / 0.851 + rand() * 19;
    if (near(x, y)[1] > 16 && ground(x, y) > 2) {
      tree(x, y, 5 + rand() * 8);
    }
  }
  sites.forEach(({ x, y, station, levels, p, d }, index) => {
    const city = station > 2850;
    const n = Math.min(
      8,
      levels || (city ? 2 + Math.floor(rand() * 3) : 1 + Math.floor(rand() * 1.7)),
    );
    const palette = city ? (n > 4 ? [2, 6, 11] : [0, 1, 3, 4, 8, 7]) : [1, 3, 5, 8, 9, 10];
    region(x, y).homes.push([
      index,
      n,
      palette[Math.floor(rand() * palette.length)],
      +(ground(x, y) + 0.26).toFixed(3),
      d < 58 ? tags.get(p) : null,
      districts.entrances.get(sites[index]) ?? -1,
    ]);
  });
  for (let i = 9; i < east.length - 240; i += 3) {
    const a = east[i];
    for (const d of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        if (i > 615 && i < 920 && j > 0) {
          continue;
        }
        if ((j === 0 && rand() > 0.42) || (j > 0 && Math.cos(i / 25 + d * 3) < -0.25)) {
          continue;
        }
        const u = d * (j ? 45 + rand() * 225 : 12 + rand() * 6);
        const x = a.x + u * Math.cos(a.t);
        const y = a.y - u * Math.sin(a.t);
        if (near(x, y)[1] > 10) {
          tree(x, y, 5 + rand() * 10);
        }
      }
    }
  }
  // Sample the actual triangles, including the diagonal, so roots rest
  // on the rendered slope even on the steep river banks.
  const scatter = seededRandom(814);
  for (const { pack } of regions.values()) {
    for (const [x, y, heights, fields] of pack.tiles) {
      const buildings = blocks.filter(
        (b) => b.x1 > x && b.x0 < x + patchSize && b.y1 > y && b.y0 < y + patchSize,
      );
      for (let j = 0; j < cellsPerPatch; j++) {
        for (let i = 0; i < cellsPerPatch; i++) {
          const a = scatter();
          const b = scatter();
          const X = x + (i + a) * cellSize;
          const Y = y + (j + b) * cellSize;
          const k = j * (cellsPerPatch + 1) + i;
          const bank = Math.abs(river(X, Y));
          const water = bank > 145 && bank < 212 && Math.abs(X) < 780;
          if (!water && !fields[k]) {
            continue;
          }
          const h =
            (heights[k] * (1 - Math.max(a, b)) +
              heights[k + cellsPerPatch + 2] * Math.min(a, b) +
              heights[k + (a > b ? 1 : cellsPerPatch + 1)] * Math.abs(a - b)) /
            heightUnitsPerMetre;
          const [road, d] = near(X, Y);
          const edge = boundary(X, Y);
          const rush = water && h > 1.61 && h < 3.12 && road?.s > 2220;
          const belt =
            fields[k] > 210 && edge > 8 && edge < 17 && d > 90 && Math.sin(Y / 68 + X / 52) > -0.42;
          if (!rush && !belt && ((edge > 14 && d > 44) || scatter() > 0.34)) {
            continue;
          }
          if (
            d < 14 ||
            h < 1.6 ||
            buildings.some((o) => X >= o.x0 && X <= o.x1 && Y >= o.y0 && Y <= o.y1) ||
            roadCells(X, Y).some((e) => segment(e, X, Y)[0] < e.r + 5) ||
            !districts.clear(X, Y) ||
            dairies.some((o) => Math.hypot(X - o.a.x, Y - o.a.y) < 69)
          ) {
            continue;
          }
          if (belt && scatter() < 0.76) {
            pack.trees.push([X, Y, 7 + scatter() * 8, h].map((v) => +v.toFixed(2)));
            continue;
          }
          const kind = rush ? 'rush' : edge < 16 && scatter() < 0.52 ? 'scrub' : 'grass';
          const height =
            (kind === 'rush' ? 1.65 : kind === 'scrub' ? 2.1 : 0.68) * (0.65 + scatter() * 0.7);
          pack.cover.push([kind, ...[X, Y, h, height].map((v) => +v.toFixed(2))]);
        }
      }
    }
  }
  // Irregular rows behind the pavement. Keep driveways and buildings clear.
  const winter = seededRandom(140);
  for (const street of streets) {
    for (let i = 1; i < street.length; i++) {
      const a = street[i - 1];
      const b = street[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let z = 18; z < len - 12; z += 17 + winter() * 11) {
        const offset = (winter() > 0.5 ? 1 : -1) * (11 + winter() * 4);
        const x = a.x + ((b.x - a.x) * z + (b.y - a.y) * offset) / len;
        const y = a.y + ((b.y - a.y) * z - (b.x - a.x) * offset) / len;
        if (
          near(x, y)[1] < 11 ||
          blocks.some((o) => x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1)
        ) {
          continue;
        }
        tree(x, y, 6 + winter() * 6);
      }
    }
  }
  for (const { pack, meta } of regions.values()) {
    pack.trees = pack.trees.filter(([x, y]) => districts.clear(x, y));
    pack.lanes = [];
    if (!pack.tiles.length) {
      continue;
    }
    const { x, y } = meta;
    districts.lines.forEach(([, p], id) => {
      if (
        p.some(([a, b], i) => {
          const [u, v] = p[i - 1] || p[i];
          return (
            Math.max(a, u) >= x - 7 &&
            Math.min(a, u) <= x + size + 7 &&
            Math.max(b, v) >= y - 7 &&
            Math.min(b, v) <= y + size + 7
          );
        })
      ) {
        pack.lanes.push(id);
      }
    });
  }
  return [...regions.values()];
}
