import { RingGeometry, BoxGeometry, BufferGeometry, Float32BufferAttribute } from 'three';
import { box, wheel, cube, rod } from './shared.js';
import { dark, red, amber, white, warmGlass } from './primitives.js';

import { styles } from './car-profiles.js';
const [classic, hatch, , estate, passat, , audi, samara] = styles;
const trim = 0x202327;
const chrome = 0xaaa99e;
const grilleRing = new RingGeometry(0.029, 0.038, 16);

export function passengerCar(root, paint, style, distant = false) {
  const { half, width, axle, belt, roof, rear, back, front, top } = style;
  const vintage = style === classic;
  const edge = vintage ? chrome : trim;
  const body = (...args) => box(root, ...args);
  const glass = new BoxGeometry();
  const p = glass.attributes.position;
  const height = roof - 0.055 - belt;
  const side = width / 2 - 0.022;
  const inset = vintage ? 0.082 : style === audi ? 0.158 : 0.118;
  for (let i = 0; i < p.count; i++) {
    const high = p.getY(i) > 0;
    const nose = p.getZ(i) > 0;
    p.setXYZ(
      i,
      Math.sign(p.getX(i)) * (side - (high ? inset : 0)),
      high ? height : 0,
      nose ? (high ? top : front) : high ? back : rear,
    );
  }
  glass.computeVertexNormals();
  if (style === passat || style === audi || style === samara) {
    // Three horizontal rings form a tucked sill, shoulder and sloping bonnet.
    const positions = [];
    const indices = [];
    for (const [h, shrink, end] of [
      [0.28, 0.06, 0.05],
      [0.65, 0, 0],
      [belt, 0.018, 0.015],
    ]) {
      const x = width / 2 - shrink;
      const z = half - end;
      for (const [a, b] of [
        [-x, -z],
        [x, -z],
        [x, front],
        [x, z],
        [-x, z],
        [-x, front],
      ]) {
        positions.push(a, h === belt && b === z ? 0.805 : h, b);
      }
    }
    for (let i = 0; i < 12; i++) {
      const j = i % 6 === 5 ? i - 5 : i + 1;
      indices.push(i, i + 6, j, j, i + 6, j + 6);
    }
    indices.push(12, 17, 13, 13, 17, 14, 17, 16, 14, 14, 16, 15, 0, 1, 3, 0, 3, 4);
    const hull = new BufferGeometry();
    hull.setAttribute('position', new Float32BufferAttribute(positions, 3));
    hull.setIndex(indices);
    const panels = hull.toNonIndexed();
    panels.computeVertexNormals();
    body(paint, 0, 0, 0, 1, 1, 1, panels);
  } else {
    body(paint, 0, (0.28 + belt) / 2, 0, width, belt - 0.28, half * 2);
  }
  body(dark, 0, belt, 0, 1, 1, 1, glass);
  body(
    paint,
    0,
    roof - 0.027,
    (back + top) / 2,
    (side - inset) * 2 + 0.038,
    0.06,
    top - back + 0.04,
  );
  if (distant) {
    return;
  }
  const bumper = vintage ? 0.075 : 0.16;
  for (const d of [-1, 1]) {
    const x = side * d;
    const upper = (side - inset) * d;
    const upright = (a, b, r, c) => rod(root, c, [x, belt, a], [upper, belt + height, b], r);
    upright(rear, back, vintage ? 0.057 : 0.077, paint);
    upright(front, top, 0.035, paint);
    upright(-0.09, -0.18, 0.042, edge);
    if (style === hatch || style === estate || style === passat) {
      upright(-1.03, -0.94, 0.054, paint);
    }
    if (style === estate || style === passat) {
      for (const z of [-1.66, 0.018]) {
        body(trim, d * 0.55, roof + 0.018, z, 0.05, 0.05, 0.1);
      }
      body(trim, d * 0.55, roof + 0.048, -0.82, 0.036, 0.048, 1.86);
    }
    body(style === audi ? paint : edge, 0, 0.42, d * (half + 0.036), width + 0.038, bumper, 0.104);
    body(trim, 0, 0.42, d * (half + 0.092), width - 0.08, 0.037, 0.014);
    body(
      white,
      0,
      d === 1 ? 0.55 : 0.63,
      d * (half + (style === samara && d < 0 ? 0.032 : 0.012)),
      0.45,
      0.103,
      0.02,
    );
    body(trim, d * (side + 0.029), 0.56, 0, 0.02, vintage ? 0.022 : 0.067, half * 2 - 0.08);
    body(edge, d * (side + 0.015), belt - 0.017, (front + rear) / 2, 0.02, 0.031, front - rear);
    body(trim, x + d * 0.081, belt + 0.098, front - 0.22, 0.165, 0.093, 0.132);
    for (const z of [-0.9, 0.013]) {
      body(edge, x + d * 0.035, belt - 0.113, z, 0.027, 0.031, 0.148);
      body(trim, x + d * 0.026, 0.622, z - 0.115, 0.009, 0.46, 0.009);
    }
    for (const z of [-axle, axle].map((z) => z + (style.axleOffset ?? 0))) {
      body(0x17181a, x - d * 0.035, 0.298, z, 0.606, 0.178, 0.606, wheel, Math.PI / 2);
      body(chrome, x + d * 0.056, 0.298, z, 0.365, 0.021, 0.365, wheel, Math.PI / 2);
      if (style === audi || style === passat) {
        const holes = style === audi ? 8 : 6;
        for (let i = 0; i < holes; i++) {
          const angle = (2 * Math.PI * i) / holes;
          body(
            trim,
            x + d * 0.07,
            0.298 + 0.125 * Math.sin(angle),
            z + 0.125 * Math.cos(angle),
            0.042,
            0.012,
            0.042,
            wheel,
            Math.PI / 2,
          );
        }
      } else {
        body(trim, x + d * 0.07, 0.298, z, 0.171, 0.021, 0.171, wheel, Math.PI / 2);
      }
      body(chrome, x + d * 0.082, 0.298, z, 0.114, 0.01, 0.114, wheel, Math.PI / 2);
    }
    body(red, d * 0.593, 0.664, -half - 0.019, 0.36, 0.158, 0.039);
    body(amber, d * 0.724, 0.664, -half - 0.043, 0.088, 0.158, 0.017);
    body(amber, d * 0.74, 0.707, half + 0.027, 0.087, 0.15, 0.058);
    if (vintage) {
      for (const offset of [0.451, 0.628]) {
        body(chrome, d * offset, 0.707, half + 0.036, 0.176, 0.052, 0.176, wheel, 0, Math.PI / 2);
        body(
          warmGlass,
          d * offset,
          0.707,
          half + 0.065,
          0.143,
          0.024,
          0.143,
          wheel,
          0,
          Math.PI / 2,
        );
      }
    } else {
      body(warmGlass, d * 0.524, 0.707, half + 0.031, 0.326, 0.153, 0.055);
    }
  }
  if (style === passat) {
    body(paint, 0, 0.708, half + 0.017, 0.71, 0.18, 0.04);
    body(trim, 0, 0.685, half + 0.04, 0.24, 0.085, 0.012);
    body(chrome, 0, 0.708, half + 0.055, 0.118, 0.022, 0.118, wheel, 0, Math.PI / 2);
    body(trim, 0, 0.81, -half - 0.034, 1.48, 0.042, 0.039);
    rod(root, trim, [0.52, belt + 0.042, rear - 0.029], [-0.23, belt + 0.097, rear - 0.009], 0.014);
    return;
  }
  if (style === audi) {
    body(0x731e20, 0, 0.77, -half - 0.023, 1.48, 0.065, 0.042);
    body(chrome, 0, 0.703, half + 0.012, 0.725, 0.212, 0.024);
    body(trim, 0, 0.707, half + 0.031, 0.684, 0.175, 0.02);
    for (let i = -6; i <= 6; i++) {
      body(0x434547, i * 0.049, 0.707, half + 0.045, 0.013, 0.153, 0.009);
    }
    for (const i of [-1.5, -0.5, 0.5, 1.5]) {
      body(chrome, i * 0.058, 0.71, half + 0.054, 1, 1, 1, grilleRing);
    }
    for (const side of [-1, 1]) {
      body(white, side * 0.55, 0.382, half + 0.096, 0.21, 0.06, 0.012);
    }
    return;
  }
  if (style === samara) {
    body(trim, 0, 0.637, -half - 0.011, 1.53, 0.213, 0.017);
    body(paint, 0, belt + 0.008, -1.748, 1.57, 0.029, 0.525);
    body(trim, 0, 0.338, half + 0.061, 0.86, 0.068, 0.046);
  }
  body(trim, 0, 0.707, half + 0.014, vintage ? 1.413 : 0.7, 0.194, 0.026);
  for (let i = -1; i <= 1; i++) {
    body(vintage ? chrome : 0x44484a, 0, 0.707 + i * 0.05, half + 0.031, 0.681, 0.012, 0.013, cube);
  }
  body(chrome, 0, 0.708, half + 0.046, 0.073, 0.079, 0.014);
}
