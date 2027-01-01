import { scene } from './engine.js';
import { yards } from './network.js';
import { group, box, consolidate } from './shared.js';
import { plate } from './signage.js';
import { sedan } from './sedan.js';
import { yard } from './materials.js';
import { masonry } from './facades.js';

for (const o of yards) {
  const { a, d, depth, radius } = o;
  const root = group(scene, a.x, a.h, -a.y);
  root.rotation.y = -a.t - (d * Math.PI) / 2;
  const warehouse = o.key === 'store';
  const face = -depth - 5;
  const paint =
    { bakery: 0x824733, market: 0x577163, grocer: 0x735635, station: 0x7d3931 }[o.key] ??
    (warehouse ? 0x4b6061 : 0x5d5145);
  const trim = 0xc4beae;
  const frost = 0xd4d5cf;
  // The street lies at z=0. The truck faces toward the street after reversing in.
  box(root, yard, 0, -0.485, (face - 3.5) / 2, 2 * radius, 1, -face - 3.5);
  const brick = masonry(true);
  brick.map.repeat.set(5, 1.35);
  box(root, brick, 0, 3.54, face - 6, 28, 8.5, 12);
  box(root, 0x73706a, 0, 0.26, face - 5.99, 28.15, 1.16, 12.1);
  box(root, paint, 0, 7.88, face - 6, 28.65, 0.32, 12.66);
  box(root, frost, 0, 8.1, face - 6, 28.6, 0.15, 12.6);
  for (let i = -4; i <= 4; i++) {
    for (const h of [2.4, 6.08]) {
      if (!i && h < 3) {
        continue;
      }
      const x = i * 3;
      box(root, trim, x, h, face + 0.08, 1.92, 1.91, 0.16);
      for (const side of [-1, 1]) {
        box(root, 0x445157, x + side * 0.44, h, face + 0.18, 0.79, 1.69, 0.062);
      }
      box(root, frost, x, h - 0.94, face + 0.2, 2.1, 0.09, 0.36);
    }
  }
  box(root, paint, 0, 2, face + 0.18, 4, 4.35, 0.24);
  for (let j = 0; j < 14; j++) {
    box(root, 0x41494b, 0, 0.25 + j * 0.278, face + 0.31, 3.9, 0.027, 0.04);
  }
  box(root, paint, 0, 4.18, face + 0.97, 5.5, 0.15, 2.2);
  box(root, frost, 0, 4.3, face + 0.97, 5.5, 0.1, 2.2);
  plate(root, o.company.toUpperCase(), 0, 5.65, face + 0.32, 5, 0.86, '#244050', undefined, 'shop');
  if (o.key === 'bakery') {
    // Twin flues and a covered side platform for exchanging wooden trays.
    for (const x of [-10, -8]) {
      box(root, 0x80564a, x, 10, face - 7, 1.24, 10, 1.24);
      box(root, 0x513f36, x, 15, face - 7, 1.43, 0.34, 1.43);
    }
    for (let i = 0; i < 5; i++) {
      box(root, 0x906035, 4, 0.12 + i * 0.19, face + 1, 1.1, 0.16, 0.68);
      box(root, 0xc79962, 4, 0.19 + i * 0.19, face + 1, 1.15, 0.04, 0.73);
    }
    box(root, paint, 5, 3.8, face + 1.3, 6, 0.12, 2.7);
    box(root, frost, 5, 3.9, face + 1.3, 6, 0.08, 2.7);
  }
  // A covered receiving lane at the grocery, clear for the tall postal truck.
  if (o.key === 'grocer') {
    for (const x of [-4, 4]) {
      box(root, paint, x, 2.38, -8, 0.24, 4.76, 0.24);
    }
    box(root, paint, 0, 4.74, -8, 8.7, 0.22, 1.4);
    box(root, frost, 0, 4.9, -8, 8.8, 0.11, 1.5);
    plate(root, 'ПРИЁМ ТОВАРА', 0, 4.55, -7.23, 3.8, 0.62, '#44483b', undefined, 'shop');
  }
  if (warehouse) {
    box(root, 0x77716b, 0, 0.43, face + 0.35, 5.4, 0.93, 0.7);
  }
  for (const sign of [-1, 1]) {
    const x = sign * radius;
    box(root, 0x847f77, x, 0.66, (face - 7) / 2, 0.18, 2.45, -face - 7);
    for (let z = 7; z < -face; z += 3) {
      box(root, 0x696761, x, 0.97, -z, 0.32, 2.63, 0.32);
    }
    box(root, 0xc0a052, sign * 2.7, 0.036, -depth, 0.105, 0.023, 9);
    box(root, 0xc0a052, 0, 0.036, -depth + sign * 4.5, 5.5, 0.023, 0.105);
  }
  // Lock-up garages and parking outside the manoeuvring space.
  const side = warehouse ? 1 : -1;
  for (let j = 0; j < 3; j++) {
    const x = side * (radius + 1.94 + j * 3.58);
    box(root, 0x87847a, x, 1.22, -12, 3.57, 3.44, 6);
    box(root, j === 1 ? 0x75554a : paint, x, 1.36, -8.93, 3.18, 2.76, 0.15);
    box(root, 0x323535, x, 1.36, -8.84, 0.045, 2.75, 0.035);
    box(root, frost, x, 3, -12, 3.6, 0.16, 6.45);
  }
  const bay = -side * (radius + 3.4);
  box(root, 0x89857e, bay, -0.44, -10, 5.9, 0.99, 8.1);
  const parked = group(root, bay, 0.063, -10);
  sedan(parked, warehouse ? 0x875741 : 0x8e9b9b);
  consolidate(root);
}
