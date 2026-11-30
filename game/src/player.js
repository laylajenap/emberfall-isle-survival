// Emberfall Isle — the survivor. One job: the player's body, needs and inventory:
// movement, hunger and health, gathering swings, eating, and the five-slot pack.
import {
  AXE_COOLDOWN, BERRY_HUNGER, FIRE_HEAL_PER_SEC, FIRE_RADIUS, GATHER_RANGE,
  HUNGER_SECONDS, MEAL_HEAL, MEAL_HUNGER, PLAYER_RADIUS, PLAYER_SPEED,
  STARVE_DPS,
} from './config.js';
import { hitNode, nearestFire, nearestNode } from './world.js';

export const SLOT_ORDER = ['wood', 'stone', 'berry', 'torch', 'meal'];
export const SLOT_LABEL = {
  wood: 'WOOD', stone: 'STONE', berry: 'BERRY', torch: 'TORCH', meal: 'MEAL',
};

export function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, dir: 1, moving: false,
    hp: 100, hunger: 100, torchLit: false,
    swing: 0, swingT: 0, swingCooldown: 0, hurtT: 0,
    inv: { wood: 0, stone: 0, berry: 0, torch: 0, meal: 0 },
  };
}

export function movePlayer(player, input, dt, collideFn) {
  let mx = 0; let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my);
  player.moving = len > 0;
  if (len > 0) {
    mx /= len; my /= len;
    if (mx !== 0) player.dir = mx > 0 ? 1 : -1;
    const next = collideFn(player.x + mx * PLAYER_SPEED * dt, player.y + my * PLAYER_SPEED * dt, PLAYER_RADIUS);
    player.x = next.x; player.y = next.y;
  }
  if (player.swingCooldown > 0) player.swingCooldown -= dt;
  if (player.swingT > 0) player.swingT -= dt;
  if (player.hurtT > 0) player.hurtT -= dt;
}

// One axe swing: gather the nearest node in range, or swipe at a wolf.
export function swingAxe(state) {
  const p = state.player;
  if (p.swingCooldown > 0 || state.over) return;
  p.swingCooldown = AXE_COOLDOWN;
  p.swingT = 0.22;
  p.swing = Math.atan2(state.mouse.wy - p.y, state.mouse.wx - p.x);
  const near = nearestNode(state.world, p.x, p.y, GATHER_RANGE);
  if (near) {
    const got = hitNode(near.node);
    if (got) {
      p.inv[got] += 1;
      state.stats.gathered += 1;
      state.floats.push({ x: near.node.x, y: near.node.y - 34, text: `+1 ${SLOT_LABEL[got]}`, t: 0, color: '#ffe9a8' });
      state.lastGather = got;
    }
    return;
  }
  // No node in reach: the swing can still drive a wolf back.
  for (const w of state.wolves) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < 92) {
      w.hp -= 1;
      w.fleeing = true; w.fleeT = 1.6;
      state.floats.push({ x: w.x, y: w.y - 30, text: 'HIT!', t: 0, color: '#ffb3a0' });
      if (w.hp <= 0) {
        w.dead = true;
        state.stats.wolvesDown += 1;
        state.floats.push({ x: w.x, y: w.y - 52, text: 'WOLF DRIVEN OFF', t: 0, color: '#ffe9a8' });
        addMessage(state, 'Wolf driven off! The pack keeps its distance… for now.');
      }
    }
  }
}

// Hunger and health tick: hunger always falls; fire heals; starvation hurts.
export function tickNeeds(state, dt) {
  const p = state.player;
  const nearFire = nearestFire(state.world, p.x, p.y);
  const warm = nearFire && nearFire.d < FIRE_RADIUS;
  const drain = warm ? 0.55 : 1;
  p.hunger = Math.max(0, p.hunger - (100 / HUNGER_SECONDS) * drain * dt);
  if (p.hunger <= 0) p.hp = Math.max(0, p.hp - STARVE_DPS * dt);
  if (warm && p.hp > 0) p.hp = Math.min(100, p.hp + FIRE_HEAL_PER_SEC * dt);
  if (p.hp <= 0 && !state.over) {
    state.over = true;
    state.overReason = p.hunger <= 0
      ? 'Starved on Emberfall Isle.'
      : 'The wolves of Emberfall Isle got you.';
  }
}

export function eatSlot(state, slot) {
  const p = state.player;
  if (slot === 'berry' && p.inv.berry > 0) {
    p.inv.berry -= 1;
    p.hunger = Math.min(100, p.hunger + BERRY_HUNGER);
    state.floats.push({ x: p.x, y: p.y - 40, text: `+${BERRY_HUNGER} HUNGER`, t: 0, color: '#ffb347' });
    return true;
  }
  if (slot === 'meal' && p.inv.meal > 0) {
    p.inv.meal -= 1;
    p.hunger = Math.min(100, p.hunger + MEAL_HUNGER);
    p.hp = Math.min(100, p.hp + MEAL_HEAL);
    state.floats.push({ x: p.x, y: p.y - 40, text: `+${MEAL_HUNGER} HUNGER  +${MEAL_HEAL} HP`, t: 0, color: '#ffb347' });
    return true;
  }
  if (slot === 'torch' && p.inv.torch > 0 && !p.torchLit) {
    p.inv.torch -= 1;
    p.torchLit = true;
    addMessage(state, 'Torch lit — its light keeps the wolves at bay.');
    return true;
  }
  return false;
}

export function addMessage(state, text) {
  state.msgs.push({ text, t: 0 });
  if (state.msgs.length > 3) state.msgs.shift();
}
