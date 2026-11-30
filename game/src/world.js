// Emberfall Isle — the island itself. One job: generate the procedural island
// (trees, rocks, berry bushes, grass tufts, beach and sea) and own every rule
// about gathering nodes, campfires and fences placed on it.
import {
  BUSH_COUNT, BUSH_HITS, GRASS_RADIUS, GRASS_TUFTS, ROCK_COUNT, ROCK_HITS,
  TREE_COUNT, TREE_HITS, WORLD_RADIUS,
} from './config.js';
import { pointInDisc, range } from './random.js';

export function generateIsland(rng) {
  const world = { trees: [], rocks: [], bushes: [], fires: [], fences: [], tufts: [] };
  for (let i = 0; i < TREE_COUNT; i++) {
    const p = pointInDisc(rng, GRASS_RADIUS - 90);
    world.trees.push({
      kind: 'tree', x: p.x, y: p.y, hits: TREE_HITS, maxHits: TREE_HITS,
      size: range(rng, 0.85, 1.3), sway: rng() * Math.PI * 2, alive: true,
    });
  }
  for (let i = 0; i < ROCK_COUNT; i++) {
    const p = pointInDisc(rng, GRASS_RADIUS - 60);
    world.rocks.push({
      kind: 'rock', x: p.x, y: p.y, hits: ROCK_HITS, maxHits: ROCK_HITS,
      size: range(rng, 0.8, 1.35), rot: rng() * Math.PI, alive: true,
    });
  }
  for (let i = 0; i < BUSH_COUNT; i++) {
    const p = pointInDisc(rng, GRASS_RADIUS - 70);
    world.bushes.push({
      kind: 'bush', x: p.x, y: p.y, hits: BUSH_HITS, maxHits: BUSH_HITS,
      size: range(rng, 0.9, 1.25), alive: true,
    });
  }
  for (let i = 0; i < GRASS_TUFTS; i++) {
    const p = pointInDisc(rng, GRASS_RADIUS - 20);
    world.tufts.push({ x: p.x, y: p.y, s: range(rng, 0.6, 1.4), hue: rng() });
  }
  return world;
}

// Every living gatherable node, nearest first from (x, y).
export function nodesNear(world, x, y, maxDist) {
  const all = [...world.trees, ...world.rocks, ...world.bushes];
  return all
    .filter((n) => n.alive)
    .map((n) => ({ node: n, d: Math.hypot(n.x - x, n.y - y) }))
    .filter((e) => e.d <= maxDist)
    .sort((a, b) => a.d - b.d);
}

export function nearestNode(world, x, y, maxDist) {
  const list = nodesNear(world, x, y, maxDist);
  return list.length ? list[0] : null;
}

// A node hit by the axe: returns what the player picked up, or null.
export function hitNode(node) {
  if (!node.alive) return null;
  node.hits -= 1;
  if (node.hits <= 0) node.alive = false;
  if (node.kind === 'tree') return 'wood';
  if (node.kind === 'rock') return 'stone';
  return 'berry';
}

// Dawn regrows a share of the spent nodes so day two is playable.
export function regrowAtDawn(world, rng) {
  for (const list of [world.trees, world.rocks, world.bushes]) {
    for (const n of list) {
      if (!n.alive && rng() < 0.55) { n.alive = true; n.hits = n.maxHits; }
    }
  }
}

export function addCampfire(world, x, y) {
  const fire = { x, y, fuel: 100, lit: true, born: 0 };
  world.fires.push(fire);
  return fire;
}

export function addFence(world, x, y) {
  const fence = { x, y, hp: 30, maxHp: 30 };
  world.fences.push(fence);
  return fence;
}

// The closest lit campfire to (x, y), or null.
export function nearestFire(world, x, y) {
  let best = null; let bestD = Infinity;
  for (const f of world.fires) {
    if (!f.lit) continue;
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < bestD) { bestD = d; best = f; }
  }
  return best ? { fire: best, d: bestD } : null;
}

// True when (x, y) is inside the glow of any lit campfire.
export function insideFireGlow(world, x, y, radius) {
  for (const f of world.fires) {
    if (f.lit && Math.hypot(f.x - x, f.y - y) < radius) return true;
  }
  return false;
}

// Keep a walker inside the island and out of solid nodes and fences.
export function collide(world, x, y, radius) {
  const r = Math.hypot(x, y);
  if (r > WORLD_RADIUS - 30) {
    const s = (WORLD_RADIUS - 30) / r;
    x *= s; y *= s;
  }
  const solids = [...world.trees, ...world.rocks].filter((n) => n.alive);
  for (const n of solids) {
    const d = Math.hypot(n.x - x, n.y - y);
    const min = radius + 20 * n.size;
    if (d < min && d > 0.01) {
      const push = (min - d) / d;
      x += (x - n.x) * push; y += (y - n.y) * push;
    }
  }
  for (const f of world.fences) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < radius + 16 && d > 0.01) {
      const push = (radius + 16 - d) / d;
      x += (x - f.x) * push; y += (y - f.y) * push;
    }
  }
  return { x, y };
}
