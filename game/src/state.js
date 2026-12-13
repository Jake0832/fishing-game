// state.js — one fishing day: clock, creel, coins, gear, quest, and the cast in flight.
import { BAITS, GEAR, QUESTS, SPOTS, speciesById, rarityRank } from "./fish.js";
import { pick } from "./rng.js";

export const DAY_START = 6;          // 06:00 dawn
export const DAY_END = 18;           // 18:00 dusk — the creel is weighed
export const DAY_SECONDS = 210;      // one real day of fishing in 3.5 minutes

export function newDay(rng) {
  return {
    rng,
    phase: "title",        // title | idle | charging | flying | waiting | bite | duel | caught | escaped | shop | dayend
    clock: DAY_START,
    weather: "sun",
    weatherTimer: 35,
    spot: SPOTS[1],        // start at the Pine Dock
    bait: BAITS[0],
    gear: { rod: 0, line: 0, lure: 0 },
    coins: 30,
    score: 0,
    creel: [],             // { speciesId, kg, coins, hour }
    dex: new Set(),
    bestKg: 0,
    combo: 0,
    casts: 0,
    quest: pick(rng, QUESTS.slice(0, 4)),
    questDone: false,
    shadows: [],           // ambient fish silhouettes under the surface
    cast: null,            // the live cast / duel, see cast.js + reel.js
    lastCatch: null,
    message: "",
    messageTimer: 0,
    banner: "",
    bannerTimer: 0,
    time: 0,
  };
}

export function clockLabel(clock) {
  const h = Math.floor(clock);
  const m = Math.floor((clock - h) * 60);
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

export function dayFraction(state) {
  return Math.min(1, Math.max(0, (state.clock - DAY_START) / (DAY_END - DAY_START)));
}

export function say(state, text, seconds = 2.6) {
  state.message = text;
  state.messageTimer = seconds;
}

export function shout(state, text, seconds = 1.4) {
  state.banner = text;
  state.bannerTimer = seconds;
}

// Score a landed fish, pay its coins, feed the dex / quest / combo.
export function recordCatch(state, species, kg, perfect) {
  const coins = Math.round(species.coins * (0.7 + kg / species.kg[1]) * (perfect ? 1.25 : 1));
  const isNew = !state.dex.has(species.id);
  state.dex.add(species.id);
  state.creel.push({ speciesId: species.id, kg, coins, hour: state.clock });
  state.coins += coins;
  state.combo += 1;
  state.bestKg = Math.max(state.bestKg, kg);
  const points = coins * rarityRank(species) + Math.round(kg * 10) + state.combo * 15 + (isNew ? 50 : 0);
  state.score += points;
  const caught = { species, kg, coins, points, isNew, perfect };
  state.lastCatch = caught;
  checkQuest(state);
  return caught;
}

export function checkQuest(state) {
  if (state.questDone) return;
  const t = state.quest.target;
  let done = false;
  if (t.species) done = state.creel.filter((c) => c.speciesId === t.species).length >= t.count;
  else if (t.kg) done = state.creel.some((c) => c.kg >= t.kg);
  else if (t.rarity) done = state.creel.some((c) => rarityRank(speciesById(c.speciesId)) >= t.rarity);
  else if (t.total) done = state.creel.length >= t.total;
  if (done) {
    state.questDone = true;
    state.coins += state.quest.bonus;
    state.score += state.quest.bonus * 2;
    shout(state, "QUEST DONE  +" + state.quest.bonus + " coins", 2.2);
  }
}

export function nextGearCost(state, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const tier = state.gear[gearId];
  return tier >= gear.tiers.length - 1 ? null : gear.costs[tier + 1];
}

export function buyGear(state, gearId) {
  const cost = nextGearCost(state, gearId);
  if (cost === null || state.coins < cost) return false;
  state.coins -= cost;
  state.gear[gearId] += 1;
  return true;
}

export function dayRank(state) {
  if (state.score >= 2600) return "S — Legend of the Lake";
  if (state.score >= 1700) return "A — Master Angler";
  if (state.score >= 1000) return "B — Creel Filler";
  if (state.score >= 450) return "C — Weekend Fisher";
  return "D — The fish thank you";
}
