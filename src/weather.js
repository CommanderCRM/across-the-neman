import { surface, setRoadWeather } from './grip.js';
import { onLanguageChange, tr } from './language.js';
import './border.js';
import * as T from 'three';
import { PI, pos } from './network.js';
import { $, scene, sun, sky, farSun, dome, lighting } from './engine.js';
import { wood, tex, rng, steel, iron, lamps, warmGlass } from './primitives.js';
import { cube, cone, group, box, road, drum, orb, consolidate } from './shared.js';
import { facade } from './facades.js';
import { gap } from './streets.js';
import { truck, trim } from './vehicles.js';

const flakeGeo = new T.BufferGeometry();
const flakes = new Float32Array(21000);
for (let i = 0; i < flakes.length; i++) {
  flakes[i] = rng();
}
flakeGeo.setAttribute('position', new T.BufferAttribute(flakes, 3));
const weather = new T.Points(
  flakeGeo,
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { storm: { value: 0 }, clock: { value: 0 } },
    vertexShader: `
uniform float storm;uniform float clock;
varying float fade;
void main(){
vec3 p=position*vec3(48.,19.,48.)+vec3(clock*(.61+storm*4.)+sin(clock+position.z*70.),-clock*(storm*2.+.68+.54*position.x),clock*.25);
p=mod(p-cameraPosition,vec3(48.,19.,48.))-vec3(24.,9.5,24.);
vec4 mv=viewMatrix*vec4(p,0.);
gl_Position=projectionMatrix*vec4(mv.xyz,1.);
fade=.8*(1.-smoothstep(12.,23.,length(p)))*smoothstep(1.,4.,length(p));
gl_PointSize=clamp(19./max(1.,-mv.z),1.,4.);}`,
    fragmentShader: `varying float fade;void main(){gl_FragColor=vec4(.92,.95,1.,fade*(1.-smoothstep(.15,.5,length(gl_PointCoord-.5))));}`,
  }),
);
weather.frustumCulled = false;
weather.renderOrder = 10;
scene.add(weather);
const pools = Array.from({ length: 3 }, () => {
  const light = new T.PointLight(0xffba70, 0, 21, 1.52);
  scene.add(light);
  return light;
});
let period = 0;
let forecast = 1;
const headlights = [-1, 1].map((side) => {
  const spot = new T.SpotLight(0xffe6bd, 0, 76, 0.395, 0.76, 2);
  scene.add(spot, spot.target);
  return { side, spot };
});
const glowMap = tex(
  128,
  128,
  (g) => {
    const a = g.createRadialGradient(64, 64, 1, 64, 64, 64);
    for (const [r, c] of [
      [0, '#fff'],
      [0.13, '#ffffffaa'],
      [0.34, '#ffffff47'],
      [1, '#ffffff00'],
    ]) {
      a.addColorStop(r, c);
    }
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 128);
  },
  false,
);
const halos = group(scene);
const shine = new T.SpriteMaterial({
  map: glowMap,
  color: 0xffc475,
  blending: T.AdditiveBlending,
  transparent: true,
  depthWrite: false,
});
for (const m of lamps) {
  const h = new T.Sprite(shine);
  h.position.copy(m.getWorldPosition(new T.Vector3()));
  h.position.y -= 0.14;
  h.scale.set(3.2, 3.2, 1);
  halos.add(h);
}
const bulbShape = new T.SphereGeometry(0.5, 6, 4);
const bulbs = [0xffbf50, 0x68cec5, 0xff4332, 0xffe6a1].map(
  (color) => new T.MeshBasicMaterial({ color }),
);
for (const [station, side] of [
  [46, 1],
  [224, -1],
  [2070, 1],
  [3023, -1],
  [3326, 1],
  [3790, -1],
  [3990, 1],
]) {
  const a = road(station, side * 8.15);
  box(a, wood, 0, 0.4, 0, 0.42, 2, 0.42, drum);
  for (let i = 0; i < 6; i++) {
    const r = 4.5 - i * 0.59;
    box(a, i % 2 ? 0x284536 : 0x1e392f, 0, 1.79 + i * 0.81, 0, r, 2.77, r, cone);
    box(a, 0xb8c6c6, 0, 1.98 + i * 0.81, 0, r * 0.86, 2.52, r * 0.86, cone);
    for (let j = 0; j < 20; j++) {
      const t = (PI * j) / 10;
      const r1 = r * 0.48;
      box(
        a,
        bulbs[(i + j) % 4],
        Math.sin(t) * r1,
        0.57 + i * 0.81 + Math.sin(4 * t) * 0.11,
        Math.cos(t) * r1,
        0.15,
        0.15,
        0.15,
        bulbShape,
      );
    }
  }
  for (let i = 0; i < 5; i++) {
    box(
      a,
      bulbs[0],
      0.25 * Math.sin(i * PI * 0.4),
      7.27 + 0.25 * Math.cos(i * PI * 0.4),
      0,
      0.19,
      0.68,
      0.115,
      cube,
      -i * PI * 0.4,
    );
  }
  consolidate(a);
}
for (const station of [85, 157, 243, 3060, 3140, 3220, 3410, 3500, 3760, 3850, 3979]) {
  const a = road(station);
  for (const d of [-1, 1]) {
    box(a, iron, d * 6.66, 4, 0, 0.099, 8, 0.099, drum);
  }
  for (let i = 0; i < 48; i++) {
    const x = (i / 47) * 13.32 - 6.66;
    const y = 6.42 + 0.034 * x * x;
    box(a, steel, x, y, 0, 0.32, 0.034, 0.034, cube, Math.atan(0.068 * x));
    box(a, bulbs[i % 4], x, y - 0.095, 0, 0.098, 0.155, 0.098, bulbShape);
  }
  consolidate(a);
}
const walkers = [];
for (let i = 0; i < 46; i++) {
  const d = i % 2 ? 1 : -1;
  const start = i < 9 ? 18 + i * 36 : i < 18 ? 1840 + (i - 9) * 40 : 2980 + (i - 18) * 37;
  if (gap(start, d, 9) || (start > 3580 && start < 3690)) {
    continue;
  }
  const a = group(scene);
  const coat = [0x72433f, 0x273440, 0x403633, 0x717265, 0x33545b][i % 5];
  const limbs = [];
  a.scale.setScalar(0.91 + 0.14 * rng());
  box(a, coat, 0, 1.05, 0, 0.48, 0.8, 0.34, drum);
  box(a, 0xb78768, 0, 1.59, 0, 0.239, 0.31, 0.25, orb);
  box(a, trim, 0, 1.717, 0, 0.28, 0.16, 0.28, drum);
  box(a, i % 3 ? 0x915336 : 0x898977, 0, 1.427, 0, 0.35, 0.137, 0.36, drum);
  for (const e of [-1, 1]) {
    const leg = group(a, e * 0.112, 0.8, 0);
    const arm = group(a, e * 0.255, 1.34, 0);
    box(leg, 0x2d303a, 0, -0.353, 0, 0.161, 0.714, 0.19);
    box(leg, 0x211e1c, 0, -0.734, 0.046, 0.16, 0.13, 0.269);
    box(arm, coat, 0, -0.271, 0, 0.141, 0.56, 0.165, drum);
    box(arm, trim, 0, -0.59, 0, 0.13, 0.16, 0.14, orb);
    if (i % 3 === 0 && e > 0) {
      box(arm, 0x95764c, 0, -0.835, 0, 0.18, 0.34, 0.34);
    }
    limbs.push({ e, leg, arm });
  }
  walkers.push({ a, d, start, limbs, i });
}

onLanguageChange(weatherLabels);
function weatherLabels() {
  $('period').textContent =
    tr('Время · ') + [tr('день'), tr('сумерки'), tr('ночь')][period] + '　 T';
  $('snow').textContent =
    tr('Погода · ') +
    [tr('ясно · сухо'), tr('снег · слякоть'), tr('метель · накат'), tr('туман · мокро')][forecast] +
    '　 F';
}
function winterScene() {
  setRoadWeather(forecast);
  lighting.wetness.value = surface.reflection;
  weatherLabels();
  const light = [1, 0.37, 0.075][period];
  const cloud = [0, 0.62, 0.92, 1][forecast];
  scene.fog.color.set([0xb6c4d2, 0x8c8390, 0x28364c][period]);
  scene.fog.density = [0.00165, 0.0035, 0.011, 0.017][forecast];
  sky.color.set([0xe3edff, 0xb7c9f3, 0x92b5ff][period]);
  sky.groundColor.set([0xaaa49c, 0x9b8280, 0x747885][period]);
  sky.intensity = (1.01 + 0.64 * cloud) * light;
  sun.color.set([0xffedd5, 0xffac74, 0xc0d5ff][period]);
  farSun.color.copy(sun.color);
  const energy = [2.26, 1.02, 0.105][period] * (1 - 0.93 * cloud);
  sun.intensity = energy * 0.72;
  farSun.intensity = energy * 0.28;
  sun.shadow.radius = 1.65 + 3.5 * cloud;
  scene.environmentIntensity = 0.43 * light;
  dome.material.uniforms.lightLevel.value = [1, 0.32, 0.034][period] * (1 - 0.38 * cloud);
  dome.material.uniforms.day.value = cloud;
  lighting.exposure.value = [1.04, 1.31, 1.86][period];
  lighting.tint.value.fromArray(
    [
      [1.02, 1, 0.99],
      [1.08, 0.97, 0.94],
      [0.93, 0.98, 1.07],
    ][period],
  );
  lighting.strength.value = [forecast > 1 ? 0.26 : 0, 0.74, 1.12][period];
  weather.visible = forecast === 1 || forecast === 2;
  weather.material.uniforms.storm.value = +(forecast === 2);
  flakeGeo.setDrawRange(0, forecast === 2 ? 7000 : 2100);
  warmGlass.emissiveIntensity = period ? 2 : 0.42;
  for (const { spot } of headlights) {
    spot.intensity = [forecast > 1 ? 115 : 0, 410, 780][period];
  }
  halos.visible = period > 0;
  for (const m of facade) {
    m.emissiveIntensity = [0, 0.58, 1.12][period];
  }
}

$('period').onclick = () => {
  period = (period + 1) % 3;
  winterScene();
};
$('snow').onclick = () => {
  forecast = (forecast + 1) % 4;
  winterScene();
};

function atmosphere(p, heading, s, elapsed) {
  if (period) {
    const nearest = halos.children
      .slice()
      .sort(
        (a, b) =>
          a.position.distanceToSquared(truck.position) -
          b.position.distanceToSquared(truck.position),
      );
    pools.forEach((l, i) => {
      l.position.copy(nearest[i].position);
      l.position.y -= 1;
      l.intensity =
        66 * (1 - T.MathUtils.smoothstep(l.position.distanceTo(truck.position), 22, 55));
    });
  } else {
    for (const l of pools) {
      l.intensity = 0;
    }
  }
  const forward = lighting.axis.value.set(0, 0, -1).applyQuaternion(truck.quaternion);
  const origin = lighting.beam.value.copy(truck.position).addScaledVector(forward, 3.98);
  origin.y += 1.02;
  lighting.level.value = 7.5;
  forward.y -= 0.073;
  forward.normalize();
  for (const { spot, side } of headlights) {
    spot.position.copy(origin);
    spot.position.x += 0.88 * side * Math.cos(heading);
    spot.position.z += 0.88 * side * Math.sin(heading);
    spot.target.position.copy(spot.position).addScaledVector(forward, 25);
    spot.target.position.x += side * 0.68 * Math.cos(heading);
    spot.target.position.z += side * 0.68 * Math.sin(heading);
  }
  for (const { a, d, start, limbs, i } of walkers) {
    a.visible = Math.abs(s - start) < 167;
    if (!a.visible) {
      continue;
    }
    const t = elapsed * 0.18 + i;
    const dir = Math.sign(Math.cos(t));
    const r = pos(start + 6 * Math.sin(t), d * (i % 3 ? 5.12 : 6.19));
    a.position.set(r.x, r.h + 0.116, -r.y);
    a.rotation.y = -r.t + (dir > 0 ? PI : 0);
    for (const { e, leg, arm } of limbs) {
      leg.rotation.x = e * 0.36 * Math.sin(31 * Math.sin(t)) * dir;
      arm.rotation.x = -leg.rotation.x * 0.77;
    }
  }
}

export { period, forecast, atmosphere, weather, winterScene };
