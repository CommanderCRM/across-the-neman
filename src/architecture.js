// Pick a consistent family for the entire footprint, including its outbuildings.
export function design(site, index, floors, palette) {
  const { p, station } = site;
  const lengths = p.map(([x, y], j) => {
    const [u, v] = p[(j + 1) % p.length];
    return Math.hypot(u - x, v - y);
  });
  const longest = Math.max(...lengths);
  const axis = lengths.indexOf(longest);
  const panel =
    floors >= 5 ||
    (station > 2900 && (floors === 4 || (floors === 3 && longest > 29 && index % 3 !== 0)));
  const brick = !panel && (index % 3 === 0 || [1, 8].includes(palette));
  const choices = panel
    ? [2, 6, 11]
    : brick
      ? [1, 8, 4]
      : station < 2900
        ? [0, 5, 9, 10, 7]
        : [3, 7, 0, 10, 5];
  const color = choices[(index + palette + Math.floor(station / 11)) % choices.length];
  const width = lengths[(axis + 1) % p.length];
  const pitched = !panel && p.length === 4 && longest < 57 && width > 4;
  const rise = panel ? 0.18 : pitched ? Math.min(4.6, width * 0.37) : p.length <= 8 ? 2.45 : 0.56;
  return { panel, brick, color, axis, rise, pitched, lengths };
}

// Each corner connects to one end of the ridge. Short faces are gables.
export function ridge(p, axis) {
  const points = [];
  for (const j of [axis, (axis + 2) % 4]) {
    const a = p[j];
    const b = p[(j + 3) % 4];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    points[j] = points[(j + 3) % 4] = mid;
  }
  return points;
}

export const stalls = [
  [224, 'SPAUDA', 0x385c4d],
  [3110, 'ПЕЧАТЬ', 0x47647a],
  [3430, 'ЦВЕТЫ', 0x773f3b],
  [3836, 'РЕМОНТ ОБУВИ', 0x405352],
];
