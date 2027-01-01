// Simplified OSM street axes in the local metre grid. A shared node is a
// physical intersection. Do not connect the promenade west of the post office.
export function sovetsk({ node, edge, routeAt, branches, xy, addBlock }) {
  const corner = (x, y, s, h = 11.8) => node({ x, y, h, s });
  const north = corner(972, -527, 3634, 12.05);
  const west = corner(554, -293, 3778, 11.65);
  const east = corner(1003, -363, 3788, 12.1);
  const westTal = corner(567, -250, 3866, 11.55);
  const eastTal = corner(1017, -270, 3866, 11.65);
  const park = corner(588, -72, 3958);
  const school = corner(1025, -61, 4178);
  const centre = corner(813, -72, 3958);
  const south = corner(815, 13, 3958);
  const bend = corner(993, 23, 4178);
  const print = corner(631, -310, 3778, 11.88);
  const store = corner(867, 15, 3958);
  const grocer = corner(903, -515, 3634, 12.06);
  const streets = [];
  function street(name, ...line) {
    line.street = name;
    branches.push(line);
    streets.push(line);
    for (let i = 1; i < line.length; i++) {
      const link = edge(
        line[i - 1],
        line[i],
        i === line.length - 1 && ['Красная', 'Вокзальная'].includes(name) ? 4 : 3.7,
        false,
        5.75,
      );
      link.street = name;
    }
  }
  street('Гагарина', routeAt(3634), corner(804, -493, 3634, 12.08), grocer, north);
  street(
    'Комсомольская',
    north,
    corner(990, -441, 3634, 12.08),
    east,
    eastTal,
    corner(1030, -182, 4178),
    routeAt(4178),
  );
  street('Мамина-Сибиряка', routeAt(3376), west, westTal, corner(580, -183, 3958), park);
  street('Баумана', west, print, corner(691, -323, 3778, 12.1), routeAt(3778));
  street('Баумана', routeAt(3788), corner(902, -350, 3788, 12.2), east);
  street('Талаха', westTal, corner(677, -258, 3866, 11.46), routeAt(3866));
  street('Талаха', routeAt(3866), eastTal);
  street(
    'Гончарова',
    routeAt(3958),
    corner(813, -170, 3958),
    corner(810, -158, 3958),
    centre,
    south,
  );
  street(
    'Школьная',
    routeAt(4178),
    corner(1033, -112, 4178),
    school,
    corner(1018, -39, 4178),
    bend,
  );
  street('Карла Либкнехта', park, corner(702, -66, 3958), centre, corner(953, -67, 4178), school);
  street('Студенческая', south, store, corner(913, 17, 4178), bend);

  // Approximate axes from the Sovetsk extract. Krasnaya 2A lies east of
  // the carriageway (local x decreases eastwards).
  const bakery = corner(-361, 70, 3020);
  const market = corner(-241, 80, 3020);
  const station = corner(1490, -697, 3634);
  const turn = corner(-345, 120, 3020);
  street(
    'Шевченко',
    routeAt(3020),
    corner(168, -247, 3020, 8.85),
    corner(109, -180, 3020, 9.55),
    corner(9, -64, 3020, 10.8),
    corner(-122, 27, 3020),
  );
  street('Тимирязева', streets.at(-1).at(-1), corner(-155, 47, 3020), market, turn);
  street('Красная', turn, bakery, corner(-378, 16, 3020));
  street('Гагарина', north, corner(1068, -519, 3634), corner(1169, -488, 3634));
  street(
    'Александра Невского',
    streets.at(-1).at(-1),
    corner(1325, -530, 3634),
    corner(1488, -576, 3634),
  );
  street(
    'Вокзальная',
    streets.at(-1).at(-1),
    corner(1528, -602, 3634),
    station,
    corner(1445, -780, 3634),
  );

  // Fictional premises. The print shop has a narrow perpendicular entry,
  // the warehouse a deep apron for backing up to the loading platform.
  function yard(key, company, street, a, d, depth, radius) {
    const road = streets.find((line) => line.includes(a));
    const i = road.indexOf(a);
    a.t = Math.atan2(road[i + 1].x - road[i - 1].x, road[i + 1].y - road[i - 1].y);
    const stop = node({ ...xy(a, d * depth, 0), s: a.s });
    edge(a, stop, radius).street = key;
    function footprint(u, v, start, end) {
      addBlock(
        [
          [u, start],
          [v, start],
          [v, end],
          [u, end],
        ].map(([offset, z]) => {
          const p = xy(a, d * offset, z);
          return [p.x, p.y];
        }),
      );
    }
    footprint(depth + 5, depth + 17, -14, 14);
    for (const side of [-1, 1]) {
      footprint(7, depth + 5, side * radius, side * (radius + 0.2));
    }
    const garages = key === 'store' ? 1 : -1;
    footprint(9, 15, -d * garages * radius, -d * garages * (radius + 11));
    footprint(7.7, 12.3, d * garages * (radius + 2.4), d * garages * (radius + 4.4));
    if (key === 'grocer') {
      for (const side of [-4, 4]) {
        footprint(7.88, 8.12, side - 0.12, side + 0.12);
      }
    }
    if (key === 'store') {
      footprint(depth + 4.3, depth + 5, -2.7, 2.7);
    }
    return {
      key,
      exitVia: key === 'print' ? road[i - 1] : key === 'store' ? road[i + 1] : null,
      company,
      street,
      name: 'Советск',
      icon: 'Д',
      stop,
      a,
      d,
      depth,
      radius,
    };
  }
  return {
    streets,
    yards: [
      yard('print', 'Типография', 'ул. Баумана', print, 1, 16, 6),
      yard('store', 'Склад связи', 'Студенческая ул.', store, -1, 22, 10),
      yard('bakery', 'Хлебозавод', 'Красная, 2а', bakery, -1, 24, 12),
      yard('market', 'Продукты', 'ул. Тимирязева', market, -1, 14, 7),
      yard('grocer', 'Гастроном', 'ул. Гагарина', grocer, 1, 18, 8),
      yard('station', 'Булочная', 'Вокзальная ул.', station, -1, 13, 6),
    ],
  };
}
