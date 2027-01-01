import { onLanguageChange, tr } from './language.js';
import { stops } from './network.js';

// Both the dispatcher and GPS select the same physical loading bays.
export function bindPlaces(town, place) {
  for (const city of new Set(stops.map((o) => o.name))) {
    town.add(new Option(tr(city), city));
  }
  function fill() {
    place.replaceChildren();
    stops.forEach((o, i) => {
      if (o.name === town.value) {
        const address = tr(o.company) !== tr(o.street) && !o.a.spur ? ' · ' + tr(o.street) : '';
        place.add(new Option(tr(o.company) + address, i));
      }
    });
  }
  onLanguageChange(() => {
    const selected = place.value;
    for (const option of town.options) {
      option.text = tr(option.value);
    }
    fill();
    place.value = selected;
  });
  town.onchange = fill;
  fill();
  return (i) => {
    town.value = stops[i].name;
    fill();
    place.value = String(i);
  };
}
