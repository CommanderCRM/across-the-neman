const assert = require('node:assert/strict');
const es = require('esbuild');
const lib = {};
const bundle = es.buildSync({
  stdin: {
    contents: `export * from './src/network.js';
 export * from './src/physics.js';
 export * from './src/routing.js';
 export * from './src/delivery.js';
 export * from './src/orders.js';
export {lanes,driver,touches,advance} from './src/traffic.js';`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  write: false,
});
new Function('module', 'require', bundle.outputFiles[0].text)(lib, require);
const n = lib.exports;

const towns = ['postRU', 'print', 'store'].map((key) => n.stops.findIndex((o) => o.key === key));
const [post, print, store] = towns;
assert.equal(n.orders.length, 4);
assert.equal(n.fleet.size, 4);
assert.equal(n.stops.length, 10);
for (const [model, spec] of n.fleet) {
  for (const [index, depot] of n.stops.entries()) {
    n.vehicle(n.freeDrive(model, depot.key));
    n.resetPosition();
    n.resetLoad();
    n.selectTarget(-1);
    assert.equal(n.spec, spec);
    assert.equal(n.atBay(), index);
    assert.ok(n.free(n.truckPos.x, n.truckPos.y, n.heading), model + ' ' + depot.key);
    n.interact(1, false);
    assert.equal(n.cargo, -1);
    assert.equal(n.destination, -1);
    assert.deepEqual(n.track, []);
    const gap = () => Math.hypot(n.truckPos.x - depot.a.x, n.truckPos.y - depot.a.y);
    for (let i = 0; i < 500 && gap() > 1; i++) {
      n.drive(0.025, 0, true, false, false);
      assert.ok(!n.blocked, model + ' ' + depot.key);
    }
    assert.ok(gap() <= 1, model + ' ' + depot.key);
    n.resetPosition();
    assert.equal(n.atBay(), index);
  }
}
console.log('Free driving: 40 starts, forward exits and restarts');
n.vehicle(n.freeDrive('Mercedes-Benz 814 E', 'postRU'));
n.resetPosition();
n.resetLoad();
n.selectTarget(print);
assert.equal(n.atBay(), post);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function points(line) {
  const path = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const count = Math.ceil(distance(a, b) / 0.6);
    for (let j = 1; j <= count; j++) {
      path.push({ x: n.mix(a.x, b.x, j / count), y: n.mix(a.y, b.y, j / count) });
    }
  }
  return path;
}
function verify(line) {
  const path = points(line);
  for (let i = 1; i < path.length; i++) {
    const p = path[i];
    const a = path[i - 1];
    assert.ok(n.free(p.x, p.y, Math.atan2(p.x - a.x, p.y - a.y)), JSON.stringify(p));
  }
}
for (const line of n.streets) {
  verify(line);
}
for (const i of towns) {
  for (const j of towns) {
    if (i === j) {
      continue;
    }
    n.place(n.stops[i].stop, 0);
    n.selectTarget(j);
    assert.equal(n.track.at(-1), n.stops[j].stop);
    assert.ok(n.remaining > 250 && n.remaining < 900);
    verify(n.track);
  }
}
// Miss the turn at Baumana, continue to the junction on Gagarina.
n.selectTarget(print);
n.place(n.routeAt(3634), 0);
n.navigate();
assert.equal(n.track.at(-1), n.stops[print].stop);
assert.ok(n.track.length > 5);
const rerouted = n.remaining;
n.place(n.routeAt(3376), 0);
n.navigate();
assert.notEqual(n.remaining, rerouted);
assert.ok(n.track.some((p) => p.x === 554 && p.y === -293));

// Drive with the same rear-axle pursuit used by the intercity test.
function follow(line, target, traffic = []) {
  const path = points(line);
  let i = 0;
  for (let k = 0; k < 50000; k++) {
    const gap = (j) => Math.hypot(path[j].x - n.rearX, path[j].y - n.rearY);
    while (i + 1 < path.length && gap(i + 1) <= gap(i)) {
      i++;
    }
    let j = i;
    while (j + 1 < path.length && gap(j) < 5.4) {
      j++;
    }
    const dx = path[j].x - n.rearX;
    const dy = path[j].y - n.rearY;
    const steer = Math.atan2(
      2 * n.baseLength * (dx * Math.cos(n.heading) - dy * Math.sin(n.heading)),
      Math.max(1, dx * dx + dy * dy),
    );
    if (traffic.length) {
      n.advance(
        traffic,
        { ...n.truckPos, t: n.heading, speed: n.v, shape: n.spec.collision },
        0.025,
      );
    }
    n.drive(
      0.025,
      Math.abs(steer) > Math.abs(n.steer) * 0.87 ? Math.sign(steer) : 0,
      n.v < 2.1,
      false,
      false,
      [],
      (x, y, t) => traffic.some((car) => n.touches(car.p, { x, y, t }, n.spec.collision)),
    );
    assert.ok(!n.blocked, 'Blocked ' + JSON.stringify(n.truckPos));
    if (distance(n.truckPos, target) < 0.54) {
      break;
    }
  }
  for (let k = 0; k < 25; k++) {
    n.drive(0.025, 0, false, false, true);
  }
  assert.ok(distance(n.truckPos, target) < 0.9, JSON.stringify(n.truckPos));
}
n.resetPosition();
n.selectTarget(print);
follow(n.track, n.stops[print].stop);
assert.equal(n.atBay(), print);
n.interact(0, false);
assert.equal(n.destination, print);
n.selectTarget(store);
verify(n.track);
assert.equal(n.cargo, -1);
for (let k = 0; k < 120; k++) {
  n.drive(0.025, 0, false, true, false);
  assert.ok(!n.blocked);
}
assert.ok(n.v < 0 && n.atBay() < 0);
const yard = n.stops[store];
n.place(yard.a, yard.a.t + Math.PI / 2);
for (let k = 0; k < 500 && distance(n.truckPos, yard.stop) > 0.8; k++) {
  n.drive(0.025, 0, false, n.v > -2, false);
  assert.ok(!n.blocked);
}
for (let k = 0; k < 25; k++) {
  n.drive(0.025, 0, false, false, true);
}
assert.equal(n.atBay(), store);
n.interact(1, false);
assert.equal(n.destination, store);
n.selectTarget(post);
verify(n.track);
assert.ok(!n.free(yard.stop.x, yard.stop.y + 3, n.heading));
console.log('Sovetsk: 6 routes, rerouting, forward entry, reverse exit and loading ramp OK');

// Exercise both alternate streets even though GPS now picks the shortest route.
function via(junction, destination) {
  const start = { ...n.truckPos };
  n.place(junction, 0);
  n.selectTarget(destination);
  return [start, junction, ...n.track.slice(1)];
}
const school = n.streets.find((l) => l.street === 'Школьная').at(-1);
const student = n.streets.find((l) => l.includes(yard.a));
const home = via(school, post);
home.splice(1, 0, ...student.slice(student.indexOf(yard.a), -1));
n.place(yard.stop, yard.a.t + Math.PI / 2);
follow(home, n.stops[post].stop);
assert.equal(n.atBay(), post);
const shop = n.stops[print];
const west = n.streets.find((l) => l.includes(shop.a))[0];
n.place(shop.a, shop.a.t - Math.PI);
const toWarehouse = via(west, store);
n.place(shop.a, shop.a.t - Math.PI);
follow(toWarehouse.slice(0, -1), yard.a);
console.log('Both alternate approaches OK');

// Full delivery. Drive to the first stop and reverse into the street.
const local = n.orders.find((job) => job.freight === 'local');
n.vehicle(local);
n.resetLoad();
n.resetPosition();
n.selectTarget(print);
n.interact(0, true);
assert.equal(n.stage, 0);
function confirmStage(expected, remaining, target) {
  n.interact(1, false);
  n.interact(1, false);
  assert.equal(n.stage, expected);
  assert.equal(n.bags, remaining);
  assert.equal(n.destination, target);
  assert.equal(n.loaded, remaining > 0);
  assert.equal(n.count, expected === 4 ? 1 : 0);
}
confirmStage(1, 10, print);
follow(n.track, n.stops[print].stop);
confirmStage(2, 4, store);
assert.ok(n.track.includes(shop.exitVia));
function reverseOut(origin) {
  for (let k = 0; k < 500 && n.localXY(origin.a, n.truckPos)[0] * origin.d > -2.95; k++) {
    n.drive(0.025, 0, false, n.v > -2, false);
    assert.ok(!n.blocked);
  }
  for (let k = 0; k < 20; k++) {
    n.drive(0.025, 0, false, false, true);
  }
  n.navigate();
}
reverseOut(shop);
follow(n.track, yard.stop);
confirmStage(3, 0, post);
assert.ok(n.track.includes(yard.exitVia));
reverseOut(yard);
follow(n.track, n.stops[post].stop);
confirmStage(4, 0, -1);
console.log('Full GAZ-2705 circuit', Math.round(n.travel));

const bread = n.orders.find((job) => job.freight === 'bread');
n.vehicle(bread);
n.resetLoad();
n.resetPosition();
n.selectTarget(bread.itinerary[1]);
const manifest = [
  [48, 0, 480],
  [30, 18, 336],
  [10, 38, 176],
  [0, 48, 96],
  [0, 0, 0],
];
for (const [i, index] of bread.itinerary.entries()) {
  const origin = n.stops[index];
  assert.equal(n.atBay(), index);
  n.interact(1, true);
  assert.equal(n.stage, i);
  n.interact(1, false);
  n.interact(1, false);
  assert.equal(n.stage, i + 1);
  assert.deepEqual([n.inventory.bread, n.inventory.empty ?? 0, n.loadKg], manifest[i]);
  assert.equal(n.count, i === 4 ? 1 : 0);
  assert.equal(n.destination, bread.itinerary[i + 1] ?? -1);
  if (i === 4) {
    break;
  }
  if (i) {
    reverseOut(origin);
  }
  const goal = n.stops[n.destination];
  console.log(origin.key, goal.key, n.remaining.toFixed(), goal.stop.x, goal.stop.y);
  verify(n.track);
  follow(n.track, goal.stop);
}
console.log('Full bread circuit', Math.round(n.travel));
assert.throws(
  () => n.prepareOrder({ steps: [['bakery', { bread: 1 }]], model: 'ГАЗель ГАЗ-2705' }),
  /Invalid load/,
);
assert.throws(
  () => n.prepareOrder({ ...bread, steps: [['bakery', { bread: 1 }]] }),
  /Unfinished load/,
);

const collection = n.prepareOrder({
  model: 'ГАЗ-53',
  freight: 'milk',
  steps: [
    ['farm', { milk: 1200 }],
    ['market', { milk: 1800 }],
    ['plant', { milk: -3000 }],
  ],
});
assert.deepEqual(
  collection.steps.map((s) => s.inventory.milk),
  [1200, 3000, 0],
);

// Approach the print works on the right, turn in while followed, then
// reverse towards the road with the queue held clear of the driveway.
n.vehicle(n.freeDrive('Mercedes-Benz 814 E', 'print'));
const entry = n.stops[print].a;
const start = n.xy(entry, 1.8, -42);
n.place({ ...start, s: 3778 }, entry.t);
const lane = n.lanes[1];
let behind = 0;
for (let i = 0; i < lane.total; i++) {
  const [x, z] = n.localXY(entry, lane.at(i));
  if (Math.abs(x - 1.8) < 1 && Math.abs(z + 65) < 0.6) {
    behind = i;
    break;
  }
}
assert.ok(behind > 0);
const trailing = n.driver(lane, behind, 8);
follow(
  [start, n.xy(entry, 1.8, -7), n.xy(entry, 3, -3), n.xy(entry, 7, 0), n.stops[print].stop],
  n.stops[print].stop,
  [trailing],
);
assert.equal(n.atBay(), print);
assert.ok(trailing.s > behind);
console.log('Print yard turn with following traffic passed');
const arriving = n.driver(lane, behind + 24, 9);
for (let k = 0; k < 260; k++) {
  n.advance(
    [arriving],
    { ...n.truckPos, t: n.heading, speed: n.v, shape: n.spec.collision },
    0.025,
  );
  const leaving = n.localXY(entry, n.truckPos)[0] > 4;
  n.drive(0.025, 0, false, leaving && n.v > -2, !leaving, [], (x, y, t) =>
    n.touches(arriving.p, { x, y, t }, n.spec.collision),
  );
  assert.ok(!n.blocked);
}
console.log(
  'Reverse clearance',
  n.localXY(entry, n.truckPos),
  n.localXY(entry, arriving.p),
  arriving.speed,
);
assert.ok(n.localXY(entry, n.truckPos)[0] < 6);
assert.ok(n.localXY(entry, arriving.p)[1] < -10 && arriving.speed < 0.1);
