// Audio and tachometer share the same simulated gearbox. Rates are rpm per m/s.
// Cylinder order determines exhaust pulse timing in combustion.js.
export const diesel = {
  clips: { road: 'rolling', air: 'airRelease' },
  order: [1, 5, 3, 6, 2, 4],
  banks: 1,
  idle: 665,
  shift: 2100,
  rates: [455, 430, 266, 176, 124, 94, 74],
  whine: 79,
  bodyHz: 113,
};
export const petrol = {
  clips: { road: 'rolling' },
  order: [1, 5, 4, 2, 6, 3, 7, 8],
  banks: 2,
  idle: 590,
  shift: 2650,
  rates: [525, 520, 298, 187, 127],
  whine: 103,
  bodyHz: 164,
};
// ZMZ-4026, four cylinders and a five-speed gearbox.
export const zmz4026 = {
  clips: { road: 'rolling' },
  order: [1, 2, 4, 3],
  banks: 1,
  idle: 775,
  shift: 3280,
  rates: [565, 572, 339, 214, 137, 116],
  whine: 88,
  bodyHz: 139,
};
const unit = (x) => Math.min(1, Math.max(0, x));
export function drivetrain(profile) {
  return {
    profile,
    gear: 1,
    rpm: profile.idle,
    load: 0,
    shiftTime: 0,
    braking: false,
    brakePeak: 0,
    cooldown: 0,
  };
}

export function updateDrive(
  state,
  dt,
  {
    v,
    gas,
    reverse,
    brake,
    time,
    steer,
    wheelbase,
    loaded,
    shoulder,
    impactSpeed,
    inside,
    pitch = 0,
  },
) {
  const { profile } = state;
  const { idle, rates, shift } = profile;
  const speed = Math.abs(v);
  const backwards = v < 0;
  const braking = !!(brake || (backwards ? gas : reverse)) && speed > 0.12;
  const pulling = !!(backwards ? reverse : gas) && !braking && !brake;
  const before = state.gear;
  state.shiftTime = Math.max(0, state.shiftTime - dt);
  if (backwards || speed < 0.4) {
    state.gear = 1;
  } else if (!state.shiftTime) {
    const coupled = speed * rates[state.gear];
    if (state.gear < rates.length - 1 && coupled > shift) {
      state.gear++;
    } else if (state.gear > 1 && coupled < 1030) {
      state.gear--;
    }
  }
  const changed = before !== state.gear && speed > 1;
  if (changed) {
    state.shiftTime = 0.19;
  }
  // Positive grade in the direction of travel increases intake and exhaust noise.
  const grade = Math.sin(pitch) * (backwards ? -1 : 1);
  const target = pulling && !state.shiftTime ? unit(0.78 + (loaded ? 0.12 : 0) + grade * 3.5) : 0;
  state.load += (target - state.load) * (1 - Math.exp(-dt * 13));
  const coupled = speed * rates[backwards ? 0 : state.gear];
  const free = idle + Math.sin(time * 7) * 9 + Math.sin(time * 12.7) * 5 + state.load * 350;
  state.rpm += (Math.max(free, coupled + state.load * 95) - state.rpm) * (1 - Math.exp(-dt * 8));

  // Kinematic model has no free wheel slip. Estimate tyre scrub from lateral
  // acceleration and hard braking, fading it out before coming to rest.
  const lateral = (speed * speed * Math.abs(Math.tan(steer))) / wheelbase;
  const skid = unit(unit((lateral - 4.1) / 5.5) + (braking ? 0.52 : 0)) * unit((speed - 2) / 4);
  const release = !braking && state.braking ? unit(state.brakePeak / 7) : 0;
  state.brakePeak = braking ? Math.max(speed, state.brakePeak) : 0;
  state.braking = braking;
  state.cooldown = Math.max(0, state.cooldown - dt);
  const hit = state.cooldown ? 0 : unit((impactSpeed - 0.35) / 9);
  if (hit) {
    state.cooldown = 0.42;
  }
  return {
    speed,
    backwards,
    braking,
    shoulder,
    inside,
    loaded,
    skid,
    release,
    hit,
    changed,
    rpm: state.rpm,
    load: state.load,
  };
}
