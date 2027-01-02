import { bridgeJoints } from './world-config.js';
import { clamp, roadCells, segment, stops } from './network.js';
import { driving } from './vehicle-specs.js';

// Gameplay calibration in m/s². The light snowfall leaves treated wheel
// tracks, while a blizzard covers them. Fog stands for damp pavement.
const surfaces = [
  { name: 'dry', reflection: 0.08, limit: 8.6, shoulder: 4.2 },
  { name: 'snow', reflection: 0.62, limit: 4.65, shoulder: 3.1 },
  { name: 'packed', reflection: 0.18, limit: 2.85, shoulder: 2.25 },
  { name: 'wet', reflection: 1, limit: 6.35, shoulder: 3.5 },
];
export let surface = surfaces[0];
export function setRoadWeather(forecast) {
  surface = surfaces[forecast];
}

// Sample the union of road ribbons so that a crossing or yard entrance
// cannot put a tyre on a fictitious strip of gravel.
function offRoad(x, y) {
  let edge = Infinity;
  for (const link of roadCells(x, y)) {
    edge = Math.min(edge, segment(link, x, y)[0] - link.r);
    if (edge <= -0.15) {
      return 0;
    }
  }
  return clamp(0.5 + edge / 0.3, 0, 1);
}
export function wheelContact(spec, x, y, t) {
  const sin = Math.sin(t);
  const cos = Math.cos(t);
  let off = 0;
  for (const z of spec.axleZ) {
    const track = z > 0 ? (spec.rearHalfTrack ?? spec.halfTrack) : spec.halfTrack;
    for (const d of [-track, track]) {
      off += offRoad(x - z * sin + d * cos, y - z * cos - d * sin);
    }
  }
  return off / 4;
}

export function yardAt(p) {
  let close = 0;
  for (const depot of stops) {
    const d = Math.hypot(p.x - depot.stop.x, p.y - depot.stop.y);
    close = Math.max(close, clamp((19 - d) / 12, 0, 1));
  }
  return close;
}

// Project each axle onto the deck. Count a seam once in either direction.
export function bridgeHits(before, after, spec, heading) {
  if (!before.e.main || !after.e.main) {
    return 0;
  }
  const { dx, dy, l } = after.e;
  const along = (Math.sin(heading) * dx + Math.cos(heading) * dy) / l;
  const { first, spacing, count } = bridgeJoints;
  const index = (s) => clamp(Math.floor((s - first) / spacing) + 1, 0, count);
  let hits = 0;
  for (const z of spec.axleZ) {
    hits += Math.abs(index(after.s - z * along) - index(before.s - z * along));
  }
  return hits;
}

export function gripState() {
  return { side: 0, slip: 0, spin: 0, lateral: 0, surge: 0, surgeRate: 0, sway: 0, swayRate: 0 };
}

// Two damped modes lag behind longitudinal and cornering acceleration.
// The fluid reacts on the chassis as it changes direction.
function fluid(state, dt, forward, lateral) {
  state.surgeRate +=
    dt * (driving.sloshSpring * (forward - state.surge) - driving.sloshDamping * state.surgeRate);
  state.surge += dt * state.surgeRate;
  state.swayRate +=
    dt * (driving.sloshSpring * (lateral - state.sway) - driving.sloshDamping * state.swayRate);
  state.sway += dt * state.swayRate;
}

export function tyreStep(
  state,
  dt,
  v,
  requested,
  curvature,
  shoulder,
  load,
  tank,
  coasting = false,
) {
  const speed = Math.abs(v);
  const grip = (surface.limit + (surface.shoulder - surface.limit) * shoulder) * (1 - load * 0.085);
  const lateral = v * v * curvature;
  // Engine braking is gentler than a locked wheel, including on snow.
  if (coasting) {
    requested = clamp(requested, -grip * 0.56, grip * 0.56);
  }
  const braking = requested * v < 0;
  const traction = braking ? grip : grip * 0.79;
  const longitudinal = clamp(requested, -traction, traction);
  // Reserve some cornering authority under full braking. Saturation
  // reduces yaw and lets the rear axle slide out of the bend.
  const budget = Math.sqrt(Math.max(0, grip * grip - 0.88 * longitudinal ** 2));
  const corner = clamp(lateral, -budget, budget);
  if (tank) {
    fluid(state, dt, longitudinal, corner);
  }
  const reaction = tank * 0.115 * clamp(speed / 2, 0, 1);
  const acceleration = longitudinal + reaction * (longitudinal - state.surge);
  state.lateral = corner + reaction * clamp(speed / 2, 0, 1) * (corner - state.sway);
  const excess = lateral - corner;
  const drift = clamp(-excess * 0.19 - reaction * state.sway * 0.12, -speed * 0.26, speed * 0.26);
  state.side +=
    (drift - state.side) * (1 - Math.exp(-dt * (Math.abs(drift) > Math.abs(state.side) ? 8 : 4.8)));
  const spin = clamp((requested - longitudinal) / Math.max(1, Math.abs(requested)), -0.92, 0.92);
  state.spin += (spin - state.spin) * (1 - Math.exp(-dt * 19));
  state.slip = clamp(Math.hypot(state.spin, (state.side * 2) / Math.max(3, speed)), 0, 1);
  return { acceleration, curvature: speed > 0.1 ? state.lateral / (v * v) : curvature };
}
