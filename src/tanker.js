import { milkTruck } from './vehicle-specs.js';
import * as T from 'three';
import { box, group, rod, orb, drum, cube, label, consolidate } from './shared.js';
import { dark, steel, amber, white, warmGlass } from './primitives.js';

// Long bonnet, framed cab and two insulated tank sections on a 3.70 m chassis.
export function tanker(parent, lamp) {
  const shell = group(parent);
  const wheels = [];
  const { blue, enamel, trim, rubber } = milkTruck.colors;
  const vessel = milkTruck.tank;
  const tube = new T.CylinderGeometry(0.5, 0.5, 1, 40);
  const part = (...args) => box(shell, ...args);
  const bar = (a, b, r = 0.04, c = steel) => rod(shell, c, a, b, r);
  for (const d of [-1, 1]) {
    part(trim, d * 0.44, 0.72, 0, 0.17, 0.28, 5.86);
    for (const z of milkTruck.axleZ) {
      const pivot = group(parent, d * milkTruck.halfTrack, milkTruck.wheelRadius, z);
      const axle = group(pivot);
      wheels.push({ pivot, axle, d, front: z < 0 });
      function hub(offset, r, w, c) {
        box(axle, c, d * offset, 0, 0, r, w, r, tube, Math.PI / 2);
      }
      hub(0, 0.98, 0.275, rubber);
      if (z > 0) {
        hub(-0.29, 0.98, 0.26, rubber);
      }
      hub(0.14, 0.79, 0.025, trim);
      hub(0.16, 0.57, 0.035, 0x939287);
      hub(0.19, 0.34, 0.075, steel);
      for (let j = 0; j < 6; j++) {
        const t = (j * Math.PI) / 3;
        box(
          axle,
          trim,
          d * 0.23,
          0.13 * Math.sin(t),
          0.13 * Math.cos(t),
          0.05,
          0.03,
          0.05,
          drum,
          Math.PI / 2,
        );
      }
      consolidate(axle);
      part(z < 0 ? blue : trim, d * 0.94, 1.08, z, 0.44, 0.105, 1.18);
      for (const side of [-1, 1]) {
        part(
          z < 0 ? blue : trim,
          d * 0.94,
          0.95,
          z + side * 0.68,
          0.44,
          0.09,
          0.38,
          cube,
          0,
          side * 0.73,
        );
      }
      part(rubber, d * 0.93, 0.53, z + 0.78, 0.47, 0.66, 0.05);
    }
    part(trim, d * 0.94, 0.59, -0.84, 0.4, 0.09, 0.8);
    part(steel, d * 0.82, 0.77, 0.1, 0.52, 0.52, 0.92);
  }
  part(blue, 0, 1.24, -1.05, 2.01, 0.92, 1.38);
  part(dark, 0, 1.98, -1.05, 1.96, 0.68, 1.31);
  part(blue, 0, 2.36, -1, 2.08, 0.14, 1.43);
  part(blue, 0, 2, -0.37, 2, 0.75, 0.08);
  part(blue, 0, 1.245, -2.35, 1.5, 0.65, 1.36);
  part(enamel, 0, 1.18, -3.04, 1.96, 0.65, 0.085);
  for (let i = -8; i <= 8; i++) {
    part(trim, i * 0.071, 1.18, -3.09, 0.038, 0.49, 0.015);
  }
  part(trim, 0, 0.77, -3.08, 2.27, 0.17, 0.17);
  for (const d of [-1, 1]) {
    for (const z of [-1.69, -0.75, -0.4]) {
      part(blue, d * 0.975, 1.99, z, 0.092, 0.715, 0.068);
    }
    part(steel, d * 1.024, 1.52, -0.72, 0.05, 0.06, 0.22);
    part(warmGlass, d * 0.815, 1.17, -3.105, 0.255, 0.065, 0.255, tube, 0, Math.PI / 2);
    part(amber, d * 0.955, 1.39, -3.102, 0.1, 0.09, 0.06);
    for (const h of [1.71, 2.26]) {
      bar([d * 0.98, h, -1.55], [d * 1.32, 1.98, -1.62]);
    }
    part(trim, d * 1.32, 2, -1.62, 0.24, 0.46, 0.085);
    part(0x89979b, d * 1.32, 2, -1.57, 0.2, 0.418, 0.02);
  }
  const tank = new T.MeshStandardMaterial({ color: enamel, metalness: 0.28, roughness: 0.5 });
  part(
    tank,
    0,
    vessel.y,
    vessel.z,
    vessel.width,
    vessel.length,
    vessel.height,
    tube,
    0,
    Math.PI / 2,
  );
  for (const z of vessel.ends) {
    part(tank, 0, vessel.y, z, vessel.width, vessel.height, vessel.capDepth, orb);
  }
  for (const z of vessel.hoops) {
    part(steel, 0, 1.89, z, 2.06, 0.075, 1.66, tube, 0, Math.PI / 2);
    part(steel, 0, 1.055, z, 1.81, 0.22, 0.115);
  }
  for (const z of [0.59, 2]) {
    part(steel, 0, 2.7, z, 0.57, 0.18, 0.57, tube);
    part(enamel, 0, 2.81, z, 0.66, 0.075, 0.66, tube);
    part(trim, 0, 2.88, z, 0.51, 0.06, 0.07);
  }
  for (const d of [-1, 1]) {
    part(blue, d * 1.014, 1.88, 1.31, 0.026, 0.29, 2.78);
    label(shell, 'PIENAS', d * 1.037, 1.88, 1.31, 1.33, 0.27, '#305a70').rotation.y =
      (d * Math.PI) / 2;
    part(steel, d * 1.045, 1.35, 1.33, 0.19, 0.075, 3.16);
    bar([d * 0.47, 1.16, 2.46], [d * 0.47, 0.88, 2.94], 0.107);
    part(lamp, d * 0.91, 0.81, 3.04, 0.27, 0.15, 0.082);
    part(amber, d * 1.08, 0.81, 3.04, 0.08, 0.15, 0.082);
    part(white, d * 0.86, 0.53, 3.06, 0.3, 0.085, 0.025);
  }
  part(trim, 0, 0.77, 2.935, 2.28, 0.27, 0.15);
  part(steel, 0, 0.52, 3.01, 2.25, 0.13, 0.076);
  label(shell, 'PIENAS', 0, 1.98, 2.966, 1.01, 0.244, '#305a70');
  label(shell, 'KLP  531', 0, 0.775, 3.04, 0.65, 0.157, '#e1e1ce', '#141719');
  // The domed end projects to z=2.965. Keep both stiles and all
  // treads aft of it and return only above the tank, to the rear hoop.
  const { ladderZ } = vessel;
  for (const x of [-0.98, -0.62]) {
    const top = 1.89 + 0.83 * Math.sqrt(1 - (x / 1.03) ** 2);
    bar([x, 0.72, ladderZ], [x, 2.85, ladderZ], 0.044);
    bar([x, 0.74, 2.96], [x, 0.74, ladderZ], 0.052);
    bar([x, 2.85, ladderZ], [x, 2.96, 2.98], 0.044);
    bar([x, 2.96, 2.98], [x, 2.96, 2.56], 0.044);
    bar([x, 2.96, 2.56], [x, top, 2.56], 0.044);
  }
  for (let j = 0; j < 7; j++) {
    bar([-0.98, 0.99 + j * 0.275, ladderZ], [-0.62, 0.99 + j * 0.275, ladderZ], 0.038);
  }
  part(steel, 0, 1.35, 2.92, 0.28, 0.19, 0.24, tube, 0, Math.PI / 2);
  part(0xa32e21, 0, 1.35, 3.03, 0.31, 0.05, 0.31, tube, 0, Math.PI / 2);
  consolidate(shell);
  return { shell, wheels };
}

// Both reduced traffic models face +Z. Bake the rigid parts into one
// vertex-coloured mesh so an approaching tanker costs a single draw.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function trafficTanker(medium) {
  const { blue, trim, rubber, enamel } = milkTruck.colors;
  const tank = milkTruck.tank;
  const parts = [];
  const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, medium ? 24 : 12);
  const cap = new T.SphereGeometry(0.5, medium ? 20 : 10, medium ? 10 : 5);
  function add(paint, x, y, z, width, height, length, geometry = cube, rx = 0, rz = 0) {
    const part = geometry.clone();
    part.scale(width, height, length);
    part.rotateX(rx);
    part.rotateZ(rz);
    part.translate(x, y, z);
    const color = paint.color ?? new T.Color(paint);
    const rgb = new Float32Array(part.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) {
      color.toArray(rgb, i);
    }
    part.setAttribute('color', new T.BufferAttribute(rgb, 3));
    parts.push(part);
  }
  add(trim, 0, 0.72, 0, 1.3, 0.28, 5.86);
  add(blue, 0, 1.24, 1.05, 2.01, 0.92, 1.38);
  add(dark, 0, 1.98, 1.05, 1.96, 0.68, 1.31);
  add(blue, 0, 2.36, 1, 2.08, 0.14, 1.43);
  add(blue, 0, 1.245, 2.35, 1.5, 0.65, 1.36);
  add(enamel, 0, 1.18, 3.04, 1.96, 0.65, 0.085);
  add(trim, 0, 0.77, 3.08, 2.27, 0.17, 0.17);
  add(trim, 0, 0.77, -2.935, 2.28, 0.27, 0.15);
  add(enamel, 0, tank.y, -tank.z, tank.width, tank.length, tank.height, cylinder, Math.PI / 2);
  for (const z of tank.ends) {
    add(enamel, 0, tank.y, -z, tank.width, tank.height, tank.capDepth, cap);
  }
  for (const z of [0.59, 2]) {
    add(steel, 0, 2.74, -z, 0.62, 0.22, 0.62, cylinder);
  }
  for (const d of [-1, 1]) {
    for (const z of milkTruck.axleZ) {
      add(
        rubber,
        d * milkTruck.halfTrack,
        milkTruck.wheelRadius,
        -z,
        0.98,
        0.31,
        0.98,
        cylinder,
        0,
        Math.PI / 2,
      );
      if (medium) {
        add(steel, d * 1.08, 0.49, -z, 0.53, 0.05, 0.53, cylinder, 0, Math.PI / 2);
        add(z < 0 ? blue : trim, d * 0.94, 1.08, -z, 0.44, 0.105, 1.18);
      }
    }
    if (medium) {
      add(blue, d * 1.014, 1.88, -1.31, 0.026, 0.29, 2.78);
      add(steel, d * 1.045, 1.35, -1.33, 0.19, 0.075, 3.16);
      add(blue, d * 0.975, 1.99, 1.69, 0.092, 0.715, 0.068);
      add(trim, d * 1.14, 2, 1.62, 0.38, 0.04, 0.04);
      add(trim, d * 1.32, 2, 1.62, 0.24, 0.46, 0.085);
      add(warmGlass, d * 0.815, 1.17, 3.105, 0.255, 0.065, 0.255, cylinder, Math.PI / 2);
      add(0xa32e21, d * 0.91, 0.81, -3.04, 0.27, 0.15, 0.082);
    }
  }
  if (medium) {
    for (const z of tank.hoops) {
      add(steel, 0, tank.y, -z, 2.06, 0.075, 1.66, cylinder, Math.PI / 2);
    }
    for (let i = -8; i <= 8; i++) {
      add(trim, i * 0.071, 1.18, 3.09, 0.038, 0.49, 0.015);
    }
    for (const x of [0.62, 0.98]) {
      add(steel, x, 1.91, -tank.ladderZ, 0.045, 1.94, 0.045);
    }
    for (let i = 0; i < 7; i++) {
      add(steel, 0.8, 0.99 + i * 0.275, -tank.ladderZ, 0.36, 0.04, 0.04);
    }
  }
  return new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
  );
}
