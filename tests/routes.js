import { surface } from '../src/grip.js';
import { offices, xy, PI, dist, clamp, pos, branches } from '../src/network.js';
import {
  place,
  drive,
  atBay,
  free,
  resetPosition,
  baseLength,
  rearX,
  rearY,
  steer,
  s,
  v,
  heading,
  blocked,
  impactSpeed,
  shoulder,
  travel,
  truckPos,
} from '../src/physics.js';
import { resetLoad, interact, cargo, count } from '../src/delivery.js';
import { selectTarget } from '../src/routing.js';

function reset() {
  resetLoad();
  resetPosition();
  selectTarget(1);
}

const assert = {
  equal(a, b) {
    if (a !== b) {
      throw Error('Expected ' + b + ' got ' + a);
    }
  },
  ok(a) {
    if (!a) {
      throw Error('Assertion failed');
    }
  },
  deepEqual(a, b) {
    this.equal(JSON.stringify(a), JSON.stringify(b));
  },
};

export async function run(back = false, visit = null) {
  reset();
  assert.equal(atBay(), 0);
  interact(0, false);
  assert.equal(cargo, 0);
  let world = [];
  for (let u = 14; u > 8; u -= 0.3) {
    world.push(xy(offices[0].a, u, 0));
  }
  for (let i = 0; i < 1.57; i += 0.04) {
    world.push(xy(offices[0].a, 8 - 7 * Math.sin(i), 7 - 7 * Math.cos(i)));
  }
  for (let j = 425; j < 4025; j += 0.55) {
    world.push(pos(j, 1));
  }
  for (let i = 0; i < 1.57; i += 0.04) {
    world.push(xy(offices[1].a, 1 - 7 * (1 - Math.cos(i)), -7 + 7 * Math.sin(i)));
  }
  for (let u = -6; u >= -10; u -= 0.2) {
    world.push(xy(offices[1].a, u, 0));
  }
  if (back) {
    place(offices[1].stop, offices[1].a.t + PI / 2);
    resetLoad();
    interact(0, false);
    assert.equal(cargo, 1);
    world = [];
    for (let u = 14; u > 8; u -= 0.3) {
      world.push(xy(offices[1].a, -u, 0));
    }
    for (let i = 0; i < 1.57; i += 0.04) {
      world.push(xy(offices[1].a, -8 + 7 * Math.sin(i), -7 + 7 * Math.cos(i)));
    }
    for (let j = 4025; j > 425; j -= 0.55) {
      world.push(pos(j, -1));
    }
    for (let i = 0; i < 1.57; i += 0.04) {
      world.push(xy(offices[0].a, -1 + 7 * (1 - Math.cos(i)), 7 - 7 * Math.sin(i)));
    }
    for (let u = 6; u <= 10; u += 0.2) {
      world.push(xy(offices[0].a, u, 0));
    }
  }
  let index = 0;
  let k = 0;
  for (; k < 52000; k++) {
    const distance = (j) => dist(world[j].x - rearX, world[j].y - rearY);
    while (index < world.length - 1 && distance(index + 1) <= distance(index)) {
      index++;
    }
    let j = index;
    while (j < world.length - 1 && distance(j) < 4.2) {
      j++;
    }
    const dx = world[j].x - rearX;
    const dy = world[j].y - rearY;
    const desired = Math.atan2(
      2 * baseLength * (dx * Math.cos(heading) - dy * Math.sin(heading)),
      Math.max(1, dx * dx + dy * dy),
    );
    const turn = clamp((desired * (1 + 0.012 * v * v)) / 0.67, -1, 1);
    const vmax = Math.min(
      surface.name === 'packed' ? 6 : 13,
      2 +
        Math.min(
          ...[418, 975, 2930, 3634, 3955, 4032].map((n) => Math.max(0, Math.abs(s - n) - 28)),
        ) *
          0.21,
    );
    drive(
      1 / 40,
      Math.abs(desired) > Math.abs(steer) * 0.87 ? Math.sign(turn) : 0,
      v < vmax,
      false,
      v > vmax + 0.4,
    );
    if (visit && k % 300 === 0) {
      await visit(truckPos);
    }
    if (blocked) {
      throw Error('blocked ' + [s, truckPos.x, truckPos.y, heading, index, j, steer, v]);
    }
    if (atBay() === (back ? 0 : 1) && distance(world.length - 1) < 0.45) {
      break;
    }
  }
  for (let i = 0; i < 80 && v !== 0; i++) {
    drive(0.025, 0, false, false, true);
  }
  assert.equal(v, 0);
  assert.equal(atBay(), back ? 0 : 1);
  interact(0, false);
  assert.equal(count, 1);
  console.log('delivered', k, travel, s);
}

export async function suite() {
  await run();
  interact(0, false);
  assert.equal(cargo, 1);
  for (let i = 0; i < 100; i++) {
    drive(0.025, 0, true, false, false);
  }
  assert.ok(blocked);
  assert.equal(count, 1);
  for (let i = 0; i < 55; i++) {
    drive(0.025, 0, false, true, false);
  }
  assert.ok(v < 0);
  console.log('reverse', v);
  for (const o of offices) {
    place(o.a, o.a.t);
    interact(0, false);
    assert.equal(count, 1);
    assert.equal(atBay(), -1);
  }
  place(offices[0].stop, offices[0].a.t + PI / 2);
  interact(0, false);
  assert.equal(count, 2);
  assert.ok(
    !free(
      offices[1].stop.x + 8 * Math.cos(offices[1].a.t) * -1,
      offices[1].stop.y + 8 * Math.sin(offices[1].a.t),
      0,
    ),
  );
  // Drive along either shoulder, then steer back onto the road without stopping.
  for (const side of [-1, 1]) {
    const start = pos(1400, side * 5.4);
    place({ ...start, s: 1400 }, start.t);
    for (let i = 0; i < 126; i++) {
      drive(0.025, i >= 79 && i < 102 ? -side : 0, true, false, false);
      if (i === 1) {
        assert.ok(shoulder > 0.5);
      }
      assert.ok(!blocked);
    }
    assert.ok(v > 9);
    const road = pos(s);
    assert.ok(dist(truckPos.x - road.x, truckPos.y - road.y) < 4.1);
    for (const [station, offset, allowed] of [
      [200, 4.6, true],
      [1400, 7, false],
      [2700, 4, false],
      [2380, 4, false],
      [2919, 4, false],
    ]) {
      const p = pos(station, side * offset);
      assert.equal(free(p.x, p.y, p.t), allowed);
    }
  }
  const origin = pos(1400);
  place({ ...origin, s: 1400 }, origin.t + PI / 2);
  let peakSpeed = 0;
  for (let i = 0; i < 80; i++) {
    drive(0.025, 0, true, false, false);
    peakSpeed = Math.max(peakSpeed, impactSpeed);
  }
  assert.ok(blocked);
  assert.ok(peakSpeed > 3 && impactSpeed < 0.1);
  const reach = dist(truckPos.x - origin.x, truckPos.y - origin.y);
  assert.ok(reach > 3.4 && reach < 3.9);
  const issues = [];
  for (const line of branches) {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1];
      const b = line[i];
      const t = Math.atan2(b.x - a.x, b.y - a.y);
      const l = dist(b.x - a.x, b.y - a.y);
      for (let j = 0; j < l - 4; j += 1) {
        const p = xy({ ...a, t }, 0, j);
        if (!free(p.x, p.y, t)) {
          issues.push([a.s, i, j, p.x, p.y]);
          break;
        }
      }
    }
  }
  console.log('blocked streets', issues);

  assert.deepEqual(issues, []);
  await run(true);
}
