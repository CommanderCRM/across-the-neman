import { buildGazelle } from './gazelle.js';
import { milkTruck } from './vehicle-specs.js';
import { cab814, runningGear } from './mb814.js';
import { mailTruck, trafficPaint } from './vehicle-specs.js';
import { styles } from './car-profiles.js';
import { passengerCar } from './period-cars.js';
import * as T from 'three';
import { PI } from './network.js';
import { scene, movingVehicle } from './engine.js';
import { white, dark, red, amber, tex, rng, steel, warmGlass } from './primitives.js';
import { cube, wheel, group, box, label, consolidate } from './shared.js';

const truck = group(scene);
let body = group(truck);
const lamp = new T.MeshBasicMaterial({ color: red });

const { rim, trim } = mailTruck.colors;

function bodyPanel(material, { y, z, width, height, length, pitch = 0 }) {
  box(body, material, 0, y, z, width, height, length, cube, 0, pitch);
}

bodyPanel(trim, mailTruck.chassis);
const axles = runningGear(truck, body);
cab814(body);
const vanMat = new T.MeshStandardMaterial({
  color: mailTruck.colors.cargo,
  metalness: 0.18,
  roughness: 0.43,
});
bodyPanel(vanMat, mailTruck.cargoBox);
bodyPanel(mailTruck.colors.roof, mailTruck.cargoRoof);
for (let i = -5; i <= 5; i++) {
  box(body, 0x929e99, i * 0.21, 3.507, 1.14, 0.026, 0.015, 5.06);
}

function livery(rear) {
  const map = tex(
    1024,
    512,
    (g) => {
      g.fillStyle = '#17515a';
      g.fillRect(0, 0, 1024, 512);
      g.fillStyle = '#ffc345';
      g.fillRect(0, 369, 1024, 15);
      g.fillRect(0, 393, 1024, 4);
      g.fillStyle = '#ffcb53';
      g.fillRect(373, 78, 278, 108);
      g.strokeStyle = '#17515a';
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(361, 80);
      g.lineTo(512, 145);
      g.lineTo(664, 80);
      g.stroke();
      g.textAlign = 'center';
      g.fillStyle = '#ffe3a2';
      g.font = 'italic bold ' + (rear ? 105 : 78) + 'px Arial';
      g.fillText(rear ? 'PAŠTAS' : 'LIETUVOS PAŠTAS', 512, 307, 820);
      const fade = g.createLinearGradient(0, 278, 0, 512);
      fade.addColorStop(0, '#5a534800');
      fade.addColorStop(1, '#655342ce');
      g.fillStyle = fade;
      g.fillRect(0, 278, 1024, 234);
      for (let j = 0; j < 32000; j++) {
        g.fillStyle = j % 2 ? '#15181036' : '#dfcdb738';
        g.fillRect(rng() * 1024, 512 - 340 * Math.pow(rng(), 3), rng() * 5, rng() * 3);
      }
    },
    false,
  );
  return new T.MeshStandardMaterial({ map });
}

const sidePrint = livery(false);
box(body, livery(true), 0, 2.29, 3.697, 2.43, 2.15, 0.027);
for (const d of [-1, 1]) {
  box(body, sidePrint, d * 1.283, 2.29, 1.14, 5.04, 2.2, 0.018).rotation.y = (d * PI) / 2;
  for (const z of [-1.4, 3.67]) {
    box(body, rim, d * 1.286, 2.29, z, 0.06, 2.22, 0.075);
  }
  for (const y of [0.57, 0.8]) {
    box(body, rim, d * 1.18, y, -0.22, 0.065, 0.077, 2.45);
  }
  for (const z of [-1.26, 0.79]) {
    box(body, trim, d * 1.172, 0.825, z, 0.061, 0.55, 0.06);
  }
  for (const z of [-1.14, 0.62, 2.92]) {
    box(body, amber, d * 1.284, 1.148, z, 0.042, 0.058, 0.143);
  }
  box(body, trim, d * 0.898, 1.697, 3.825, 0.112, 0.235, 0.041);
  box(body, steel, d * 0.709, 1.737, 3.834, 0.079, 0.119, 0.052);
  box(body, rim, d * 1.22, 2.29, 3.74, 0.061, 2.25, 0.06);
  for (const y of [1.46, 2.38, 3.09]) {
    box(body, rim, d * 1.12, y, 3.775, 0.24, 0.084, 0.042);
    box(body, steel, d * 1.2, y, 3.807, 0.062, 0.141, 0.032);
  }
  box(body, rim, d * 0.92, 2.28, 3.785, 0.04, 2.16, 0.04);
  for (const y of [1.28, 1.75, 2.65, 3.28]) {
    box(body, steel, d * 0.92, y, 3.811, 0.09, 0.088, 0.054);
  }
  box(body, rim, d * 0.779, 1.74, 3.858, 0.35, 0.048, 0.042);
  box(body, trim, d * 0.886, 0.8, 3.728, 0.678, 0.29, 0.123);
  for (const [x, c, w] of [
    [0.658, white, 0.112],
    [0.87, lamp, 0.286],
    [1.106, amber, 0.152],
  ]) {
    box(body, c, d * x, 0.81, 3.8, w, 0.19, 0.04);
  }
  box(body, lamp, d * 1.119, 3.393, 3.81, 0.16, 0.069, 0.04);
  for (let i = 0; i < 4; i++) {
    box(body, i % 2 ? white : red, d * (0.52 + i * 0.19), 0.485, 3.896, 0.18, 0.086, 0.01);
  }
}
for (const y of [1.18, 3.397]) {
  box(body, rim, 0, y, 3.737, 2.52, 0.083, 0.073);
}
box(body, trim, 0, 2.29, 3.733, 0.024, 2.13, 0.032);
box(body, rim, 0, 0.49, 3.8, 2.55, 0.14, 0.164);
box(body, trim, 0, 0.81, 3.728, 0.88, 0.27, 0.12);
label(body, 'KLT  704', 0, 0.81, 3.821, 0.76, 0.177, '#e1e2d4', '#16171a');
label(body, 'LT', -0.482, 0.81, 3.805, 0.157, 0.115, 'white', '#111');
consolidate(body);
const under = new T.Mesh(
  new T.PlaneGeometry(5.2, 10.8),
  new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: tex(
      128,
      256,
      (g) => {
        for (let x = 0; x < 128; x++) {
          for (let y = 0; y < 256; y++) {
            const m = Math.pow(Math.abs((x - 64) / 46), 4) + Math.pow(Math.abs((y - 128) / 112), 4);
            g.fillStyle = 'rgba(12,16,23,' + 0.72 * Math.exp(-m * 1.82) + ')';
            g.fillRect(x, y, 1, 1);
          }
        }
      },
      false,
    ),
  }),
);
under.rotation.x = -PI / 2;
under.position.y = 0.056;
truck.add(under);
const cars = trafficPaint.map((color, index) => {
  const root = new T.Group();
  if (styles[index]) {
    passengerCar(root, color, styles[index]);
    consolidate(root);
    return { a: root };
  }
  box(root, color, 0, 0.68, 0, 1.86, 0.74, 4.35);
  box(root, dark, 0, 1.57, -0.21, 1.75, 1.14, 3.72);
  box(root, color, 0, 2.16, -0.21, 1.8, 0.1, 3.8);
  box(root, trim, 0, 0.46, 2.2, 1.91, 0.145, 0.16);
  box(root, trim, 0, 0.86, 2.18, 0.92, 0.21, 0.045);
  box(root, white, 0, 0.62, 2.19, 0.51, 0.118, 0.049);
  for (const d of [-1, 1]) {
    box(root, warmGlass, d * 0.651, 0.86, 2.19, 0.35, 0.18, 0.07);
    box(root, amber, d * 0.867, 0.86, 2.19, 0.069, 0.18, 0.069);
    box(root, color, d * 0.87, 1.27, 0, 0.08, 0.61, 0.1);
    box(root, trim, d * 0.98, 1.15, 0.84, 0.21, 0.122, 0.14);
    box(root, color, d * 0.87, 1.55, -0.77, 0.091, 1.19, 2.61);
    for (const z of [-1.4, 1.4]) {
      box(root, 0x1d1e20, d * 0.82, 0.33, z, 0.66, 0.29, 0.66, wheel, PI / 2);
      box(root, rim, d * 0.97, 0.33, z, 0.36, 0.04, 0.36, wheel, PI / 2);
    }
  }
  consolidate(root);
  return { a: root };
});
export { axles, truck, cars, lamp, body, trim, under };

import { tanker } from './tanker.js';

const models = new Map([[mailTruck, { shell: body, wheels: axles.slice() }]]);
export function showVehicle(spec) {
  if (!models.has(spec)) {
    const build = spec.family === 'gazelle' ? buildGazelle : tanker;
    models.set(spec, build(truck, lamp, spec));
  }
  for (const [key, model] of models) {
    model.shell.visible = key === spec;
    for (const wheel of model.wheels) {
      wheel.pivot.visible = key === spec;
    }
  }
  movingVehicle(truck);
  const model = models.get(spec);
  body = model.shell;
  axles.splice(0, axles.length, ...model.wheels);
  const scale = spec.family === 'gazelle' ? [0.77, 0.7] : spec === milkTruck ? [0.9, 0.82] : [1, 1];
  under.scale.set(...scale, 1);
}

// Share geometry with the player, but keep steering, body roll and lamps independent.
export function trafficTruck(kind) {
  const root = new T.Group();
  const rear = new T.MeshBasicMaterial({ color: red });
  if (kind === 'mail') {
    const { shell, wheels } = models.get(mailTruck);
    root.add(shell.clone(), ...wheels.map((w) => w.pivot.clone()));
    for (const part of root.children) {
      part.visible = true;
      part.rotation.set(0, 0, 0);
      part.position.y = part === root.children[0] ? 0 : mailTruck.wheelRadius;
    }
    root.traverse((o) => {
      if (o.material === lamp) {
        o.material = rear;
      }
    });
  } else {
    tanker(root, rear);
  }
  root.rotation.y = PI;
  return root;
}
