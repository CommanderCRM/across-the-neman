import { surface } from '../src/grip.js';
import { farm, east, dairies, xy, routeAt, dist, clamp, offices } from '../src/network.js';
import {
  vehicle,
  loaded,
  resetPosition,
  place,
  drive,
  rearX,
  rearY,
  steer,
  v,
  blocked,
  baseLength,
  heading,
  atBay,
  truckPos,
  free,
} from '../src/physics.js';
import { resetLoad, interact, count, cargo } from '../src/delivery.js';
import { remaining, destination, navigate } from '../src/routing.js';
import assert from 'node:assert/strict';

import { orders } from '../src/orders.js';
vehicle(orders.find((job) => job.freight === 'milk'));
resetLoad();
place(offices[0].stop, offices[0].a.t - Math.PI / 2);
interact(0, false);
assert.equal(cargo, -1);
resetPosition();
assert.equal(atBay(), 2);
interact(0, false);
assert.equal(destination, 3);
assert.equal(loaded, true);
assert.ok(remaining > 13000 && remaining < 17000);
console.log('GPS', remaining);
const line = [];
const start = dairies[0].a;
const end = dairies[1].a;

function point(p) {
  const a = line.at(-1);
  if (a) {
    const n = Math.ceil(dist(p.x - a.x, p.y - a.y) / 0.55);
    for (let j = 1; j < n; j++) {
      line.push({ x: a.x + ((p.x - a.x) * j) / n, y: a.y + ((p.y - a.y) * j) / n });
    }
  }
  line.push(p);
}

point(xy(start, 19, 0));
for (let j = 0; j <= 16; j++) {
  point(xy(start, 7 - 7 * Math.sin((j * Math.PI) / 32), -7 + 7 * Math.cos((j * Math.PI) / 32)));
}
for (let j = 48; j >= 2; j--) {
  point(farm[j]);
}
for (let i = 726; i <= 956; i += 2) {
  point(routeAt(i));
}
for (const p of east.slice(1, east.indexOf(end) - 2)) {
  point(p);
}
for (let j = 0; j <= 16; j++) {
  point(xy(end, -7 + 7 * Math.cos((j * Math.PI) / 32), -7 + 7 * Math.sin((j * Math.PI) / 32)));
}
point(xy(end, -15.4, 0));
// Plan for bends using local metres and a loaded tanker's braking reserve.
// The old constant 54 km/h target demanded over 1 g in the first S-bend.
const packed = surface.name === 'packed';
const limits = line.map((p, i) => {
  if (i < 8 || i + 8 >= line.length) {
    return 15;
  }
  const a = line[i - 8];
  const b = line[i + 8];
  const turn = Math.atan2(p.x - a.x, p.y - a.y) - Math.atan2(b.x - p.x, b.y - p.y);
  const curvature = (2 * Math.abs(Math.sin(turn))) / Math.max(0.1, dist(a.x - b.x, a.y - b.y));
  return Math.min(packed ? 9 : 15, Math.sqrt((packed ? 0.92 : 2.15) / Math.max(0.001, curvature)));
});
for (let i = line.length - 2; i >= 0; i--) {
  const metres = dist(line[i].x - line[i + 1].x, line[i].y - line[i + 1].y);
  limits[i] = Math.min(limits[i], Math.sqrt(limits[i + 1] ** 2 + (packed ? 2 : 4) * metres));
}
let i = 0;
let k = 0;
for (; k < 52000; k++) {
  const distance = (j) => dist(line[j].x - rearX, line[j].y - rearY);
  while (i < line.length - 1 && distance(i + 1) <= distance(i)) {
    i++;
  }
  let j = i;
  while (j < line.length - 1 && distance(j) < 4.2) {
    j++;
  }
  const dx = line[j].x - rearX;
  const dy = line[j].y - rearY;
  const desired = Math.atan2(
    2 * baseLength * (dx * Math.cos(heading) - dy * Math.sin(heading)),
    Math.max(1, dx * dx + dy * dy),
  );
  const turn = clamp((desired * (1 + 0.012 * v * v)) / 0.67, -1, 1);
  const max =
    i < 400 || line.length - i < 80
      ? 3.3
      : Math.min(limits[i], 4 + Math.min(i - 400, line.length - i - 80) * 0.14);
  drive(
    1 / 40,
    Math.abs(desired) > Math.abs(steer) * 0.87 ? Math.sign(turn) : 0,
    v < max,
    false,
    v > max + 0.35,
  );
  if (blocked) {
    throw Error('blocked ' + [truckPos.x, truckPos.y, heading, i, j, steer, v]);
  }
  if (k % 500 === 0) {
    navigate();
    assert.ok(Number.isFinite(remaining));
  }
  if (atBay() === 3 && distance(line.length - 1) < 0.45) {
    break;
  }
}
assert.ok(k < 52000);
interact(1, false);
assert.equal(cargo, 2);
for (let j = 0; j < 80 && v !== 0; j++) {
  drive(0.025, 0, false, false, true);
}
assert.equal(v, 0);
assert.equal(atBay(), 3);
interact(2, false);
assert.equal(count, 1);
assert.equal(destination, 2);
assert.equal(loaded, false);
assert.ok(!free(...[end.x + 45, end.y + 45, 0]));
console.log('Milk delivered', k / 40, 'seconds', remaining, 'm back');
