import { tr } from './language.js';
import { PI } from './network.js';
import { $ } from './engine.js';
import { dial } from './map.js';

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

export { speedometer };
