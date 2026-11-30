// Emberfall Isle — the night threat. One job: the wolves. They spawn after dusk,
// stalk the survivor, fear campfire light and torches, bite when close, and
// chew through fences that stand between them and their prey.
import {
  PLAYER_RADIUS, WOLF_BITE_COOLDOWN, WOLF_BITE_DAMAGE, WOLF_FEAR_RADIUS,
  WOLF_HP, WOLF_SPEED,
} from './config.js';
import { insideFireGlow } from './world.js';
import { addMessage } from './player.js';

export function createWolf(x, y) {
  return {
    x, y, hp: WOLF_HP, biteT: 0, fleeing: false, fleeT: 0,
    circling: 0, dead: false, step: Math.random() * Math.PI * 2,
  };
}

// Spawn one wolf at the edge of sight, in a random direction from the player.
export function spawnWolf(state) {
  const angle = state.rng() * Math.PI * 2;
  const dist = 640 + state.rng() * 160;
  const x = state.player.x + Math.cos(angle) * dist;
  const y = state.player.y + Math.sin(angle) * dist;
  state.wolves.push(createWolf(x, y));
  state.wolves[state.wolves.length - 1].step = angle;
}

export function updateWolves(state, dt) {
  const p = state.player;
  for (const w of state.wolves) {
    if (w.dead) continue;
    if (w.biteT > 0) w.biteT -= dt;
    if (w.fleeT > 0) {
      w.fleeT -= dt;
      const away = Math.atan2(w.y - p.y, w.x - p.x);
      w.x += Math.cos(away) * WOLF_SPEED * 1.35 * dt;
      w.y += Math.sin(away) * WOLF_SPEED * 1.35 * dt;
      if (w.fleeT <= 0) w.fleeing = false;
      continue;
    }
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    const inGlow = insideFireGlow(state.world, w.x, w.y, WOLF_FEAR_RADIUS);
    const torchScare = p.torchLit && d < 150;
    if (inGlow || torchScare) {
      // Circle the light's edge, looking for an opening.
      w.circling += dt;
      const ang = Math.atan2(w.y - p.y, w.x - p.x) + dt * 0.55;
      const hold = (inGlow ? WOLF_FEAR_RADIUS + 26 : 165);
      const tx = p.x + Math.cos(ang) * hold;
      const ty = p.y + Math.sin(ang) * hold;
      w.x += (tx - w.x) * Math.min(1, dt * 2.2);
      w.y += (ty - w.y) * Math.min(1, dt * 2.2);
      // A fence in the way gets chewed while the wolf circles.
      chewFence(state, w, dt);
      continue;
    }
    // Close in, then bite.
    if (d > PLAYER_RADIUS + 26) {
      const ang = Math.atan2(p.y - w.y, p.x - w.x);
      const nx = w.x + Math.cos(ang) * WOLF_SPEED * dt;
      const ny = w.y + Math.sin(ang) * WOLF_SPEED * dt;
      const blocked = fenceBlocks(state, w.x, w.y, nx, ny);
      if (!blocked) { w.x = nx; w.y = ny; }
      else chewFence(state, w, dt);
    } else if (w.biteT <= 0 && !state.over) {
      w.biteT = WOLF_BITE_COOLDOWN;
      p.hp = Math.max(0, p.hp - WOLF_BITE_DAMAGE);
      p.hurtT = 0.4;
      state.floats.push({ x: p.x, y: p.y - 44, text: `-${WOLF_BITE_DAMAGE} HP`, t: 0, color: '#ff6b5e' });
      if (p.hp <= 0) {
        state.over = true;
        state.overReason = 'The wolves of Emberfall Isle got you.';
      }
    }
  }
  state.wolves = state.wolves.filter((w) => !w.dead && Math.hypot(w.x - p.x, w.y - p.y) < 1600);
}

// A fence segment blocks a wolf step; returns true when the step is blocked.
function fenceBlocks(state, x0, y0, x1, y1) {
  for (const f of state.world.fences) {
    if (Math.hypot(f.x - x1, f.y - y1) < 30) return true;
  }
  return false;
}

function chewFence(state, wolf, dt) {
  for (const f of state.world.fences) {
    if (Math.hypot(f.x - wolf.x, f.y - wolf.y) < 46) {
      f.hp -= 14 * dt;
      if (f.hp <= 0) {
        state.world.fences = state.world.fences.filter((g) => g !== f);
        addMessage(state, 'A wolf tore down a fence!');
      }
      return;
    }
  }
}

// At dawn the pack melts back into the pines.
export function wolvesLeaveAtDawn(state) {
  if (state.wolves.length > 0) {
    addMessage(state, `Dawn breaks — the wolves retreat. Day ${state.day} begins.`);
  }
  state.wolves = [];
}
