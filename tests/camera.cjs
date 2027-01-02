const assert = require('node:assert/strict');
const es = require('esbuild');
const { PerspectiveCamera } = require('three');
const code = es.buildSync({
  stdin: {
    contents: `export {camera} from './src/camera.js';
  export {pos,nearest,xy} from './src/network.js';
  export * from './src/physics.js';`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  write: false,
}).outputFiles[0].text;
const game = {};
new Function('module', 'require', code)(game, require);
const g = game.exports;
const cam = new PerspectiveCamera();
const dt = 1 / 60;
function accelerate(station) {
  const start = g.pos(station, 1.8);
  g.place({ ...start, s: station }, start.t);
  const offsets = [];
  let speed = 0;
  let previous;
  let jump = 0;
  let shoulder = 0;
  for (let i = 0; i < 320; i++) {
    g.drive(dt, 0, true, false, false);
    const p = { ...g.truckPos, t: g.heading };
    const elevation = (d) => g.nearest(g.xy(p, 0, d)).h;
    const pitch = Math.atan((elevation(2.4) - elevation(-2.4)) / 4.8);
    g.camera(cam, 3, p, pitch, 0, dt);
    if (g.v * 3.6 > 20) {
      shoulder = Math.max(shoulder, g.shoulder);
      jump = Math.max(jump, Math.abs((previous ?? pitch) - pitch));
      previous = pitch;
      offsets.push(cam.position.y - p.h - 2.13 - pitch * 2.7);
      speed = Math.max(speed, g.v * 3.6);
    }
  }
  const range = 1000 * (Math.max(...offsets) - Math.min(...offsets));
  console.log({ station, speed, shoulder, jump, frames: offsets.length, rangeMm: range });
  return { speed, range, shoulder, jump };
}
const runs = [1100, 1450, 2600].map(accelerate);
for (const { speed, range, shoulder, jump } of runs) {
  assert.equal(shoulder, 0);
  assert.ok(jump < 0.001);
  assert.ok(speed > 50);
  assert.ok(range < 1, 'Periodic vertical displacement on asphalt');
}
