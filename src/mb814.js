// Mercedes-Benz LN2. Cab faces -Z, wheel pivots sit on the axle centrelines.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mailTruck as model } from './vehicle-specs.js';
import { dark, amber, warmGlass, steel } from './primitives.js';
import { box, group, rod, drum, cube, consolidate, label } from './shared.js';
const { rim, trim, paint } = model.colors;
const { PI } = Math;

export function runningGear(truck, body) {
  const wheels = [];
  const tyre = 0x191b1a;
  const diameter = model.wheelRadius * 2;
  for (const z of model.axleZ) {
    const front = z < 0;
    box(body, trim, 0, model.wheelRadius, z, 0.135, 1.8, 0.135, drum, PI / 2);
    for (const d of [-1, 1]) {
      const pivot = group(truck, d * model.halfTrack, model.wheelRadius, z);
      const axle = group(pivot);
      wheels.push({ pivot, axle, d, front });
      const disc = (offset, size, width, c) =>
        box(axle, c, d * offset, 0, 0, size, width, size, drum, PI / 2);
      const outer = front ? 0 : 0.127;
      if (!front) {
        disc(-outer, diameter, 0.235, tyre);
      }
      disc(outer, diameter, 0.235, tyre);
      disc(outer + 0.114, 0.69, 0.02, 0x272827);
      disc(outer + 0.124, 0.482, 0.025, rim);
      disc(outer + 0.136, 0.401, 0.022, front ? steel : trim);
      disc(outer + 0.15, 0.235, 0.045, rim);
      disc(outer + 0.175, 0.128, 0.05, steel);
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        box(
          axle,
          trim,
          d * (outer + 0.174),
          Math.sin(a) * 0.093,
          Math.cos(a) * 0.093,
          0.027,
          0.02,
          0.027,
          drum,
          PI / 2,
        );
      }
      consolidate(axle);
      // Segmented wheel arches and flexible flap behind each tyre.
      for (let i = -3; i <= 3; i++) {
        const angle = i * 0.39;
        box(
          body,
          trim,
          d * (front ? 0.964 : 0.891),
          model.wheelRadius + 0.49 * Math.cos(angle),
          z + 0.49 * Math.sin(angle),
          front ? 0.36 : 0.54,
          0.067,
          0.21,
          cube,
          0,
          angle,
        );
      }
      box(body, trim, d * 0.91, 0.38, z + 0.51, front ? 0.36 : 0.51, 0.46, 0.042);
    }
  }
  // Frame outriggers, fuel tank, battery case, silencer and spare.
  for (const z of [-1.22, 0.42, 1.65, 2.95]) {
    box(body, trim, 0, 0.976, z, 2.37, 0.28, 0.1);
  }
  box(body, steel, 0.74, 0.62, -0.52, 0.59, 0.56, 1.28);
  for (const z of [-0.94, -0.12]) {
    box(body, trim, 0.74, 0.62, z, 0.61, 0.58, 0.055);
  }
  box(body, trim, 0.88, 0.921, -0.81, 0.12, 0.064, 0.12, drum);
  box(body, trim, -0.73, 0.65, -0.95, 0.61, 0.5, 0.75);
  box(body, steel, -0.73, 0.92, -0.95, 0.64, 0.055, 0.78);
  box(body, steel, -0.71, 0.56, 0.05, 0.31, 1, 0.31, drum, 0, PI / 2);
  rod(body, trim, [-0.71, 0.56, 0.48], [-1.16, 0.41, 0.76], 0.079);
  box(body, tyre, 0, 0.46, 2.65, diameter, 0.236, diameter, drum);
  box(body, steel, 0, 0.331, 2.65, 0.45, 0.04, 0.45, drum);
  // Tie the rear light carrier and underride guard into the frame.
  box(body, trim, 0, 0.81, 3.636, 2.38, 0.22, 0.11);
  for (const d of [-1, 1]) {
    rod(body, trim, [d * 0.39, 0.73, 3.42], [d * 0.64, 0.49, 3.77], 0.105);
    box(body, trim, d * 0.68, 1.016, 3.619, 0.095, 0.34, 0.087);
  }
  return wheels;
}

export function cab814(body) {
  const rounded = new RoundedBoxGeometry(1, 1, 1, 2, 0.046);
  const panel = (c, { width, height, length, y, z }) =>
    box(body, c, 0, y, z, width, height, length, rounded);
  panel(paint, model.cab);
  panel(paint, model.cabRoof);
  // Rake only the windscreen. The rear wall stays vertical.
  const glass = new T.BoxGeometry(model.glass.width, model.glass.height, model.glass.length);
  const points = glass.attributes.position;
  for (let i = 0; i < points.count; i++) {
    if (points.getZ(i) < 0) {
      points.setZ(i, points.getZ(i) + 0.225 * points.getY(i));
    }
  }
  glass.computeVertexNormals();
  box(body, dark, 0, model.glass.y, model.glass.z, 1, 1, 1, glass);
  box(body, paint, 0, 2.06, -1.81, 2.231, 0.84, 0.28);
  box(body, trim, 0, 0.63, -3.728, 2.29, 0.37, 0.26, rounded);
  box(body, trim, 0, 1.249, -3.751, 1.77, 0.817, 0.065, rounded);
  for (let i = 0; i < 9; i++) {
    box(body, 0x424340, 0, 0.91 + i * 0.085, -3.797, 1.68, 0.027, 0.043);
  }
  // Chrome ring and three spokes, mounted proud of the grille.
  box(body, rim, 0, 1.29, -3.842, 1, 1, 1, new T.TorusGeometry(0.178, 0.013, 6, 36));
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * PI) / 3;
    rod(
      body,
      rim,
      [0, 1.29, -3.846],
      [0.177 * Math.sin(a), 1.29 + 0.177 * Math.cos(a), -3.846],
      0.031,
    );
  }
  for (const d of [-1, 1]) {
    box(body, paint, d * 1.092, 2.079, -3.614, 0.069, 0.842, 0.093, cube, 0, 0.221);
    box(body, paint, d * 1.093, 2.084, -2.14, 0.051, 0.825, 0.17);
    box(body, trim, d * 1.097, 2.078, -3.237, 0.035, 0.78, 0.035);
    box(body, trim, d * 1.129, 1.46, -2.25, 0.04, 0.052, 0.23);
    box(body, trim, d * 1.13, 1.025, -3.38, 0.037, 0.39, 0.47);
    box(body, rim, d * 1.019, 0.584, -3.37, 0.31, 0.06, 0.47);
    box(body, rim, d * 1.019, 0.805, -3.37, 0.31, 0.06, 0.47);
    box(body, warmGlass, d * 0.778, 0.632, -3.873, 0.434, 0.192, 0.042);
    box(body, amber, d * 1.044, 0.632, -3.873, 0.086, 0.192, 0.042);
    box(body, amber, d * 1.033, 1.49, -3.738, 0.145, 0.116, 0.048);
    box(body, trim, d * 0.513, 1.794, -3.722, 0.831, 0.027, 0.031, cube, -0.075);
    for (const y of [1.73, 2.32]) {
      rod(body, trim, [d * 1.084, y, -3.482], [d * 1.397, y, -3.39], 0.035);
    }
    box(body, trim, d * 1.397, 2.025, -3.39, 0.222, 0.609, 0.106, rounded);
    box(body, rim, d * 1.397, 2.025, -3.327, 0.188, 0.541, 0.026);
    label(body, '814', d * 1.132, 1.422, -3.37, 0.284, 0.104, '#272825', '#eee').rotation.y =
      (d * PI) / 2;
  }
  label(body, 'KLT 704', 0, 0.625, -3.88, 0.587, 0.143, '#fffde4', '#232426').rotation.y = PI;
}
