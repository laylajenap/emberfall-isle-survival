// Emberfall Isle — making things. One job: the four recipes (campfire, fence,
// torch, cooked meal), what each costs, where it lands, and whether the
// survivor can afford it right now.
import {
  COST_CAMPFIRE, COST_FENCE, COST_MEAL, COST_TORCH,
} from './config.js';
import { addCampfire, addFence, nearestFire } from './world.js';
import { addMessage } from './player.js';

export const RECIPES = [
  {
    id: 'campfire', name: 'CAMPFIRE', cost: COST_CAMPFIRE, key: 'Q',
    desc: 'Light + warmth. Heals you, scares wolves.',
  },
  {
    id: 'fence', name: 'WOOD FENCE', cost: COST_FENCE, key: 'Z',
    desc: 'Blocks wolves. They chew through it.',
  },
  {
    id: 'torch', name: 'TORCH', cost: COST_TORCH, key: 'T',
    desc: 'Carry light with you. Press 4 to light it.',
  },
  {
    id: 'meal', name: 'COOKED MEAL', cost: COST_MEAL, key: 'R',
    desc: 'Needs a campfire nearby. +48 hunger, +12 HP.',
  },
];

export function costText(cost) {
  return Object.entries(cost)
    .map(([k, v]) => `${v} ${k.toUpperCase()}`)
    .join(' + ');
}

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}

export function payCost(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

// Craft by recipe id. Returns true when something was made.
export function craft(state, id) {
  const p = state.player;
  const recipe = RECIPES.find((r) => r.id === id);
  if (!recipe || state.over) return false;
  if (id === 'meal') {
    const near = nearestFire(state.world, p.x, p.y);
    if (!near || near.d > 130) {
      addMessage(state, 'Cooking needs a lit campfire nearby.');
      return false;
    }
  }
  if (!canAfford(p.inv, recipe.cost)) {
    addMessage(state, `Not enough for ${recipe.name}: need ${costText(recipe.cost)}.`);
    return false;
  }
  payCost(p.inv, recipe.cost);
  if (id === 'campfire') {
    const a = p.dir >= 0 ? 0 : Math.PI;
    addCampfire(state.world, p.x + Math.cos(a) * 52, p.y + 30);
    addMessage(state, 'Campfire built! Its light and warmth keep the night back.');
  } else if (id === 'fence') {
    const a = Math.atan2(state.mouse.wy - p.y, state.mouse.wx - p.x);
    addFence(state.world, p.x + Math.cos(a) * 56, p.y + Math.sin(a) * 56);
    addMessage(state, 'Fence raised. Wolves will have to chew through it.');
  } else if (id === 'torch') {
    p.inv.torch += 1;
    addMessage(state, 'Torch crafted. Press 4 to light it at night.');
  } else if (id === 'meal') {
    p.inv.meal += 1;
    addMessage(state, 'Meal cooked over the fire. Smells like survival.');
  }
  state.stats.built += 1;
  return true;
}
