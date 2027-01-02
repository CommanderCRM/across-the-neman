import * as T from 'three';
import { cam, scene, lighting, movingVehicle } from './engine.js';
import { group, box, consolidate } from './shared.js';
import { trafficTanker } from './tanker.js';
import { trafficPaint } from './vehicle-specs.js';
import { cars, trafficTruck, under } from './vehicles.js';
import { mirrors } from './mirrors.js';
import { graphics } from './graphics.js';
import { styles } from './car-profiles.js';
import { passengerCar } from './period-cars.js';
import { lamps } from './traffic-lights.js';
import { period, forecast } from './weather.js';
import { passingAudio } from './audio.js';
import { signal, fleet, advance, touches, lanes } from './traffic.js';
import { xy } from './network.js';
import { heading, truckPos, v, spec } from './physics.js';

let drivers = [];
let density;

const templates = new Map();
const pool = new Map();

function model(car, variant) {
  const { kind, shape } = car;
  const key = kind + variant;
  if (!templates.has(key)) {
    const root = new T.Group();
    root.name = 'road-traffic';
    root.userData.kind = kind;
    if (kind === 'sedan') {
      root.userData.model = styles[variant].name;
    }
    const freight = kind === 'milk' || kind === 'mail';
    const near = freight ? trafficTruck(kind) : cars[variant].a.clone();
    root.add(near);
    const far = group(root);
    const color = trafficPaint[variant];
    if (kind === 'milk') {
      far.add(trafficTanker(false));
    } else if (kind === 'mail') {
      box(far, 0x923931, 0, 1.35, 2, 2.2, 1.94, 1.94);
      box(far, 0x353c40, 0, 0.62, 0, 2, 0.48, 5.9);
      box(far, 0x345665, 0, 2, -1.19, 2.44, 2.91, 5.2);
    } else if (kind === 'sedan') {
      passengerCar(far, color, styles[variant], true);
    } else {
      box(far, color, 0, 0.58, 0, 1.86, 0.6, 4.35);
      box(far, 0x44484a, 0, 1.47, -0.14, 1.76, 1.3, 3.72);
    }
    const wheels = group(root);
    // The tanker has integral wheels at both reduced levels.
    if (kind === 'milk') {
      wheels.add(trafficTanker(true));
    } else {
      for (const side of [-1, 1]) {
        box(
          wheels,
          0x252527,
          0,
          freight ? 0.43 : 0.3,
          kind === 'sedan'
            ? side * styles[variant].axle + (styles[variant].axleOffset ?? 0)
            : side * shape.halfLength * 0.61,
          shape.halfWidth * 1.8,
          freight ? 0.84 : 0.58,
          0.61,
        );
      }
    }
    consolidate(wheels);
    lamps(root, kind, freight ? null : styles[variant]);
    const shadow = under.clone();
    shadow.scale.set(shape.halfWidth / 1.36, shape.halfLength / 3.89, 1);
    shadow.position.y = 0.038;
    root.add(shadow);
    templates.set(key, root);
  }
  return templates.get(key).clone();
}

// Sign faces look back towards approaching drivers. Place the post behind
// the metal backing so that it cannot protrude through the face.
for (const lane of lanes) {
  for (const priority of [true, false]) {
    const p = lane.at((priority ? lane.main : lane.side) - 11);
    const q = xy(p, priority ? 3.4 : 2.9, 0);
    const sign = group(scene, q.x, q.h, -q.y);
    sign.rotation.y = -p.t;
    box(sign, 0x828885, 0, 1.15, -0.062, 0.049, 2.3, 0.049);
    const shape = new T.CircleGeometry(
      priority ? 0.49 : 0.54,
      priority ? 4 : 3,
      priority ? 0 : Math.PI / 2,
    );
    for (const [i, color] of (priority
      ? [0x515555, 0xf5f2e4, 0x222222, 0xfbc21a]
      : [0x606666, 0xc5271f, 0xf4f3e8]
    ).entries()) {
      const scale = [1, 0.98, priority ? 0.76 : 0.74, 0.72][i];
      const plate = new T.Mesh(
        shape,
        new T.MeshStandardMaterial({ color, side: i ? T.FrontSide : T.DoubleSide }),
      );
      plate.position.set(0, 2.3, i * 0.004);
      plate.scale.setScalar(scale);
      if (!priority) {
        plate.rotation.z = Math.PI;
      }
      sign.add(plate);
    }
  }
}

export function resetTraffic() {
  density = Number(graphics.trafficDensity);
  drivers = fleet(density).filter((c) => Math.hypot(c.p.x - truckPos.x, c.p.y - truckPos.y) > 18);
}
export function trafficContact(x, y, t) {
  return drivers.some(
    (car) => !car.waiting && touches(car.p, { x, y, t }, spec.collision, car.shape),
  );
}
const bounds = new T.Sphere(new T.Vector3(), 5);
const frustum = new T.Frustum();
const projection = new T.Matrix4();
function inView(camera) {
  projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  return frustum.setFromProjectionMatrix(projection).intersectsSphere(bounds);
}
function hidden(p) {
  const distance = Math.hypot(truckPos.x - p.x, truckPos.y - p.y);
  if (distance > 650) {
    return true;
  }
  if (distance < 22) {
    return false;
  }
  bounds.center.set(p.x, p.h + 1.6, -p.y);
  if (inView(cam)) {
    return false;
  }
  return (
    distance > 125 ||
    graphics.mirrors === 'off' ||
    !document.body.classList.contains('inside') ||
    !mirrors.some((m) => inView(m.camera))
  );
}
// Keep the level on the driver, since the mesh pool reassigns roots.
export function tankerLevel(car, distance) {
  if (distance < (car.level === 0 ? 142 : 128)) {
    return 0;
  }
  if (distance < (car.level === 1 ? 330 : 310)) {
    return 1;
  }
  return 2;
}

export function cityTraffic(dt, time, inside) {
  if (density !== Number(graphics.trafficDensity)) {
    resetTraffic();
  }
  const truck = { ...truckPos, t: heading, speed: v, shape: spec.collision };
  advance(drivers, truck, dt, hidden);
  const nearby = [];
  for (const car of drivers) {
    if (car.waiting) {
      continue;
    }
    car.range = Math.hypot(truck.x - car.p.x, truck.y - car.p.y);
    if (car.range < 75) {
      nearby.push(car);
    }
  }
  nearby.sort((a, b) => a.range - b.range);
  passingAudio(nearby, truck, inside);
  const lit = period !== 0 || forecast > 1;
  const count = lit ? Math.min(nearby.length, lighting.trafficBeams.value.length) : 0;
  lighting.beamCount.value = count;
  for (let i = 0; i < count; i++) {
    const { p, shape } = nearby[i];
    const start = xy(p, 0, shape.halfLength);
    lighting.trafficBeams.value[i].set(start.x, -start.y, Math.sin(p.t), -Math.cos(p.t));
    lighting.beamGround.value[i] = p.h;
  }
  for (const bucket of pool.values()) {
    bucket.used = 0;
    for (const root of bucket.models) {
      root.visible = false;
    }
  }
  for (const [i, car] of drivers.entries()) {
    if (car.waiting) {
      continue;
    }
    const { x, y, h, t } = car.p;
    const distance = car.range;
    if (distance > 650) {
      continue;
    }
    const { variant } = car;
    const key = car.kind + variant;
    if (!pool.has(key)) {
      pool.set(key, { models: [], used: 0 });
    }
    const bucket = pool.get(key);
    if (bucket.used === bucket.models.length) {
      const root = model(car, variant);
      movingVehicle(root);
      scene.add(root);
      bucket.models.push(root);
    }
    const root = bucket.models[bucket.used++];
    root.visible = true;
    root.position.set(x, h + 0.035, -y);
    const tanker = car.kind === 'milk';
    if (tanker) {
      car.level = tankerLevel(car, distance);
    }
    const grade = (tanker ? car.level !== 2 : distance < 100)
      ? (car.lane.at(car.s + 2).h - car.lane.at(car.s - 2).h) / 4
      : 0;
    root.rotation.set(-Math.atan(grade), Math.PI - t, 0, 'YXZ');
    const [near, far, wheels, lights, low, left, right, shadow] = root.children;
    shadow.visible = distance < 100 && graphics.contact;
    near.visible = tanker ? car.level === 0 : distance < 100;
    far.visible = tanker ? car.level === 2 : !near.visible;
    wheels.visible = tanker ? car.level === 1 : far.visible && distance < 300;
    lights.visible = car.braking && distance < 300;
    low.visible = lit && distance < 300;
    const turn = distance < 180 && (time + i * 0.117) % 0.74 < 0.37 ? signal(car) : 0;
    left.visible = turn < 0;
    right.visible = turn > 0;
  }
}
