const assert = require('node:assert/strict');
const lib = {};
const { buildSync } = require('esbuild');
new Function(
  'module',
  'require',
  buildSync({
    stdin: {
      contents: `export * from './src/physics.js';
 export * from './src/grip.js';
 export * from './src/orders.js';
 export * from './src/network.js';
 export * from './src/drivetrain.js';`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    write: false,
  }).outputFiles[0].text,
)(lib, require);
const g = lib.exports;

function start(job, forecast, load, station = 1400, side = 0, reverse = false) {
  g.vehicle(g.orders[job]);
  g.setRoadWeather(forecast);
  g.setPayload(load * g.activeJob.peakKg);
  const point = g.pos(station, side);
  g.place({ ...point, s: station }, point.t + (reverse ? Math.PI : 0));
}
function step(dt, turn, gas, reverse, brake) {
  g.drive(dt, turn, gas, reverse, brake);
  assert.ok(!g.blocked, 'Blocked near ' + g.s);
}
function accelerate(target, dt) {
  for (let i = 0; i < 15 / dt && g.v < target - 1e-6; i++) {
    step(
      Math.min(
        dt,
        (target - g.v) /
          (g.spec.acceleration +
            ((g.spec.loadedAcceleration ?? g.spec.acceleration) - g.spec.acceleration) *
              (g.loaded ? 1 : 0)),
      ),
      0,
      true,
      false,
      false,
    );
  }
  assert.ok(Math.abs(g.v - target) < 0.03, g.v);
}
function stopDistance(job, forecast, load, dt = 1 / 60) {
  start(job, forecast, load);
  accelerate(50 / 3.6, dt);
  let distance = 0;
  let slip = 0;
  for (let i = 0; i < 12 / dt && g.v > 0; i++) {
    const { x, y } = g.truckPos;
    step(dt, 0, false, false, true);
    distance += Math.hypot(g.truckPos.x - x, g.truckPos.y - y);
    slip = Math.max(slip, g.tyres.slip);
  }
  assert.equal(g.v, 0);
  assert.equal(g.tyres.slip, 0);
  return { distance, slip };
}
for (let job = 0; job < 4; job++) {
  const distances = [0, 3, 1, 2].map((forecast) => {
    const empty = stopDistance(job, forecast, 0);
    const full = stopDistance(job, forecast, 1);
    assert.ok(full.distance > empty.distance);
    assert.ok(Math.abs(stopDistance(job, forecast, 1, 1 / 30).distance - full.distance) < 0.1);
    return [empty.distance, full.distance].map((x) => +x.toFixed(2));
  });
  console.log(g.orders[job].model, '50 km/h, metres [empty, loaded]', distances);
  for (const index of [0, 1]) {
    for (let i = 1; i < 4; i++) {
      assert.ok(distances[i][index] > distances[i - 1][index]);
    }
  }
}
assert.equal(stopDistance(0, 0, 0).slip, 0);
assert.ok(stopDistance(0, 2, 0).slip > 0.5);

for (const dir of [-1, 1]) {
  start(0, 0, 0, dir > 0 ? 2476 : 2900, 0, dir < 0);
  let hits = 0;
  for (let i = 0; i < 2100 && g.s > 2468 && g.s < 2910; i++) {
    const target = g.pos(g.s + dir * 9);
    const dx = target.x - g.rearX;
    const dy = target.y - g.rearY;
    const desired = Math.atan2(
      2 * g.baseLength * (dx * Math.cos(g.heading) - dy * Math.sin(g.heading)),
      dx * dx + dy * dy,
    );
    step(
      1 / 40,
      g.clamp((desired * (1 + 0.012 * g.v * g.v)) / 0.67, -1, 1),
      g.v < 12,
      false,
      false,
    );
    hits += g.joints;
  }
  console.log('Bridge', dir, hits);
  assert.equal(hits, 22);
}

// A short steering input saturates the tyres in a blizzard. Recovery should
// be progressive, with no residual slide or tyre squeal at rest.
start(0, 2, 0);
accelerate(13, 1 / 60);
for (let i = 0; i < 18; i++) {
  step(1 / 60, 1, true, false, false);
}
assert.ok(g.tyres.side < -0.45 && g.tyres.slip > 0.12);
const frame = (slip) =>
  g.updateDrive(g.drivetrain(g.diesel), 1 / 60, { v: 12, brake: true, time: 1, slip });
assert.ok(frame(g.tyres.slip).skid > 0);
assert.equal(frame(0).skid, 0);
for (let i = 0; i < 64; i++) {
  step(1 / 60, 0, false, false, false);
}
assert.ok(Math.abs(g.tyres.side) < 0.03);
for (const forecast of [0, 1, 2, 3]) {
  for (const sign of [-1, 1]) {
    start(0, forecast, 0, 1400, sign * 5.36);
    assert.ok(g.shoulder > 0.5);
    accelerate(5, 1 / 60);
    for (let i = 0; i < 180; i++) {
      step(1 / 60, i < 25 ? -0.38 * sign : 0, true, false, false);
    }
    assert.equal(g.shoulder, 0);
  }
}
for (const load of [0, 1]) {
  start(1, 0, load);
  accelerate(10, 1 / 60);
  for (let i = 0; i < 18; i++) {
    step(1 / 60, 0.5, true, false, false);
  }
  assert.equal(g.tyres.sway > 0, !!load);
  for (let i = 0; i < 30; i++) {
    step(1 / 60, 0, false, false, true);
  }
  assert.equal(g.tyres.surge < 0, !!load);
  g.resetPosition();
  assert.equal(g.tyres.surge, 0);
  assert.equal(g.tyres.sway, 0);
  assert.equal(g.joints, 0);
}
for (const depot of g.stops) {
  assert.equal(g.yardAt(depot.stop), 1);
}
assert.equal(g.yardAt(g.pos(1450)), 0);
console.log('Slide recovery, both shoulders in four forecasts, slosh, reset and yards passed');

// Compare body movement at the same flat section without a bridge seam.
for (const hz of [30, 60, 120]) {
  const dt = 1 / hz;
  for (const job of [0, 1, 2, 3]) {
    start(job, 0, 0, 2620);
    step(dt, 0, false, false, false);
    const empty = g.ride.bounce.value;
    g.setPayload(g.activeJob.peakKg);
    for (let i = 0; i < 2 * hz; i++) {
      step(dt, 0, false, false, false);
    }
    assert.ok(g.ride.bounce.value < empty - 0.002);
    const level = g.ride.pitch.value;
    accelerate(6, dt);
    assert.ok(g.ride.pitch.value > level + 0.002);
    for (let i = 0; i < 0.35 * hz; i++) {
      step(dt, 0, false, false, true);
    }
    assert.ok(g.ride.pitch.value < level - 0.007);
    for (let i = 0; i < 3 * hz; i++) {
      step(dt, 0, false, false, true);
    }
    assert.ok(Math.abs(g.ride.pitch.value - level) < 0.0001);
    start(job, 0, 0, 2620);
    assert.equal(g.ride.bounce.value, 0);
    accelerate(7, dt);
    for (let i = 0; i < 0.3 * hz; i++) {
      step(dt, 1, true, false, false);
    }
    assert.ok(g.lean > 0.01 && g.lean < 0.07);
    start(job, 0, 1, 2635);
    let front = -1;
    let rear = -1;
    for (let i = 0; i < 5 * hz; i++) {
      step(dt, 0, true, false, false);
      const w = g.ride.wheels;
      assert.ok(w.every((n) => Math.abs(n) <= 0.075));
      if (w[0] > 0.008 && front < 0) {
        front = i;
      }
      if (w[2] > 0.008 && rear < 0) {
        rear = i;
      }
    }
    assert.ok(front >= 0 && rear > front, JSON.stringify({ job, hz, front, rear }));
  }
}
console.log('Suspension: four profiles at 30, 60 and 120 Hz passed');
