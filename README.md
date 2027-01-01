# Через Неман · Across the Neman

Зимний симулятор грузовых перевозок в браузере. 1 января 2000 года вы выходите на смену в долине Немана. Доставьте почту из Pagėgiai в Советск, заберите молоко на ферме или развезите хлеб по заснеженным городским улицам.

*A browser-based trucking simulator set along the Neman River on 1 January 2000. Choose one of four delivery jobs or explore the region at your own pace. Unpack the game ZIP and open index.html offline in a WebGL 2 browser.*

![Mercedes-Benz 814 E у почты в Pagėgiai](docs/pagegiai.png)

## Начать поездку

Распакуйте игровой архив целиком и откройте **index.html** в браузере с WebGL 2. Сервер и установка не нужны. Если в папке есть package.json и src/, у вас исходники. Соберите их по инструкции ниже.

| Автомобиль | Рейс |
| --- | --- |
| Mercedes-Benz 814 E | Почта из Pagėgiai в Советск |
| ГАЗ-53 | Молоко с фермы |
| ГАЗ-2705 | Городская почта |
| ГАЗ-3302 | Хлеб по магазинам с возвратом тары |

Для свободной поездки выберите машину и одно из десяти предприятий. **F2** открывает диспетчерскую, **M** — карту. [Управление и погрузка](PLAY.txt)

## Собрать из исходников

Понадобятся Node.js 24+ и npm. Все игровые данные уже в репозитории.

```sh
npm ci
npm run build
```

Откройте **dist/index.html**. Для упаковки установите утилиту zip и выполните `npm run package`. В releases/ появятся игровой ZIP и архив исходников с суффиксом -source.

## Разработка

- [С чего начать](CONTRIBUTING.md) · [Устройство игры](DEVELOPMENT.md) · [Импорт и проверка карты](docs/mapping.md)
- [Изменения версий](CHANGELOG.md) · [План развития](ROADMAP.md)

Собственный код игры и инструментов распространяется по [MIT](LICENSE). Картографические данные © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. [Источники и лицензии ресурсов](THIRD_PARTY.md)
