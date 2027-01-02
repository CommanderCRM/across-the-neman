import { orders } from './orders.js';
import { driving, mailTruck, milkTruck } from './vehicle-specs.js';
import { clamp, PI, stops as offices, blocks, localXY, roadCells, nearest } from './network.js';

let spec = mailTruck;
let wheelbase = spec.wheelbase;
import { gripState, wheelContact, bridgeHits, yardAt, tyreStep } from './grip.js';
export let tyres = gripState();
export let joints = 0;
export let yard = 0;
export let activeJob = orders[0];
export let milk = false;
let fractionLoaded = 0;
export let loaded = false;

export function vehicle(job) {
  activeJob = job;
  spec = job.truck;
  milk = spec === milkTruck;
  wheelbase = spec.wheelbase;
  setPayload(0);
}

export function setPayload(kg) {
  loaded = kg > 0;
  fractionLoaded = loaded ? clamp(kg / activeJob.peakKg, 0, 1) : 0;
  if (!loaded) {
    tyres.sway = tyres.surge = tyres.swayRate = tyres.surgeRate = 0;
  }
}

let station;
let velocity;
let steer;
let heading;
let followYaw;
let travel = 0;
import { suspension, rideStep } from './suspension.js';
export let ride = suspension();
let lean;
let rearX;
let rearY;
let truckPos;
let blocked;
export let impactSpeed = 0;
export let shoulder = 0;

function resetPosition() {
  travel = 0;
  const depot = offices[activeJob.itinerary[0]];
  place(depot.stop, depot.a.t - (depot.d * PI) / 2);
}

function place(q, t) {
  heading = followYaw = t;
  velocity = steer = lean = 0;
  ride = suspension();
  tyres = gripState();
  joints = 0;
  shoulder = wheelContact(spec, q.x, q.y, t);
  yard = yardAt(q);
  impactSpeed = 0;
  blocked = false;
  rearX = q.x - spec.rearOffset * Math.sin(t);
  rearY = q.y - spec.rearOffset * Math.cos(t);
  truckPos = { x: q.x, y: q.y, h: q.h };
  station = q.s;
}

function onDriveableSurface(x, y) {
  for (const edge of roadCells(x, y)) {
    const dx = x - edge.a.x;
    const dy = y - edge.a.y;
    const fraction = clamp((dx * edge.dx + dy * edge.dy) / (edge.l * edge.l), 0, 1);
    // Widen the sides of branches without extending their dead ends past barriers.
    if (
      !edge.main &&
      (fraction === 0 || fraction === 1) &&
      Math.abs((dx - fraction * edge.dx) * edge.dx + (dy - fraction * edge.dy) * edge.dy) >
        edge.r * edge.l
    ) {
      continue;
    }
    if (
      (dx - fraction * edge.dx) ** 2 + (dy - fraction * edge.dy) ** 2 <=
      edge.driveRadius * edge.driveRadius
    ) {
      return true;
    }
  }
  return false;
}

// Test the shoulder probes first. In truck-local space, clip each nearby
// facade edge against the rectangular body, including its closing edge.
function free(x, y, yaw) {
  const forwardX = Math.sin(yaw);
  const forwardY = Math.cos(yaw);
  for (const longitudinal of spec.collision.longitudinal) {
    for (const lateral of spec.collision.lateral) {
      if (
        !onDriveableSurface(
          x + forwardX * longitudinal + forwardY * lateral,
          y + forwardY * longitudinal - forwardX * lateral,
        )
      ) {
        return false;
      }
    }
  }
  for (const building of blocks) {
    if (x < building.x0 || x > building.x1 || y < building.y0 || y > building.y1) {
      continue;
    }
    let inside = false;
    let last = building.p.at(-1);
    let previous;
    for (const corner of [...building.p, building.p[0]]) {
      if (corner !== building.p[0] || !previous) {
        if (
          last[1] > y !== corner[1] > y &&
          x < ((corner[0] - last[0]) * (y - last[1])) / (corner[1] - last[1]) + last[0]
        ) {
          inside = !inside;
        }
      }
      const dx = corner[0] - x;
      const dy = corner[1] - y;
      const lateral = dx * forwardY - dy * forwardX;
      const longitudinal = dx * forwardX + dy * forwardY;
      if (previous) {
        let entry = 0;
        let exit = 1;
        for (const [a, m, r] of [
          [previous[0], lateral - previous[0], spec.collision.halfWidth],
          [previous[1], longitudinal - previous[1], spec.collision.halfLength],
        ]) {
          if (Math.abs(m) < 1e-8) {
            if (Math.abs(a) > r) {
              entry = 2;
            }
            continue;
          }
          const l = (-r - a) / m;
          const h = (r - a) / m;
          entry = Math.max(entry, Math.min(l, h));
          exit = Math.min(exit, Math.max(l, h));
        }
        if (entry <= exit) {
          return false;
        }
      }
      previous = [lateral, longitudinal];
      last = corner;
    }
    if (inside) {
      return false;
    }
  }
  return true;
}

// Integrate around the rear axle, then derive the cab pose and wheel rotation.
function drive(dt, turn, gas, reverse, brake, axles = [], trafficContact) {
  impactSpeed = 0;
  blocked = false;
  const substeps = Math.max(1, Math.ceil(dt * driving.stepsPerSecond));
  const stepSeconds = dt / substeps;
  const initialSpeed = velocity;
  const before = nearest(truckPos);
  const stationScale = before.e.scale;
  const direction = Number(Boolean(gas)) - Number(Boolean(reverse));
  const emptyBrake = spec.braking ?? driving.braking;
  const braking = emptyBrake + (driving.loadedBraking - emptyBrake) * fractionLoaded;
  const acceleration =
    spec.acceleration +
    ((spec.loadedAcceleration ?? spec.acceleration) - spec.acceleration) * fractionLoaded;
  const steeringStep = stepSeconds * (turn ? driving.steeringRate : driving.returnRate);
  for (let j = 0; j < substeps; j++) {
    const speed = Math.abs(velocity);
    const slowing = brake || !direction || direction * velocity < 0;
    const deceleration = brake || direction ? braking : driving.rollingResistance + shoulder * 0.7;
    const requested = slowing
      ? -Math.sign(velocity) * deceleration
      : direction > 0
        ? acceleration
        : -driving.reverseAcceleration;
    const maxAngle = driving.steeringLimit / (1 + driving.speedSensitivity * speed * speed);
    steer += clamp(turn * maxAngle - steer, -steeringStep, steeringStep);
    const force = tyreStep(
      tyres,
      stepSeconds,
      velocity,
      requested,
      Math.tan(steer) / wheelbase,
      shoulder,
      fractionLoaded,
      milk ? fractionLoaded : 0,
      !brake && !direction,
    );
    const next = velocity + stepSeconds * force.acceleration;
    velocity =
      slowing && velocity * next <= 0 ? 0 : clamp(next, -driving.reverseLimit, spec.maxSpeed);
    if (!velocity) {
      tyres.side = tyres.spin = tyres.slip = 0;
    }
    const distance = velocity * stepSeconds;
    const lateral = tyres.side * stepSeconds;
    const curvature = force.curvature;
    const headingChange = distance * curvature;
    const nextHeading = heading + headingChange;
    const nextRearX =
      rearX + distance * Math.sin(heading + headingChange / 2) + lateral * Math.cos(heading);
    const nextRearY =
      rearY + distance * Math.cos(heading + headingChange / 2) - lateral * Math.sin(heading);
    const x = nextRearX + spec.rearOffset * Math.sin(nextHeading);
    const y = nextRearY + spec.rearOffset * Math.cos(nextHeading);
    if (distance && (!free(x, y, nextHeading) || trafficContact?.(x, y, nextHeading))) {
      impactSpeed = Math.abs(velocity);
      blocked = true;
      velocity = 0;
      tyres = gripState();
      break;
    }
    rearX = nextRearX;
    rearY = nextRearY;
    heading = nextHeading;
    travel += Math.abs(distance) * stationScale;
    for (const wheel of axles) {
      wheel.axle.rotation.x -=
        ((distance + tyres.spin * Math.abs(distance)) *
          (1 - wheel.d * (wheel.halfTrack ?? spec.halfTrack) * curvature)) /
        spec.wheelRadius;
    }
    truckPos.x = x;
    truckPos.y = y;
  }
  const roadPosition = nearest(truckPos);
  shoulder = wheelContact(spec, truckPos.x, truckPos.y, heading);
  joints = bridgeHits(before, roadPosition, spec, heading);
  yard = yardAt(truckPos);
  station = roadPosition.s;
  truckPos.h = roadPosition.h;
  followYaw += (heading - followYaw) * (1 - Math.exp(-dt * driving.cameraResponse));
  rideStep(
    ride,
    spec,
    truckPos,
    heading,
    dt,
    dt ? clamp((velocity - initialSpeed) / dt, -10, 10) : 0,
    tyres.lateral + driving.sloshGain * tyres.sway * fractionLoaded,
    fractionLoaded * (activeJob.peakKg ?? 0),
    shoulder,
  );
  lean = ride.roll.value;
}

function atBay() {
  return offices.findIndex((o) => {
    const [u, z] = localXY(o.a, truckPos);
    return (
      (o.depth
        ? Math.abs(u * o.d - o.depth) < 2
        : o.a.spur
          ? Math.abs(u * o.d - 17) <= 2.65
          : u * o.d >= 10.3 && u * o.d <= 14.2) &&
      Math.abs(z) < 2.25 &&
      Math.abs(Math.sin(heading - o.a.t)) > 0.8
    );
  });
}

export {
  wheelbase as baseLength,
  spec,
  station as s,
  velocity as v,
  steer,
  heading,
  followYaw,
  travel,
  lean,
  rearX,
  rearY,
  truckPos,
  blocked,
  resetPosition,
  place,
  drive,
  atBay,
  free,
};
