import { stops } from './network.js';

// Both the dispatcher and GPS select the same physical loading bays.
export function bindPlaces(town, place) {
  for (const city of new Set(stops.map((o) => o.name))) {
    town.add(new Option(city, city));
  }
  function fill() {
    place.replaceChildren();
    stops.forEach((o, i) => {
      if (o.name === town.value) {
        const address = o.company !== o.street && !o.a.spur ? ' · ' + o.street : '';
        place.add(new Option(o.company + address, i));
      }
    });
  }
  town.onchange = fill;
  fill();
  return (i) => {
    town.value = stops[i].name;
    fill();
    place.value = String(i);
  };
}
