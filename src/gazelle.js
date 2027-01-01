import * as T from 'three';
import { gazelle } from './vehicle-specs.js';
import { box, group, label, rod, consolidate, wheel } from './shared.js';
import { tex, amber, warmGlass } from './primitives.js';

// Short bonnet, sloped screen, raised pressed roof and asymmetrical sliding door.
export function buildGazelle(parent, lamp, spec = gazelle) {
  const bread = spec.bodyType === 'bread';
  const plate = bread ? 'А 332 ВТ  39' : 'К 270 МЕ  39';
  const shell = group(parent);
  const wheels = [];
  const blue = bread ? 0xd4c597 : 0x235282;
  const trim = 0x292e31;
  const steel = 0x92979a;
  const white = 0xe0dfcf;
  const glass = new T.MeshStandardMaterial({ color: 0x26373e, roughness: 0.21, metalness: 0.32 });
  const part = (...a) => box(shell, ...a);
  const bar = (c, a, b, w) => rod(shell, c, a, b, w);
  // Each station describes the waist and the narrowing upper panel.
  function skin(rows, material) {
    const vertices = [];
    const faces = [];
    for (const [z, y, w, top, crown] of rows) {
      const n = vertices.length / 3;
      for (const [x, h] of [
        [-w, 0.735],
        [-w, y],
        [-top, crown - 0.055],
        [-top + 0.075, crown],
        [top - 0.075, crown],
        [top, crown - 0.055],
        [w, y],
        [w, 0.735],
      ]) {
        vertices.push(x, h, z);
      }
      if (n) {
        for (let j = 0; j < 8; j++) {
          const a = n + j;
          const b = n + ((j + 1) % 8);
          faces.push(a - 8, b - 8, b, a - 8, b, a);
        }
      }
    }
    const last = vertices.length / 3 - 8;
    for (let j = 1; j < 7; j++) {
      faces.push(0, j + 1, j, last, last + j, last + j + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color: material, side: T.DoubleSide, roughness: 0.5 }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    shell.add(mesh);
  }
  skin(
    [
      [-2.63, 0.88, 0.877, 0.834, 1.005],
      [-2.51, 0.94, 0.948, 0.91, 1.085],
      [-2.12, 1.15, 0.975, 0.932, 1.205],
      [-1.53, 1.23, 0.99, 0.899, 1.983],
      [-1.37, 1.24, 0.99, 0.895, 2.067],
      [bread ? -0.52 : -0.65, 1.24, 0.994, 0.89, 2.18],
      ...(bread
        ? []
        : [
            [2.51, 1.24, 0.994, 0.89, 2.18],
            [2.59, 1.24, 0.966, 0.87, 2.14],
          ]),
    ],
    blue,
  );
  part(trim, 0, 0.51, 0, 1.54, 0.42, 4.99);
  part(trim, 0, 0.553, -2.61, 1.968, 0.235, 0.25);
  part(trim, 0, 0.465, 2.61, 1.99, 0.19, 0.25);
  part(trim, 0, 0.813, -2.642, 1.023, 0.298, 0.05);
  for (let i = 0; i < 5; i++) {
    part(0x596068, 0, 0.705 + i * 0.056, -2.675, 0.98, 0.014, 0.025);
  }
  const front = group(shell, 0, 0, -2.689);
  front.rotation.y = Math.PI;
  label(front, 'ГАЗ', 0, 0.86, 0, 0.178, 0.073, '#8e928b', '#202532');
  label(front, plate, 0, 0.528, 0.038, 0.52, 0.112, '#e3dfce', '#15171b');
  bar(trim, [-0.89, 1.217, -2.126], [0.89, 1.217, -2.126], 0.048);
  const wind = group(shell, 0, 1.595, -1.835);
  wind.rotation.x = 0.65;
  box(wind, trim, 0, 0, 0, 1.807, 0.935, 0.035);
  box(wind, glass, 0, 0, -0.021, 1.735, 0.86, 0.021);
  if (!bread) {
    for (let i = -4; i <= 4; i++) {
      part(0x365e83, i * 0.18, 2.183, 0.963, 0.038, 0.034, 3.015);
    }
  }
  for (const d of [-1, 1]) {
    for (const z of gazelle.axleZ) {
      const front = z < 0;
      const halfTrack = front ? gazelle.halfTrack : gazelle.rearHalfTrack;
      const pivot = group(parent, d * halfTrack, gazelle.wheelRadius, z);
      const axle = group(pivot);
      wheels.push({ pivot, axle, d, front, halfTrack });
      function disk(offset, radius, width, color) {
        box(axle, color, offset * d, 0, 0, radius * 2, width, radius * 2, wheel, Math.PI / 2);
      }
      const outer = front ? 0 : 0.105;
      for (const shift of front ? [0] : [-outer, outer]) {
        disk(shift, gazelle.wheelRadius, 0.175, 0x202021);
      }
      disk(outer + 0.087, 0.215, 0.025, steel);
      disk(outer + 0.102, 0.168, 0.012, 0x55595a);
      disk(outer + 0.12, 0.097, 0.06, steel);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        box(
          axle,
          trim,
          d * (outer + 0.115),
          0.137 * Math.cos(a),
          0.137 * Math.sin(a),
          0.042,
          0.018,
          0.042,
          wheel,
          Math.PI / 2,
        );
      }
      consolidate(axle);
      for (let j = 0; j < 12; j++) {
        const edge = (k) => [
          d * 1.005,
          0.34 + 0.403 * Math.sin((k * Math.PI) / 12),
          z + 0.412 * Math.cos((k * Math.PI) / 12),
        ];
        bar(blue, edge(j), edge(j + 1), 0.064);
      }
      part(trim, d * 0.86, 0.286, z + 0.41, 0.26, 0.31, 0.043);
    }
    for (const [a, b] of [
      [-2.59, -2.15],
      [-1.33, bread ? -0.52 : 0.74],
      ...(bread ? [] : [[1.57, 2.58]]),
    ]) {
      part(blue, d * 0.892, 0.56, (a + b) / 2, 0.195, 0.38, b - a);
      part(trim, d * 0.996, 0.45, (a + b) / 2, 0.024, 0.094, b - a);
    }
    part(warmGlass, d * 0.704, 0.842, -2.642, 0.317, 0.196, 0.073);
    part(amber, d * 0.898, 0.842, -2.596, 0.084, 0.19, 0.094);
    const side = group(shell, d * 0.991, 1.24, 0);
    side.rotation.z = d * 0.11;
    box(side, trim, 0, 0.33, -1.109, 0.035, 0.68, 0.864);
    box(side, glass, d * 0.023, 0.33, -1.109, 0.021, 0.61, 0.794);
    bar(trim, [d * 0.957, 1.28, -1.55], [d * 1.136, 1.302, -1.72], 0.041);
    part(trim, d * 1.153, 1.402, -1.72, 0.182, 0.293, 0.074);
    part(steel, d * 1.153, 1.405, -1.678, 0.157, 0.259, 0.017);
    for (const z of bread ? [-0.61] : [-0.61, 1.04]) {
      box(side, 0x173e64, 0, 0.4, z, 0.027, 0.73, 0.021);
    }
    part(trim, d * 0.996, 0.924, -0.625, 0.017, 0.922, 0.018);
    part(trim, d * 1.008, 1.12, -0.807, 0.035, 0.044, 0.176);
    if (bread) {
      part(trim, d * 0.86, 0.53, 0.04, 0.26, 0.28, 0.8);
      part(trim, d * 0.84, 0.64, 2.39, 0.24, 0.18, 0.39);
      for (const [x, color] of [
        [0.61, white],
        [0.736, lamp],
        [0.86, amber],
      ]) {
        part(color, d * x, 0.653, 2.602, 0.119, 0.122, 0.042);
      }
      continue;
    }
    if (d > 0) {
      part(trim, 1.001, 1, 1.04, 0.02, 0.51, 0.018);
      part(trim, 1.009, 1.133, -0.37, 0.024, 0.043, 0.19);
      part(steel, 1, 1.26, 1.79, 0.019, 0.032, 1.51);
    }
    const sign = group(shell, d * 1.003, 0.956, 0.974);
    sign.rotation.y = (d * Math.PI) / 2;
    label(sign, 'ПОЧТА РОССИИ', 0, 0, 0, 1.92, 0.27, '#214b77', '#f7f2db');
    part(white, d * 0.998, 0.779, 1, 0.023, 0.055, 3.08);
    part(blue, d * 0.435, 1.3, 2.601, 0.85, 1.557, 0.046);
    part(trim, d * 0.437, 1.658, 2.632, 0.751, 0.622, 0.022);
    part(glass, d * 0.437, 1.658, 2.649, 0.709, 0.58, 0.019);
    for (const h of [0.73, 1.91]) {
      part(steel, d * 0.846, h, 2.644, 0.101, 0.063, 0.052);
    }
    part(trim, d * 0.908, 0.876, 2.614, 0.108, 0.54, 0.065);
    for (const [h, c] of [
      [1.05, amber],
      [0.938, lamp],
      [0.828, white],
      [0.713, 0x9c3234],
    ]) {
      part(c, d * 0.908, h, 2.655, 0.089, 0.098, 0.026);
    }
  }
  if (bread) {
    const enamel = 0xe6d7ac;
    const rust = 0x8e4527;
    part(trim, 0, 0.8, 1.07, 1.96, 0.14, 3.05);
    part(enamel, 0, 1.74, 1.07, 2.01, 1.76, 3.04);
    part(steel, 0, 2.64, 1.07, 2.07, 0.075, 3.11);
    for (const d of [-1, 1]) {
      part(steel, d * 1.014, 0.91, 1.07, 0.035, 0.075, 3.08);
      for (const z of [-0.44, 2.581]) {
        part(steel, d * 1.007, 1.76, z, 0.06, 1.73, 0.064);
      }
      part(amber, d * 0.917, 2.536, 2.604, 0.099, 0.056, 0.038);
      part(rust, d * 0.965, 1.027, 2.604, 0.078, 0.099, 0.03);
    }
    // Four tray lockers open to the kerb on the right.
    for (let j = 0; j < 4; j++) {
      const z = -0.04 + j * 0.74;
      part(trim, 1.01, 1.73, z, 0.025, 1.49, 0.714);
      part(enamel, 1.03, 1.73, z, 0.027, 1.44, 0.68);
      part(rust, 1.046, 1.28, z, 0.012, 0.052, 0.68);
      part(trim, 1.062, 1.61, z + 0.248, 0.032, 0.18, 0.049);
      for (const y of [1.18, 2.23]) {
        part(steel, 1.057, y, z - 0.32, 0.047, 0.085, 0.134);
      }
      for (let k = 0; k < 4; k++) {
        part(steel, 1.048, 2.23 + k * 0.037, z, 0.014, 0.017, 0.32);
      }
    }
    const sign = group(shell, -1.013, 1.815, 1.07);
    sign.rotation.y = -Math.PI / 2;
    label(sign, 'Х Л Е Б', 0, 0, 0, 1.48, 0.41, '#e6d7ac', '#833b22');
    label(shell, 'Х Л Е Б', 0, 1.81, 2.607, 1.19, 0.34, '#e6d7ac', '#833b22');
    for (const h of [1.38, 2.22]) {
      part(rust, 0, h, 2.596, 1.96, 0.032, 0.018);
    }
    label(shell, plate, 0, 0.628, 2.642, 0.53, 0.114, '#e3dfce', '#15171b');
  } else {
    part(trim, 0, 1.29, 2.626, 0.019, 1.587, 0.018);
    part(trim, 0.115, 1.176, 2.644, 0.152, 0.04, 0.05);
    const stripe = new T.MeshBasicMaterial({
      map: tex(
        1024,
        128,
        (g) => {
          g.fillStyle = '#deded2';
          g.fillRect(0, 0, 1024, 128);
          g.fillStyle = '#1f4064';
          g.font = 'bold 92px Arial';
          g.textAlign = 'center';
          g.fillText('ПОЧТА     РОССИИ', 512, 98);
          g.fillRect(508, 0, 8, 128);
        },
        false,
      ),
    });
    part(stripe, 0, 1, 2.65, 1.675, 0.212, 0.013);
    label(shell, 'К 270 МЕ  39', -0.4, 0.735, 2.641, 0.53, 0.114, '#e3dfce', '#15171b');
  }
  consolidate(shell);
  return { shell, wheels };
}
