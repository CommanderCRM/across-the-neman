// Signed quantities are changes to the cargo on board. A depot may exchange
// several cargo types at once. A stop with no change closes an empty return.
export const contracts = [
  {
    model: 'Mercedes-Benz 814 E',
    title: 'Почтовый рейс',
    route: 'Pagėgiai — Советск',
    freight: 'mail',
    goods: 'Почта',
    to: 'Советск · Почта России',
    reverse: true,
    repeat: true,
    note: 'Через Panemunė · возможен обратный рейс',
    steps: [
      ['postLT', { mail: 20 }, 'Загрузить почту'],
      ['postRU', { mail: -20 }, 'Сдать почту'],
    ],
  },
  {
    model: 'ГАЗ-53',
    title: 'Молочный рейс',
    route: 'Pagėgiai — Vilkyškiai',
    freight: 'milk',
    goods: 'Молоко · 3 000 л',
    to: 'Vilkyškiai · Молокозавод',
    repeat: true,
    note: 'По дороге 141 через Mikytai и Lumpėnai',
    steps: [
      ['farm', { milk: 3000 }, 'Наполнить цистерну'],
      ['plant', { milk: -3000 }, 'Сдать молоко'],
    ],
  },
  {
    model: 'ГАЗель ГАЗ-2705',
    title: 'Городская почта',
    route: 'Советск · развозка',
    freight: 'local',
    goods: 'Почта · 10 мешков',
    to: 'Типография → Склад связи',
    note: 'После двух разгрузок вернитесь на Победы, 12.',
    steps: [
      ['postRU', { mail: 10 }],
      ['print', { mail: -6 }],
      ['store', { mail: -4 }],
      ['postRU', {}, 'Завершить рейс'],
    ],
  },
  {
    model: 'ГАЗель ГАЗ-3302',
    title: 'Хлебный рейс',
    route: 'Советск · хлеб',
    freight: 'bread',
    goods: 'Хлеб · 48 лотков',
    to: 'Продукты → Гастроном → Булочная',
    note: 'Обменяйте лотки в трёх магазинах и верните тару на завод.',
    steps: [
      ['bakery', { bread: 48 }],
      ['market', { bread: -18, empty: 18 }],
      ['grocer', { bread: -20, empty: 20 }],
      ['station', { bread: -10, empty: 10 }],
      ['bakery', { empty: -48 }, 'Сдать тару · 48 лотков'],
    ],
  },
];
