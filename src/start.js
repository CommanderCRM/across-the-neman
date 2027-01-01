import { bindLanguage, tr } from './language.js';
import { preload } from './resources.js';

async function main() {
  bindLanguage();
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
    tr('Ошибка запуска · ') + error.message + tr(' · Распакуйте архив целиком');
});
