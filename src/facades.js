import { seededRandom } from './random.js';
import { tex, noise, mat, rng } from './primitives.js';

const colors = [
  '#cbaa86',
  '#ad7056',
  '#c4b598',
  '#cab68b',
  '#b49069',
  '#9e8976',
  '#b79984',
  '#ccc5b3',
  '#9e5849',
  '#c7b782',
  '#a08769',
  '#acb9b2',
];
const panes = [];
// Local seed keeps the weather and vegetation independent of window variants.
const vary = seededRandom(422);
const facade = colors.map((c, i) =>
  mat(
    tex(768, 512, (g) => {
      g.fillStyle = c;
      g.fillRect(0, 0, 768, 512);
      for (let y = 0; y < 512; y += 9) {
        for (let x = 0; x < 768; x += 24) {
          if ([1, 4, 8].includes(i)) {
            g.fillStyle = 'rgba(58,31,16,' + (0.08 + vary() * 0.38) + ')';
            g.fillRect(x + (y % 2) * 12, y, 23, 8);
          }
          if (i === 9) {
            g.fillStyle = '#37281544';
            g.fillRect(x, y, 24, 1);
          }
        }
      }
      for (let j = 0; j < 320; j++) {
        g.fillStyle = rng() > 0.5 ? '#1618190c' : '#efe7dc0c';
        g.fillRect(rng() * 768, rng() * 512, 3 + rng() * 18, rng() * 90);
      }
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          g.save();
          g.translate(col * 256, row * 256);
          const w = [113, 102, 152, 119, 99, 104, 161, 124, 97, 96, 115, 148][i];
          const x = 128 - w / 2;
          const h = i % 4 === 0 ? 153 : 133;
          const y = 190 - h;
          const frame = [
            i === 9 || i === 5 ? '#634835' : '#ded9ca',
            '#c2b9a2',
            '#e9e3d6',
            '#918b78',
          ][Math.floor(vary() * 4)];
          if (w > 140) {
            g.fillStyle = '#594f465a';
            g.fillRect(0, 0, 4, 256);
            g.fillRect(0, 0, 256, 5);
            g.fillStyle = '#fffbec7a';
            g.fillRect(4, 0, 2, 256);
            g.fillRect(0, 5, 256, 2);
          }
          for (let k = 0; k < 16; k++) {
            g.fillStyle = '#35241b12';
            g.fillRect(x - 8 + vary() * (w + 16), 196, 2 + vary() * 9, vary() * 57);
          }
          const shade = g.createLinearGradient(0, y - 15, 0, y + 18);
          shade.addColorStop(0, '#1c191400');
          shade.addColorStop(1, '#1c19149f');
          g.fillStyle = shade;
          g.fillRect(x - 10, y - 15, w + 20, 34);
          g.fillStyle = '#241a1466';
          g.fillRect(x - 9, y - 9, w + 24, h + 23);
          g.fillStyle = frame;
          g.fillRect(x - 5, y - 5, w + 10, h + 10);
          const lit = rng() < 0.3;
          const windowColor = g.createLinearGradient(0, y, 0, 190);
          if (lit) {
            panes.push([i, col * 256 + x, row * 256 + y, w, h]);
          }
          windowColor.addColorStop(0, lit ? '#a8754a' : '#253036');
          windowColor.addColorStop(1, lit ? '#ffe9a7' : ['#738089', '#485155', '#9b9d92'][col]);
          g.fillStyle = windowColor;
          g.fillRect(x, y, w, h);
          for (const d of [0, 1]) {
            g.fillStyle = 'rgba(222,212,190,' + rng() * 0.44 + ')';
            const cloth = w * (0.12 + vary() * 0.31);
            const left = d ? x + w - cloth : x;
            g.fillRect(left, y, cloth, h);
            for (let u = 0; u < cloth; u += 6) {
              g.fillStyle = '#fbf2da25';
              g.fillRect(left + u, y, 2, h);
            }
          }
          g.fillStyle = frame;
          if (vary() < 0.25) {
            g.fillStyle = '#443627b0';
            g.fillRect(x, y, w, 12 + vary() * 49);
          }
          g.fillStyle = frame;
          const n = w > 140 ? 3 : 2;
          for (let m = 1; m < n; m++) {
            g.fillRect(x + (w * m) / n - 3, y, 6, h);
          }
          g.fillRect(x, y + 37, w, 5);
          g.fillRect(x - 10, 195, w + 20, 7);
          if ([0, 1, 4, 8].includes(i)) {
            g.fillRect(x - 11, y - 15, w + 22, 9);
            g.fillRect(0, 238, 256, 7);
          }
          if (w > 140) {
            g.fillStyle = '#49372c66';
            g.fillRect(0, 2, 256, 3);
            g.fillRect(1, 0, 2, 256);
          }
          g.restore();
        }
      }
      noise(g, 768, 512, 37000);
    }),
  ),
);
for (const [idx, m] of facade.entries()) {
  m.emissiveMap = tex(768, 512, (q) => {
    for (const [i, x, y, w, h] of panes) {
      if (i === idx) {
        q.fillStyle = '#ffdaa4';
        q.fillRect(x, y, w, h);
        q.fillStyle = '#080604';
        q.fillRect(x, y + 37, w, 6);
        const n = w > 140 ? 3 : 2;
        for (let j = 1; j < n; j++) {
          q.fillRect(x + (w * j) / n - 4, y, 8, h);
        }
      }
    }
  });
  m.emissive.set(0xffcb92);
}
export { facade };

// Tile courses, snow retained in bands, and darker edges under the caps.
export const tileRoof = mat(
  tex(512, 512, (g) => {
    const random = seededRandom(341);
    g.fillStyle = '#452e28';
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      for (let x = 0; x < 512; x += 16) {
        g.fillStyle = ['#834b37', '#8d5440', '#a45f46', '#7b4938'][Math.floor(random() * 4)];
        g.fillRect(x, y, 15, 30);
        g.fillStyle = '#efcfb737';
        g.fillRect(x + 2, y, 3, 29);
        const frost =
          0.54 +
          0.25 * Math.sin(x * 0.02454 + y * 0.01227) +
          0.14 * Math.sin(y * 0.04909) +
          random() * 0.18;
        g.fillStyle = 'rgba(233,235,232,' + Math.min(0.96, frost) + ')';
        g.fillRect(x, y, 16, 24 + random() * 8);
      }
    }
  }),
);

export function masonry(brick) {
  return mat(
    tex(512, 512, (g) => {
      g.fillStyle = brick ? '#ad8972' : '#c6b8a0';
      g.fillRect(0, 0, 512, 512);
      if (brick) {
        for (let j = 0; j < 64; j++) {
          for (let i = -1; i < 22; i++) {
            g.fillStyle = ['#945644', '#854838', '#9e614b', '#a66a50'][
              (i * 37 + j * 13 + i * j + 128) % 4
            ];
            g.fillRect(i * 24 + (j % 2) * 12, j * 8, 23, 7);
          }
        }
      }
      for (let i = 0; i < 2200; i++) {
        g.fillStyle = i % 2 ? '#522b1812' : '#fff9e50c';
        g.fillRect((i * 157) % 512, (i * 133 + i * i * 47) % 509, 1 + (i % 8), 1 + (i % 22));
      }
    }),
  );
}
