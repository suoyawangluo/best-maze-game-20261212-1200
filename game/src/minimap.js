// The filling map: only corridors the lantern has actually seen are
// drawn, so the map is a record of the route, not a cheat sheet.
// The exit appears once seen; the compass still points its way.
import { WALL, GATE, tileAt, keyOf } from "./maze.js";

export function drawMinimap(ctx, world, now) {
  const { maze } = world;
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.fillStyle = "#080b18";
  ctx.fillRect(0, 0, w, h);
  const cell = Math.min((w - 16) / maze.cols, (h - 16) / maze.rows);
  const ox = (w - cell * maze.cols) / 2;
  const oy = (h - cell * maze.rows) / 2;

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!world.explored.has(keyOf(x, y))) continue;
      const tile = tileAt(maze, x, y);
      if (tile === WALL) ctx.fillStyle = "#46538a";
      else if (tile === GATE) ctx.fillStyle = world.gate && world.gate.open ? "#7d68a3" : "#b565d8";
      else ctx.fillStyle = "#cfe3d8";
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }

  const dot = (x, y, color, radius) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  for (const gem of world.gems) {
    if (!gem.taken && world.explored.has(keyOf(gem.x, gem.y))) dot(gem.x, gem.y, "#40e0d0", 2.6);
  }
  if (world.sunKey && !world.sunKey.taken && world.explored.has(keyOf(world.sunKey.x, world.sunKey.y))) {
    dot(world.sunKey.x, world.sunKey.y, "#ffd166", 4);
  }
  if (world.explored.has(keyOf(maze.exit.x, maze.exit.y))) {
    const pulse = 5 + Math.sin(now / 260) * 1.4;
    dot(maze.exit.x, maze.exit.y, "#ffb340", pulse);
    dot(maze.exit.x, maze.exit.y, "#fff7c2", 2.4);
    ctx.font = "700 10px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffd98a";
    ctx.fillText("EXIT", ox + (maze.exit.x + 0.5) * cell - 8, oy + (maze.exit.y + 0.5) * cell + 3);
  }
  for (const [k] of world.chalk) {
    const [x, y] = k.split(",").map(Number);
    dot(x, y, "#ffffff", 2.2);
  }
  // Player marker with a white ring so it survives shrinking.
  const px = ox + world.player.x * cell;
  const py = oy + world.player.y * cell;
  ctx.fillStyle = "#2ee6a8";
  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.font = "700 10px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#a7f3d0";
  ctx.fillText("YOU", px + 8, py + 3);
}
