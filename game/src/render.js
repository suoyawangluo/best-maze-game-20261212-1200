// Canvas rendering: stone corridors lit by the lantern, explored halls
// remembered dimly, unexplored dark only a silhouette. The exit portal
// is always the brightest gold thing on screen once it is in view.
import { TILE, VIEW_W, VIEW_H } from "./config.js";
import { WALL, GATE, tileAt, keyOf } from "./maze.js";

export function cameraFor(world) {
  const maxX = Math.max(0, world.maze.cols * TILE - VIEW_W);
  const maxY = Math.max(0, world.maze.rows * TILE - VIEW_H);
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 14 : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 14 : 0;
  return {
    x: Math.min(maxX, Math.max(0, world.player.x * TILE - VIEW_W / 2)) + shakeX,
    y: Math.min(maxY, Math.max(0, world.player.y * TILE - VIEW_H / 2)) + shakeY,
  };
}

export function screenToTile(world, px, py) {
  const cam = cameraFor(world);
  return { x: Math.floor((px + cam.x) / TILE), y: Math.floor((py + cam.y) / TILE) };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTiles(ctx, world, cam, now) {
  const { maze, level } = world;
  const x0 = Math.max(0, Math.floor(cam.x / TILE));
  const y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(maze.cols - 1, Math.ceil((cam.x + VIEW_W) / TILE));
  const y1 = Math.min(maze.rows - 1, Math.ceil((cam.y + VIEW_H) / TILE));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const px = x * TILE - cam.x;
      const py = y * TILE - cam.y;
      const seen = world.explored.has(keyOf(x, y));
      const dist = Math.hypot(x + 0.5 - world.player.x, y + 0.5 - world.player.y);
      const lit = dist <= world.lightRadius;
      const tile = tileAt(maze, x, y);
      if (tile === WALL) {
        ctx.fillStyle = seen ? level.wall : "#141a30";
        ctx.fillRect(px, py, TILE, TILE);
        if (seen) {
          ctx.fillStyle = level.wallTop;
          ctx.fillRect(px, py, TILE, 7);
          ctx.fillStyle = "rgba(0,0,0,.28)";
          ctx.fillRect(px, py + TILE - 6, TILE, 6);
          ctx.strokeStyle = "rgba(0,0,0,.35)";
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
          if ((x * 7 + y * 13) % 5 === 0) {
            ctx.fillStyle = "rgba(255,255,255,.10)";
            ctx.fillRect(px + 8, py + 16, 12, 3);
          }
        }
      } else {
        ctx.fillStyle = (x + y) % 2 === 0 ? level.floor : level.floorAlt;
        if (!seen) ctx.fillStyle = "#0d1122";
        ctx.fillRect(px, py, TILE, TILE);
        if (seen) {
          ctx.strokeStyle = "rgba(255,255,255,.05)";
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
        }
      }
      if (seen && !lit) {
        ctx.fillStyle = "rgba(4,6,16,.34)";
        ctx.fillRect(px, py, TILE, TILE);
      }
      if (tile === GATE && seen) drawGate(ctx, world, px, py, now);
    }
  }
}

function drawGate(ctx, world, px, py, now) {
  const open = world.gate && world.gate.open;
  ctx.fillStyle = open ? "rgba(181,101,216,.18)" : "#3d2354";
  ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
  ctx.strokeStyle = "#d9a7f5";
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
  ctx.lineWidth = 1;
  if (!open) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#e6c6ff";
      ctx.fillRect(px + 10 + i * 10, py + 6, 4, TILE - 12);
    }
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(px + TILE / 2, py + TILE / 2, 6 + Math.sin(now / 300) * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#241a0e";
    ctx.fillRect(px + TILE / 2 - 1.5, py + TILE / 2 - 1, 3, 6);
  }
  label(ctx, open ? "GATE OPEN" : "LOCKED GATE", px + TILE / 2, py - 4, "#e6c6ff");
}

function label(ctx, text, x, y, color) {
  ctx.font = "700 11px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(5,7,16,.75)";
  const w = ctx.measureText(text).width + 10;
  roundRect(ctx, x - w / 2, y - 11, w, 16, 8);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 1);
}

function drawExit(ctx, world, cam, now) {
  const { exit } = world.maze;
  if (!world.explored.has(keyOf(exit.x, exit.y))) return;
  const cx = (exit.x + 0.5) * TILE - cam.x;
  const cy = (exit.y + 0.5) * TILE - cam.y;
  const pulse = 1 + Math.sin(now / 260) * 0.08;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 58 * pulse);
  glow.addColorStop(0, "rgba(255,243,176,.95)");
  glow.addColorStop(0.45, "rgba(255,179,64,.55)");
  glow.addColorStop(1, "rgba(255,123,47,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 58 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffe08a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 15 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#fff7c2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 8, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  label(ctx, "DAWN PORTAL · EXIT", cx, cy - 30, "#ffd98a");
}

function drawItems(ctx, world, cam, now) {
  const bob = Math.sin(now / 320) * 3;
  for (const gem of world.gems) {
    if (gem.taken || !world.explored.has(keyOf(gem.x, gem.y))) continue;
    const cx = (gem.x + 0.5) * TILE - cam.x;
    const cy = (gem.y + 0.5) * TILE - cam.y + bob;
    ctx.fillStyle = "rgba(64,224,208,.25)";
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#40e0d0";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11); ctx.lineTo(cx + 8, cy); ctx.lineTo(cx, cy + 11); ctx.lineTo(cx - 8, cy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#d8fff8";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11); ctx.lineTo(cx + 8, cy); ctx.lineTo(cx, cy);
    ctx.closePath(); ctx.fill();
  }
  for (const flask of world.flasks) {
    if (flask.taken || !world.explored.has(keyOf(flask.x, flask.y))) continue;
    const cx = (flask.x + 0.5) * TILE - cam.x;
    const cy = (flask.y + 0.5) * TILE - cam.y + bob;
    ctx.fillStyle = "#ff8c42";
    roundRect(ctx, cx - 7, cy - 8, 14, 18, 5); ctx.fill();
    ctx.fillStyle = "#ffe08a";
    ctx.fillRect(cx - 3, cy - 13, 6, 6);
    label(ctx, "OIL", cx, cy + 22, "#ffb98a");
  }
  if (world.sunKey && !world.sunKey.taken && world.explored.has(keyOf(world.sunKey.x, world.sunKey.y))) {
    const cx = (world.sunKey.x + 0.5) * TILE - cam.x;
    const cy = (world.sunKey.y + 0.5) * TILE - cam.y + bob;
    ctx.fillStyle = "rgba(255,209,102,.30)";
    ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx - 7, cy, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 15, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 11, cy); ctx.lineTo(cx + 11, cy + 7); ctx.stroke();
    ctx.lineWidth = 1;
    label(ctx, "SUN-KEY", cx, cy - 20, "#ffd166");
  }
  for (const [k, mark] of world.chalk) {
    const [x, y] = k.split(",").map(Number);
    const cx = (x + 0.5) * TILE - cam.x;
    const cy = (y + 0.5) * TILE - cam.y;
    ctx.strokeStyle = "rgba(255,255,255,.92)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy + 9); ctx.lineTo(cx + 9, cy - 9);
    ctx.moveTo(cx + 9, cy + 9); ctx.lineTo(cx - 9, cy - 9);
    ctx.stroke();
    ctx.lineWidth = 1;
    if (mark) label(ctx, "CHALK", cx, cy - 16, "#ffffff");
  }
}

function drawSentries(ctx, world, cam, now) {
  for (const s of world.sentries) {
    const tx = Math.floor(s.x);
    const ty = Math.floor(s.y);
    if (!world.explored.has(keyOf(tx, ty))) continue;
    const cx = s.x * TILE - cam.x;
    const cy = s.y * TILE - cam.y + Math.sin(now / 240 + s.phase) * 2;
    ctx.fillStyle = "rgba(255,77,109,.22)";
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8e1f38";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + now / 900;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
      ctx.lineTo(cx + Math.cos(a + 0.22) * 19, cy + Math.sin(a + 0.22) * 19);
      ctx.lineTo(cx + Math.cos(a - 0.22) * 19, cy + Math.sin(a - 0.22) * 19);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#ff4d6d";
    ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1a0b12";
    const look = Math.atan2(world.player.y - s.y, world.player.x - s.x);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(look) * 3, cy + Math.sin(look) * 3, 3.4, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, "SENTRY", cx, cy - 24, "#ff9db1");
  }
}

function drawPlayer(ctx, world, cam, now) {
  const p = world.player;
  const cx = p.x * TILE - cam.x;
  const cy = p.y * TILE - cam.y;
  const bob = p.moving ? Math.abs(Math.sin(now / 110)) * 2.5 : Math.sin(now / 500) * 1;
  if (p.invuln > 0 && Math.floor(now / 90) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.fillStyle = "rgba(0,0,0,.4)";
  ctx.beginPath(); ctx.ellipse(cx, cy + 15, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak
  ctx.fillStyle = "#2e7d6b";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16 - bob);
  ctx.quadraticCurveTo(cx + 14, cy - 4 - bob, cx + 11, cy + 15);
  ctx.lineTo(cx - 11, cy + 15);
  ctx.quadraticCurveTo(cx - 14, cy - 4 - bob, cx, cy - 16 - bob);
  ctx.fill();
  ctx.fillStyle = "#3fae94";
  ctx.beginPath(); ctx.arc(cx, cy - 10 - bob, 10, 0, Math.PI * 2); ctx.fill();
  // Face
  ctx.fillStyle = "#f2c99a";
  ctx.beginPath(); ctx.arc(cx + p.facing * 2, cy - 8 - bob, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#241a0e";
  ctx.beginPath(); ctx.arc(cx + p.facing * 4.5, cy - 9 - bob, 1.4, 0, Math.PI * 2); ctx.fill();
  // Lantern in hand
  const lx = cx + p.facing * 15;
  const ly = cy + 4 - bob;
  const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 34);
  glow.addColorStop(0, "rgba(255,243,176,.95)");
  glow.addColorStop(1, "rgba(255,170,60,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lx, ly, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3a2c18";
  roundRect(ctx, lx - 5, ly - 7, 10, 14, 3); ctx.fill();
  ctx.fillStyle = "#ffd98a";
  roundRect(ctx, lx - 3, ly - 4, 6, 8, 2); ctx.fill();
  ctx.globalAlpha = 1;
  label(ctx, "YOU · LANTERN KEEPER", cx, cy - 30 - bob, "#a7f3d0");
}

function drawParticles(ctx, world, cam) {
  for (const pt of world.particles || []) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x * TILE - cam.x, pt.y * TILE - cam.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDarkness(ctx, world, cam, now) {
  const cx = world.player.x * TILE - cam.x;
  const cy = world.player.y * TILE - cam.y;
  const radius = world.lightRadius * TILE * (1 + Math.sin(now / 700) * 0.015);
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.35, cx, cy, radius * 1.55);
  grad.addColorStop(0, "rgba(3,5,14,0)");
  grad.addColorStop(0.62, "rgba(3,5,14,.08)");
  grad.addColorStop(1, "rgba(3,5,14,.52)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Flare light pools
  for (const flare of world.flares) {
    const fx = (flare.x + 0.5) * TILE - cam.x;
    const fy = (flare.y + 0.5) * TILE - cam.y;
    const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, 120);
    fg.addColorStop(0, "rgba(255,220,150,.38)");
    fg.addColorStop(1, "rgba(255,170,60,0)");
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(fx, fy, 120, 0, Math.PI * 2); ctx.fill();
  }
}

function drawObjective(ctx, world) {
  const text = world.state === "paused"
    ? "Paused — press P to keep exploring"
    : world.gate && !world.gate.open
      ? (world.hasKey ? "Objective: carry the sun-key to the locked gate" : "Objective: find the SUN-KEY, then open the gate")
      : "Objective: reach the DAWN PORTAL exit";
  ctx.font = "700 15px 'Segoe UI', Arial, sans-serif";
  const w = ctx.measureText(text).width + 28;
  ctx.fillStyle = "rgba(8,11,24,.88)";
  roundRect(ctx, 12, 12, w, 34, 17);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,.65)";
  ctx.stroke();
  ctx.fillStyle = "#fff3d6";
  ctx.textAlign = "left";
  ctx.fillText(text, 26, 34);
}

export function drawGame(ctx, world, now) {
  const cam = cameraFor(world);
  ctx.fillStyle = "#070912";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTiles(ctx, world, cam, now);
  drawExit(ctx, world, cam, now);
  drawItems(ctx, world, cam, now);
  drawSentries(ctx, world, cam, now);
  drawPlayer(ctx, world, cam, now);
  drawParticles(ctx, world, cam);
  drawDarkness(ctx, world, cam, now);
  drawObjective(ctx, world);
}
