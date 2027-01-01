// Local map coordinates in metres. Rows follow two bearings on either side
// of the lowland. The same coordinates drive the ditches and tree belts.
import { MathUtils } from 'three';
const { smoothstep } = MathUtils;
export function farmland(road, distance) {
  if (!road || (!road.spur && (road.s < 450 || road.s > 1950))) {
    return 0;
  }
  const rural = road.spur ? 1 : smoothstep(road.s, 450, 670) * (1 - smoothstep(road.s, 1740, 1950));
  return rural * smoothstep(distance, 13, 38);
}
export function parcel(x, y) {
  return 0.8 * x + 0.6 * y + 5 * Math.sin(y / 57) + 2 * Math.sin(x / 39);
}
export function boundary(x, y) {
  const u = parcel(x, y);
  return Math.abs(u - 184 * Math.round(u / 184));
}
export function relief(x, y) {
  const d = boundary(x, y);
  // A shallow drainage cut and the bank of spoil beside it.
  const channel =
    -0.76 * (1 - smoothstep(d, 1, 11)) + 0.29 * (1 - smoothstep(Math.abs(d - 14), 0, 8));
  return (
    channel + 0.28 * Math.sin(x / 24 + y / 51) * Math.cos(y / 21) + 0.12 * Math.sin(y / 11 - x / 18)
  );
}
