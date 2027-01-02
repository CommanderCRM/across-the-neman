import { localXY, clamp, stops } from './network.js';
import { mailTruck, milkTruck } from './vehicle-specs.js';
import { styles, passengerVariants } from './car-profiles.js';
import { routes } from './traffic-roads.js';
export { lanes, junction, routes } from './traffic-roads.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const braking = 4.2;
const carShape = { halfWidth: 0.96, halfLength: 2.17 };
const gap = 3;

// The long sweeping bend at Mikytai needs more space for a box truck.
function clearance(entry) {
  return entry?.node.s === 956 ? 15 : 11;
}
function conflicts(a, b) {
  if (!a || !b || a.node !== b.node) {
    return false;
  }
  const angle = Math.cos(a.t - b.t);
  return (
    (angle <= 0.8 || Math.abs(a.turn - b.turn) > 0.35) &&
    (angle >= -0.8 || a.turn < -0.45 || b.turn < -0.45 || Math.max(a.turn, b.turn) > 1.8)
  );
}
const wrap = (s, length) => ((s % length) + length) % length;
function offset(car, station) {
  const n = car.lane.total;
  if (car.lane.open) {
    return station - car.s;
  }
  return wrap(station - car.s + n / 2, n) - n / 2;
}

// Separating axes of the two oriented vehicle footprints.
export function touches(a, b, shape = carShape, own = carShape) {
  if (Math.abs(a.x - b.x) > 8 || Math.abs(a.y - b.y) > 8) {
    return false;
  }
  const c = Math.abs(Math.cos(a.t - b.t));
  const s = Math.abs(Math.sin(a.t - b.t));
  const [x, y] = localXY(a, b);
  if (
    Math.abs(x) > own.halfWidth + c * shape.halfWidth + s * shape.halfLength ||
    Math.abs(y) > own.halfLength + c * shape.halfLength + s * shape.halfWidth
  ) {
    return false;
  }
  const [u, v] = localXY(b, a);
  return (
    Math.abs(u) <= shape.halfWidth + c * own.halfWidth + s * own.halfLength &&
    Math.abs(v) <= shape.halfLength + c * own.halfLength + s * own.halfWidth
  );
}

const shapes = {
  sedan: carShape,
  van: { halfWidth: 1.04, halfLength: 2.27 },
  mail: mailTruck.collision,
  milk: milkTruck.collision,
};
export function driver(lane, s, speed = 0, kind = 'sedan', pace = 1) {
  const shape = shapes[kind];
  return {
    lane,
    s: wrap(s, lane.total),
    speed,
    p: lane.at(s),
    braking: false,
    kind,
    shape,
    pace,
    planIn: 0,
  };
}

export function fleet(density = 1) {
  const list = [];
  let passenger = 0;
  if (!density) {
    return list;
  }
  for (const [index, lane] of routes.entries()) {
    const n = Math.max(
      1,
      Math.round(
        density * { centre: 6, A12: 12, 141: 13, school: 4, station: 5, Pagegiai: 1 }[lane.route],
      ),
    );
    for (let i = 0; i < n; i++) {
      const s = (lane.total * (i + (index % 2 ? 0.19 : 0.29))) / n;
      const freight = lane.route === 'A12' || lane.route === '141';
      const kind =
        freight && i % 5 === 1
          ? lane.route === 'A12'
            ? 'mail'
            : 'milk'
          : i % 4 === 2
            ? 'van'
            : 'sedan';
      const pace =
        (kind === 'mail' || kind === 'milk' ? 0.83 : 1) *
        (0.94 + ((i * 7 + index * 3) % 11) * 0.012);
      const car = driver(lane, s, Math.min(7, lane.at(s).limit), kind, pace);
      if (!list.some((o) => dist(o.p, car.p) < 14)) {
        if (kind === 'sedan') {
          car.variant = passengerVariants[passenger++ % passengerVariants.length];
          car.shape = { ...carShape, halfLength: styles[car.variant].half + 0.1 };
        } else {
          car.variant = kind === 'van' ? (list.length % 2 ? 2 : 5) : 0;
        }
        list.push(car);
      }
    }
  }
  return list;
}

// Positive headings turn clockwise in map coordinates.
export function signal(car) {
  const a = car.approach;
  if (!a || Math.abs(a.turn) < 0.48 || a.d < -6 || a.d > Math.max(23, car.speed * 3.4)) {
    return 0;
  }
  return Math.sign(a.turn);
}

function approach(car) {
  let nearest = null;
  for (const entry of car.lane.crossings) {
    const d = offset(car, entry.s);
    if (d < -clearance(entry) || d > 54) {
      continue;
    }
    if (!nearest || Math.abs(d) < Math.abs(nearest.d)) {
      nearest = { ...entry, d };
    }
  }
  return nearest;
}

// Index by local metres, independent of the compressed GPS distance.
const span = 72;
const key = (x, y) => x * 65536 + y;
function neighbourhood(cars) {
  const grid = new Map();
  for (const car of cars) {
    if (car.waiting) {
      continue;
    }
    const cell = key(Math.floor(car.p.x / span), Math.floor(car.p.y / span));
    if (!grid.has(cell)) {
      grid.set(cell, []);
    }
    grid.get(cell).push(car);
  }
  for (const car of cars) {
    car.near ??= [];
    car.near.length = 0;
    if (car.waiting) {
      continue;
    }
    const x = Math.floor(car.p.x / span);
    const y = Math.floor(car.p.y / span);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const bucket = grid.get(key(x + dx, y + dy));
        if (bucket) {
          for (const other of bucket) {
            if (other !== car) {
              car.near.push(other);
            }
          }
        }
      }
    }
  }
}

// A vehicle turning off our approach can clear our path before it leaves
// the whole junction. Keep cross traffic and opposing turns protected.
function reservesPath(car, other, zone) {
  const here = car.approach;
  const cross = other.approach;
  if (!conflicts(here, cross) || Math.abs(cross.d) >= zone) {
    return false;
  }
  if (cross.d > 0 || Math.cos(here.t - cross.t) < 0.9 || Math.abs(cross.turn) < 0.48) {
    return true;
  }
  const margin = {
    halfWidth: other.shape.halfWidth + 0.65,
    halfLength: other.shape.halfLength + 0.65,
  };
  for (let d = -zone; d <= zone; d++) {
    if (touches(car.lane.at(here.s + d), other.p, margin, car.shape)) {
      return true;
    }
  }
  return false;
}

function targetSpeed(car, truck) {
  const { lane, p, shape } = car;
  const index = Math.min(Math.floor(car.s), lane.limits.length - 1);
  let limit =
    Math.min(p.limit, lane.limits[index], lane.limits[(index + 1) % lane.limits.length]) * car.pace;
  const stop = (room) => {
    limit = Math.min(limit, Math.sqrt(2 * braking * Math.max(0, room)));
  };
  const here = car.approach;
  const zone = clearance(here);
  const stopLine = zone + 3;
  let room = Infinity;
  if (lane.open) {
    stop(lane.total - car.s - 2);
  }
  for (const other of car.near) {
    const same = other.lane === lane;
    const [x, z] = localXY(p, other.p);
    const aligned = Math.cos(other.p.t - p.t) > 0.73;
    if (same || (aligned && Math.abs(x) < 2.05 && z > 0)) {
      const ahead = same ? offset(car, other.s) : z;
      if (ahead > 0 && ahead < 60) {
        const space = ahead - shape.halfLength - other.shape.halfLength;
        // Check the exit when we expect to reach it. A moving leader
        // still sets our current headway and braking limit below.
        const exitTime = here ? clamp((here.d + zone) / Math.max(car.speed, 5), 0, 2) : 0;
        room = Math.min(room, space + (other.braking ? 0 : other.speed * exitTime));
        limit = Math.min(limit, Math.max(0, (space - gap) / 1.35));
        stop(space - gap + other.speed ** 2 / (2 * braking));
      }
    }
    const cross = other.approach;
    if (!conflicts(here, cross) || here.d < zone) {
      continue;
    }
    const angle = Math.cos(here.t - cross.t);
    const committed = reservesPath(car, other, zone);
    const approaching = cross.d >= zone && cross.d < zone + other.speed * 3.1;
    const yieldTo =
      here.priority !== cross.priority
        ? cross.priority
        : angle > 0.8
          ? false
          : angle < -0.8
            ? here.turn < -0.45 && (cross.turn >= -0.45 || Math.sin(here.t) > Math.sin(cross.t))
            : Math.sin(cross.t - here.t) < 0;
    if (committed || (yieldTo && approaching)) {
      stop(here.d - stopLine);
    }
  }
  if (truck && dist(p, truck) < 65) {
    const buffer = truck.speed < -0.1 ? 8 : 4;
    for (let d = 0; d <= 54; d += 1) {
      if (touches(lane.at(car.s + d), truck, truck.shape, shape)) {
        room = Math.min(room, d);
        stop(d - buffer);
        break;
      }
    }
    if (here && !here.priority && here.d >= zone) {
      const [lat, ahead] = localXY(truck, here.node);
      if (
        Math.abs(lat) < 6 &&
        Math.abs(Math.cos(truck.t - here.node.t)) > 0.7 &&
        Math.abs(ahead) < zone + Math.max(0, Math.sign(ahead) * truck.speed) * 3.1
      ) {
        stop(here.d - stopLine);
      }
    }
    for (const { a } of stops) {
      if (dist(a, truck) > 17) {
        continue;
      }
      const [across, along] = localXY(a, truck);
      if (
        Math.abs(along) < 9 &&
        // Retain clearance for a reversing truck, but release the
        // street once the rear of a forward-moving truck is in the yard.
        Math.abs(across) < (truck.speed < -0.1 ? 12 : 4.5 + truck.shape.halfLength) &&
        Math.abs(Math.sin(truck.t - a.t)) > 0.55
      ) {
        const [side, z] = localXY(p, a);
        if (Math.abs(side) < 6 && z > 6) {
          stop(z - 12);
        }
      }
    }
  }
  if (here && here.d >= zone && room < here.d + zone + gap) {
    stop(here.d - stopLine);
  }
  return limit;
}

export function advance(cars, truck, dt, hidden = () => true) {
  for (const car of cars) {
    if (car.waiting) {
      const start = car.lane.at(0);
      if (!hidden(start) || cars.some((o) => !o.waiting && dist(o.p, start) < 30)) {
        continue;
      }
      car.s = 0;
      car.p = start;
      car.speed = 0;
      car.waiting = false;
      car.planIn = 0;
    }
    car.approach = approach(car);
  }
  neighbourhood(cars);
  for (const car of cars) {
    if (car.waiting) {
      continue;
    }
    const distance = truck ? dist(car.p, truck) : 0;
    car.planIn -= dt;
    if (distance < 100 || car.planIn <= 0) {
      car.target = targetSpeed(car, truck);
      car.planIn = distance > 650 ? 0.2 : distance > 300 ? 0.12 : 0.06;
    }
  }
  for (const car of cars) {
    if (car.waiting) {
      continue;
    }
    const speed = Math.max(0, car.speed + clamp(car.target - car.speed, -6 * dt, 2.4 * dt));
    const next = car.s + speed * dt;
    const s = car.lane.open ? Math.min(next, car.lane.total) : wrap(next, car.lane.total);
    const p = car.lane.at(s);
    // Reserve the crossing even if two distant drivers planned on different frames.
    const zone = clearance(car.approach);
    const entering = car.approach && car.approach.d >= zone && car.approach.d - speed * dt < zone;
    const blocked =
      (entering && car.near.some((o) => reservesPath(car, o, zone))) ||
      (truck && touches(p, truck, truck.shape, car.shape)) ||
      car.near.some((other) => touches(p, other.p, other.shape, car.shape));
    car.braking = blocked || speed < 0.1 || speed < car.speed - 0.01;
    car.speed = blocked ? 0 : speed;
    if (!blocked) {
      car.s = s;
      car.p = p;
      if (car.approach) {
        car.approach.d -= speed * dt;
      }
    }
    if (car.lane.open && car.s >= car.lane.total - 3 && hidden(car.p)) {
      car.waiting = true;
    }
  }
}
