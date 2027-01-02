import * as T from 'three';
import { box, group, consolidate, wheel } from './shared.js';
const lens = (color) => new T.MeshBasicMaterial({ color });
const stop = lens(0xff2912);
const amber = lens(0xff9907);
const running = lens(0xa70c05);
const head = lens(0xffe6b3);
head.color.multiplyScalar(3);

// Lamp centre, height and longitudinal position. The local +X side
// is the driver's left because the vehicle faces +Z.
const truckLamps = {
  mail: {
    front: [0.778, 0.632, 3.903],
    rear: [0.87, 0.81, 3.834],
    indicator: [1.044, 0.632, 3.903],
    outer: 1.106,
  },
  milk: {
    front: [0.815, 1.17, 3.146],
    rear: [0.91, 0.81, 3.093],
    indicator: [0.955, 1.39, 3.14],
    outer: 1.08,
  },
  van: {
    front: [0.651, 0.86, 2.234],
    rear: [0.68, 0.7, 2.19],
    indicator: [0.867, 0.86, 2.234],
    outer: 0.851,
  },
};
export function lamps(root, kind, style) {
  const classic = style?.name === '2106';
  const { front, rear, indicator, outer } = truckLamps[kind] ?? {
    front: [0.524, 0.707, style.half + 0.068],
    rear: [0.55, 0.664, style.half + 0.054],
    indicator: [0.74, 0.707, style.half + 0.066],
    outer: 0.724,
  };
  const brake = group(root);
  const low = group(root);
  for (const d of [1, -1]) {
    const blink = group(root);
    box(blink, amber, d * indicator[0], indicator[1], indicator[2], 0.091, 0.119, 0.022);
    box(blink, amber, d * outer, rear[1], -rear[2], 0.092, 0.133, 0.024);
    box(brake, stop, d * rear[0], rear[1], -rear[2] - 0.015, 0.23, 0.139, 0.019);
    box(low, running, d * rear[0], rear[1], -rear[2], 0.225, 0.13, 0.017);
    if (classic || kind === 'milk') {
      const size = classic ? 0.146 : 0.246;
      for (const x of classic ? [0.451, 0.628] : [front[0]]) {
        box(low, head, d * x, front[1], front[2] + 0.017, size, 0.015, size, wheel, 0, Math.PI / 2);
      }
    } else {
      box(low, head, d * front[0], front[1], front[2], 0.314, 0.144, 0.017);
    }
    consolidate(blink);
  }
  consolidate(low);
  consolidate(brake);
}
