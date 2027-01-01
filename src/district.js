import { cityRoads, roadMaterials } from './city-roads.js';
import { cellsPerPatch, rowStride, cellSize, heightUnitsPerMetre } from './world-config.js';
import { seededRandom } from './random.js';
import { streetSurface } from './lanes.js';
import { plate } from './signage.js';
import { terrainIndices } from './detail.js';
import * as T from 'three';
import { PI, dist, cell, frontage, sites } from './network.js';
import { plain, createKit } from './primitives.js';
import { fields } from './materials.js';
import { planter, twigs, reeds, fir, bark, twigGeo, trunkGeo, bareGeo } from './vegetation.js';
import { design, ridge } from './architecture.js';
import { facade, tileRoof, masonry } from './facades.js';

const gable = masonry(false);
const brickEnd = masonry(true);
const skyline = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
const permanent = new Set([
  ...roadMaterials,
  skyline,
  fields,
  tileRoof,
  gable,
  brickEnd,
  ...facade,
  bark,
  ...twigs,
  reeds,
  fir,
  twigGeo,
  trunkGeo,
  bareGeo,
]);

export function mount(pack) {
  const scene = new T.Group();
  const { mesh, box, cube, batch, beam, group, flush, quad } = createKit(scene);
  const rand = seededRandom(pack.seed);
  const shops = [];
  function detail(X, Y, U, V, x, y, base, top, n, c, index, edge, style, hasAddress, entrance) {
    const dx = U - X;
    const dy = V - Y;
    const L = dist(dx, dy);
    if (L < 3) {
      return;
    }
    const a = Math.atan2(dy, dx);
    const sign = Math.sign((X - x) * dy - (Y - y) * dx);
    function part(t, z, r, w, h, depth, color) {
      const xx = X + t * dx + (sign * r * dy) / L;
      const yy = Y + t * dy - (sign * r * dx) / L;
      const obj = new T.Object3D();
      obj.position.set(xx, z, -yy);
      obj.rotation.y = a;
      obj.scale.set(w, h, depth);
      obj.updateMatrix();
      // Smaller urban batches keep nearby cornices without rendering an entire block.
      const key = x > 420 && y > -620 ? 'frontCity' + cell(x, y) : 'front' + cell(x / 2, y / 2);
      if (!batch.has(key)) {
        batch.set(key, [cube, []]);
      }
      batch.get(key)[1].push([obj.matrix, color]);
    }
    const center = frontage((X + U) / 2, (Y + V) / 2);
    const loc = center[0].s;
    const store =
      entrance &&
      L > 9 &&
      center[1] < 27 &&
      ((loc > 2980 && loc < 3980) || loc < 550 || (loc > 1930 && loc < 2200)) &&
      !shops.some((i) => Math.abs(i - loc) < 63);
    if (store) {
      shops.push(loc);
      const shopFront = group(
        scene,
        (X + U) / 2 + (sign * 0.53 * dy) / L,
        base,
        -(Y + V) / 2 + (sign * 0.53 * dx) / L,
      );
      shopFront.rotation.y = a + (sign < 0 ? PI : 0);
      const names =
        loc < 2800
          ? ['MAISTAS', 'VAISTINĖ', 'KEPYKLA', 'KAVINĖ']
          : ['ПРОДУКТЫ', 'АПТЕКА', 'КНИГИ', 'КАФЕ', 'УНИВЕРМАГ', 'ФОТО', 'БУЛОЧНАЯ', 'ТКАНИ'];
      const index = (shops.length - 1) % names.length;
      plate(
        shopFront,
        names[index],
        0,
        2.92,
        -0.16,
        Math.min(hasAddress ? L - 6.55 : L - 0.5, 5.2),
        0.59,
        ['#803f30', '#30554a', '#35466c'][index % 3],
        '#efe6cb',
        'shop',
      );
      for (const d of [-1, 1]) {
        box(shopFront, 0x26373e, d * L * 0.29, 1.31, -0.23, L * 0.31, 2.1, 0.12);
        box(shopFront, 0xb4ada0, d * L * 0.29, 1.32, -0.13, 0.086, 2.1, 0.1);
        box(shopFront, 0xb4ada0, d * L * 0.29, 2.35, -0.12, L * 0.32, 0.12, 0.19);
        box(shopFront, 0x867460, d * L * 0.29, 0.28, -0.12, L * 0.32, 0.2, 0.26);
      }
    }
    const bays = Math.max(1, Math.round(L / 3.3));
    const { panel, brick, pitched, rise, axis } = style;
    const light = brick ? 0xd4b68f : 0xd9d3c3;
    const street = center[1] < 41 && center[1] < dist(x - center[0].x, y - center[0].y);
    if (street && L > 5) {
      for (const end of [-1, 1]) {
        const t = end === 1 ? 0.975 : 0.025;
        part(t, (base + top) / 2, 0.23, 0.105, top - base, 0.105, 0x514f48);
        for (let z = base + 1; z < top; z += 3.25) {
          part(t, z, 0.23, 0.16, 0.08, 0.2, 0x383c3c);
        }
      }
      if (panel) {
        for (let i = 1; i < bays; i++) {
          part(i / bays, (base + top) / 2, 0.024, 0.044, top - base, 0.06, 0x817972);
        }
        for (let k = 1; k < n; k++) {
          part(0.5, base + 3.25 * k, 0.027, L, 0.056, 0.073, 0x817972);
        }
      } else {
        part(0.5, top - 0.51, 0.12, L, 0.085, 0.29, light);
        for (let i = 0; i < bays; i++) {
          for (let k = 0; k < n; k++) {
            const t = (i + 0.5) / bays;
            const z = base + 3.25 * k;
            if (k === 0 && (store || i === Math.floor(bays / 2))) {
              continue;
            }
            part(t, z + 0.72, 0.11, 1.66, 0.105, 0.27, 0xdad7ca);
            part(t, z + (c % 4 === 0 ? 2.89 : 2.65), 0.115, 1.82, 0.145, 0.29, light);
          }
        }
        // A projecting, three-pane bay on one upper storey.
        if (n >= 2 && L > 12 && index % 2 === 0) {
          const t = 1.5 / bays;
          const z = base + 4.98;
          part(t, z, 0.37, 2.73, 2.82, 0.82, light);
          for (let j = -1; j <= 1; j++) {
            part(t + (j * 0.79) / L, z, 0.81, 0.72, 1.76, 0.08, 0x405058);
            part(t + (j * 0.79) / L, z + 0.32, 0.87, 0.72, 0.07, 0.07, 0xd5cdbb);
          }
          part(t, z + 1.4, 0.51, 3.04, 0.2, 1.15, 0x72695e);
          part(t, z - 1.42, 0.51, 3.02, 0.16, 1.12, 0xb5aa94);
        }
        // Recessed, closed courtyard gates have the original solid footprint.
        if (n > 1 && !store && L > 17 && bays >= 6 && index % 3 !== 1) {
          const t = (bays - 1.5) / bays;
          part(t, base + 1.14, 0.17, 2.75, 2.48, 0.2, 0x393631);
          for (let j = -6; j <= 6; j++) {
            const dz = Math.sqrt(1 - (j / 6.5) ** 2) * 0.78;
            part(t + (j * 0.207) / L, base + 2.35 + dz / 2, 0.17, 0.212, dz + 0.05, 0.2, 0x393631);
            part(t + (j * 0.207) / L, base + 2.43 + dz, 0.26, 0.21, 0.17, 0.22, light);
            part(t + (j * 0.19) / L, base + 1.11, 0.29, 0.178, 2.27, 0.064, 0x564738);
          }
          for (const side of [-1, 1]) {
            part(t + (side * 1.43) / L, base + 1.19, 0.25, 0.19, 2.56, 0.23, light);
          }
        }
      }
      if (pitched && (edge - axis) % 2 === 0 && L > 10 && rise > 2.2) {
        for (let i = 1; i < bays; i += 3) {
          const t = (i + 0.5) / bays;
          part(t, top + 0.73, -0.84, 1.64, 1.65, 1.52, light);
          part(t, top + 0.82, -0.041, 1.17, 1.15, 0.095, 0x39464d);
          part(t, top + 0.82, 0.02, 0.08, 1.18, 0.08, light);
          part(t, top + 1.59, -0.84, 1.91, 0.16, 2.02, 0xc0c0b9);
        }
      }
    }
    const band = c === 8 ? 0xb6a38b : 0xd9cfb8;
    part(0.5, base + 0.24, 0.08, L, 0.67, 0.2, 0x776b5e);
    part(0.5, top - 0.24, 0.11, L, 0.23, 0.27, band);
    part(0.035, (base + top) / 2, 0.18, 0.11, top - base, 0.13, 0x656463);
    if ((entrance && L > 3) || store) {
      const front = (Math.floor(bays * 0.5) + 0.5) / bays;
      part(front, base + 1.12, 0.15, 1.77, 2.52, 0.24, 0x50443a);
      part(front, base + 1.51, 0.3, 1.16, 0.94, 0.06, 0x354549);
      part(front, base + 2.53, 0.61, 2.49, 0.14, 1.38, 0x605e58);
      for (let j = 0; j < 3; j++) {
        part(front, base - 0.12 * j, 0.42 + j * 0.34, 2.28, 0.25, 0.5, 0x918b82);
      }
      if (n < 4) {
        for (let j = 1; j < n; j++) {
          part(0.5, base + 3.25 * j, 0.07, L, 0.14, 0.18, band);
        }
      }
      if (panel && L > 10 && street) {
        for (let j = hasAddress ? 3 : 0; j < bays; j += 3) {
          for (let k = 1; k < n; k++) {
            const t = (j + 0.5) / bays;
            const z = base + 3.25 * k + 0.21;
            part(t, z, 0.53, 2.75, 0.15, 1.23, 0xa7a29b);
            part(t, z + 0.55, 1.09, 2.63, 0.93, 0.1, [0x777e76, 0x80766b, 0x909a9b][(j + k) % 3]);
            if ((index + j * 7 + k * 3) % 5 < 2 && street) {
              const trim = [0xe6e1d3, 0x92725c, 0x9ca49a][(j + index) % 3];
              part(t, z + 1.96, 1.08, 2.65, 1.82, 0.09, 0x48565c);
              for (let u = -2; u <= 2; u++) {
                part(t + (u * 0.635) / L, z + 1.96, 1.15, 0.065, 1.86, 0.07, trim);
              }
              for (const h of [2.41, 2.88]) {
                part(t, z + h, 1.15, 2.75, 0.087, 0.09, trim);
              }
              for (const side of [-1, 1]) {
                part(t + (side * 1.3) / L, z + 1.96, 0.55, 0.09, 1.86, 1.13, 0x596366);
              }
              part(t, z + 2.98, 0.56, 2.84, 0.12, 1.25, 0xc7c8c0);
            }
            part(t, z + 1.09, 1.11, 2.77, 0.052, 0.09, 0x40473f);
            for (const d of [-1, 1]) {
              part(t + (d * 1.3) / L, z + 0.53, 0.55, 0.09, 1, 1.13, 0x727978);
            }
          }
        }
      }
    }
  }
  // Fence ends stop short of the entrance path. Reuse the district batch.
  for (const [a, b, wood] of pack.gardens ?? []) {
    const [x, y, h] = a;
    const [u, v, k] = b;
    const color = wood ? 0x756958 : 0x575e59;
    for (const z of [0.34, 0.87]) {
      beam(x, h + z, -y, u, k + z, -v, 0.074, color);
    }
    for (const [X, Y, H] of [a, b]) {
      box(scene, 0x64605a, X, H + 0.37, -Y, 0.13, 1.31, 0.13);
    }
    const n = Math.ceil(Math.hypot(u - x, v - y) / (wood ? 0.28 : 0.64));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      box(
        scene,
        color,
        x + (u - x) * t,
        h + (k - h) * t + 0.54,
        -y - (v - y) * t,
        wood ? 0.115 : 0.045,
        1.01,
        wood ? 0.115 : 0.045,
      );
    }
  }
  const coarse = terrainIndices();
  const surface = streetSurface(pack);
  for (const [x, y, h, mask] of pack.tiles) {
    const v = [];
    const u = [];
    const f = [];
    for (let j = 0; j <= cellsPerPatch; j++) {
      for (let i = 0; i <= cellsPerPatch; i++) {
        const X = x + cellSize * i;
        const Y = y + cellSize * j;
        const k = v.length / 3;
        v.push(X, h[j * rowStride + i] / heightUnitsPerMetre, -Y);
        u.push(X / 29, Y / 29);
        if (i * j) {
          f.push(k - rowStride - 1, k - rowStride, k, k, k - 1, k - rowStride - 1);
        }
      }
    }
    const tile = mesh(v, u, f, surface);
    tile.geometry.setAttribute('farmland', new T.Uint8BufferAttribute(mask, 1, true));
    const high = tile.geometry.index.count;
    tile.geometry.setIndex(f.concat(coarse));
    tile.geometry.setDrawRange(0, high);
    tile.userData.lod = { high, low: coarse.length };
  }
  const { tree, finish, plant } = planter(scene, rand);
  for (const row of pack.trees) {
    tree(...row);
  }
  const scatter = seededRandom(pack.seed + 814);
  for (const [kind, x, y, base, h] of pack.cover) {
    const shrub = kind === 'scrub';
    const mat = shrub ? twigs[0] : reeds;
    const angle = scatter() * PI;
    const width = h * (shrub ? 1.32 : 2.1);
    for (let i = 0; i < 3; i++) {
      const a = angle + (i * PI) / 3;
      plant(mat, x, base + h * 0.42, -y, width, h, a, 0, shrub ? (i - 1) * 0.52 : 0);
    }
  }
  finish();
  const plainBase = plain(0x736e68);
  const roofMat = plain(0xbabbbc);
  for (const [index, n, palette, base, address, entrance] of pack.homes) {
    const style = design(sites[index], index, n, palette);
    const { color: c, rise: peak, axis, pitched, lengths } = style;
    const { p, x, y, d } = sites[index];
    const top = base + n * 3.25;
    const block = cell(x / 3, y / 3);
    const key = block + '/' + c;
    const spine = pitched ? ridge(p, axis) : null;
    let plaqueEdge = -1;
    if (address) {
      // Choose a street-facing edge, keep clear of the drain and shop fascia.
      let best;
      for (let j = 0; j < p.length; j++) {
        const [X, Y] = p[j];
        const [U, V] = p[(j + 1) % p.length];
        const L = lengths[j];
        if (L < 7) {
          continue;
        }
        const dx = (U - X) / L;
        const dy = (V - Y) / L;
        const sign = Math.sign((X - x) * dy - (Y - y) * dx);
        const [q, distance] = frontage((X + U) / 2, (Y + V) / 2);
        if (!q || sign * ((q.x - X) * dy - (q.y - Y) * dx) < 0) {
          continue;
        }
        const score = distance + 0.3 * Math.max(0, 14 - L);
        if (!best || score < best.score) {
          best = { score, X, Y, L, dx, dy, sign, j };
        }
      }
      if (best) {
        const { X, Y, L, dx, dy, sign } = best;
        const lt = sites[index].station < 2800;
        const w = Math.min(2.62, Math.max(1.78, address[0].length * 0.116 + 0.75));
        plaqueEdge = best.j;
        const t = Math.min(L / 2, 0.035 * L + 0.26 + w / 2);
        const offset = n === 1 ? 0.29 : style.panel ? 0.09 : 0.286;
        const mount = group(scene, X + dx * t, 0, -Y - dy * t);
        mount.rotation.y = Math.atan2(dy, dx) + (sign < 0 ? PI : 0);
        box(mount, 0x535756, 0, base + 2.99, offset / 2, w - 0.095, 0.36, offset - 0.02);
        const m = plate(
          mount,
          address.join('|'),
          0,
          base + 2.99,
          offset,
          w,
          0.46,
          lt ? '#eceee3' : '#234669',
          lt ? '#242c30' : '#f1f0e2',
          'address',
        );
        m.userData.detailOnly = true;
      }
    }
    for (let j = 0; j < p.length; j++) {
      const [X, Y] = p[j];
      const [U, V] = p[(j + 1) % p.length];
      const L = dist(X - U, Y - V);
      quad(
        key,
        facade[c],
        [
          [X, base, -Y],
          [U, base, -V],
          [U, top, -V],
          [X, top, -Y],
        ],
        Math.max(1, Math.round(L / 3.3)) / 3,
        n / 2,
        ((index + j) % 3) / 3,
      );
      if (d < 74 || j === entrance) {
        detail(
          X,
          Y,
          U,
          V,
          x,
          y,
          base,
          top,
          n,
          c,
          index,
          j,
          style,
          j === plaqueEdge,
          j === entrance,
        );
      }
      if (pitched) {
        const A = spine[j];
        const B = spine[(j + 1) % 4];
        const end = A === B;
        const material = end ? (style.brick ? brickEnd : gable) : tileRoof;
        quad(
          'roof' + block + '/' + material.id,
          material,
          [
            [X, top, -Y],
            [U, top, -V],
            [B[0], top + peak, -B[1]],
            [A[0], top + peak, -A[1]],
          ],
          L / 5,
          end ? peak / 5 : lengths[(axis + 1) % 4] / 10,
        );
      } else {
        quad(
          'r' + block,
          roofMat,
          [
            [X, top, -Y],
            [U, top, -V],
            [x, top + peak, -y],
            [x, top + peak, -y],
          ],
          1,
          1,
        );
      }
      quad(
        'foundation' + cell(x / 3, y / 3),
        plainBase,
        [
          [X, base - 8, -Y],
          [U, base - 8, -V],
          [U, base, -V],
          [X, base, -Y],
        ],
        1,
        1,
      );
      if (d < 100) {
        beam(X, top, -Y, U, top, -V, 0.24, 0x72685d);
      }
    }
    if (peak > 1) {
      box(scene, 0x755449, x, top + peak / 2 + 0.64, -y, 0.66, peak + 1.29, 0.74);
      box(scene, 0x4e4541, x, top + peak + 1.28, -y, 0.84, 0.17, 0.91);
    }
    if (d < 85) {
      box(scene, 0x4e4b46, x + 1, top + 1.85, -y, 0.055, 4.9, 0.055);
      for (const z of [-0.3, 0, 0.3]) {
        box(scene, 0x4e4b46, x + 1, top + 3.99, z - y, 1.56, 0.04, 0.05);
      }
    }
  }
  // One untextured mesh per distant block. Reuse the exact outlines and
  // roof pitches, so switching representation never moves the skyline.
  const blocks = new Map();
  flush((key, mesh) => {
    const id = parseInt(String(key).replace(/^[a-z]+/, ''), 10);
    if (!blocks.has(id)) {
      blocks.set(id, []);
    }
    blocks.get(id).push(mesh);
  });
  for (const meshes of blocks.values()) {
    const positions = [];
    const colors = [];
    const indices = [];
    for (const mesh of meshes) {
      const geo = mesh.geometry;
      const offset = positions.length / 3;
      const color = new T.Color(
        mesh.material === tileRoof
          ? 0x84695a
          : mesh.material === roofMat
            ? 0xbcb9ae
            : mesh.material === plainBase
              ? 0x766f64
              : 0xa69b8a,
      );
      for (const i of geo.index.array) {
        indices.push(i + offset);
      }
      for (const n of geo.attributes.position.array) {
        positions.push(n);
      }
      for (let i = 0; i < geo.attributes.position.count; i++) {
        colors.push(color.r, color.g, color.b);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const {
      center: { x, z },
      radius,
    } = geo.boundingSphere;
    const block = { x, z, radius, distant: false };
    const proxy = new T.Mesh(geo, skyline);
    proxy.visible = false;
    proxy.userData = { block, proxy: true };
    for (const mesh of meshes) {
      Object.assign(mesh.userData, { block, proxy: false });
    }
    scene.add(proxy);
  }
  cityRoads(scene, pack);
  for (const m of scene.children) {
    if (m.isInstancedMesh && m.geometry === cube) {
      m.userData.detailOnly = true;
    }
  }
  scene.updateMatrixWorld(true);
  return scene;
}

export function dispose(root) {
  root.removeFromParent();
  const resources = new Set();
  root.traverse((m) => {
    if (m.isInstancedMesh) {
      resources.add(m);
    }
    if (!m.isMesh) {
      return;
    }
    resources.add(m.geometry);
    if (!permanent.has(m.material)) {
      resources.add(m.material);
      if (m.material.userData.paving) {
        resources.add(m.material.userData.paving);
      } else if (m.material.map) {
        resources.add(m.material.map);
      }
    }
  });
  for (const resource of resources) {
    if (!permanent.has(resource)) {
      resource.dispose();
    }
  }
  root.clear();
}
