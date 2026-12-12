// Emberdeep main loop: movement with wall collision, lantern fog that
// fills the map, pickups, the sun-key gate, sentry patrols and scoring.
// Wrong turns cost oil and time; tools (chalk, flare, dash) change the
// route; each depth is larger and better guarded than the last.
import {
  LEVELS, PLAYER_SPEED, DASH_MULTIPLIER, OIL_DRAIN, OIL_DASH_DRAIN,
  SENTRY_OIL_COST, SENTRY_TIME_COST,
} from "./config.js";
import { WALL, GATE, tileAt, keyOf } from "./maze.js";
import { createWorld, exploredPercent, computeScore } from "./world.js";
import { drawGame, screenToTile } from "./render.js";
import { drawMinimap } from "./minimap.js";
import { createInput } from "./input.js";
import { applyShot, exploreAround } from "./shots.js";
import * as sfx from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const minimapCtx = document.getElementById("minimap").getContext("2d");
const el = (id) => document.getElementById(id);

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
let seed = Number(params.get("seed")) || 20261212;
let carriedScore = 0;
let world = null;

function startLevel(levelIndex) {
  world = createWorld(levelIndex, seed);
  world.particles = [];
  world.lightRadius = 5.6;
  exploreAround(world, world.player.x, world.player.y, world.lightRadius);
  el("banner").classList.add("hidden");
  toast(levelIndex === 0
    ? "Depth 1: " + world.level.name + " — reach the dawn portal"
    : "Depth " + (levelIndex + 1) + ": " + world.level.name + " — find the sun-key");
}

function toast(text) {
  world.message = text;
  world.messageUntil = performance.now() + 4200;
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 0.6 + Math.random() * 1.8;
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6,
      life: 1, size: 2 + Math.random() * 3, color,
    });
  }
}

function solidAt(x, y) {
  const t = tileAt(world.maze, x, y);
  if (t === WALL) return true;
  if (t === GATE) return !(world.gate && world.gate.open);
  return false;
}

function collides(px, py) {
  const r = 0.32;
  const corners = [
    [px - r, py - r], [px + r, py - r], [px - r, py + r], [px + r, py + r],
  ];
  return corners.some(([cx, cy]) => solidAt(Math.floor(cx), Math.floor(cy)));
}

function movePlayer(dt) {
  const axis = input.axis();
  const dashing = input.dashing() && world.oil > 0 && (axis.x !== 0 || axis.y !== 0);
  let speed = PLAYER_SPEED;
  if (world.oil <= 0) speed *= 0.55;
  if (dashing) {
    speed *= DASH_MULTIPLIER;
    world.oil = Math.max(0, world.oil - OIL_DASH_DRAIN * dt);
    if (Math.random() < 0.5) burst(world.player.x, world.player.y, "#ffb340", 1);
  }
  const p = world.player;
  p.moving = axis.x !== 0 || axis.y !== 0;
  if (axis.x !== 0) p.facing = axis.x > 0 ? 1 : -1;
  const nx = p.x + axis.x * speed * dt;
  if (!collides(nx, p.y)) p.x = nx;
  const ny = p.y + axis.y * speed * dt;
  if (!collides(p.x, ny)) p.y = ny;

  const tileX = Math.floor(p.x);
  const tileY = Math.floor(p.y);
  if (tileX !== p.tileX || tileY !== p.tileY) {
    p.tileX = tileX;
    p.tileY = tileY;
    world.steps++;
    if (world.steps % 2 === 0) sfx.playStep();
  }
}

function updateSentries(dt) {
  for (const s of world.sentries) {
    const target = s.route[s.index];
    if (!target) continue;
    const tx = target.x + 0.5;
    const ty = target.y + 0.5;
    const dx = tx - s.x;
    const dy = ty - s.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.08) {
      s.index += s.dir;
      if (s.index >= s.route.length - 1 || s.index <= 0) s.dir *= -1;
      s.index = Math.max(0, Math.min(s.route.length - 1, s.index));
    } else {
      s.x += (dx / dist) * s.speed * dt;
      s.y += (dy / dist) * s.speed * dt;
    }
    const p = world.player;
    if (p.invuln <= 0 && Math.hypot(p.x - s.x, p.y - s.y) < 0.55) {
      p.invuln = 1.6;
      world.oil = Math.max(0, world.oil - SENTRY_OIL_COST);
      world.time += SENTRY_TIME_COST;
      world.shake = 1;
      const push = Math.atan2(p.y - s.y, p.x - s.x);
      const px = p.x + Math.cos(push) * 0.7;
      const py = p.y + Math.sin(push) * 0.7;
      if (!collides(px, py)) { p.x = px; p.y = py; }
      burst(p.x, p.y, "#ff4d6d", 16);
      sfx.playHurt();
      toast("Sentry hit! -" + SENTRY_OIL_COST + " oil, +" + SENTRY_TIME_COST + "s on the clock");
    }
  }
}

function checkPickups() {
  const p = world.player;
  const near = (item) => Math.hypot(p.x - (item.x + 0.5), p.y - (item.y + 0.5)) < 0.55;
  for (const gem of world.gems) {
    if (!gem.taken && near(gem)) {
      gem.taken = true;
      world.gemsFound++;
      burst(gem.x + 0.5, gem.y + 0.5, "#40e0d0", 12);
      sfx.playGem();
      toast("Gem " + world.gemsFound + " / " + world.gems.length + " (+150)");
    }
  }
  for (const flask of world.flasks) {
    if (!flask.taken && near(flask)) {
      flask.taken = true;
      world.oil = Math.min(100, world.oil + 35);
      burst(flask.x + 0.5, flask.y + 0.5, "#ff8c42", 12);
      sfx.playKey();
      toast("Oil flask: lantern refilled +35");
    }
  }
  if (world.sunKey && !world.sunKey.taken && near(world.sunKey)) {
    world.sunKey.taken = true;
    world.hasKey = true;
    burst(world.sunKey.x + 0.5, world.sunKey.y + 0.5, "#ffd166", 20);
    sfx.playKey();
    toast("Sun-key found! Carry it to the locked gate");
  }
  if (world.gate && !world.gate.open) {
    const dist = Math.hypot(p.x - (world.gate.x + 0.5), p.y - (world.gate.y + 0.5));
    if (dist < 1.05) {
      if (world.hasKey) {
        world.gate.open = true;
        burst(world.gate.x + 0.5, world.gate.y + 0.5, "#d9a7f5", 26);
        sfx.playGate();
        toast("The sun-key turns — gate open! Reach the dawn portal");
      } else if (!world.gateWarned) {
        world.gateWarned = true;
        toast("Locked gate. The sun-key is hidden in a dead end behind you");
      }
    }
  }
  const exit = world.maze.exit;
  if (Math.hypot(p.x - (exit.x + 0.5), p.y - (exit.y + 0.5)) < 0.5 &&
      (!world.gate || world.gate.open)) {
    clearDepth();
  }
}

function clearDepth() {
  const last = world.levelIndex >= LEVELS.length - 1;
  world.state = last ? "won" : "cleared";
  world.score = computeScore(world);
  burst(world.player.x, world.player.y, "#ffd166", 42);
  sfx.playWin();
  el("banner-title").textContent = last ? "DAWN REACHED" : "Depth " + (world.levelIndex + 1) + " cleared";
  el("banner-text").textContent =
    "Time " + formatTime(world.time) + " · Steps " + world.steps +
    " · Gems " + world.gemsFound + "/" + world.gems.length +
    " · Map " + exploredPercent(world) + "% · Oil left " + Math.round(world.oil) +
    " — depth score " + world.score + (last ? ". Total score " + (carriedScore + world.score) + "." : ". The next maze is larger, darker and better guarded.");
  el("banner-button").textContent = last ? "Play again" : "Descend to depth " + (world.levelIndex + 2);
  el("banner").classList.remove("hidden");
}

function placeChalk(tile) {
  if (tileAt(world.maze, tile.x, tile.y) === WALL) {
    toast("Chalk only marks corridors you can walk");
    return;
  }
  const k = keyOf(tile.x, tile.y);
  if (world.chalk.has(k)) {
    world.chalk.delete(k);
    world.chalkLeft++;
    toast("Chalk mark wiped away");
    return;
  }
  if (world.chalkLeft <= 0) {
    toast("Out of chalk — click an old mark to reclaim it");
    return;
  }
  world.chalk.set(k, true);
  world.chalkLeft--;
  sfx.playChalk();
  toast("Chalk X marks a route you have tried (" + world.chalkLeft + " left)");
}

function throwFlare(tile) {
  if (world.flaresLeft <= 0) {
    toast("No flares left — the lantern is all you have");
    return;
  }
  world.flaresLeft--;
  world.oil = Math.max(0, world.oil - 4);
  world.flares.push({ x: tile.x, y: tile.y, until: performance.now() + 5000 });
  exploreAround(world, tile.x + 0.5, tile.y + 0.5, 3.6);
  burst(tile.x + 0.5, tile.y + 0.5, "#ffe08a", 18);
  sfx.playFlare();
  toast("Ember flare reveals the halls around it (" + world.flaresLeft + " left)");
}

const input = createInput(canvas, {
  onAction(key) {
    if (!world) return;
    if (key === "p" || key === "escape") {
      if (world.state === "playing") { world.state = "paused"; toast("Paused"); }
      else if (world.state === "paused") world.state = "playing";
    } else if (key === "c" && world.state === "playing") {
      placeChalk({ x: Math.floor(world.player.x), y: Math.floor(world.player.y) });
    } else if (key === "f" && world.state === "playing") {
      const tile = input.mouse.inside
        ? screenToTile(world, input.mouse.x, input.mouse.y)
        : { x: Math.floor(world.player.x) + world.player.facing * 3, y: Math.floor(world.player.y) };
      throwFlare(tile);
    } else if (key === "enter" && (world.state === "cleared" || world.state === "won")) {
      nextDepth();
    } else if (key === "r" && world.state === "playing") {
      startLevel(world.levelIndex);
    }
  },
  onCanvasClick(px, py, button) {
    if (!world || world.state !== "playing") return;
    const tile = screenToTile(world, px, py);
    if (button === 2) throwFlare(tile);
    else placeChalk(tile);
  },
});

function nextDepth() {
  if (world.state === "won") {
    carriedScore = 0;
    seed = Math.floor(Math.random() * 1000000000);
    startLevel(0);
    return;
  }
  carriedScore += world.score;
  startLevel(world.levelIndex + 1);
}

el("banner-button").addEventListener("click", nextDepth);
el("btn-restart").addEventListener("click", () => startLevel(world.levelIndex));
el("btn-new").addEventListener("click", () => {
  seed = Math.floor(Math.random() * 1000000000);
  carriedScore = 0;
  startLevel(0);
});
el("btn-sound").addEventListener("click", (event) => {
  sfx.setSoundEnabled(!sfx.soundEnabled());
  event.target.textContent = "Sound: " + (sfx.soundEnabled() ? "on" : "off");
});
el("tool-chalk").addEventListener("click", () => {
  if (world.state === "playing") placeChalk({ x: Math.floor(world.player.x), y: Math.floor(world.player.y) });
});
el("tool-flare").addEventListener("click", () => {
  if (world.state === "playing") throwFlare({ x: Math.floor(world.player.x) + world.player.facing * 3, y: Math.floor(world.player.y) });
});
el("tool-dash").addEventListener("click", () => toast("Hold Shift while moving to dash — it burns oil"));
el("tool-pause").addEventListener("click", () => {
  if (world.state === "playing") world.state = "paused";
  else if (world.state === "paused") world.state = "playing";
});

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
}

function compassText() {
  const dx = world.maze.exit.x + 0.5 - world.player.x;
  const dy = world.maze.exit.y + 0.5 - world.player.y;
  const names = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
  const index = Math.round(((Math.atan2(dy, dx) * 180 / Math.PI) + 360) / 45) % 8;
  const dist = Math.round(Math.hypot(dx, dy));
  el("compass-arrow").style.transform = "rotate(" + (Math.atan2(dy, dx) * 180 / Math.PI) + "deg)";
  return "Dawn portal: " + dist + " tiles " + names[index] +
    (world.gate && !world.gate.open ? (world.hasKey ? " · gate locked, key in hand" : " · gate locked, key missing") : "");
}

function updateHud(now) {
  el("stat-depth").textContent = (world.levelIndex + 1) + " / " + LEVELS.length;
  el("stat-time").textContent = formatTime(world.time);
  el("stat-steps").textContent = String(world.steps);
  el("stat-gems").textContent = world.gemsFound + " / " + world.gems.length;
  el("stat-score").textContent = String(carriedScore + computeScore(world));
  el("map-percent").textContent = exploredPercent(world) + "% explored";
  el("oil-text").textContent = String(Math.round(world.oil));
  el("oil-fill").style.width = Math.max(0, Math.min(100, world.oil)) + "%";
  el("inv-key").textContent = world.gate
    ? (world.gate.open ? "Gate: open" : world.hasKey ? "Sun-key: in hand" : "Sun-key: not found")
    : "Gate: none on this depth";
  el("inv-chalk").textContent = "Chalk: " + world.chalkLeft;
  el("inv-flare").textContent = "Flares: " + world.flaresLeft;
  el("compass-text").textContent = compassText();
  const toastEl = el("toast");
  if (world.message && (world.frozen || now < world.messageUntil)) {
    toastEl.textContent = world.message;
    toastEl.classList.remove("hidden");
  } else {
    toastEl.classList.add("hidden");
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (world.state === "playing" && !world.frozen) {
    world.time += dt;
    world.oil = Math.max(0, world.oil - OIL_DRAIN * dt);
    world.lightRadius = world.oil > 25 ? 5.6 : world.oil > 0 ? 4.2 : 2.8;
    if (world.player.invuln > 0) world.player.invuln -= dt;
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 3);
    movePlayer(dt);
    exploreAround(world, world.player.x, world.player.y, world.lightRadius);
    updateSentries(dt);
    checkPickups();
    world.flares = world.flares.filter((f) => now < f.until);
    for (const pt of world.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 2.2 * dt;
      pt.life -= dt * 1.4;
    }
    world.particles = world.particles.filter((pt) => pt.life > 0);
  }
  if (world.frozen) world.lightRadius = 5.6;
  drawGame(ctx, world, now);
  drawMinimap(minimapCtx, world, now);
  updateHud(now);
  requestAnimationFrame(frame);
}

// Boot: a showcase state for screenshots, otherwise depth 1.
const shotLevels = { cover: 1, map: 2, gate: 1, win: 1 };
startLevel(shot && shotLevels[shot] !== undefined ? shotLevels[shot] : 0);
if (shot) {
  applyShot(world, shot);
  if (world.state === "cleared") clearDepth();
}
requestAnimationFrame(frame);
