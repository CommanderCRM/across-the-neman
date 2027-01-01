import * as T from 'three';
import { mix, dist, stops as offices, xy } from './network.js';
import { cam } from './engine.js';
import { spec, activeJob, milk, s, heading, followYaw, travel, lean } from './physics.js';

function camera(view, p, pitch) {
  const van = spec.family === 'gazelle';
  if (view === 3) {
    const ax = Math.sin(heading);
    const ay = Math.cos(heading);
    const seat = van ? 1.39 : milk ? 1.08 : 2.7;
    cam.position.set(
      p.x + seat * ax - (van ? 0.43 : 0.56) * ay,
      p.h + (van ? 1.73 : milk ? 2.06 : 2.13) + pitch * seat + 0.014 * Math.sin(travel * 0.81),
      -p.y - seat * ay - (van ? 0.43 : 0.56) * ax,
    );
    cam.rotation.order = 'YXZ';
    cam.rotation.set(pitch - 0.108, -heading, lean * 0.45);
  } else {
    const tight = Math.min(
      ...[2380, 2888, 2919].map((i) => T.MathUtils.smoothstep(Math.abs(s - i), 14, 33)),
    );
    const dock = Math.max(
      ...offices.map(
        (o) => 1 - T.MathUtils.smoothstep(dist(p.x - o.stop.x, p.y - o.stop.y), 12, 25),
      ),
    );
    const back = mix((van ? [10.5, 11, 15] : [13.8, 14, 18])[view], van ? 3.7 : 5, dock);
    let side = [1.55, -4, 0][view] * tight * (1 - dock);
    const vista =
      view === 2
        ? T.MathUtils.smoothstep(s, 2520, 2580) * (1 - T.MathUtils.smoothstep(s, 2770, 2830))
        : 0;
    side -= vista * 23;
    const camAbove = mix(5.1, [6.35, 4.85, 9][view], tight);
    const c = xy({ ...p, t: followYaw }, side, -back);
    const focus = xy({ ...p, t: followYaw }, 0, mix(9, 1, dock));
    cam.position.set(
      c.x,
      p.h + mix(camAbove * (van ? 0.82 : 1), van ? 12 : 16, dock) + vista * 3,
      -c.y,
    );
    const initial =
      activeJob.freight &&
      view === 0 &&
      dist(
        p.x - offices[activeJob.itinerary[0]].stop.x,
        p.y - offices[activeJob.itinerary[0]].stop.y,
      ) < 7 &&
      travel < 6
        ? 1 - T.MathUtils.smoothstep(travel, 0, 6)
        : 0;
    if (initial) {
      const { a, d } = offices[activeJob.itinerary[0]];
      const q = xy(a, d * (milk ? 6 : -2.5), -10 * d);
      const f = xy(a, d * (milk ? 17 : 13), 0);
      cam.position.lerp(new T.Vector3(q.x, p.h + 6.6, -q.y), initial);
      focus.x = mix(focus.x, f.x, initial);
      focus.y = mix(focus.y, f.y, initial);
    }
    cam.lookAt(focus.x, p.h + 0.85 + initial * 1.72, -focus.y);
  }
}

export { camera };
