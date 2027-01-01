import { tr } from './language.js';
import { PI } from './network.js';
import { $ } from './engine.js';
import { forecast, weather } from './weather.js';
import { spec, milk, v, steer } from './physics.js';
import { dial } from './map.js';
import { rpm, gear } from './audio.js';

function speedometer(km, m) {
  const g = dial;
  g.save();
  g.translate(125, 125);
  g.clearRect(-125, -125, 250, 250);
  function circle(r, c) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * PI);
    g.fill();
  }
  const edge = g.createLinearGradient(-24, -125, 24, 125);
  ['#858581', '#363936', '#141516', '#454747', '#181918'].forEach((c, i) =>
    edge.addColorStop(i / 4, c),
  );
  circle(123, '#10100f');
  circle(121, edge);
  circle(113, '#aaa9a1');
  circle(111, '#121315');
  const face = g.createRadialGradient(0, -48, 1, 0, 0, 110);
  face.addColorStop(0, '#383933');
  face.addColorStop(1, '#111313');
  circle(106, face);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  function drawLabel(txt, x, y, font, c = '#f9efd6') {
    g.font = font;
    g.fillStyle = c;
    g.fillText(txt, x, y);
  }
  const angle = (n) => PI * (0.755 + (1.49 * n) / 120);
  for (let i = 0; i <= 120; i += 2) {
    const t = angle(i);
    const a = Math.cos(t);
    const b = Math.sin(t);
    const n = i % 10 === 0;
    g.strokeStyle = i > 90 ? '#f3713b' : '#e7e5d6';
    g.lineWidth = n ? 3 : 1.2;
    g.beginPath();
    g.moveTo(a * 101, b * 101);
    g.lineTo(a * (n ? 88 : 95), b * (n ? 88 : 95));
    g.stroke();
    if (i % 20 === 0) {
      drawLabel(i, 74 * a, 74 * b, 'bold 18px Arial');
    }
  }
  drawLabel('km/h', 0, -44, 'bold 13px Arial', '#c5c2ae');
  g.fillStyle = '#050605';
  g.fillRect(-37, 32, 74, 25);
  g.fillStyle = '#a5af77';
  g.fillRect(-34, 35, 68, 19);
  drawLabel(
    (m / 1000).toFixed(2).padStart(5, '0') + ' km',
    0,
    45,
    'bold 13px monospace',
    '#252c18',
  );
  drawLabel(String(Math.round(km)), 0, 81, 'bold 23px monospace', '#ffad53');
  g.save();
  g.rotate(angle(km));
  g.shadowColor = '#080806';
  g.shadowBlur = 4;
  g.beginPath();
  g.moveTo(-23, -4);
  g.lineTo(97, -1);
  g.lineTo(97, 1);
  g.lineTo(-23, 4);
  g.fillStyle = '#ff5526';
  g.fill();
  g.restore();
  circle(14, '#080908');
  circle(11, edge);
  g.restore();
  $('dial').setAttribute('aria-label', Math.round(km) + tr(' км/ч'));
}

const glass = $('cab');
const gc = glass.getContext('2d');

function cockpit(elapsed) {
  const g = gc;
  const W = innerWidth;
  const H = innerHeight;
  const k = Math.min(1.5, devicePixelRatio);
  if (glass.width !== Math.floor(W * k) || glass.height !== Math.floor(H * k)) {
    glass.width = W * k;
    glass.height = H * k;
  }
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, W, H);
  function rect(x, y, w, h, c, r = 0) {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  }
  function stroke(x, y, u, endY, c, b) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, endY);
    g.strokeStyle = c;
    g.lineWidth = b;
    g.stroke();
  }
  function grad(y, h, ...colors) {
    const a = g.createLinearGradient(0, y, 0, y + h);
    colors.forEach((c, i) => a.addColorStop(i / (colors.length - 1), c));
    return a;
  }
  function ring(r, c, b) {
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * PI);
    g.lineWidth = b;
    g.strokeStyle = c;
    g.stroke();
  }
  function text(t, x, y, size, c = '#ffbf63') {
    g.font = 'bold ' + size + 'px monospace';
    g.textAlign = 'center';
    g.fillStyle = c;
    g.fillText(t, x, y);
  }
  const van = spec.family === 'gazelle';
  const floor = (van ? 0.78 : 0.805) * H;
  rect(0, 0, W, floor, grad(0, floor, '#103d45aa', '#39646b13', '#cde4e307', '#a5acaa18'));
  if (milk) {
    // Visible bonnet below the split screen and painted steel dash.
    g.beginPath();
    for (const [x, y] of [
      [0.16, 0.81],
      [0.3, 0.731],
      [0.76, 0.731],
      [0.9, 0.81],
    ]) {
      g.lineTo(W * x, H * y);
    }
    g.closePath();
    g.fillStyle = grad(H * 0.731, H * 0.08, '#76939b', '#527781', '#436570');
    g.fill();
    stroke(W * 0.53, H * 0.733, W * 0.53, H * 0.81, '#98a8a6', 2);
    stroke(W * 0.53, 0, W * 0.53, H * 0.79, '#293538', 5);
  }
  const f = weather.visible ? Math.min(1, (elapsed % (forecast === 2 ? 1.6 : 4.8)) / 1.48) : 0;
  const sweep = Math.sin(PI * f) ** 2;
  for (const x of [0.465, 0.94]) {
    g.save();
    g.translate(W * x, floor + 5);
    g.scale(W / 1200, H / 720);
    g.rotate(0.092 + sweep * 1.72);
    stroke(0, 0, -255, -22, '#171a1a', 9);
    stroke(-7, -3, -251, -24, '#484b49', 2);
    stroke(-488, -29, -65, -29, '#17181a', 6);
    stroke(-401, -26, -251, -19, '#222423', 5);
    stroke(-251, -19, -129, -27, '#222423', 5);
    g.restore();
  }
  for (const d of [1, -1]) {
    g.save();
    if (d < 0) {
      g.translate(W, 0);
      g.scale(-1, 1);
    }
    for (const [b, c] of [
      [0.094, '#16191b'],
      [0.084, '#555552'],
      [0.08, '#292929'],
      [0.058, '#393837'],
    ]) {
      stroke(W * 0.042, 0, -W * 0.018, H * 0.85, c, W * b);
    }
    g.restore();
  }
  rect(0, 0, W, H * 0.06, grad(0, H * 0.06, '#343432', '#232424', '#111213'));
  rect(W * 0.12, 0, W * 0.4, H * 0.069, grad(0, H * 0.07, '#343330', '#47443e', '#242422'), 5);
  rect(W * 0.687, 0, W * 0.215, H * 0.086, '#1d2020', 6);
  rect(W * 0.702, 0, W * 0.185, H * 0.07, '#363734', 3);
  for (let j = 0; j < 20; j++) {
    rect(W * (0.71 + 0.005 * j), H * 0.019, 2, H * 0.034, '#181917');
  }
  rect(
    0,
    floor,
    W,
    H,
    grad(
      floor,
      H * 0.18,
      van ? '#404952' : milk ? '#64838c' : '#726f65',
      '#393938',
      '#191a1b',
      '#323232',
    ),
  );
  stroke(0, floor + 5, W, floor + 5, '#141515', 4);
  const scale = Math.min(H / 715, W / (W < 630 ? 720 : 1030));
  const cx = W * 0.51;
  g.save();
  g.translate(cx, H - (W < 630 ? 48 : 0));
  g.scale(scale, scale);
  for (const d of [-1, 1]) {
    rect(d * 325 - 86, -124, 172, 46, '#131412', 5);
    for (let i = 0; i < 6; i++) {
      rect(d * 325 - 82, -120 + i * 7, 164, 3, '#454542');
    }
  }
  rect(-229, -179, 458, 256, grad(-179, 145, '#696860', '#282928', '#171818'), 36);
  rect(-223, -172, 446, 240, '#111313', 32);
  rect(-214, -162, 428, 210, '#282926', 27);
  g.drawImage($('dial'), -156, -157, 146, 146);
  g.save();
  g.translate(82, -84);
  ring(67, '#101110', 11);
  ring(64, '#999990', 1);
  const limit = van ? 50 : 30;
  for (let i = 0; i <= limit; i++) {
    const a = PI * (0.755 + (1.49 * i) / limit);
    const x = Math.cos(a);
    const y = Math.sin(a);
    stroke(
      x * 59,
      y * 59,
      x * (i % 5 ? 55 : 50),
      y * (i % 5 ? 55 : 50),
      i >= (van ? 40 : 23) ? '#da512a' : '#e5e3d8',
      i % 5 ? 1 : 2,
    );
    if (!(i % 5)) {
      text(i, x * 43, y * 43 + 4, 11, '#eae6d3');
    }
  }
  text('×100', 0, -20, 10, '#c7c5ae');
  text('rpm', 0, 25, 10, '#c7c5ae');
  g.rotate(PI * (0.755 + (1.49 * Math.min(rpm, limit * 100)) / (limit * 100)));
  stroke(-10, 0, 56, 0, '#ff5222', 3);
  ring(5, '#101211', 5);
  g.restore();
  for (const x of [-184, 184]) {
    for (let i = 0; i < 4; i++) {
      rect(x - 12, -132 + 26 * i, 24, 17, '#111312', 2);
      rect(x - 8, -127 + 26 * i, 16, 6, ['#669346', '#544534', '#513531', '#363e3e'][i]);
    }
  }
  if (W >= 630) {
    rect(238, -68, 192, 60, '#131416', 4);
    rect(250, -59, 124, 33, '#48351c', 2);
    text((v < 0 ? 'R' : 'D' + gear) + '  ' + Math.round(rpm) + ' rpm', 312, -37, 15);
    rect(389, -58, 30, 30, '#444541', 14);
  } else {
    text(v < 0 ? 'R' : 'D' + gear, 82, -42, 17);
  }
  g.translate(0, 65);
  g.rotate(steer * 9.5);
  ring(266, '#121315', 33);
  ring(270, '#383939', 21);
  ring(277, '#585855', 2);
  for (const d of [-1, 1]) {
    stroke(d * 48, 0, d * 252, -81, '#191a1a', 35);
  }
  rect(-110, -90, 220, 130, '#191a1a', 22);
  rect(-104, -85, 208, 120, '#383938', 20);
  g.restore();
}

export { speedometer, glass, cockpit };
