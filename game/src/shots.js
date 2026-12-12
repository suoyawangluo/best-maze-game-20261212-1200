// Deterministic showcase states for screenshots: each one is a real
// mid-run position reached by exploring along the maze's own solution,
// with the timer, steps, oil and map exactly as a player would leave
// them. They double as a quick visual regression check.
import { keyOf } from "./maze.js";

export function exploreAround(world, cx, cy, radius) {
  for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
      if (x < 0 || y < 0 || x >= world.maze.cols || y >= world.maze.rows) continue;
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= radius) {
        world.explored.add(keyOf(x, y));
      }
    }
  }
}

function exploreAlongSolution(world, fraction, radius) {
  const path = world.solution;
  const upto = Math.max(1, Math.floor(path.length * fraction));
  for (let i = 0; i < upto; i += 2) {
    exploreAround(world, path[i].x + 0.5, path[i].y + 0.5, radius);
  }
  return path[Math.min(path.length - 1, upto)];
}

function placePlayer(world, cell) {
  world.player.x = cell.x + 0.5;
  world.player.y = cell.y + 0.5;
  world.player.tileX = cell.x;
  world.player.tileY = cell.y;
}

export function applyShot(world, shot) {
  world.frozen = true;
  if (shot === "cover") {
    // Deep into depth 2: gate opened with the sun-key, map two thirds
    // filled, exit in lantern range, a sentry closing in.
    const cell = exploreAlongSolution(world, 0.86, 4.6);
    if (world.gate) world.gate.open = true;
    world.hasKey = true;
    if (world.sunKey) world.sunKey.taken = true;
    placePlayer(world, cell);
    exploreAround(world, world.maze.exit.x + 0.5, world.maze.exit.y + 0.5, 4.2);
    world.time = 84.2;
    world.steps = 231;
    world.oil = 58;
    world.gemsFound = Math.min(6, world.gems.length);
    world.gems.forEach((g, i) => { if (i < world.gemsFound) g.taken = true; });
    world.chalkLeft = 9;
    const path = world.solution;
    [0.3, 0.55, 0.78].forEach((f) => {
      const c = path[Math.floor(path.length * f)];
      world.chalk.set(keyOf(c.x, c.y), true);
    });
    world.flares.push({ x: cell.x + 2, y: cell.y - 1, until: performance.now() + 60000 });
    world.flaresLeft = 2;
    if (world.sentries[0]) {
      world.sentries[0].x = cell.x + 2.5;
      world.sentries[0].y = cell.y + 1.5;
    }
    world.message = "Gate open — the dawn portal is close. Sentry behind you!";
  } else if (shot === "map") {
    // Mid-exploration: the map is half drawn, key still missing.
    const cell = exploreAlongSolution(world, 0.45, 4.4);
    placePlayer(world, cell);
    if (world.sunKey) exploreAround(world, world.sunKey.x + 0.5, world.sunKey.y + 0.5, 2.5);
    world.time = 52.7;
    world.steps = 148;
    world.oil = 71;
    world.gemsFound = Math.min(3, world.gems.length);
    world.gems.forEach((g, i) => { if (i < world.gemsFound) g.taken = true; });
    world.message = "The map fills as you go — chalk marks your dead ends.";
  } else if (shot === "gate") {
    // At the locked gate, sun-key in hand, sentry on patrol.
    exploreAlongSolution(world, 0.62, 4.6);
    if (world.gate) {
      const before = world.solution[Math.max(0, Math.floor(world.solution.length * 0.6) - 3)];
      placePlayer(world, before);
      exploreAround(world, world.gate.x + 0.5, world.gate.y + 0.5, 4.5);
    }
    world.hasKey = true;
    if (world.sunKey) world.sunKey.taken = true;
    world.time = 67.4;
    world.steps = 186;
    world.oil = 64;
    world.gemsFound = Math.min(4, world.gems.length);
    world.gems.forEach((g, i) => { if (i < world.gemsFound) g.taken = true; });
    if (world.sentries[0] && world.gate) {
      world.sentries[0].x = world.gate.x - 2.5;
      world.sentries[0].y = world.gate.y + 2.5;
    }
    world.message = "Sun-key in hand — touch the gate to open it.";
  } else if (shot === "win") {
    // Standing in the portal light with the depth cleared.
    exploreAlongSolution(world, 1, 4.8);
    if (world.gate) world.gate.open = true;
    world.hasKey = true;
    if (world.sunKey) world.sunKey.taken = true;
    placePlayer(world, world.maze.exit);
    world.time = 96.8;
    world.steps = 264;
    world.oil = 47;
    world.gemsFound = Math.min(8, world.gems.length);
    world.gems.forEach((g, i) => { if (i < world.gemsFound) g.taken = true; });
    world.state = "cleared";
  }
  return world;
}
