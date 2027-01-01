import { seededRandom } from './random.js';
import * as T from 'three';
import { lighting } from './engine.js';

const ivory = '#f3f1df';
const blue = '#1b4e83';
const css = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c);

function type(g, str, x, y, maxW, em, color = ivory, weight = 700) {
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = weight + ' ' + em + 'px Arial, sans-serif';
  const size = Math.min(em, (em * maxW) / Math.max(1, g.measureText(str).width));
  g.font = weight + ' ' + size + 'px Arial, sans-serif';
  g.fillText(str, x, y + size * 0.044);
}

function outline(g, x, y, w, h, r, c, line) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.strokeStyle = c;
  g.lineWidth = line;
  g.stroke();
}

function flag(g, x, y, w, h, ru) {
  const colors = ru ? ['#f5f4ed', '#284983', '#ad372e'] : ['#eab72b', '#25604d', '#a43835'];
  colors.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(x, y + (i * h) / 3, w, h / 3 + 0.15);
  });
}

function arrow(g, x, y, k, dir, ink) {
  g.save();
  g.translate(x, y);
  g.scale(k * dir, k);
  g.fillStyle = ink;
  g.fill(new Path2D('M-29 -6H4V-20L31 0 4 20V6H-29Z'));
  g.restore();
}

function envelope(g, x, y, w) {
  g.save();
  g.translate(x, y);
  g.scale(w / 58, w / 58);
  g.strokeStyle = '#e7c171';
  g.lineWidth = 3.8;
  g.lineJoin = 'round';
  g.strokeRect(-27, -17, 54, 34);
  g.stroke(new Path2D('M-27 -17L0 4 27 -17M-27 17L-8 -2M27 17L8 -2'));
  g.restore();
}

function paint(g, W, text, kind, bg, fg) {
  const mid = W / 2;
  const ink = css(fg);
  const base = css(bg);
  g.fillStyle = base;
  g.fillRect(0, 0, W, 100);
  if (kind === 'arrow') {
    g.strokeStyle = ink;
    g.lineWidth = 3.8;
    g.lineJoin = 'round';
    g.stroke(new Path2D('M6 6H' + (W - 62) + 'L' + (W - 8) + ' 50 ' + (W - 62) + ' 94H6Z'));
    type(g, text, (W - 57) / 2, 50, W - 108, 58, ink);
  } else if (kind === 'diagram') {
    const k = 100 / 160;
    g.save();
    g.scale(k, k);
    const w = W / k;
    outline(g, 5, 5, w - 10, 150, 9, ink, 3);
    g.lineWidth = 13;
    g.strokeStyle = ink;
    g.stroke(new Path2D('M39 137V88H85'));
    g.fillStyle = ink;
    g.fill(new Path2D('M77 64L110 88 77 112Z'));
    g.fillStyle = '#a63529';
    g.fillRect(168, 16, 75, 38);
    outline(g, 168, 16, 75, 38, 3, ink, 2);
    type(g, 'A12', 205, 35, 64, 30);
    type(g, text, (w + 102) / 2, 91, w - 135, 48);
    g.restore();
  } else if (kind === 'bus') {
    g.fillStyle = '#f0f1e9';
    g.fillRect(7, 7, W - 14, 60);
    g.fillStyle = '#171d21';
    g.beginPath();
    g.roundRect(11, 24, W - 22, 27, 3);
    g.fill();
    for (const x of [21, W - 21]) {
      g.beginPath();
      g.arc(x, 51, 5, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#f0f1e9';
    for (let i = 0; i < 5; i++) {
      g.fillRect(13 + (i * (W - 25)) / 5, 27, (W - 25) / 5 - 1.6, 10);
    }
    g.fillRect(W - 22, 39, 7, 10);
    if (text === 'LT') {
      g.fillStyle = '#f0f1e9';
      g.fillRect(12, 82, W - 24, 1.3);
    }
  } else if (kind === 'state') {
    flag(g, 22, 22, 86, 56, /ФЕДЕРАЦИЯ/.test(text));
    type(g, text, (W + 117) / 2, 50, W - 165, 53, ink);
    g.fillStyle = '#ffffff66';
    g.fillRect(0, 93, W, 2);
  } else if (kind === 'address') {
    const [street, num] = text.split('|');
    const lt = street.endsWith('g.');
    outline(g, 4, 4, W - 8, 92, 6, ink, 2.4);
    g.fillStyle = ink;
    g.fillRect(W - 101, 5, 2.4, 90);
    if (lt) {
      type(g, street, (W - 100) / 2, 50, W - 133, 50, ink);
    } else {
      type(g, /переулок/i.test(street) ? 'ПЕРЕУЛОК' : 'УЛИЦА', (W - 100) / 2, 22, W - 135, 21, ink);
      type(
        g,
        street
          .replace(/улица|переулок/gi, '')
          .trim()
          .toUpperCase(),
        (W - 100) / 2,
        62,
        W - 135,
        48,
        ink,
      );
    }
    type(g, num, W - 51, 50, 79, 61, ink);
  } else if (kind === 'post') {
    envelope(g, 71, 50, 80);
    g.fillStyle = '#dfbb70';
    g.fillRect(0, 93, W, 3);
    type(g, text, (W + 117) / 2, 50, W - 160, 56, ink);
  } else if (kind === 'bay') {
    g.fillStyle = '#e3c272';
    g.fillRect(W - 111, 0, 111, 100);
    type(g, text === 'ПРИЁМ' ? '02' : '01', W - 55, 50, 85, 65, '#232b2e');
    type(g, text, (W - 111) / 2, 50, W - 152, 56, ink);
  } else if (kind === 'pointer') {
    outline(g, 5, 5, W - 10, 90, 6, ink, 3);
    const dir = text.endsWith('→') ? 1 : -1;
    arrow(g, dir === 1 ? W - 58 : 58, 50, 1.25, dir, ink);
    type(g, text.slice(0, -1).trim(), mid - dir * 44, 50, W - 145, 53, ink);
  } else if (kind === 'shop') {
    g.fillStyle = '#00000039';
    g.fillRect(0, 86, W, 14);
    g.fillStyle = '#e3c896';
    g.fillRect(0, 9, W, 2);
    type(g, text, mid, 50, W - 62, 63, ink);
  } else {
    outline(g, 5, 5, W - 10, 90, 7, ink, kind === 'town' ? 4 : 2.6);
    type(g, text, mid, 50, W - 43, kind === 'town' ? 57 : 53, ink);
  }
  // Restrained enamel wear, local seed independent of world generation.
  const rand = seededRandom(1349 + text.length);
  const shade = g.createLinearGradient(0, 0, 0, 100);
  shade.addColorStop(0, '#ffffff11');
  shade.addColorStop(0.74, '#92755200');
  shade.addColorStop(1, '#443e3540');
  g.fillStyle = shade;
  g.fillRect(0, 0, W, 100);
  g.fillStyle = '#41382935';
  for (let i = 0; i < W * 0.45; i++) {
    g.fillRect(rand() * W, 100 - rand() ** 3 * 16, rand() * 3, rand() * 1.5);
  }
  for (const x of [11, W - (kind === 'arrow' ? 69 : 11)]) {
    for (const y of [12, 88]) {
      g.fillStyle = '#32383796';
      g.beginPath();
      g.arc(x, y, 1.65, 0, 6.29);
      g.fill();
      g.fillStyle = '#dddccd';
      g.fillRect(x - 0.8, y - 1, 1.6, 1);
    }
  }
}

// A single, thin solid with a printed front, grey folded edge and unprinted back.
export function plate(parent, text, x, y, z, w, h, bg = blue, fg = ivory, kind = 'name') {
  const canvas = document.createElement('canvas');
  const W = (100 * w) / h;
  canvas.width = Math.min(1536, Math.ceil(w * (kind === 'address' ? 192 : 238)));
  canvas.height = Math.round((canvas.width * h) / w);
  const g = canvas.getContext('2d');
  g.scale(canvas.width / W, canvas.height / 100);
  paint(g, W, text.replace(/\s+/g, ' '), kind, bg, fg);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const shape = new T.Shape();
  const r = Math.min(0.065, h * 0.095);
  shape.moveTo(r, 0);
  if (kind === 'arrow') {
    shape.lineTo(w - 0.6 * h, 0);
    shape.lineTo(w, h / 2);
    shape.lineTo(w - 0.6 * h, h);
  } else {
    shape.lineTo(w - r, 0);
    shape.quadraticCurveTo(w, 0, w, r);
    shape.lineTo(w, h - r);
    shape.quadraticCurveTo(w, h, w - r, h);
  }
  shape.lineTo(r, h);
  shape.quadraticCurveTo(0, h, 0, h - r);
  shape.lineTo(0, r);
  shape.quadraticCurveTo(0, 0, r, 0);
  const thickness = kind === 'address' ? 0.026 : 0.048;
  const geo = new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 3,
  });
  const { uv, position } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / w, position.getY(i) / h);
  }
  geo.translate(-w / 2, -h / 2, -thickness / 2);
  const material = new T.MeshStandardMaterial({ map, roughness: 0.58, metalness: 0.065 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lightOrigin = lighting.beam;
    shader.uniforms.lightAxis = lighting.axis;
    shader.uniforms.lightPower = lighting.strength;
    shader.vertexShader =
      'varying float printed;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n printed=step(.99,normal.z);',
      );
    shader.fragmentShader =
      'varying float printed;uniform vec3 lightOrigin,lightAxis;uniform float lightPower;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        diffuseColor.rgb=mix(vec3(.215,.237,.235),diffuseColor.rgb,printed);
      `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        vec3 delta=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition-lightOrigin;
        float retro=smoothstep(.88,.985,dot(normalize(delta),lightAxis))*(1.-smoothstep(27.,94.,length(delta)));
        totalEmissiveRadiance+=diffuseColor.rgb*printed*(.065+.75*retro*lightPower);
      `,
        );
  };
  const mesh = new T.Mesh(geo, material);
  mesh.name = kind + ' • ' + text;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
