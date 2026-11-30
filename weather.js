// Emberfall Isle — sky and weather. One job: the day-night clock, how dark it is,
// and the rainstorms that roll in off the sea with lightning.
import { DAWN_MIN, DAY_MINUTES, DAY_SECONDS, DUSK_MIN } from './config.js';

export function createWeather(rng) {
  return {
    storm: false, stormT: 0, nextStormIn: 45 + rng() * 45,
    intensity: 0, flash: 0, nextFlashIn: 0, drops: [],
  };
}

// Advance the clock. Returns 'dawn' when a new day begins.
export function tickClock(state, dt) {
  const before = state.clock;
  state.clock += (DAY_MINUTES / DAY_SECONDS) * dt;
  if (state.clock >= DAY_MINUTES) {
    state.clock -= DAY_MINUTES;
    state.day += 1;
    return 'dawn';
  }
  if (before < DAWN_MIN && state.clock >= DAWN_MIN) return 'dawn';
  return null;
}

export function isNight(clock) {
  return clock >= DUSK_MIN || clock < DAWN_MIN;
}

// 0 = full daylight, 1 = deepest night. Dawn and dusk blend over an hour.
export function darkness(clock) {
  if (clock >= 420 && clock < 1080) return 0;
  if (clock >= 1080 && clock < DUSK_MIN) return (clock - 1080) / 60 * 0.45;
  if (clock >= DUSK_MIN || clock < 240) return 1;
  if (clock >= 240 && clock < 420) return 1 - (clock - 240) / 180;
  return 0;
}

export function clockText(clock) {
  const h = Math.floor(clock / 60);
  const m = Math.floor(clock % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function daypart(clock) {
  if (clock < 300) return 'NIGHT';
  if (clock < 420) return 'DAWN';
  if (clock < 1080) return 'DAY';
  if (clock < 1170) return 'DUSK';
  return 'NIGHT';
}

export function updateWeather(state, dt) {
  const w = state.weather;
  if (w.flash > 0) w.flash = Math.max(0, w.flash - dt * 2.2);
  if (!w.storm) {
    w.nextStormIn -= dt;
    if (w.nextStormIn <= 0) {
      w.storm = true;
      w.stormT = 16 + state.rng() * 10;
      w.intensity = 1;
      w.nextFlashIn = 2 + state.rng() * 3;
    }
  } else {
    w.stormT -= dt;
    w.nextFlashIn -= dt;
    if (w.nextFlashIn <= 0) {
      w.flash = 1;
      w.nextFlashIn = 3 + state.rng() * 4;
    }
    if (w.stormT <= 0) {
      w.storm = false;
      w.nextStormIn = 50 + state.rng() * 50;
      w.intensity = 0;
    }
  }
  // Rain streaks fall while a storm runs, and fade out after it.
  const target = w.storm ? 90 : 0;
  const want = Math.round(target * (w.storm ? 1 : 0));
  while (w.drops.length < want) {
    w.drops.push({
      x: state.rng() * 1280, y: state.rng() * 720,
      v: 520 + state.rng() * 260, len: 14 + state.rng() * 14,
    });
  }
  for (const d of w.drops) {
    d.y += d.v * dt;
    d.x += d.v * dt * 0.22;
    if (d.y > 730) { d.y = -20; d.x = state.rng() * 1280; }
    if (d.x > 1300) d.x = -20;
  }
  if (!w.storm && w.drops.length > 0) w.drops.length = Math.max(0, w.drops.length - 3);
}
