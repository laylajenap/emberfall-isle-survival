// Emberfall Isle — staged scenes for screenshots. One job: given a fresh game,
// arrange each of the four named shots (day gathering, night wolves, crafting,
// storm) so the game renders exactly that moment, frozen in time.
import { addCampfire, addFence } from './world.js';
import { spawnWolf } from './enemies.js';

// The four shots, in the order they are handed in (first by name is the cover).
export const SHOT_NAMES = ['start', 'night', 'craft', 'storm'];

export function applyShot(state, name) {
  state.shot = name;
  state.phase = 'play';
  // Staged scenes carry exactly one campfire: the one this shot places.
  state.world.fires = [];
  const p = state.player;
  if (name === 'start') {
    // Cover: bright morning, survivor chopping a pine by a lit campfire.
    state.clock = 630; // 10:30
    state.day = 1;
    p.x = 30; p.y = 60;
    p.inv = { wood: 8, stone: 5, berry: 4, torch: 0, meal: 0 };
    p.hp = 96; p.hunger = 88;
    const fire = addCampfire(state.world, -60, 30);
    fire.fuel = 90;
    const tree = state.world.trees[0];
    tree.x = 110; tree.y = 10;
    p.swingT = 0.2;
    p.swing = Math.atan2(tree.y - p.y, tree.x - p.x);
    state.floats.push({ x: tree.x, y: tree.y - 40, text: '+1 WOOD', t: 0.1, color: '#ffe9a8' });
    state.msgs = [{ text: 'Day 1 — Chop wood and stone before nightfall!', t: 0 }];
    state.objective = 'Gather wood & stone — build up before dark';
  } else if (name === 'night') {
    // Night: torch lit, three wolves circling the campfire's glow.
    state.clock = 1395; // 23:15
    state.day = 1;
    p.x = 0; p.y = 40;
    p.inv = { wood: 6, stone: 2, berry: 3, torch: 1, meal: 1 };
    p.hp = 82; p.hunger = 64;
    p.torchLit = true;
    const fire = addCampfire(state.world, -40, -20);
    fire.fuel = 70;
    addFence(state.world, 150, 120);
    addFence(state.world, 210, 110);
    const spots = [[-320, -180], [330, -120], [260, 260]];
    for (const [x, y] of spots) {
      const w = spawnWolf(state);
      state.wolves[state.wolves.length - 1].x = x;
      state.wolves[state.wolves.length - 1].y = y;
    }
    state.msgs = [{ text: 'Night 1 — Wolves! Stay inside the firelight!', t: 0 }];
    state.objective = 'Survive the night — stay in the firelight!';
  } else if (name === 'craft') {
    // Crafting: the panel open, a fenced camp with a fire, a full pack.
    state.clock = 840; // 14:00
    state.day = 2;
    p.x = -40; p.y = 90;
    p.inv = { wood: 12, stone: 8, berry: 6, torch: 1, meal: 2 };
    p.hp = 100; p.hunger = 92;
    const fire = addCampfire(state.world, -120, 20);
    fire.fuel = 85;
    addFence(state.world, 60, -60);
    addFence(state.world, 130, -40);
    addFence(state.world, 190, 10);
    addFence(state.world, 150, 90);
    state.phase = 'craft';
    state.msgs = [{ text: 'Campfire built! Now raise fences before dusk.', t: 0 }];
    state.objective = 'Craft: campfire, fences, torch, cooked meals';
  } else if (name === 'storm') {
    // Storm: dusk rain, lightning, a fenced camp and a wolf at the treeline.
    state.clock = 1130; // 18:50, deep dusk
    state.day = 3;
    p.x = -20; p.y = 70;
    p.inv = { wood: 9, stone: 4, berry: 5, torch: 1, meal: 1 };
    p.hp = 74; p.hunger = 58;
    p.torchLit = true;
    const fire = addCampfire(state.world, -110, 0);
    fire.fuel = 60;
    addFence(state.world, 80, -70);
    addFence(state.world, 160, -50);
    addFence(state.world, 220, 0);
    addFence(state.world, 180, 80);
    state.weather.storm = true;
    state.weather.stormT = 20;
    state.weather.intensity = 1;
    state.weather.flash = 0.7;
    const w = spawnWolf(state);
    state.wolves[state.wolves.length - 1].x = 380;
    state.wolves[state.wolves.length - 1].y = -140;
    state.msgs = [{ text: '⛈ Storm rolling in — the pack hunts in the rain!', t: 0 }];
    state.objective = 'Storm! Keep the fire burning through the night';
  }
  state.cam.x = p.x;
  state.cam.y = p.y;
}
