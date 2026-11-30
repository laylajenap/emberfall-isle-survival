// Emberfall Isle — the game itself. One job: own the state, run the loop, wire
// input to the world, and decide the objective, the wolf pressure and the win.
import { VIEW_H, VIEW_W, WIN_DAY } from './config.js';
import { mulberry32 } from './random.js';
import { generateIsland, collide, nearestFire, regrowAtDawn } from './world.js';
import { createPlayer, eatSlot, movePlayer, swingAxe, tickNeeds, addMessage } from './player.js';
import { spawnWolf, updateWolves, wolvesLeaveAtDawn } from './enemies.js';
import { craft } from './crafting.js';
import { createWeather, isNight, tickClock, updateWeather } from './weather.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function createState(seed) {
  const rng = mulberry32(seed);
  const state = {
    seed, rng,
    ctx, canvas,
    day: 1, clock: 600, // start 10:00 on day one
    phase: 'title', // title | play | craft
    over: false, overReason: '',
    player: createPlayer(120, 80),
    world: generateIsland(rng),
    wolves: [],
    weather: createWeather(rng),
    cam: { x: 120, y: 80 },
    mouse: { sx: 0, sy: 0, wx: 120, wy: 80 },
    msgs: [{ text: 'Welcome to Emberfall Isle — gather before dark!', t: 0 }],
    floats: [],
    stats: { gathered: 0, built: 0, wolvesDown: 0 },
    objective: 'Gather wood & stone — build up before dark',
    animT: 0, elapsed: 0,
    spawnT: 9, shot: null, lastGather: null,
    craftBarRects: [], invRects: [],
  };
  // The first campfire is already burning: the isle provides, barely.
  const fire = { x: -40, y: -30, fuel: 100, lit: true, born: 0 };
  state.world.fires.push(fire);
  return state;
}

function currentObjective(state) {
  if (state.over) return state.objective;
  const p = state.player;
  if (isNight(state.clock)) {
    if (state.weather.storm) return 'Storm! Keep the fire burning through the night';
    return 'Survive the night — stay in the firelight!';
  }
  if (p.hunger < 35) return 'You are hungry — eat berries (keys 1-5) or cook a meal';
  if (state.world.fires.length === 0) return 'Build a campfire (Q) — night is coming';
  if (state.day === 1 && state.stats.built === 0) return 'Gather wood & stone — build up before dark';
  return 'Gather, craft, eat — the next night is always coming';
}

function update(state, dt) {
  state.animT += dt;
  if (state.phase === 'title' || state.over) {
    // The island still breathes behind the title and end screens.
    updateWeather(state, dt);
    return;
  }
  if (state.shot) {
    // Screenshot mode: freeze the clock, the needs and the wolves; only the
    // fire, the rain and the lightning keep moving. Floating pickups hold
    // still so the moment stays readable in the still image.
    updateWeather(state, dt);
    if (state.shot === 'storm') state.weather.flash = 0.45 + 0.3 * Math.sin(state.animT * 3);
    return;
  }
  state.elapsed += dt;
  const clockEvent = tickClock(state, dt);
  if (clockEvent === 'dawn') {
    regrowAtDawn(state.world, state.rng);
    wolvesLeaveAtDawn(state);
    if (state.day >= WIN_DAY) {
      state.over = true;
      state.overReason = 'Five nights survived. Emberfall Isle is yours.';
      return;
    }
    addMessage(state, `Day ${state.day} — the isle regrows. Gather while the sun is up.`);
  }
  updateWeather(state, dt);
  // Campfire fuel burns down; an unlit fire is just cold stones.
  for (const f of state.world.fires) {
    if (!f.lit) continue;
    f.fuel -= dt * (100 / 200);
    if (f.fuel <= 0) { f.fuel = 0; f.lit = false; addMessage(state, 'A campfire went out! Feed it wood (F) while it burns.'); }
  }
  // Wolf pressure rises after dusk and with each passing day.
  if (isNight(state.clock)) {
    state.spawnT -= dt;
    const cap = 2 + state.day;
    const interval = Math.max(6, 15 - state.day);
    if (state.spawnT <= 0 && state.wolves.length < cap) {
      spawnWolf(state);
      state.spawnT = interval;
      if (state.wolves.length === 1) addMessage(state, 'Something moves in the dark… wolves!');
    }
  }
  updateWolves(state, dt);
  movePlayer(state.player, state.input, dt, (x, y, r) => collide(state.world, x, y, r));
  tickNeeds(state, dt);
  // Camera eases after the survivor so danger enters the frame first.
  state.cam.x += (state.player.x - state.cam.x) * Math.min(1, dt * 5);
  state.cam.y += (state.player.y - state.cam.y) * Math.min(1, dt * 5);
  for (const f of state.floats) f.t += dt;
  state.floats = state.floats.filter((f) => f.t < 1.1);
  for (const m of state.msgs) m.t += dt;
  state.msgs = state.msgs.filter((m) => m.t < 7);
  state.objective = currentObjective(state);
}

function handleKey(state, code) {
  const p = state.player;
  if (state.phase === 'title') return;
  if (state.over) {
    if (code === 'KeyR') restart();
    return;
  }
  if (code === 'KeyC') {
    state.phase = state.phase === 'craft' ? 'play' : 'craft';
    return;
  }
  if (state.phase === 'craft') {
    if (code === 'KeyQ') craft(state, 'campfire');
    if (code === 'KeyZ') craft(state, 'fence');
    if (code === 'KeyT') craft(state, 'torch');
    if (code === 'KeyR') craft(state, 'meal');
    return;
  }
  if (code === 'KeyE' || code === 'Space') swingAxe(state);
  else if (code === 'KeyQ') craft(state, 'campfire');
  else if (code === 'KeyZ') craft(state, 'fence');
  else if (code === 'KeyT') craft(state, 'torch');
  else if (code === 'KeyR') craft(state, 'meal');
  else if (code === 'KeyF') {
    const near = nearestFire(state.world, p.x, p.y);
    if (near && near.d < 130 && p.inv.wood > 0 && near.fire.lit) {
      p.inv.wood -= 1;
      near.fire.fuel = Math.min(100, near.fire.fuel + 40);
      addMessage(state, 'Fed the fire (+40 fuel).');
    } else if (near && near.d < 130 && !near.fire.lit && p.inv.wood > 0) {
      p.inv.wood -= 1;
      near.fire.lit = true;
      near.fire.fuel = 40;
      addMessage(state, 'The campfire roars back to life!');
    }
  } else if (code === 'Digit1') eatSlot(state, 'wood');
  else if (code === 'Digit2') eatSlot(state, 'stone');
  else if (code === 'Digit3') eatSlot(state, 'berry');
  else if (code === 'Digit4') eatSlot(state, 'torch');
  else if (code === 'Digit5') eatSlot(state, 'meal');
}

function handleClick(state, sx, sy) {
  if (state.phase === 'title') {
    state.phase = 'play';
    addMessage(state, 'Day 1 — Chop wood and stone before nightfall!');
    return;
  }
  if (state.over) return;
  if (state.phase === 'craft') {
    state.phase = 'play';
    return;
  }
  // Inventory slots: eat or light.
  for (const r of state.invRects) {
    if (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h) {
      eatSlot(state, r.slot);
      return;
    }
  }
  // Craft bar buttons.
  for (const r of state.craftBarRects) {
    if (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h) {
      craft(state, r.id);
      return;
    }
  }
  // Anywhere else: swing the axe at the world.
  state.mouse.wx = state.cam.x + sx - VIEW_W / 2;
  state.mouse.wy = state.cam.y + sy - VIEW_H / 2;
  swingAxe(state);
}

let current = null;

function restart() {
  const seed = current ? current.seed : 7;
  current = createState(seed);
  current.input = state_input;
  if (current.shot) applyShot(current, current.shot);
  window.__emberfall = current;
}

let state_input = null;

function boot() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || 7);
  const shot = params.get('shot');
  state_input = createInput(canvas);
  current = createState(seed);
  current.input = state_input;
  window.__emberfall = current;
  if (shot) applyShot(current, shot);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const input = state_input;
    // Mouse world position follows the camera every frame.
    current.mouse.sx = input.mouse.sx;
    current.mouse.sy = input.mouse.sy;
    current.mouse.wx = current.cam.x + input.mouse.sx - VIEW_W / 2;
    current.mouse.wy = current.cam.y + input.mouse.sy - VIEW_H / 2;
    if (input.keyPressed) {
      handleKey(current, input.keyPressed);
      input.keyPressed = null;
    }
    if (input.clicked) {
      handleClick(current, input.clicked.sx, input.clicked.sy);
      input.clicked = null;
    }
    update(current, dt);
    render(current);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
