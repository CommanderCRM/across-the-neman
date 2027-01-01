const fs = require('node:fs');
const path = require('node:path');
const es = require('esbuild');
const { version } = require('../package.json');
process.chdir(path.join(__dirname, '..'));
const test = process.argv.includes('--test');
const out = test ? '.trial' : 'dist';

function write(name, data) {
  const file = path.join(out, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
}

function packet(id, value) {
  write(
    'assets/' + id + '.js',
    'window.nemanReceive(' + JSON.stringify(id) + ',' + JSON.stringify(value) + ');\n',
  );
}

const compiled = es.buildSync({
  entryPoints: ['tools/sectors.js'],
  bundle: true,
  platform: 'node',
  write: false,
  metafile: true,
});
const baker = {};
new Function('module', 'require', compiled.outputFiles[0].text)(baker, require);
const regions = baker.exports.bake();
const { lines, connected } = baker.exports.districts;
console.log(lines.length, 'local ways and paths,', connected, 'buildings with access');
const { main, east } = baker.exports.works.openings;
const manifest = {
  openings: { main, east },
  fork: baker.exports.fork,
  lines,
  regions: regions.map((r) => r.meta),
  textures: [],
};
for (const { meta, pack } of regions) {
  packet(meta.id, pack);
}
for (const name of fs.readdirSync('assets').sort()) {
  if (name.endsWith('.wav')) {
    packet(path.parse(name).name, fs.readFileSync('assets/' + name, 'base64'));
    continue;
  }
  if (!/\.(jpg|hdr)$/.test(name)) {
    continue;
  }
  const id = path.parse(name).name;
  manifest.textures.push(id);
  packet(id, fs.readFileSync('assets/' + name, 'base64'));
}
write('index.html', fs.readFileSync('src/index.html', 'utf8').replaceAll('{{VERSION}}', version));
write('style.css', fs.readFileSync('src/style.css'));
write('THREE-LICENSE.txt', fs.readFileSync(path.join(require.resolve('three'), '../../LICENSE')));
for (const name of ['LICENSE', 'THIRD_PARTY.md']) {
  write(name, fs.readFileSync(name));
}
write('README.txt', fs.readFileSync('PLAY.txt', 'utf8').replaceAll('{{VERSION}}', version));
const game = es.buildSync({
  entryPoints: ['src/start.js'],
  metafile: true,
  bundle: true,
  minify: !test,
  charset: 'utf8',
  outfile: out + '/game.js',
  define: { __MANIFEST__: JSON.stringify(manifest), __TEST__: String(test) },
});
// Include geographic edits embedded in modules as well as the six JSON inputs.
// Use the actual build graph so local experiments never enter this directory.
if (!test) {
  const sources = new Set([
    'assets/ODbL.txt',
    ...Object.keys(compiled.metafile.inputs),
    ...Object.keys(game.metafile.inputs),
  ]);
  for (const file of sources) {
    if (/^(assets|src|tools)\/[^/]+\.(js|json|txt)$/.test(file)) {
      write('map-source/' + file, fs.readFileSync(file));
    }
  }
}
console.log(version, regions.length, 'sectors,', manifest.textures.length, 'texture packages');
