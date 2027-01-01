const es = require('esbuild');
const fs = require('node:fs');
const moduleData = {};
const { outputFiles } = es.buildSync({
  stdin: {
    contents: "export * from './tools/sectors.js';export * from './tools/audit.js';",
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  write: false,
});
new Function('module', 'require', outputFiles[0].text)(moduleData, require);
const map = moduleData.exports;
const report = map.audit(map, map.bake());
const json = JSON.stringify({ version: require('../package.json').version, ...report }, null, 2);
fs.writeFileSync('map-report.json', json + '\n');
console.log(json);
if (report.errors.length || report.missing.length) {
  process.exitCode = 1;
}
