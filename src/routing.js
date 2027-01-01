import { dist, stops as offices, nodes, nearest } from './network.js';
import { truckPos } from './physics.js';

let track = [];
let remaining = 0;
let destination = -1;

let departure;
function selectTarget(i, from) {
  departure = from?.exitVia ? from : null;
  destination = i;
  for (const n of nodes) {
    n.cost = Infinity;
    n.next = null;
  }
  if (i < 0) {
    remaining = 0;
    track = [];
    return;
  }
  const tail = offices[i].stop;
  const open = [tail];
  tail.cost = 0;
  while (open.length) {
    open.sort((left, right) => right.cost - left.cost);
    const a = open.pop();
    for (const [b, l] of a.adj) {
      // The guided city loop leaves each yard via the next block. Drop
      // this preference once the driver chooses an outgoing road.
      if (departure && b === departure.a && a !== departure.exitVia && a !== departure.stop) {
        continue;
      }
      if (a.cost + l < b.cost) {
        b.cost = a.cost + l;
        b.next = a;
        open.push(b);
      }
    }
  }
  navigate();
}

function navigate() {
  if (destination < 0) {
    track = [];
    return;
  }
  const { e, u } = nearest(truckPos);
  if (
    departure &&
    e.street !== departure.key &&
    e.a !== departure.exitVia &&
    e.b !== departure.exitVia &&
    dist(truckPos.x - departure.a.x, truckPos.y - departure.a.y) > 8
  ) {
    selectTarget(destination);
    return;
  }
  let a = e.a.cost + u * e.l * e.scale < e.b.cost + (1 - u) * e.l * e.scale ? e.a : e.b;
  // At the mouth of a yard nearest() can select either adjacent segment.
  // Don't shortcut across the junction via the opposite endpoint.
  if (departure && e.street !== departure.key && (e.a === departure.a || e.b === departure.a)) {
    a = e.a === departure.exitVia || e.b === departure.exitVia ? departure.exitVia : departure.a;
  }
  track = [truckPos];
  remaining = dist(a.x - truckPos.x, a.y - truckPos.y) * e.scale + a.cost;
  while (a) {
    track.push(a);
    a = a.next;
  }
}

export { selectTarget, navigate, track, remaining, destination };
