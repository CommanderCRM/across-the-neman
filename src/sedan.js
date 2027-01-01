import { BoxGeometry } from 'three';
import { box, wheel, cube } from './shared.js';
import { dark, amber, red, white, warmGlass } from './primitives.js';

// Local +Z points toward the headlights. Taper both the windscreen and sides.
const glass = new BoxGeometry(1.59, 0.52, 2.54);
const p = glass.attributes.position;
for (let i = 0; i < p.count; i++) {
  if (p.getY(i) > 0) {
    p.setXYZ(i, p.getX(i) * 0.858, p.getY(i), p.getZ(i) * 0.66 - 0.058);
  }
}
glass.computeVertexNormals();

export function sedan(a, paint) {
  const trim = 0x26282a;
  box(a, paint, 0, 0.574, 0, 1.67, 0.588, 4.14);
  box(a, dark, 0, 1.118, -0.14, 1, 1, 1, glass);
  box(a, paint, 0, 1.391, -0.198, 1.393, 0.066, 1.71);
  for (const d of [-1, 1]) {
    const x = d * 0.746;
    box(a, paint, x, 1.12, -0.19, 0.052, 0.548, 0.092, cube, d * 0.21);
    for (const end of [-1, 1]) {
      const z = -0.14 + end * 1.27;
      const run = -0.058 - end * 0.432;
      box(
        a,
        paint,
        x,
        1.12,
        z + run / 2,
        0.067,
        Math.hypot(0.52, run),
        0.064,
        cube,
        d * 0.21,
        Math.atan2(run, 0.52),
      );
    }
    box(a, trim, d * 0.84, 0.58, 0, 0.014, 0.04, 4.06);
    box(a, trim, d * 0.882, 0.987, 0.838, 0.16, 0.09, 0.11);
    box(a, trim, 0, 0.415, 2.09 * d, 1.704, 0.114, 0.118);
    box(a, white, 0, 0.575, 2.081 * d, 0.476, 0.106, 0.024);
    box(a, warmGlass, d * 0.575, 0.719, 2.086, 0.329, 0.15, 0.043);
    box(a, amber, d * 0.776, 0.719, 2.086, 0.067, 0.15, 0.043);
    box(a, red, d * 0.597, 0.664, -2.085, 0.383, 0.169, 0.04);
    for (const z of [-1.23, 1.23]) {
      box(a, 0x151719, d * 0.777, 0.298, z, 0.606, 0.183, 0.606, wheel, Math.PI / 2);
      box(a, 0x91928b, d * 0.873, 0.298, z, 0.361, 0.018, 0.361, wheel, Math.PI / 2);
      box(a, trim, d * 0.888, 0.298, z, 0.157, 0.016, 0.157, wheel, Math.PI / 2);
    }
  }
  box(a, trim, 0, 0.719, 2.087, 0.787, 0.163, 0.04);
}
