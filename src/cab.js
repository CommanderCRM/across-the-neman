import { seat, glance } from './seat.js';
import { milkTruck } from './vehicle-specs.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ren, cam, $ } from './engine.js';
import { graphics } from './graphics.js';
import { period, forecast, weather } from './weather.js';
import { steer, lean, ride, v } from './physics.js';
import { gear, rpm } from './audio.js';
import { mirrors, reflect } from './mirrors.js';

// A separate near-field pass keeps the depth precision of the road camera.
// At depth 1 the visible height is one unit. Fit the side glass to the viewport.
const eye = new T.PerspectiveCamera((2 * Math.atan(0.5) * 180) / Math.PI, 1, 0.04, 5);
const bounds = new T.Box3();
const clipping = new T.Matrix4();
const frustum = new T.Frustum();
const interiors = new Map();
const black = 0x17191a;
const rubber = 0x272727;
const nickel = 0x99978c;
function mesh(parent, geo, color, x, y, z) {
  const m = new T.Mesh(geo, color.isMaterial ? color : new T.MeshStandardMaterial({ color }));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function block(parent, c, x, y, z, w, h, d, r = 0) {
  return mesh(
    parent,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
  );
}
function pivot(parent, x, y, z) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function ring(parent, c, x, y, z, r, width) {
  return mesh(parent, new T.TorusGeometry(r, width, 10, 72), c, x, y, z);
}

const sweep = 1.5 * Math.PI;
function dial(root, x, y, r, max, unit, step, classic) {
  const face = document.createElement('canvas');
  face.width = face.height = 512;
  const ctx = face.getContext('2d');
  ctx.translate(256, 256);
  const bg = ctx.createLinearGradient(0, -255, 0, 255);
  bg.addColorStop(0, '#090b0c');
  bg.addColorStop(1, classic ? '#354040' : '#272928');
  ctx.fillStyle = bg;
  ctx.fillRect(-256, -256, 512, 512);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 0; n <= (max / step) * 5; n++) {
    const angle = ((n * step) / 5 / max) * sweep - sweep / 2;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = unit.includes('min') && (n * step) / 5 >= max * 0.8 ? '#ef5942' : '#f9f4dc';
    ctx.fillRect(-3, -230, 6, n % 5 ? 13 : 32);
    if (!(n % 5)) {
      ctx.translate(0, -165);
      ctx.rotate(-angle);
      ctx.font = 'bold 39px Arial';
      ctx.fillText((n * step) / 5, 0, 0);
    }
    ctx.restore();
  }
  ctx.fillStyle = '#ebe6d0';
  ctx.font = 'bold 33px Arial';
  ctx.fillText(unit, 0, 85);
  if (unit.includes('min') && max === 40 && !classic) {
    ctx.strokeStyle = '#509969';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(0, 0, 211, -Math.PI / 2 - sweep / 8, -Math.PI / 2);
    ctx.stroke();
  }
  const map = new T.CanvasTexture(face);
  map.colorSpace = T.SRGBColorSpace;
  const surface = new T.MeshBasicMaterial({ map });
  mesh(root, new T.CircleGeometry(r, 64), surface, x, y, 0);
  ring(root, classic ? nickel : black, x, y, 0, r, 0.005);
  const hand = pivot(root, x, y, 0.003);
  block(
    hand,
    new T.MeshBasicMaterial({ color: 0xff6027 }),
    0,
    r * 0.34,
    0,
    0.0027,
    r * 1.04,
    0.002,
  );
  mesh(root, new T.CircleGeometry(r * 0.092, 24), black, x, y, 0.006);
  return (value, lit) => {
    hand.rotation.z = sweep * (0.5 - Math.min(1, value / max));
    surface.color.set(lit ? (classic ? 0xb7e6be : 0xffbb69) : 0xeeeeea);
  };
}

function steering(root, classic, van) {
  const column = pivot(root, 0, -0.285, -0.682);
  column.rotation.x = -0.33;
  block(column, black, -0.17, 0.029, -0.089, 0.255, 0.014, 0.017, 0.005).rotation.z = -0.143;
  block(column, rubber, -0.29, 0.046, -0.089, 0.078, 0.023, 0.028, 0.009).rotation.z = -0.143;
  const wheel = pivot(column, 0, 0, 0);
  ring(wheel, black, 0, 0, 0, 0.2, classic ? 0.009 : 0.015);
  ring(wheel, 0x353431, 0, 0, 0.011, 0.2, 0.002);
  for (const angle of van ? [0.04, Math.PI - 0.04] : [0.11, Math.PI - 0.11, -Math.PI / 2]) {
    const arm = pivot(wheel, 0, 0, 0);
    arm.rotation.z = angle;
    block(arm, black, 0.105, 0, 0, 0.186, classic ? 0.012 : 0.035, 0.021, 0.006);
  }
  if (classic) {
    knob(wheel, 0, 0, 0.041);
    ring(wheel, nickel, 0, 0, 0.022, 0.03, 0.002);
  } else {
    block(wheel, rubber, 0, 0, 0.007, van ? 0.183 : 0.141, 0.078, 0.042, 0.018);
    block(wheel, black, 0, 0, 0.026, van ? 0.15 : 0.122, 0.062, 0.012, 0.005);
    if (van) {
      block(wheel, nickel, 0, 0, 0.033, 0.036, 0.012, 0.002);
    }
  }
  if (!classic && !van) {
    ring(wheel, nickel, 0, 0, 0.035, 0.024, 0.002);
    for (let i = 0; i < 3; i++) {
      const star = pivot(wheel, 0, 0, 0.04);
      star.rotation.z = (i * 2 * Math.PI) / 3;
      block(star, nickel, 0, 0.012, 0, 0.003, 0.024, 0.003);
    }
  }
  return wheel;
}

function knob(root, x, y, r, color = black) {
  const k = mesh(root, new T.CylinderGeometry(r, r, 0.017, 28), color, x, y, 0.012);
  k.rotation.x = Math.PI / 2;
  ring(root, 0x535350, x, y, 0.021, r * 0.9, 0.0015);
}
function fascia(root, x, y, w, h, paint) {
  const panel = document.createElement('canvas');
  panel.width = 768;
  panel.height = Math.round((768 * h) / w);
  const c = panel.getContext('2d');
  c.scale(768, 768);
  paint(c, h / w);
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  mesh(root, new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map }), x, y, 0.002);
}

function consolePanel(root, classic, van, trim) {
  const panel = pivot(root, classic ? 0.435 : 0.35, -0.303, -0.868);
  panel.rotation.y = -0.19;
  panel.rotation.x = -0.13;
  block(panel, trim, 0.125, 0, -0.076, 0.434, 0.236, 0.146, 0.018);
  if (classic) {
    // Stamped glove compartment and heater pulls.
    block(panel, black, 0.19, 0, -0.004, 0.288, 0.165, 0.011, 0.014);
    block(panel, trim, 0.19, 0, 0.001, 0.281, 0.157, 0.007, 0.012);
    knob(panel, 0.19, 0.042, 0.014, nickel);
    for (let i = 0; i < 3; i++) {
      knob(panel, -0.038 + i * 0.031, -0.018, 0.012);
    }
    return;
  }
  fascia(panel, 0.08, 0.056, 0.303, 0.077, (c, h) => {
    c.fillStyle = '#141413';
    c.fillRect(0, 0, 1, h);
    for (let i = 0; i < 2; i++) {
      const left = 0.024 + i * 0.5;
      for (let j = 0; j < 7; j++) {
        c.fillStyle = '#575553';
        c.fillRect(left, 0.018 + j * 0.032, 0.45, 0.011);
        c.fillStyle = '#2c2a28';
        c.fillRect(left, 0.029 + j * 0.032, 0.45, 0.006);
      }
      c.fillStyle = '#969387';
      c.fillRect(left + 0.2, 0.104, 0.052, 0.04);
    }
  });
  fascia(panel, 0.08, -0.05, 0.303, 0.109, (c, h) => {
    c.fillStyle = '#1f1f1e';
    c.fillRect(0, 0, 1, h);
    c.fillStyle = '#0f0f0f';
    c.fillRect(0.04, 0.04, 0.5, 0.064);
    c.fillStyle = '#988e65';
    c.fillRect(0.59, 0.04, 0.36, 0.078);
    c.fillStyle = '#161815';
    c.font = 'bold .069px monospace';
    c.fillText('FM   98.4', 0.605, 0.102);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = '#45423f';
      c.fillRect(0.216 + i * 0.099, 0.146, 0.089, 0.059);
      c.fillStyle = '#dfdbce';
      c.font = '.046px Arial';
      c.fillText(i + 1, 0.245 + i * 0.099, 0.192);
    }
    for (let i = 0; i < 20; i++) {
      c.fillStyle = i < 10 ? '#6290a3' : '#ab4b39';
      c.fillRect(0.2 + i * 0.031, 0.253, 0.023, 0.019);
    }
    c.fillStyle = '#080909';
    c.fillRect(0.2, 0.29, 0.62, 0.03);
    c.fillStyle = '#aba9a1';
    c.fillRect(0.37, 0.269, 0.047, 0.076);
  });
  for (const x of [-0.045, 0.205]) {
    knob(panel, x, -0.051, 0.019);
  }
  block(panel, black, 0.27, 0, -0.002, 0.048, 0.19, 0.018, 0.006);
  for (let i = 0; i < 3; i++) {
    block(
      panel,
      i === 0 ? 0xa33424 : rubber,
      0.27,
      0.059 - i * 0.059,
      0.012,
      0.038,
      0.053,
      0.025,
      0.005,
    ).rotation.x = 0.22;
  }
  if (!van) {
    block(panel, 0x88694f, 0.08, 0.006, 0, 0.302, 0.005, 0.006);
  }
}

function dashboard(world, classic, van, trim) {
  const top = classic ? trim : van ? 0x46494b : 0x49382e;
  block(world, top, 0.43, -0.452, -1.16, 2.16, 0.47, 0.44, 0.038);
  block(world, black, 0.43, -0.236, -0.948, 2.16, 0.009, 0.02);
  block(world, trim, 0.43, -0.402, -1.026, 2.16, 0.31, 0.23, 0.033);
  for (const x of [-0.36, 0.42, 0.86]) {
    block(world, black, x, -0.218, -1.255, 0.32, 0.009, 0.037, 0.004);
  }
  block(world, black, 1.04, -0.37, -0.887, 0.64, 0.2, 0.044, 0.021);
  block(world, trim, 1.04, -0.37, -0.876, 0.63, 0.188, 0.032, 0.016);
  block(world, rubber, 1.04, -0.316, -0.854, 0.136, 0.035, 0.023, 0.009);
  const cluster = pivot(world, 0, -0.259, -0.909);
  cluster.rotation.x = -0.145;
  const width = classic ? 0.454 : van ? 0.506 : 0.564;
  const height = classic ? 0.18 : 0.204;
  block(cluster, trim, 0, 0, -0.085, width + 0.052, height + 0.039, 0.18, van ? 0.049 : 0.02);
  block(
    cluster,
    classic ? nickel : black,
    0,
    0,
    -0.009,
    width + 0.014,
    height + 0.012,
    0.032,
    0.014,
  );
  block(cluster, 0x191b1b, 0, 0, -0.005, width, height, 0.028, 0.012);
  const plate = pivot(cluster, 0, 0, 0.011);
  if (!classic) {
    block(cluster, top, 0, height * 0.5 + 0.013, -0.012, width + 0.036, 0.023, 0.124, 0.011);
    block(cluster, black, 0, height * 0.5, -0.001, width, 0.006, 0.095);
  }
  const speed = dial(
    plate,
    classic ? 0 : van ? 0.096 : -0.093,
    0,
    0.074,
    van ? 180 : 120,
    'km/h',
    20,
    classic,
  );
  let tachMount = plate;
  if (classic) {
    const mount = pivot(world, 0.357, -0.169, -0.793);
    mount.rotation.y = -0.25;
    mesh(mount, new T.CylinderGeometry(0.065, 0.065, 0.115, 48), black, 0, 0, -0.058).rotation.x =
      Math.PI / 2;
    block(mount, black, 0, -0.069, -0.042, 0.059, 0.03, 0.065);
    tachMount = mount;
  }
  const tach = dial(
    tachMount,
    classic ? 0 : van ? -0.096 : 0.093,
    0,
    classic ? 0.055 : 0.074,
    van ? 50 : 40,
    '×100 min⁻¹',
    van ? 10 : 5,
    classic,
  );
  // Auxiliary gauges use nominal readings until the game models these systems.
  const gauges = [];
  for (const side of [-1, 1]) {
    for (const row of [-1, 1]) {
      const x = classic ? side * 0.149 : van ? side * 0.209 : side * 0.223;
      const y = classic ? row * 0.042 : row * 0.046;
      const unit = side < 0 ? (row > 0 ? 'bar' : '°C') : row > 0 ? 'L' : 'V';
      const [limit, reading] = { bar: [10, 6], L: [100, 74], V: [20, 14], '°C': [120, 80] }[unit];
      gauges.push([dial(plate, x, y, 0.034, limit, unit, limit / 2, classic), reading]);
    }
  }
  const lamps = [];
  for (let i = 0; i < 5; i++) {
    const mat = new T.MeshBasicMaterial({ color: 0x272c28 });
    lamps.push(mat);
    block(
      plate,
      mat,
      classic ? -0.09 : 0,
      0.046 - i * 0.023,
      0.001,
      classic ? 0.013 : 0.021,
      0.013,
      0.002,
      0.001,
    );
  }
  if (!classic) {
    for (let i = 0; i < 5; i++) {
      const x = -0.115 + i * 0.058;
      block(cluster, black, x, -0.143, 0.01, 0.049, 0.048, 0.037, 0.005);
      block(cluster, 0x756f64, x, -0.138, 0.029, 0.019, 0.004, 0.002);
    }
  }
  consolePanel(world, classic, van, trim);
  const wheel = steering(world, classic, van);
  return {
    wheel,
    update(lit) {
      speed(Math.abs(v) * 3.6, lit);
      tach(rpm / 100, lit);
      for (const [gauge, value] of gauges) {
        gauge(value, lit);
      }
      lamps[0].color.set(lit ? 0x73c875 : 0x183224);
      lamps[4].color.set(v < 0 ? 0xffab2a : 0x493018);
    },
  };
}

function brace(parent, start, end) {
  const centre = start.clone().lerp(end, 0.5);
  const bar = mesh(
    parent,
    new T.CylinderGeometry(0.011, 0.011, start.distanceTo(end), 10),
    black,
    ...centre.toArray(),
  );
  bar.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.clone().sub(start).normalize());
}
function build(profile) {
  const { id } = profile;
  const classic = id === 'tanker';
  const van = id === 'van';
  const world = new T.Scene();
  const fill = new T.HemisphereLight(0xfffaff, 0x928879, 1.5);
  const key = new T.DirectionalLight(0xfff2d8, 2);
  key.position.set(-3, 6, 2);
  world.add(fill, key);
  const trim = classic ? milkTruck.colors.blue : van ? 0x71777a : 0x705543;
  const { left, forward, eye: height, span, base, top, bottomDepth, topDepth, mirror } = profile;
  const bottom = bottomDepth - forward;
  const upper = topDepth - forward;
  const sill = base - height;
  const roof = top - height;
  const rake = Math.atan2(bottom - upper, roof - sill);
  const driver = pivot(world, 0, van ? -0.141 : classic ? -0.133 : -0.136, 0);
  driver.scale.setScalar(van ? 0.64 : classic ? 0.61 : 0.82);
  const dash = dashboard(driver, classic, van, trim);
  // All cab parts share the truck centreline. Only the wheel and binnacle
  // are on the driver's axis. Side windows continue past the eye point.
  const shell = pivot(world, left, 0, 0);
  block(shell, rubber, 0, roof + 0.047, (0.65 - upper) / 2, span + 0.12, 0.13, upper + 0.69, 0.026);
  block(shell, black, 0, roof - 0.012, -upper, span, 0.035, 0.054, 0.009);
  block(shell, trim, 0, sill - 0.04, -bottom, span, 0.128, 0.26, 0.014);
  block(shell, black, 0, sill + 0.019, -bottom, span, 0.026, 0.057, 0.006);
  if (classic) {
    block(shell, trim, 0, 1.245 - height, forward - 2.35, 1.5, 0.65, 1.36, 0.085);
    block(shell, nickel, 0, 1.578 - height, forward - 2.35, 0.017, 0.01, 1.16);
  }
  block(shell, trim, 0, roof - 0.038, -upper + 0.016, span, 0.067, 0.068, 0.011);
  const sides = mirrors.map(({ side, glass }) => {
    const jamb = pivot(shell, (side * span) / 2, (sill + roof) / 2, -(bottom + upper) / 2);
    jamb.rotation.x = rake;
    const length = Math.hypot(roof - sill, bottom - upper) + 0.08;
    block(jamb, black, 0, 0, 0, 0.073, length, 0.058, 0.009);
    block(jamb, trim, 0, 0, 0.031, 0.054, length, 0.042, 0.011);
    block(
      shell,
      trim,
      (side * span) / 2,
      sill - 0.18,
      (0.6 - bottom) / 2,
      0.084,
      0.44,
      bottom + 0.64,
      0.014,
    );
    block(
      shell,
      black,
      (side * span) / 2,
      sill + 0.036,
      (0.6 - bottom) / 2,
      0.091,
      0.028,
      bottom + 0.64,
    );
    const [x, y, z, w, h] = mirror;
    const frame = pivot(shell, side * x, y - height, forward - z);
    frame.rotation.y = -Math.atan2(side * x + left, z - forward);
    block(frame, black, 0, 0, -0.026, w, h, 0.051, 0.021);
    block(frame, nickel, 0, 0, 0, w - 0.017, h - 0.02, 0.006, 0.003);
    mesh(frame, new T.PlaneGeometry(w - 0.028, h - 0.036), glass, 0, 0, 0.004);
    // The stalk terminates behind the casing. Connect to the actual
    // sloping post, including on the much more raked GAZelle windscreen.
    for (const dy of van ? [-h * 0.49] : [-h * 0.49, h * 0.49]) {
      const mountHeight = T.MathUtils.clamp(y - height + dy, sill + 0.034, roof - 0.034);
      const mountDepth = bottom - (mountHeight - sill) * Math.tan(rake);
      const mount = new T.Vector3((side * span) / 2, mountHeight, -mountDepth);
      const back = new T.Vector3(0, dy, -0.036)
        .applyQuaternion(frame.quaternion)
        .add(frame.position);
      const elbow = new T.Vector3(-side * w * 0.58, dy, -0.036)
        .applyQuaternion(frame.quaternion)
        .add(frame.position);
      brace(shell, mount, elbow);
      brace(shell, elbow, back);
    }
    const edge = (side * span) / 2;
    block(shell, trim, edge, roof - 0.012, (0.6 - upper) / 2, 0.095, 0.086, upper + 0.62, 0.014);
    block(shell, trim, edge, (roof + sill) / 2, 0.47, 0.12, roof - sill, 0.235, 0.012);
    block(shell, black, edge - side * 0.04, sill - 0.08, -0.125, 0.055, 0.052, 0.295, 0.012);
    block(shell, nickel, edge - side * 0.073, sill - 0.079, -0.14, 0.017, 0.024, 0.195, 0.008);
    return frame;
  });
  const wipers = [-0.76, 0.12].map((x) => {
    const pivotPoint = pivot(shell, x * span * 0.49, sill + 0.036, -bottom + 0.025);
    pivotPoint.rotation.x = rake;
    const arm = pivot(pivotPoint, 0, 0, 0);
    arm.scale.setScalar(classic ? 0.79 : van ? 0.89 : 1);
    block(arm, black, 0.256, 0, 0, 0.512, 0.013, 0.012);
    block(arm, rubber, 0.49, 0.012, 0, 0.55, 0.014, 0.014);
    block(arm, black, 0.49, 0.024, 0, 0.59, 0.006, 0.008);
    return arm;
  });
  return { ...profile, world, fill, key, dash, sides, wipers };
}

export function cockpit(elapsed) {
  const { id } = seat();
  if (!interiors.has(id)) {
    interiors.set(id, build(seat()));
  }
  const cab = interiors.get(id);
  cab.night = period;
  cab.weather = forecast;

  const lit = period !== 0 || forecast > 1;
  cab.key.intensity = [2, 0.86, 0.14][period];
  cab.fill.intensity = [1.55, 0.89, 0.38][period];

  cab.dash.wheel.rotation.z = -steer * 9.5;
  cab.dash.update(lit);
  const phase = weather.visible ? Math.min(1, (elapsed % (forecast === 2 ? 1.6 : 4.8)) / 1.48) : 0;
  for (const arm of cab.wipers) {
    arm.rotation.z = 0.074 + 0.93 * (1 - Math.cos(phase * Math.PI * 2));
  }
  $('cab').textContent =
    (v < 0 ? 'R' : 'D' + gear) + '  ·  ' + Math.round(Math.abs(v) * 3.6) + ' km/h';
  eye.fov = cam.fov;
  eye.aspect = cam.aspect;
  eye.updateProjectionMatrix();
  eye.position.set(lean * 0.24, 0, 0);
  eye.rotation.set(glance.pitch - ride.pitch.value * 0.45, glance.yaw, -lean * 0.35, 'YXZ');
  eye.updateMatrixWorld();
  clipping.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
  frustum.setFromProjectionMatrix(clipping);
  let mask = 0;
  cab.sides.forEach((frame, i) => {
    frame.visible = graphics.mirrors !== 'off';
    if (frame.visible && frustum.intersectsBox(bounds.setFromObject(frame))) {
      mask |= 1 << i;
    }
  });
  reflect(elapsed, cab, mask);
  const clear = ren.autoClear;
  ren.autoClear = false;
  ren.clearDepth();
  ren.render(cab.world, eye);
  ren.autoClear = clear;
}
