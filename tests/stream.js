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
window.inspectTraffic = () => {
  const a = pos(516, -2);
  const car = cars[0].a;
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
