const es = require('esbuild');
const js = es.buildSync({
  stdin: {
    contents: "export * from './tests/routes.js';export {setRoadWeather} from './src/grip.js';",
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  write: false,
}).outputFiles[0].text;
const routes = {};
new Function('module', 'require', js)(routes, require);
async function all() {
  await routes.exports.suite();
  for (const forecast of [1, 2, 3]) {
    routes.exports.setRoadWeather(forecast);
    await routes.exports.run();
    await routes.exports.run(true);
  }
}
all().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
