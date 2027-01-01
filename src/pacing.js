// Use the browser clock. Keep phase on fractional refresh ratios, but
// never repay a missed deadline with a burst of closely spaced frames.
export function pacer() {
  let next;
  let callback;
  let previousGap;
  return (now, limit) => {
    if (!limit) {
      next = callback = previousGap = undefined;
      return true;
    }
    const step = 1000 / limit;
    // Only rebase on a callback stall. A long render interval caused by
    // voluntarily skipping a refresh is normal on 90/110/144 Hz displays.
    const gap = now - callback;
    callback = now;
    const stalled = gap > previousGap * 1.45 && now - next > step * 0.35;
    previousGap = gap;
    if (next === undefined || now - next >= step || stalled || gap >= step * 1.4) {
      next = now;
    }
    const tolerance = Math.min(1.1, step * 0.08);
    if (now + tolerance < next) {
      return false;
    }
    next += step;
    return true;
  };
}

// Downshift quickly after sustained misses. Require several stable windows
// before testing a higher resolution, with a cooldown after a failed probe.
export function controller() {
  let elapsed = 0;
  let frames = 0;
  let level = 0;
  let stable = 0;
  let hold = 0;
  return (dt, limit) => {
    const target = limit || 60;
    if (dt <= 0 || dt > 0.5) {
      elapsed = frames = stable = 0;
      return level;
    }
    elapsed += dt;
    frames++;
    if (elapsed >= 1.2) {
      const ratio = frames / (elapsed * target);
      if (ratio < 0.92) {
        level = Math.min(2, level + 1);
        stable = 0;
        hold = 8;
      } else if (ratio >= 0.98) {
        if (hold > 0) {
          hold--;
        } else if (++stable >= 4) {
          level = Math.max(0, level - 1);
          stable = 0;
        }
      } else {
        stable = 0;
      }
      elapsed = frames = 0;
    }
    return level;
  };
}

export function lowFPS(times) {
  const slow = times
    .slice()
    .sort((a, b) => b - a)
    .slice(0, Math.ceil(times.length * 0.01));
  return (1000 * slow.length) / slow.reduce((a, b) => a + b, 0);
}
