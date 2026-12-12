// World construction: one depth of the maze with its key, gate, gems,
// oil flasks and patrolling sentries placed with intent, not at random.
// The sun-key hides in a dead end on the start side of the gate, gems
// reward detours, and sentries patrol the solution route so the direct
// line is never free.
import { LEVELS, START_CHALK, START_FLARES } from "./config.js";
import { GATE, FLOOR, generateMaze, findPath, floorTiles, deadEnds, distance, keyOf } from "./maze.js";
import { shuffle } from "./random.js";

export function createWorld(levelIndex, seed) {
  const level = LEVELS[levelIndex];
  const maze = generateMaze(level.cols, level.rows, seed + levelIndex * 7919);
  const rng = maze.rng;
  const solution = findPath(maze, maze.start, maze.exit, false);

  // The gate sits on the solution route about three fifths of the way,
  // from depth 2 on. Depth 1 teaches movement, map and oil first.
  let gate = null;
  if (levelIndex >= 1 && solution.length > 12) {
    const spot = solution[Math.floor(solution.length * 0.6)];
    maze.tiles[spot.y * maze.cols + spot.x] = GATE;
    gate = { x: spot.x, y: spot.y, open: false };
  }

  const taken = new Set([keyOf(maze.start.x, maze.start.y), keyOf(maze.exit.x, maze.exit.y)]);
  if (gate) taken.add(keyOf(gate.x, gate.y));
  const claim = (cell) => {
    taken.add(keyOf(cell.x, cell.y));
    return { x: cell.x, y: cell.y, taken: false };
  };

  // Sun-key: a dead end reachable without passing the gate, far from start.
  let sunKey = null;
  if (gate) {
    const reachable = deadEnds(maze)
      .filter((c) => !taken.has(keyOf(c.x, c.y)))
      .filter((c) => findPath(maze, maze.start, c, false).length > 0)
      .sort((a, b) => distance(b, maze.start) - distance(a, maze.start));
    const spot = reachable[0] || solution[Math.floor(solution.length * 0.3)];
    sunKey = claim(spot);
  }

  // Gems prefer dead ends and far corners: detours pay.
  const gemSpots = shuffle(rng, deadEnds(maze).filter((c) => !taken.has(keyOf(c.x, c.y))));
  const spare = shuffle(rng, floorTiles(maze).filter((c) => !taken.has(keyOf(c.x, c.y)) && distance(c, maze.start) > 5));
  const gems = [];
  for (const spot of gemSpots.concat(spare)) {
    if (gems.length >= level.gems) break;
    if (taken.has(keyOf(spot.x, spot.y))) continue;
    gems.push(claim(spot));
  }

  // Two oil flasks per depth, away from the start.
  const flasks = [];
  for (const spot of spare) {
    if (flasks.length >= 2) break;
    if (taken.has(keyOf(spot.x, spot.y))) continue;
    flasks.push(claim(spot));
  }

  // Sentries patrol between two points on or near the solution route.
  const sentries = [];
  for (let i = 0; i < level.sentries; i++) {
    const a = solution[Math.floor(solution.length * (0.25 + 0.18 * i))] || maze.start;
    const b = solution[Math.min(solution.length - 1, Math.floor(solution.length * (0.45 + 0.18 * i)))] || maze.exit;
    const route = findPath(maze, a, b, true);
    sentries.push({
      x: a.x + 0.5, y: a.y + 0.5,
      route: route.length > 1 ? route : [a, b],
      index: 0, dir: 1, speed: 1.35 + levelIndex * 0.22 + i * 0.12,
      phase: rng() * Math.PI * 2,
    });
  }

  return {
    levelIndex,
    level,
    maze,
    gate,
    sunKey,
    gems,
    flasks,
    sentries,
    solution,
    player: {
      x: maze.start.x + 0.5, y: maze.start.y + 0.5,
      vx: 0, vy: 0, facing: 1, moving: false, invuln: 0, tileX: maze.start.x, tileY: maze.start.y,
    },
    explored: new Set(),
    chalk: new Map(),
    flares: [],
    time: 0,
    steps: 0,
    oil: level.oil,
    hasKey: !gate,
    gemsFound: 0,
    chalkLeft: START_CHALK,
    flaresLeft: START_FLARES,
    state: "playing", // playing | paused | cleared | won
    message: "",
    messageUntil: 0,
    shake: 0,
    score: 0,
  };
}

export function exploredPercent(world) {
  const total = floorTiles(world.maze).length + (world.gate ? 1 : 0);
  let seen = 0;
  for (const k of world.explored) {
    const [x, y] = k.split(",").map(Number);
    if (world.maze.tiles[y * world.maze.cols + x] !== 1) seen++;
  }
  return Math.min(100, Math.round((seen / Math.max(1, total)) * 100));
}

export function computeScore(world) {
  const gemScore = world.gemsFound * 150;
  const exploreScore = exploredPercent(world) * 4;
  const timeBonus = Math.max(0, Math.round((world.level.par - world.time) * 6));
  const oilBonus = Math.round(world.oil * 2);
  return gemScore + exploreScore + timeBonus + oilBonus;
}
