import { tr } from './language.js';
import { quantityLabel } from './cargo.js';
import { farm, east, offices as postOffices, stops as offices, localXY } from './network.js';

const $ = (id) => document.getElementById(id);
import { activeJob, setPayload, v, heading, truckPos, blocked, atBay } from './physics.js';
import { destination, remaining, selectTarget } from './routing.js';

let cargo = -1;
let count = 0;
let service = -1;
let notice;
let until = 0;

export let bags = 0;
export let stage = 0;
export let inventory = {};
export let loadKg = 0;
function resetLoad() {
  bags = stage = loadKg = 0;
  inventory = {};
  setPayload(0);
  cargo = -1;
  count = until = 0;
}

function interact(time, paused) {
  const i = atBay();
  const { freight, steps, itinerary, reverse, repeat } = activeJob;
  if (!freight || paused || i < 0 || Math.abs(v) > 0.12 || !steps[stage]) {
    return;
  }
  const [start, end] = itinerary;
  // A reversible shuttle can collect a fresh load at either terminal.
  const other = i === start ? end : start;
  if (reverse ? !itinerary.includes(i) || cargo === i : i !== itinerary[stage]) {
    return;
  }
  const step = steps[stage++];
  inventory = step.inventory;
  bags = inventory.mail ?? 0;
  loadKg = step.kg;
  cargo = loadKg > 0 ? (cargo < 0 ? i : cargo) : -1;
  setPayload(loadKg);
  const complete = stage === steps.length;
  if (complete) {
    count++;
    if (repeat) {
      stage = 0;
    }
  }
  selectTarget(reverse ? other : (itinerary[stage] ?? -1), offices[i]);
  if (repeat) {
    const milk = freight === 'milk';
    notice = () =>
      complete
        ? (milk ? tr('Молоко принято · 3 000 л') : tr('Доставлено · ') + tr(offices[i].street)) +
          tr(' · Рейсов ') +
          count
        : milk
          ? tr('Цистерна заполнена · 3 000 л · выезд налево')
          : tr('Почта принята · ') + tr(offices[other].name);
    until = time + (milk ? 5 : 4);
  }
}

function status(time) {
  const [start, end] = activeJob.itinerary;
  service = atBay();
  if (activeJob.freight && !activeJob.repeat) {
    const step = activeJob.steps[stage];
    const here = service === step?.index;
    const next = offices[step?.index];
    const [type, total] = Object.entries(activeJob.collected)[0];
    const empty = inventory.empty ?? 0;
    const balance = quantityLabel(type, inventory[type] ?? 0);
    $('action').hidden = !here || Math.abs(v) > 0.12;
    $('job').textContent = !step
      ? tr('Доставлено · ') +
        quantityLabel(type, total) +
        (inventory.empty === 0 ? tr(' · тара сдана') : '')
      : !stage
        ? tr(activeJob.model) + tr(' · погрузка')
        : !inventory[type]
          ? tr('Возврат · ') + (empty ? tr('тара ') + empty + ' → ' : '') + tr(next.street)
          : balance + (empty ? tr(' · тара ') + empty : '') + ' → ' + tr(next.company);
    if (blocked) {
      return tr('Препятствие · смените направление');
    }
    if (!step) {
      return tr('Рейс завершён · F2 диспетчерская · R повтор');
    }
    if (here) {
      $('action').textContent = 'E  ' + step.action;
      return Math.abs(v) > 0.12 ? tr('Остановитесь в жёлтом боксе') : '';
    }
    if (service >= 0 && Math.sin(heading - offices[service].a.t) * offices[service].d > 0) {
      return tr('Выезд задним ходом · ↓');
    }
    if (Math.hypot(truckPos.x - next.stop.x, truckPos.y - next.stop.y) < 36) {
      return next.key === 'store'
        ? tr('Склад связи · к рампе задним ходом')
        : tr('Остановитесь в жёлтом боксе · ') + tr(next.company);
    }
    return tr(next.company) + ' · ' + tr(next.street);
  }
  if (!activeJob.freight) {
    $('action').hidden = true;
    $('job').textContent = tr(activeJob.model) + tr(' · без груза');
    if (blocked) {
      return tr('Препятствие · смените направление');
    }
    if (destination < 0) {
      return tr('M · выберите место на карте');
    }
    if (service === destination) {
      return Math.abs(v) > 0.12
        ? tr('Остановитесь в жёлтом боксе')
        : tr('Прибыли · ') + tr(offices[service].company);
    }
    const goal = offices[destination];
    if (goal.depth && remaining < 50) {
      return goal.key === 'store'
        ? tr('Склад · сдайте назад к рампе')
        : tr(goal.company) + tr(' · въезд передом во двор');
    }
    return 'GPS · ' + tr(goal.company);
  }
  if (!activeJob.itinerary.includes(service)) {
    service = -1;
  }
  if (activeJob.freight === 'milk') {
    const target = cargo < 0 ? start : end;
    const here = service === target;
    $('action').hidden = !here || Math.abs(v) > 0.12;
    $('action').textContent = 'E  ' + activeJob.steps[stage].action;
    $('job').textContent =
      cargo < 0 ? tr('ГАЗ-53 · Пусто · Рейсов ') + count : tr('ГАЗ-53 · 3 000 л → Vilkyškiai');
    if (blocked) {
      return tr('Препятствие · смените направление');
    }
    if (time < until) {
      return notice();
    }
    if (here) {
      return Math.abs(v) > 0.12 ? tr('Остановитесь в жёлтом боксе') : '';
    }
    if (service >= 0) {
      return Math.sin(heading - offices[service].a.t) * offices[service].d > 0
        ? tr('Выезд задним ходом · ↓')
        : tr('Выезд на дорогу · ↑');
    }
    if (cargo === start) {
      const [side, along] = localXY(farm[0], truckPos);
      if (side < -2 && side > -46 && Math.abs(along) < 10) {
        return tr('← На дорогу 141 · Vilkyškiai');
      }
      if (Math.hypot(truckPos.x - east[0].x, truckPos.y - east[0].y) < 65) {
        return tr('↑ Прямо · Vilkyškiai');
      }
    }
    const o = offices[target];
    const [u, z] = localXY(o.a, truckPos);
    if (Math.abs(z) < 40 && Math.abs(u) < 25) {
      return tr('Заедьте в жёлтый бокс у трубы');
    }
    return '';
  }

  $('action').hidden = service < 0 || cargo === service || Math.abs(v) > 0.12;
  $('action').textContent = 'E  ' + activeJob.steps[stage].action;
  $('job').textContent =
    cargo < 0
      ? tr('Без груза · Рейсов ') + count
      : tr('Груз → ') + tr(offices[cargo === start ? end : start].name);
  if (blocked) {
    return tr('Препятствие · смените направление');
  }
  if (time < until) {
    return notice();
  }
  if (
    service >= 0 &&
    cargo === service &&
    Math.sin(heading - offices[service].a.t) * offices[service].d > 0
  ) {
    return tr('Выезд задним ходом · ↓');
  }
  if (service >= 0 && cargo !== service) {
    return Math.abs(v) > 0.12 ? tr('Остановитесь в жёлтом боксе') : '';
  }
  if (service >= 0) {
    return Math.sin(heading - offices[service].a.t) * offices[service].d > 0
      ? tr('Выезд задним ходом · ↓')
      : tr('Выезд на улицу · ↑ затем →');
  }
  for (const o of postOffices) {
    const [u, z] = localXY(o.a, truckPos);
    if (Math.abs(z) < 21 && u * o.d > 1) {
      return tr('Заезжайте в жёлтый бокс перпендикулярно улице');
    }
  }
  return '';
}

export { cargo, count, interact, status, resetLoad };
