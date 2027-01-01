import { tr } from './language.js';
import { companies } from './companies.js';
import { cargoTypes, quantityLabel } from './cargo.js';
import { contracts } from './contracts.js';
import { mailTruck, milkTruck, gazelle, breadTruck } from './vehicle-specs.js';

export const fleet = new Map([
  ['Mercedes-Benz 814 E', mailTruck],
  ['ГАЗ-53', milkTruck],
  ['ГАЗель ГАЗ-2705', gazelle],
  ['ГАЗель ГАЗ-3302', breadTruck],
]);

export function prepareOrder(contract) {
  const truck = fleet.get(contract.model);
  if (!truck) {
    throw new Error('Unknown vehicle ' + contract.model);
  }
  const inventory = {};
  let peakKg = 0;
  const collected = {};
  if (!contract.steps.length || (contract.reverse && contract.steps.length !== 2)) {
    throw new Error('Invalid itinerary');
  }
  const steps = contract.steps.map(([key, changes, action]) => {
    const company = companies.get(key);
    if (!company) {
      throw new Error('Unknown depot ' + key);
    }
    for (const [type, delta] of Object.entries(changes)) {
      if (cargoTypes[type]?.body !== truck.bodyType || !Number.isInteger(delta)) {
        throw new Error('Invalid load ' + type);
      }
      if (delta > 0) {
        collected[type] = (collected[type] ?? 0) + delta;
      }
      inventory[type] = (inventory[type] ?? 0) + delta;
      if (inventory[type] < 0) {
        throw new Error('Short load at ' + key);
      }
    }
    const kg = Object.entries(inventory).reduce(
      (sum, [type, n]) => sum + n * cargoTypes[type].kg,
      0,
    );
    peakKg = Math.max(peakKg, kg);
    return {
      index: company.index,
      kg,
      inventory: { ...inventory },
      get action() {
        if (action) {
          return tr(action);
        }
        const [[type, n]] = Object.entries(changes);
        const verb =
          n > 0 ? 'Загрузить ' : Object.keys(changes).length > 1 ? 'Обменять ' : 'Выгрузить ';
        return tr(verb) + quantityLabel(type, Math.abs(n));
      },
    };
  });
  if (steps.at(-1).kg) {
    throw new Error('Unfinished load');
  }
  return { ...contract, truck, peakKg, collected, steps, itinerary: steps.map((s) => s.index) };
}
export const orders = contracts.map(prepareOrder);
export function freeDrive(model, place) {
  return prepareOrder({
    model,
    title: 'Свободная поездка',
    route: 'Свободная поездка',
    freight: null,
    steps: [[place, {}, 'Free']],
  });
}
