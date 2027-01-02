import { mailTruck } from './vehicle-specs.js';
import { spec, milk } from './physics.js';

// Metres in truck space. Forward distances are positive here. The glass
// slopes back from the sill to the header. Eyes sit left of the centreline.
const { glass } = mailTruck;
const seats = {
  mercedes: {
    id: 'mercedes',
    left: 0.56,
    forward: 2.7,
    eye: 2.13,
    span: glass.width,
    base: glass.y - glass.height / 2,
    top: glass.y + glass.height / 2,
    bottomDepth: -glass.z + glass.length / 2 + 0.088,
    topDepth: -glass.z + glass.length / 2 - 0.088,
    mirror: [1.397, 2.025, 3.39, 0.222, 0.609],
    arm: 1.55,
    front: 3.26,
  },
  tanker: {
    id: 'tanker',
    left: 0.56,
    forward: 1.08,
    eye: 2.06,
    span: 1.96,
    base: 1.64,
    top: 2.32,
    bottomDepth: 1.74,
    topDepth: 1.67,
    mirror: [1.32, 2, 1.62, 0.24, 0.46],
    arm: 1.42,
    front: 1.56,
  },
  van: {
    id: 'van',
    left: 0.43,
    forward: 1.39,
    eye: 1.73,
    span: 1.807,
    base: 1.22,
    top: 1.98,
    bottomDepth: 2.12,
    topDepth: 1.55,
    mirror: [1.153, 1.402, 1.72, 0.182, 0.293],
    arm: 1.26,
    front: 1.94,
  },
};
export function seat() {
  return spec.family === 'gazelle' ? seats.van : milk ? seats.tanker : seats.mercedes;
}

export const glance = { yaw: 0, pitch: 0 };
export function look(side, dt) {
  const { left, forward, eye, mirror } = seat();
  const [x, y, z] = mirror;
  const offset = side * x + left;
  const depth = z - forward;
  const blend = 1 - Math.exp(-dt * 15);
  glance.yaw += ((side ? -Math.atan2(offset, depth) : 0) - glance.yaw) * blend;
  glance.pitch +=
    ((side ? Math.atan2(y - eye, Math.hypot(offset, depth)) : -0.18) - glance.pitch) * blend;
}
