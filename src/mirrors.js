import * as T from 'three';
import { ren, scene, dome } from './engine.js';
import { graphics } from './graphics.js';
import { truck } from './vehicles.js';
import { riverPlane, flatRiver } from './terrain.js';

// Render from just outside the arms so the exterior mirror housing cannot
// occlude the camera. The horizontal flip puts the body on the inner edge.
function mirror(side) {
  const target = new T.WebGLRenderTarget(1, 1);
  target.texture.repeat.x = -1;
  target.texture.offset.x = 1;
  const camera = new T.PerspectiveCamera(54, 0.54, 0.24, 115);
  camera.layers.enable(1);
  return { side, target, camera, glass: new T.MeshBasicMaterial({ map: target.texture }) };
}

export const mirrors = [-1, 1].map(mirror);
export let sideMirrorCalls = 0;
let due = 0;
let last;
export function invalidateMirrors() {
  sideMirrorCalls = 0;
  last = null;
}

export function reflect(time, profile, mask) {
  sideMirrorCalls = 0;
  const height = Number(graphics.mirrors);
  if (!height || !mask) {
    invalidateMirrors();
    return;
  }
  const key = [mask, height, graphics.mirrorRate, profile.id, profile.night, profile.weather].join(
    '/',
  );
  if (last === key && time + 0.00001 < due) {
    return;
  }
  const start = ren.info.render.calls;
  const shadow = ren.shadowMap.autoUpdate;
  const water = riverPlane.visible;
  const flat = flatRiver.visible;
  const visible = truck.visible;
  const skyScale = dome.scale.x;
  const previous = ren.getRenderTarget();
  try {
    ren.shadowMap.autoUpdate = false;
    riverPlane.visible = false;
    flatRiver.visible = flat || water;
    truck.visible = true;
    dome.scale.setScalar(0.11);
    truck.updateMatrixWorld();
    for (const [index, { side, target, camera }] of mirrors.entries()) {
      if (!(mask & (1 << index))) {
        continue;
      }
      target.setSize(Math.round(height * 0.54), height);
      // The target has a fixed pixel budget, but the optical aspect follows the housing.
      camera.aspect = (profile.mirror[3] - 0.028) / (profile.mirror[4] - 0.036);
      camera.updateProjectionMatrix();
      camera.position
        .set(side * profile.arm, profile.eye, -profile.front)
        .applyMatrix4(truck.matrixWorld);
      camera.quaternion
        .setFromEuler(new T.Euler(-0.31, Math.PI + side * camera.aspect * 0.24, 0, 'YXZ'))
        .premultiply(truck.quaternion);
      ren.setRenderTarget(target);
      ren.render(scene, camera);
    }
    sideMirrorCalls = ren.info.render.calls - start;
    last = key;
    due = time + 1 / Number(graphics.mirrorRate);
  } finally {
    ren.setRenderTarget(previous);
    dome.scale.setScalar(skyScale);
    ren.shadowMap.autoUpdate = shadow;
    truck.visible = visible;
    riverPlane.visible = water;
    flatRiver.visible = flat;
  }
}
