import { snapshot, updateStream } from '../src/stream.js';
import { truckPos, place } from '../src/physics.js';
import { pos } from '../src/network.js';
import { run } from './routes.js';
import { count, cargo } from '../src/delivery.js';
import { scene } from '../src/engine.js';

async function settle(p) {
  updateStream(p);
  while (snapshot().busy) {
    await new Promise((r) => setTimeout(r, 16));
  }
  const state = snapshot();
  if (state.failed || !state.ids.length || state.ids.length >= state.total) {
    throw Error(JSON.stringify(state));
  }
  if (scene.children.filter((o) => o.name.startsWith('zone_')).length !== state.ids.length) {
    throw Error('Orphan group');
  }
  return state.ids;
}

window.zones = snapshot;
window.visit = async (s) => {
  const a = pos(s, 1.8);
  place({ ...a, s }, a.t);
  return settle(truckPos);
};
window.trip = async (back) => {
  const log = [];
  await run(back, async (p) => {
    log.push((await settle(p)).length);
  });
  const ids = await settle(truckPos);
  if (count !== 1 || cargo !== -1) {
    throw Error('Delivery');
  }
  return { min: Math.min(...log), max: Math.max(...log), ids };
};

import { ren, cam } from '../src/engine.js';

window.shoulderView = (s, side) => {
  const a = pos(s, side * 16);
  const b = pos(s, side * 4);
  cam.position.set(a.x, a.h + 0.15, -a.y);
  cam.lookAt(b.x, b.h - 0.18, -b.y);
  scene.updateMatrixWorld();
  ren.render(scene, cam);
};
window.measureRender = () => {
  window.tick((window.t += 17));
  return { calls: ren.info.render.calls, triangles: ren.info.render.triangles, far: cam.far };
};

import { Vector3, Quaternion } from 'three';
import { draw, dome } from '../src/engine.js';

window.inspectPlate = (prefix, distance) => {
  const list = [];
  scene.traverseVisible((o) => {
    if (o.isMesh && o.name.startsWith(prefix + ' • ')) {
      list.push(o);
    }
  });
  const center = (o) => o.getWorldPosition(new Vector3());
  const range = (o) => center(o).distanceTo(cam.position);
  const obj = list.sort((a, b) => range(a) - range(b))[0];
  if (!obj || range(obj) > 120) {
    throw Error('Missing ' + prefix + ' near camera');
  }
  const q = center(obj);
  const rot = obj.getWorldQuaternion(new Quaternion());
  cam.position
    .copy(q)
    .add(new Vector3(-0.26 * distance, -0.17 * distance, distance).applyQuaternion(rot));
  cam.lookAt(q);
  dome.position.copy(cam.position);
  draw();
  return obj.name;
};

import { riverPlane, ice } from '../src/terrain.js';

window.mirrorStats = () => ({
  warmCalls: riverPlane.userData.warmCalls,
  calls: riverPlane.userData.mirrorCalls,
  active: riverPlane.visible,
  water: ren.properties.get(riverPlane.material).currentProgram?.id,
  ice: ren.properties.get(ice.material).currentProgram?.id,
  programs: ren.info.programs.length,
  visibleToDriver: cam.layers.isEnabled(1),
});

import { drive } from '../src/physics.js';
import { sun, farSun } from '../src/engine.js';
import { under } from '../src/vehicles.js';

window.depart = () => drive(2, 0, true, false, false);
window.graphicsState = () => ({
  ...mirrorStats(),
  sun: sun.castShadow,
  far: farSun.castShadow,
  under: under.visible,
  width: ren.domElement.width,
  height: ren.domElement.height,
  canvasMSAA: ren.getContext().getContextAttributes().antialias,
});

import { east, farm, dairies } from '../src/network.js';

window.dairyVisit = async (i) => {
  const a = i === 'bay' ? dairies[1].stop : i < 0 ? farm[-i] : east[i];
  place({ ...a, s: a.s }, i === 'bay' ? dairies[1].a.t - Math.PI / 2 : a.t + (i < 0 ? Math.PI : 0));
  return settle(truckPos);
};

import { truck, axles } from '../src/vehicles.js';

window.inspectRear = () => {
  const origin = truck.localToWorld(new Vector3(-3.1, 2.95, 6.1));
  cam.position.copy(origin);
  cam.lookAt(truck.localToWorld(new Vector3(-0.25, 1.88, 2.62)));
  dome.position.copy(origin);
  draw();
};
window.inspectTown = () => {
  const { x, y, h } = truckPos;
  cam.position.set(x + 24, h + 50, -y + 30);
  cam.lookAt(x, h, -y);
  dome.position.copy(cam.position);
  draw();
};

import { cars } from '../src/vehicles.js';
import { Box3 } from 'three';

window.exitView = async ([s, x, y, h, t]) => {
  place({ s, x, y, h }, t);
  await settle(truckPos);
  window.t ??= performance.now();
  tick((window.t += 70));
};
window.inspectTraffic = (index = 0) => {
  const a = pos(516, -2);
  for (const template of cars) {
    template.a.removeFromParent();
  }
  const car = cars[index].a;
  scene.add(car);
  car.position.set(a.x, a.h, -a.y);
  car.rotation.y = -a.t;
  const eye = car.localToWorld(new Vector3(5, 1.9, 6));
  cam.position.copy(eye);
  cam.lookAt(a.x, a.h + 0.75, -a.y);
  dome.position.copy(eye);
  draw();
  return cars.map(({ a }) => {
    const yaw = a.rotation.y;
    a.rotation.y = 0;
    const size = new Box3().setFromObject(a).getSize(new Vector3());
    a.rotation.y = yaw;
    return size.toArray();
  });
};

window.inspectPostal = ([x, y, z]) => {
  const eye = truck.localToWorld(new Vector3(x, y, z));
  cam.position.copy(eye);
  cam.lookAt(truck.position.x, truck.position.y + 1.54, truck.position.z);
  dome.position.copy(eye);
  draw();
  return axles.map(({ pivot, front }) => [pivot.position.z, front]);
};

import { offices, xy } from '../src/network.js';
import { sideMirrorCalls, mirrors } from '../src/mirrors.js';
import { atBay, v } from '../src/physics.js';
window.approach = async (index) => {
  const o = offices[index];
  place(xy(o.a, 6 * o.d, 0), o.a.t - (o.d * Math.PI) / 2);
  await settle(truckPos);
};
window.parking = () => ({
  bay: atBay(),
  speed: v,
  cargo,
  count,
  sideMirrorCalls,
  height: mirrors[0].target.height,
  visible: truck.visible,
});
window.backUp = () => drive(0.05, 0, false, true, false);
window.stopTruck = () => drive(1, 0, false, false, true);

import { lanes, fleet } from '../src/traffic.js';
window.junctionView = async (index, axis, distance) => {
  const lane = lanes[index];
  const p = lane.at(lane[axis] - distance);
  await window.exitView([3866, p.x, p.y, p.h, p.t]);
  return scene.children
    .filter((o) => o.name === 'road-traffic' && o.visible)
    .map((o) => o.position.toArray());
};

window.freightView = async (kind) => {
  const candidate = fleet().filter((o) => o.kind === kind)[1];
  const q = candidate.lane.at(candidate.s + 24);
  await window.exitView([
    kind === 'mail' ? 2180 : 956,
    q.x - 3.64 * Math.cos(q.t),
    q.y + 3.64 * Math.sin(q.t),
    q.h,
    q.t + Math.PI,
  ]);
  return scene.children.some((o) => o.userData.kind === kind && o.visible && o.children[0].visible);
};

import { lighting } from '../src/engine.js';
window.roadLights = () => ({
  beams: lighting.beamCount.value,
  lit: scene.children.filter((o) => o.name === 'road-traffic' && o.visible && o.children[4].visible)
    .length,
  mirrors: sideMirrorCalls,
});

import { cityTraffic, tankerLevel } from '../src/city-traffic.js';
window.tankerPreview = (level) => {
  const root = scene.children.find(
    (o) => o.userData.kind === 'milk' && o.visible && o.children[0].visible,
  );
  const [near, far, mid] = root.children;
  const parts = [near, mid, far];
  const distance = [360, 310, 309, 128, 127, 135, 142, 315, 330];
  const car = {};
  const levels = distance.map((d) => (car.level = tankerLevel(car, d)));
  const sizes = parts.map((part) => {
    const clone = part.clone();
    clone.updateMatrixWorld(true);
    return new Box3().setFromObject(clone).getSize(new Vector3()).toArray();
  });
  const triangles = [mid, far].map((part) => part.children[0].geometry.index.count / 3);
  const old = parts.map((p) => p.visible);
  parts.forEach((p, i) => {
    p.visible = i === level;
  });
  cam.position.copy(root.localToWorld(new Vector3(-7, 3.8, 8)));
  cam.lookAt(root.localToWorld(new Vector3(0, 1.3, 0)));
  dome.position.copy(cam.position);
  draw();
  parts.forEach((p, i) => {
    p.visible = old[i];
  });
  return { levels, sizes, triangles };
};
window.blinkTest = () => {
  function sample(time) {
    cityTraffic(0, time, false);
    return scene.children
      .filter((o) => o.name === 'road-traffic' && o.visible)
      .map((o) => Number(o.children[6].visible) - Number(o.children[5].visible));
  }
  return [sample(0), sample(0.37), sample(0.74)];
};

import { surface } from '../src/grip.js';
window.surfaceState = () => [surface.name, lighting.wetness.value];
window.roadPose = (s) => {
  const p = pos(s, 1.8);
  return [p.x, p.y, p.h, p.t];
};

// Sample corresponding points on the postal doors, independent of resolution.
window.doorSample = () => {
  const gl = ren.getContext();
  const { drawingBufferWidth: w, drawingBufferHeight: h } = gl;
  const rgb = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgb);
  const grid = [];
  for (let y = 1.36; y < 3.32; y += 0.04) {
    for (let x = -0.82; x < 0.83; x += 0.04) {
      const q = truck.localToWorld(new Vector3(x, y, 3.711)).project(cam);
      const i = 4 * (Math.floor(((1 + q.y) * h) / 2) * w + Math.floor(((1 + q.x) * w) / 2));
      grid.push((rgb[i] + 2 * rgb[i + 1] + rgb[i + 2]) / 4);
    }
  }
  return {
    brightness: grid.reduce((sum, n) => sum + n, 0) / grid.length,
    age: farSun.target.position.distanceTo(sun.target.position),
    eye: cam.position.toArray(),
  };
};
