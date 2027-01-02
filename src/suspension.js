import { clamp, nearest } from './network.js';
import { driving } from './vehicle-specs.js';
import { bridgeJoints } from './world-config.js';

function spring() {
  return { value: 0, rate: 0 };
}

// Semi-implicit damped oscillator, with natural frequency in radians/s.
function follow(mode, target, frequency, dt) {
  mode.rate += dt * frequency * (frequency * (target - mode.value) - 1.36 * mode.rate);
  mode.value += dt * mode.rate;
}

export function suspension() {
  return {
    wheels: [0, 0, 0, 0],
    bounce: spring(),
    pitch: spring(),
    roll: spring(),
    grade: 0,
    ready: false,
  };
}

// Wheel ordinates relative to the tangent plane of the truck. The closest
// route can switch at a junction, so reject large steps between ribbons.
export function rideStep(ride, spec, p, heading, dt, acceleration, lateral, kg, shoulder) {
  const sin = Math.sin(heading);
  const cos = Math.cos(heading);
  const [front, rear] = spec.axleZ;
  const w = ride.wheels;
  let index = 0;
  let slope = 0;
  for (const z of spec.axleZ) {
    const track = z > 0 ? (spec.rearHalfTrack ?? spec.halfTrack) : spec.halfTrack;
    for (const d of [-track, track]) {
      const x = p.x - z * sin + d * cos;
      const y = p.y - z * cos - d * sin;
      const road = nearest({ x, y });
      const { first, spacing, count } = bridgeJoints;
      const seam = first + spacing * clamp(Math.round((road.s - first) / spacing), 0, count - 1);
      const joint = road.e.main ? 0.022 * Math.max(0, 1 - Math.abs(road.s - seam) / 0.38) : 0;
      // Surface features stay fixed in world space, including in reverse.
      const rough = shoulder * 0.012 + Math.max(0, Math.min(1, road.d - road.e.r + 0.4)) * 0.014;
      slope += (z < 0 ? 1 : -1) * road.h;
      w[index++] =
        clamp(road.h - p.h, -0.19, 0.19) +
        joint +
        rough * Math.sin(x * 1.7 + y) * Math.cos(y * 2.6 - x);
    }
  }
  const f = (w[0] + w[1]) / 2;
  const r = (w[2] + w[3]) / 2;
  const grade = clamp(slope / (2 * spec.wheelbase), -0.075, 0.075);
  ride.grade += (grade - ride.grade) * (ride.ready ? 1 - Math.exp(-dt * 12) : 1);
  for (let i = 0; i < 4; i++) {
    w[i] = clamp(w[i] + spec.axleZ[i >> 1] * ride.grade, -0.075, 0.075);
  }
  const crossfall =
    ((w[1] - w[0]) / spec.halfTrack + (w[3] - w[2]) / (spec.rearHalfTrack ?? spec.halfTrack)) / 4;
  const van = spec.family === 'gazelle';
  const laden = clamp(kg / (van ? 1500 : 3500), 0, 1);
  const frequency = (van ? 13 : 11.5) / Math.sqrt(1 + laden);
  const sag = 0.064 * laden;
  const height = clamp((f * rear - r * front) / spec.wheelbase, -0.055, 0.055) - sag;
  const pitch = clamp(
    (f - r) / spec.wheelbase - ride.grade + acceleration * (van ? 0.003 : 0.0025) + sag * 0.22,
    -0.03,
    0.03,
  );
  const roll = clamp(
    crossfall + lateral * driving.rollGain * (van ? 0.72 : 0.88 + laden * 0.24),
    -driving.maxRoll,
    driving.maxRoll,
  );
  if (!ride.ready) {
    ride.bounce.value = height;
    ride.pitch.value = pitch;
    ride.roll.value = roll;
    ride.ready = true;
  }
  const steps = Math.ceil(dt * 120);
  for (let i = 0; i < steps; i++) {
    follow(ride.bounce, height, frequency, dt / steps);
    follow(ride.pitch, pitch, frequency * 1.15, dt / steps);
    follow(ride.roll, roll, frequency * 0.85, dt / steps);
  }
}
