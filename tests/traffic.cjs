const assert = require('node:assert/strict');
const lib = {};
new Function(
  'module',
  'require',
  require('esbuild').buildSync({
    stdin: {
      contents:
        "export * from './src/traffic.js';export * from './src/network.js';export * from './src/physics.js'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    write: false,
  }).outputFiles[0].text,
)(lib, require);
const g = lib.exports;
assert.deepEqual(
  [
    ...new Set(
      g
        .fleet()
        .filter((o) => o.kind === 'sedan')
        .map((o) => o.variant),
    ),
  ],
  [0, 1, 3, 4, 6, 7],
);
const { lanes, driver, advance, touches, localXY, junction } = g;
const truck = (p, speed = 0) => ({ ...p, speed, shape: g.spec.collision });
function simulate(cars, player, seconds, check = () => {}) {
  for (let i = 0; i < seconds * 20; i++) {
    advance(cars, player, 0.05);
    for (const [j, car] of cars.entries()) {
      assert.ok(!cars.slice(j + 1).some((other) => touches(car.p, other.p)));
      if (player) {
        assert.ok(!touches(car.p, player, player.shape));
      }
    }
    check();
  }
}
for (const lane of lanes) {
  for (const axis of ['main', 'side']) {
    const s = lane[axis];
    const pose = lane.at(s);
    assert.ok(localXY({ ...junction, t: pose.t }, pose)[0] > 1.6);
    const leader = driver(lane, s - 17, 6);
    const follower = driver(lane, s - 33, 9);
    const stopped = truck(lane.at(s + 1));
    simulate([leader, follower], stopped, 9);
    assert.ok(leader.speed < 0.1 && follower.speed < 0.1 && leader.braking && follower.braking);
    assert.ok(leader.s - follower.s > 7);
    assert.ok(leader.s < s - 7);
    simulate([leader, follower], null, 10);
    assert.ok(follower.s > s + 7);

    const crossing = driver(lane, s, 0);
    const next = lane.at(s - 14);
    g.place({ ...next, s: 3866 }, next.t);
    const contact = (x, y, t) => touches(crossing.p, { x, y, t }, g.spec.collision);
    for (let i = 0; i < 120 && !g.blocked; i++) {
      g.drive(0.05, 0, true, false, false, [], contact);
    }
    assert.ok(g.blocked && g.impactSpeed > 0 && !contact(g.truckPos.x, g.truckPos.y, g.heading));
  }
  for (const other of lanes) {
    const through = driver(other, other.main - 24, 9);
    const minor = driver(lane, lane.side - 23, 9);
    let slowed = false;
    simulate([minor, through], null, 9, () => {
      if (through.s <= other.main + 6) {
        assert.ok(minor.s <= lane.side - 7);
        slowed ||= minor.braking;
      }
    });
    assert.ok(slowed && minor.s > lane.side + 7);
    const waiting = driver(lane, lane.side - 22, 9);
    simulate([waiting], truck(other.at(other.main - 13), 7), 5);
    assert.ok(waiting.speed < 0.1 && waiting.s < lane.side - 7);
    const committed = driver(lane, lane.side - 3, 6);
    const priority = driver(other, other.main - 18, 8);
    simulate([priority, committed], null, 8);
    assert.ok(priority.s > other.main + 7 && committed.s > lane.side + 7);
  }
  const print = g.stops.find((o) => o.key === 'print').a;
  let closest = 0;
  for (let i = 0; i < lane.total; i++) {
    const p = lane.at(i);
    if (Math.hypot(p.x - print.x, p.y - print.y) < 2) {
      closest = i;
      break;
    }
  }
  assert.ok(closest);
  const car = driver(lane, closest - 30, 9);
  const backing = truck({ ...g.xy(print, 5, 0), t: print.t - Math.PI / 2 }, -1);
  simulate([car], backing, 8);
  assert.ok(car.speed < 0.1 && car.s < closest - 10);
  const clear = truck({ ...g.xy(print, 9, 0), t: print.t + Math.PI / 2 }, 1);
  simulate([car], clear, 0.5);
  assert.ok(car.speed > 1);
  simulate([car], null, 8);
  assert.ok(car.s > closest + 6);
}
// Same entrance, different exits. A turning car must clear our swept
// path but should not reserve the entire junction once it has turned.
const delays = [];
for (const a of g.routes) {
  for (const e of a.crossings) {
    if (Math.abs(e.turn) <= 0.65) {
      continue;
    }
    for (const b of g.routes) {
      const f = b.crossings.find(
        (c) => c.node === e.node && Math.cos(e.t - c.t) > 0.9 && Math.abs(c.turn) < 0.2,
      );
      if (!f) {
        continue;
      }
      const lead = driver(a, e.s - 5, 4);
      const next = driver(b, f.s - 14);
      let elapsed = 0;
      let delay;
      simulate([lead, next], null, 6, () => {
        if (next.speed > 0.01 && delay === undefined) {
          delay = elapsed;
          for (let d = -11; d <= 11; d++) {
            assert.ok(!touches(b.at(f.s + d), lead.p, lead.shape, next.shape));
          }
        }
        elapsed += 0.05;
      });
      assert.ok(delay > 0 && delay < 3, a.route + ' to ' + b.route + ' ' + delay);
      delays.push(delay);
    }
  }
}
assert.equal(delays.length, 9);
console.log(
  'Turn delays',
  delays.map((n) => n.toFixed(2)),
);
const cars = g.fleet().filter((car) => lanes.includes(car.lane));
const metres = cars.map(() => 0);
simulate(cars, null, 360, () => {
  for (const [i, car] of cars.entries()) {
    metres[i] += car.speed * 0.05;
    assert.ok(g.nearest(car.p).d < 3.65);
  }
});
assert.ok(cars.every((car, i) => metres[i] > 2 * car.lane.total));
console.log(
  'Four approaches, priority, following, collisions, print yard and six minutes of traffic passed',
  Math.min(...metres),
);

assert.equal(g.fleet(0).length, 0);
for (const lane of g.routes) {
  for (let s = 0; s < lane.total; s += 0.5) {
    const p = lane.at(s);
    const road = g.nearest(p);
    assert.ok(road.d < 3.8 && Math.abs(road.h - p.h) < 0.16, lane.route);
    assert.ok(Math.cos(lane.at(s + 0.5).t - p.t) > 0.92, lane.route);
  }
  if (lane.open) {
    const end = driver(lane, lane.total - 2);
    advance([end], null, 0.05, () => false);
    assert.ok(!end.waiting);
    advance([end], null, 0.05, () => true);
    assert.ok(end.waiting);
    advance([end], null, 0.05, () => false);
    assert.ok(end.waiting);
    advance([end], null, 0.05, () => true);
    assert.ok(!end.waiting && end.s < 1);
  }
}
for (const density of [0.5, 1, 1.5]) {
  const traffic = g.fleet(density);
  assert.equal(new Set(traffic.map((c) => c.lane)).size, 12);
  assert.equal(new Set(traffic.map((c) => c.kind)).size, 4);
  for (const hz of [10, 60]) {
    const drivers = g.fleet(density);
    const observer = hz === 60 ? truck({ x: 9999, y: 9999, t: 0 }) : null;
    let longest = 0;
    for (let i = 0; i < 600 * hz; i++) {
      advance(drivers, observer, 1 / hz);
      for (const c of drivers) {
        if (c.waiting) {
          continue;
        }
        c.stop = c.speed < 0.15 ? (c.stop || 0) + 1 : 0;
        longest = Math.max(longest, c.stop);
        for (const other of c.near) {
          if (!other.waiting && touches(c.p, other.p, other.shape, c.shape)) {
            assert.fail(c.lane.route + ' overlap');
          }
        }
      }
    }
    console.log(drivers.length, 'vehicles', hz, 'Hz, longest standstill', longest / hz);
    assert.ok(longest < 60 * hz);
  }
}

for (const direction of [-1, 1]) {
  const turning = g.routes.flatMap((l) => l.crossings).find((a) => a.turn * direction > 1);
  const at = (d) => g.signal({ approach: { ...turning, d }, speed: 7 });
  assert.equal(at(40), 0);
  assert.equal(at(20), direction);
  assert.equal(at(0), direction);
  assert.equal(at(-8), 0);
}
assert.equal(g.signal({ approach: { turn: 0.06, d: 5 }, speed: 8 }), 0);
