// Maze generation and pathfinding.
// A recursive-backtracker carves a perfect maze, then a few extra walls
// are knocked through so there are loops: shortcuts worth learning and
// dead ends that still punish a careless route.
import { makeRng, shuffle } from "./random.js";

export const WALL = 1;
export const FLOOR = 0;
export const GATE = 2;

export function keyOf(x, y) {
  return x + "," + y;
}

export function generateMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const tiles = new Uint8Array(cols * rows).fill(WALL);
  const at = (x, y) => y * cols + x;
  const stack = [{ x: 1, y: 1 }];
  tiles[at(1, 1)] = FLOOR;
  const dirs = [
    { x: 2, y: 0 }, { x: -2, y: 0 }, { x: 0, y: 2 }, { x: 0, y: -2 },
  ];
  while (stack.length > 0) {
    const cell = stack[stack.length - 1];
    const options = shuffle(rng, dirs).filter((d) => {
      const nx = cell.x + d.x;
      const ny = cell.y + d.y;
      return nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 &&
        tiles[at(nx, ny)] === WALL;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const d = options[0];
    tiles[at(cell.x + d.x / 2, cell.y + d.y / 2)] = FLOOR;
    tiles[at(cell.x + d.x, cell.y + d.y)] = FLOOR;
    stack.push({ x: cell.x + d.x, y: cell.y + d.y });
  }
  // Knock through some walls to create loops and alternate routes.
  const loops = Math.floor(cols * rows / 55);
  for (let i = 0; i < loops; i++) {
    const x = 1 + Math.floor(rng() * (cols - 2));
    const y = 1 + Math.floor(rng() * (rows - 2));
    const horizontal = tiles[at(x - 1, y)] === FLOOR && tiles[at(x + 1, y)] === FLOOR;
    const vertical = tiles[at(x, y - 1)] === FLOOR && tiles[at(x, y + 1)] === FLOOR;
    if (tiles[at(x, y)] === WALL && (horizontal || vertical)) {
      tiles[at(x, y)] = FLOOR;
    }
  }
  const start = { x: 1, y: 1 };
  const exit = { x: cols - 2, y: rows - 2 };
  tiles[at(exit.x, exit.y)] = FLOOR;
  return { cols, rows, tiles, start, exit, rng };
}

export function tileAt(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return WALL;
  return maze.tiles[y * maze.cols + x];
}

export function isSolid(maze, x, y) {
  const t = tileAt(maze, x, y);
  return t === WALL || t === GATE;
}

// Breadth-first shortest path over floor tiles; gates count as solid
// unless the caller says the gate is already open.
export function findPath(maze, from, to, gateOpen) {
  const seen = new Map();
  const queue = [{ x: from.x, y: from.y }];
  seen.set(keyOf(from.x, from.y), null);
  const dirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
  while (queue.length > 0) {
    const cell = queue.shift();
    if (cell.x === to.x && cell.y === to.y) {
      const path = [];
      let cursor = cell;
      while (cursor) {
        path.unshift(cursor);
        cursor = seen.get(keyOf(cursor.x, cursor.y));
      }
      return path;
    }
    for (const d of dirs) {
      const nx = cell.x + d.x;
      const ny = cell.y + d.y;
      const t = tileAt(maze, nx, ny);
      const passable = t === FLOOR || (gateOpen && t === GATE);
      if (!passable || seen.has(keyOf(nx, ny))) continue;
      seen.set(keyOf(nx, ny), cell);
      queue.push({ x: nx, y: ny });
    }
  }
  return [];
}

export function floorTiles(maze) {
  const out = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (tileAt(maze, x, y) === FLOOR) out.push({ x, y });
    }
  }
  return out;
}

// Dead ends are where treasure hides: one open neighbour only.
export function deadEnds(maze) {
  return floorTiles(maze).filter((cell) => {
    let open = 0;
    for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
      if (tileAt(maze, cell.x + d.x, cell.y + d.y) === FLOOR) open++;
    }
    return open === 1;
  });
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
