// cast.js — charge the cast, throw, wait, read the bite.
// Cast power picks the water you fish: short = shallow reeds, long = the deep.
// Which fish can bite is decided by spot + depth + hour + weather + bait + lure.
import { SPECIES, rarityRank } from "./fish.js";
import { SCENE_W, WATER_Y } from "./lake.js";
import { say, shout } from "./state.js";
import { clamp, range } from "./rng.js";

export function startCharge(state) {
  state.phase = "charging";
  state.cast = { power: 0, dir: 1, bobberX: 0, depth: 0, t: 0 };
}

export function updateCharge(state, dt) {
  const cast = state.cast;
  cast.power += cast.dir * dt * 1.15;
  if (cast.power >= 1) { cast.power = 1; cast.dir = -1; }
  if (cast.power <= 0) { cast.power = 0; cast.dir = 1; }
}

// The sweet band: land the bobber here for the spot's best water.
export function sweetBand(state) {
  const [lo, hi] = state.spot.depth;
  return [lo + (hi - lo) * 0.45, lo + (hi - lo) * 0.85];
}

export function releaseCast(state) {
  const cast = state.cast;
  const rodReach = 1 + state.gear.rod * 0.12;
  cast.depth = clamp(cast.power * rodReach, 0.04, 1);
  cast.bobberX = 300 + cast.depth * (SCENE_W - 380);
  cast.fromX = 196; cast.fromY = 268;
  cast.t = 0;
  cast.splashed = false;
  state.casts += 1;
  state.phase = "flying";
  const [lo, hi] = sweetBand(state);
  cast.inSweet = cast.depth >= lo && cast.depth <= hi;
}

export function updateFlight(state, dt) {
  const cast = state.cast;
  cast.t += dt * 1.7;
  if (cast.t >= 1 && !cast.splashed) {
    cast.splashed = true;
    cast.wait = biteDelay(state);
    cast.nibbles = 0;
    state.phase = "waiting";
    say(state, cast.inSweet ? "Perfect cast — right in the sweet water." : "Bobber down. Watch it…", 2);
  }
}

// How likely each species is to be the one that bites this cast.
export function biteWeights(state) {
  const cast = state.cast;
  const lureBoost = 1 + state.gear.lure * 0.45;
  return SPECIES.map((species) => {
    let w = Math.pow(0.47, rarityRank(species) - 1);           // rare stays rare
    w *= Math.max(0.04, 1 - Math.abs(species.depth - cast.depth) * 1.7);
    if (species.spot === state.spot.id) w *= 2.6; else w *= 0.35;
    const inHours = state.clock >= species.hours[0] && state.clock <= species.hours[1];
    w *= inHours ? 1.6 : 0.12;
    if (species.weather === state.weather) w *= 2.2;
    else if (species.weather !== "any") w *= 0.55;
    if (rarityRank(species) >= 3) w *= state.bait.rare * lureBoost;
    if (cast.inSweet) w *= 1.5;
    return { species, w };
  });
}

export function rollBiter(state) {
  const table = biteWeights(state);
  const total = table.reduce((sum, row) => sum + row.w, 0);
  let roll = state.rng() * total;
  for (const row of table) { roll -= row.w; if (roll <= 0) return row.species; }
  return table[0].species;
}

function biteDelay(state) {
  const base = range(state.rng, 1.6, 4.6);
  return base / (state.bait.bite * (state.cast.inSweet ? 1.35 : 1));
}

export function updateWaiting(state, dt) {
  const cast = state.cast;
  cast.t += dt;
  cast.wait -= dt;
  // Two teasing nibbles before the real bite, so the ! can be read, not guessed.
  if (cast.wait < 0.9 && cast.nibbles === 0) { cast.nibbles = 1; cast.nibbleAt = cast.t; }
  if (cast.wait < 0.35 && cast.nibbles === 1) { cast.nibbles = 2; cast.nibbleAt = cast.t; }
  if (cast.wait <= 0) {
    cast.species = rollBiter(state);
    cast.biteWindow = 0.85 - Math.min(0.3, rarityRank(cast.species) * 0.05);
    cast.biteAge = 0;
    state.phase = "bite";
    shout(state, "!", 0.8);
  }
}

// Tap during the bite: early scares it, late loses it, dead-on is PERFECT.
export function strikeHook(state) {
  const cast = state.cast;
  if (state.phase === "waiting") {
    state.combo = 0;
    state.phase = "escaped";
    cast.escapeReason = "Too early — you scared it off.";
    cast.t = 0;
    return "early";
  }
  if (state.phase !== "bite") return "none";
  const frac = cast.biteAge / cast.biteWindow;
  cast.perfect = frac > 0.18 && frac < 0.62;
  return "hooked";
}

export function updateBite(state, dt) {
  const cast = state.cast;
  cast.biteAge += dt;
  if (cast.biteAge > cast.biteWindow) {
    state.combo = 0;
    state.phase = "escaped";
    cast.escapeReason = "It stole the bait and left.";
    cast.t = 0;
  }
}

export function bobberPosition(state) {
  const cast = state.cast;
  if (!cast) return null;
  if (state.phase === "flying") {
    const t = Math.min(1, cast.t);
    const x = cast.fromX + (cast.bobberX - cast.fromX) * t;
    const y = cast.fromY + (WATER_Y - cast.fromY) * t - Math.sin(t * Math.PI) * 150;
    return { x, y };
  }
  const bob = Math.sin(state.time * 2.4) * 3;
  let dip = 0;
  if (state.phase === "waiting" && cast.nibbleAt && state.cast.t - cast.nibbleAt < 0.22) dip = 7;
  if (state.phase === "bite") dip = 16 + Math.sin(state.time * 30) * 3;
  return { x: cast.bobberX, y: WATER_Y + bob + dip };
}
