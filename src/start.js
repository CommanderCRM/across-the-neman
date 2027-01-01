import { preload } from './resources.js';

async function main() {
  await preload();
  const { start } = await import('./game.js');
  await start();
  if (__TEST__) {
    await import('../tests/stream.js');
  }
}

main().catch((error) => {
  console.error(error);
  document.getElementById('loading').textContent =
    'Ошибка запуска · ' + error.message + ' · Распакуйте архив целиком';
});
