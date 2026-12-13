// main.js — wiring: keyboard + mouse, the frame loop, tiny synth sounds,
// and ?shot= showcase states for screenshots (real rendering, staged moments).
import { BAITS, QUESTS, SPOTS, speciesById } from "./fish.js";
import { advanceClock, spawnShadows, updateShadows } from "./lake.js";
import { newDay, buyGear, say } from "./state.js";
import { releaseCast, startCharge, strikeHook, updateBite, updateCharge, updateFlight, updateWaiting } from "./cast.js";
import { startDuel, updateDuel } from "./reel.js";
import { drawScene } from "./render.js";
import { drawHud } from "./hud.js";
import { makeRng, seedFromUrl } from "./rng.js";

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");
let state = newDay(makeRng(seedFromUrl()));
spawnShadows(state);
window.__creel = state;   // handy for play-testing probes

let spaceHeld = false;
let mouseHeld = false;
let audio = null;

function tone(freq, seconds, type = "sine", gain = 0.06) {
  if (!audio) return;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type; osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, audio.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
  osc.connect(amp).connect(audio.destination);
  osc.start(); osc.stop(audio.currentTime + seconds);
}
function ensureAudio() {
  if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; } }
  if (audio && audio.state === "suspended") audio.resume();
}

function pressAction() {
  ensureAudio();
  const phase = state.phase;
  if (phase === "title") { state.phase = "idle"; say(state, "Dawn on the lake. The trout are rising at the Pine Dock.", 3.4); }
  else if (phase === "idle") startCharge(state);
  else if (phase === "waiting" || phase === "bite") {
    const result = strikeHook(state);
    if (result === "hooked") { startDuel(state); tone(660, 0.18, "triangle", 0.09); }
    else tone(180, 0.25, "sawtooth", 0.04);
  }
  else if (phase === "caught" || phase === "escaped") { state.phase = "idle"; state.cast = null; }
  else if (phase === "dayend") {
    state = newDay(makeRng(seedFromUrl() + Math.floor(Math.random() * 9999)));
    spawnShadows(state);
    window.__creel = state;
    state.phase = "idle";
  }
}

function releaseAction() {
  if (state.phase === "charging") { releaseCast(state); tone(320, 0.14, "sine", 0.05); }
}

addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    if (!event.repeat) { spaceHeld = true; pressAction(); }
    return;
  }
  const key = event.key.toLowerCase();
  if (state.phase === "shop") {
    if (key === "s" || key === "escape") state.phase = "idle";
    else if (["1", "2", "3"].includes(key)) {
      const gearId = ["rod", "line", "lure"][Number(key) - 1];
      if (buyGear(state, gearId)) tone(880, 0.2, "triangle", 0.08);
      else tone(160, 0.2, "square", 0.04);
    }
    return;
  }
  if (["1", "2", "3"].includes(key) && state.phase === "idle") {
    state.spot = SPOTS[Number(key) - 1];
    say(state, state.spot.name + " — " + state.spot.note, 2.6);
  } else if (key === "q" && state.phase === "idle") {
    const next = (BAITS.indexOf(state.bait) + 1) % BAITS.length;
    state.bait = BAITS[next];
    say(state, "Bait: " + state.bait.name + ". " + state.bait.note, 2.6);
  } else if (key === "s" && ["idle", "caught", "escaped"].includes(state.phase)) {
    state.phase = "shop"; state.cast = null;
  }
});
addEventListener("keyup", (event) => {
  if (event.code === "Space") { spaceHeld = false; if (!mouseHeld) releaseAction(); }
});
canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  mouseHeld = true;
  pressAction();
});
addEventListener("pointerup", () => {
  mouseHeld = false;
  if (!spaceHeld) releaseAction();
});

const shotMode = new URLSearchParams(location.search).has("shot");
function update(dt) {
  state.time += dt;
  if (shotMode) { updateShadows(state, dt); return; }   // staged moment stays staged
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  advanceClock(state, dt);
  updateShadows(state, dt);
  const holding = spaceHeld || mouseHeld;
  switch (state.phase) {
    case "charging": updateCharge(state, dt); break;
    case "flying": {
      const before = state.phase;
      updateFlight(state, dt);
      if (before === "flying" && state.phase === "waiting") tone(240, 0.16, "sine", 0.05);
      break;
    }
    case "waiting": updateWaiting(state, dt); break;
    case "bite":
      updateBite(state, dt);
      if (state.phase === "bite" && Math.random() < dt * 2) tone(980, 0.09, "square", 0.03);
      break;
    case "duel": {
      const caught = updateDuel(state, dt, holding);
      if (caught) { tone(523, 0.22, "triangle", 0.09); setTimeout(() => tone(784, 0.3, "triangle", 0.09), 130); }
      else if (state.phase === "escaped") tone(150, 0.35, "sawtooth", 0.05);
      break;
    }
    case "escaped": state.cast.t += dt; break;
    case "caught": state.cast.t += dt; break;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}

// --- Showcase states for screenshots: the real game, staged at its best moments. ---
function stageCatch(id, kg, coins, hour) {
  state.creel.push({ speciesId: id, kg, coins, hour });
  state.dex.add(id);
  state.bestKg = Math.max(state.bestKg, kg);
}
function applyShot(name) {
  state = newDay(makeRng(20261213));
  spawnShadows(state);
  window.__creel = state;
  if (name === "cover") {
    state.clock = 16.72; state.weather = "sun"; state.spot = SPOTS[2];
    state.bait = BAITS[2]; state.gear = { rod: 1, line: 1, lure: 1 };
    state.coins = 186; state.score = 1240; state.combo = 3; state.casts = 9;
    state.quest = QUESTS[4];
    stageCatch("perch", 0.62, 9, 7.2);
    stageCatch("trout", 1.84, 21, 8.4);
    stageCatch("bass", 2.91, 31, 11.6);
    stageCatch("carp", 5.47, 58, 14.9);
    const koi = speciesById("koi");
    state.phase = "duel";
    state.cast = {
      species: koi, kg: 3.42, perfect: true, distance: 0.44, tension: 0.63,
      fishStamina: 0.46, slack: 0, mood: "surge", moodTimer: 0.7, leap: 0.72, t: 4, depth: 0.9, bobberX: 720,
    };
    state.banner = ""; state.bannerTimer = 0;
  } else if (name === "catch") {
    state.clock = 17.42; state.weather = "sun"; state.spot = SPOTS[2];
    state.bait = BAITS[2]; state.gear = { rod: 1, line: 2, lure: 1 };
    state.coins = 512; state.score = 2185; state.combo = 4; state.questDone = true;
    stageCatch("bass", 3.1, 33, 10.2);
    stageCatch("eel", 2.2, 64, 15.8);
    stageCatch("koi", 3.42, 188, 16.9);
    const moon = speciesById("moonfish");
    stageCatch("moonfish", 6.85, 402, 17.4);
    state.lastCatch = { species: moon, kg: 6.85, coins: 402, points: 402 * 5 + 69 + 60 + 50, isNew: true, perfect: true };
    state.phase = "caught";
    state.cast = { species: moon, kg: 6.85, t: 0.4, depth: 0.85, bobberX: 700 };
  } else if (name === "shop") {
    state.clock = 13.25; state.weather = "wind"; state.spot = SPOTS[0];
    state.coins = 342; state.score = 860; state.gear = { rod: 1, line: 0, lure: 1 };
    stageCatch("perch", 0.71, 10, 7.5);
    stageCatch("pike", 4.36, 67, 9.8);
    stageCatch("bass", 2.44, 28, 11.9);
    state.phase = "shop";
  } else if (name === "dusk") {
    state.clock = 18; state.weather = "sun";
    state.coins = 274; state.score = 2310; state.gear = { rod: 2, line: 1, lure: 1 };
    state.questDone = true;
    for (const [id, kg, coins, hour] of [
      ["perch", 0.62, 9, 7.2], ["trout", 1.84, 21, 8.4], ["bass", 2.91, 31, 11.6],
      ["pike", 4.36, 67, 12.8], ["carp", 5.47, 58, 14.9], ["eel", 2.2, 64, 15.8],
      ["koi", 3.42, 188, 16.9], ["catfish", 4.9, 34, 17.3],
    ]) stageCatch(id, kg, coins, hour);
    state.phase = "dayend";
  }
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) applyShot(shot);
requestAnimationFrame(frame);
