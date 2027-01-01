import { sectorSize as size } from './world-config.js';
import * as T from 'three';
import { manifest } from './resources.js';
import { fields as snow } from './materials.js';

// Use the same centrelines in the atlas and on the ground. Cache paths so
// updating the dashboard does not rebuild every street on every frame.
function paths(ids) {
  const paths = { 1: new Path2D(), 2: new Path2D(), 4: new Path2D(), 6: new Path2D() };
  for (const id of ids) {
    const [w, line] = manifest.lines[id];
    const p = paths[w];
    p.moveTo(...line[0]);
    for (let j = 1; j < line.length; j++) {
      p.lineTo(...line[j]);
    }
  }
  return paths;
}

const atlas = paths(manifest.lines.keys());
// A 225×162 GPS display sees at most 471 m from the vehicle at minimum zoom.
// Rebuild its small subset only when crossing a grid boundary or changing zoom.
let local;
let previous;

function nearby(x, y, k) {
  const u = Math.floor(x / 200);
  const v = Math.floor(y / 200);
  const key = u + '/' + v + '/' + k;
  if (key !== previous) {
    const radius = 160 / k + 100;
    const ids = [];
    manifest.lines.forEach(([, p], id) => {
      if (
        p.some(([a, b], i) => {
          const [c, d] = p[i - 1] || p[i];
          const X = u * 200 + 100;
          const Y = v * 200 + 100;
          return (
            Math.min(a, c) < X + radius &&
            Math.max(a, c) > X - radius &&
            Math.min(b, d) < Y + radius &&
            Math.max(b, d) > Y - radius
          );
        })
      ) {
        ids.push(id);
      }
    });
    local = paths(ids);
    previous = key;
  }
  return local;
}

function stroke(g, path, width, color) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke(path);
}

export function localMap(g, x, y, w, cy, k, angle, large) {
  const layer = large ? atlas : nearby(x, y, k);
  g.save();
  g.translate(w / 2, cy);
  g.rotate(-angle);
  g.scale(k, -k);
  g.translate(-x, -y);
  g.lineCap = g.lineJoin = 'round';
  if (k > 0.35) {
    stroke(g, layer[1], Math.max(1.55, 1 / k), '#f9f4de');
  }
  if (k > 0.2) {
    stroke(g, layer[2], 2, '#f9f4de');
  }
  for (const size of [4, 6]) {
    const width = Math.max(size * k, size === 6 ? 1.35 : 0.8);
    stroke(g, layer[size], (width + (k > 0.22 ? 1.3 : 0.55)) / k, '#969783');
    stroke(g, layer[size], width / k, large ? '#dedac1' : '#c3c99e');
  }
  g.restore();
}

// Rasterise only the active 480 m sector. Sampling this mask in the snow
// shader keeps asphalt and pavements flush with both terrain LODs.
export function streetSurface(pack) {
  if (!pack.lanes.length) {
    return snow;
  }
  const canvas = document.createElement('canvas');
  const pad = 8;
  const scale = 1.5;
  canvas.width = canvas.height = (size + pad * 2) * scale;
  const g = canvas.getContext('2d');
  const [x, y] = pack.tiles[0].slice(0, 2).map((n) => Math.floor(n / size) * size - pad);
  g.scale(scale, scale);
  g.translate(-x, -y);
  g.lineCap = g.lineJoin = 'round';
  const p = paths(pack.lanes);
  // Snow pushed aside on frequently used paths. The channels encode
  // asphalt, paving stones and compacted grit respectively.
  stroke(g, p[1], 2.65, '#003b45');
  stroke(g, p[1], 1.65, '#0037c8');
  stroke(g, p[2], 2.2, '#0000ff');
  stroke(g, p[6], 9.6, '#00ff00');
  stroke(g, p[6], 6.65, '#0000ff');
  stroke(g, p[4], 5.4, '#003872');
  stroke(g, p[4], 4, '#9b0064');
  stroke(g, p[4], 2.2, '#5800a7');
  stroke(g, p[6], 6, '#ff0000');
  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;
  const m = snow.clone();
  m.userData.paving = texture;
  m.customProgramCacheKey = () => snow.customProgramCacheKey() + '-street';
  m.onBeforeCompile = (shader) => {
    snow.onBeforeCompile(shader);
    shader.uniforms.streetMask = { value: texture };
    shader.uniforms.corner = { value: new T.Vector2(x, y) };
    shader.fragmentShader =
      'uniform sampler2D streetMask;uniform vec2 corner;\n' +
      shader.fragmentShader.replace(
        'diffuseColor.rgb*=albedo;',
        `
     vec3 way=texture2D(streetMask,(metres-corner)/${size + pad * 2}.).rgb;
     float area=clamp(dot(way,vec3(1.)),0.,1.);
     vec2 grid=abs(fract(metres/1.4)-.5);
     float joint=smoothstep(.45,.5,max(grid.x,grid.y));
     vec3 paved=way.r*vec3(.118,.115,.111)+way.g*vec3(.33,.315,.29)*(1.-.24*joint)+way.b*vec3(.19,.168,.15);
     float slush=smoothstep(.39,.8,.54*drift+.25*fine+.21*thaw);
     albedo=albedo*(1.-area)+paved*(.73+.33*fine)+area*slush*powder*.31;
     diffuseColor.rgb*=albedo;`,
      );
  };
  return m;
}
