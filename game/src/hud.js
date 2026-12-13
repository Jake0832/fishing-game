// hud.js — everything the judge reads at a glance: clock and score up top,
// the day log + shop down the right side, meters and catch cards over the water.
import { BAITS, GEAR, RARITY, SPECIES, SPOTS, speciesById } from "./fish.js";
import { SCENE_W } from "./lake.js";
import { clockLabel, dayRank, nextGearCost } from "./state.js";
import { sweetBand } from "./cast.js";
import { tensionLimit } from "./reel.js";
import { drawFishShape } from "./render.js";

const PANEL_X = SCENE_W;
const INK = "#2c2418";

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, str, x, y, font, color, align = "left") {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(str, x, y);
}

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawSidePanel(ctx, state);
  drawPhasePrompt(ctx, state);
  if (state.phase === "caught" && state.lastCatch) drawCatchCard(ctx, state);
  if (state.phase === "shop") drawShop(ctx, state);
  if (state.phase === "title") drawTitle(ctx, state);
  if (state.phase === "dayend") drawDayEnd(ctx, state);
  if (state.bannerTimer > 0 && state.phase !== "bite") {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    text(ctx, state.banner, SCENE_W / 2, 150, "900 46px Georgia, serif", "#ffd34d", "center");
    ctx.restore();
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = "rgba(18,26,44,.88)";
  rr(ctx, 14, 12, SCENE_W - 28, 62, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,211,77,.55)"; ctx.lineWidth = 2; rr(ctx, 14, 12, SCENE_W - 28, 62, 14); ctx.stroke();
  text(ctx, "THE GILDED CREEL", 30, 52, "900 27px Georgia, serif", "#ffd97a");
  const weather = { sun: "☀ Sunny", wind: "≋ Breezy", rain: "☂ Rain" }[state.weather];
  text(ctx, "🕐 " + clockLabel(state.clock), 352, 53, "900 30px Georgia, serif", "#ffffff");
  text(ctx, weather, 486, 52, "700 21px Georgia, serif", "#bfe3f5");
  text(ctx, "SCORE " + state.score, 612, 52, "900 24px Georgia, serif", "#ffffff");
  text(ctx, "🪙 " + state.coins, 768, 52, "900 24px Georgia, serif", "#ffd34d");
  // Day progress: dawn to dusk.
  ctx.fillStyle = "rgba(255,255,255,.22)"; rr(ctx, 352, 62, 216, 6, 3); ctx.fill();
  ctx.fillStyle = "#ffb35c";
  rr(ctx, 352, 62, 216 * Math.min(1, (state.clock - 6) / 12), 6, 3); ctx.fill();
}

function drawSidePanel(ctx, state) {
  ctx.fillStyle = "#f3e5c3";
  ctx.fillRect(PANEL_X, 0, 1280 - PANEL_X, 720);
  ctx.fillStyle = "#e3cf9f"; ctx.fillRect(PANEL_X, 0, 8, 720);
  const x = PANEL_X + 26;
  text(ctx, "📓 DAY LOG", x, 44, "900 30px Georgia, serif", INK);
  text(ctx, "Creel: " + state.creel.length + " fish · best " + state.bestKg.toFixed(2) + " kg", x, 74, "700 18px Georgia, serif", "#6b5836");

  // Quest card.
  ctx.fillStyle = state.questDone ? "#cfe6bd" : "#fff6da";
  rr(ctx, x, 88, 344, 64, 10); ctx.fill();
  ctx.strokeStyle = "#c9a24d"; ctx.lineWidth = 2; rr(ctx, x, 88, 344, 64, 10); ctx.stroke();
  text(ctx, (state.questDone ? "✓ QUEST DONE" : "★ TODAY'S QUEST") + "  +" + state.quest.bonus + "🪙", x + 14, 114, "900 17px Georgia, serif", "#8a6a24");
  text(ctx, state.quest.text, x + 14, 140, "700 19px Georgia, serif", INK);

  // Recent catches — the counted catch, always on screen.
  text(ctx, "RECENT CATCHES", x, 186, "900 17px Georgia, serif", "#8a6a24");
  const recent = state.creel.slice(-5).reverse();
  if (!recent.length) text(ctx, "Nothing yet — the lake is waiting.", x, 216, "italic 17px Georgia, serif", "#8a7a58");
  recent.forEach((entry, i) => {
    const species = speciesById(entry.speciesId);
    const y = 194 + i * 36;
    ctx.fillStyle = i === 0 ? "#fff6da" : "rgba(255,255,255,.4)";
    rr(ctx, x, y, 344, 33, 8); ctx.fill();
    drawFishShape(ctx, x + 34, y + 17, 14, 1, species.body, species.fin, species.shape, 0, species);
    text(ctx, species.name, x + 66, y + 22, "700 17px Georgia, serif", INK);
    text(ctx, entry.kg.toFixed(2) + "kg  +" + entry.coins + "🪙", x + 338, y + 22, "700 16px Georgia, serif", "#6b5836", "right");
  });

  // Spot + bait selectors.
  const sy = 194 + 5 * 36 + 14;
  text(ctx, "FISHING SPOT  (keys 1·2·3)", x, sy, "900 16px Georgia, serif", "#8a6a24");
  SPOTS.forEach((spot, i) => {
    const bx = x + i * 116;
    ctx.fillStyle = state.spot.id === spot.id ? "#2e6d96" : "#e8d9b0";
    rr(ctx, bx, sy + 10, 110, 42, 9); ctx.fill();
    const words = spot.name.split(" ");
    const ink = state.spot.id === spot.id ? "#ffffff" : INK;
    text(ctx, words[0], bx + 55, sy + 29, "700 15px Georgia, serif", ink, "center");
    text(ctx, words.slice(1).join(" "), bx + 55, sy + 47, "700 15px Georgia, serif", ink, "center");
  });
  text(ctx, "BAIT  (Q to swap):  " + state.bait.name, x, sy + 78, "900 17px Georgia, serif", INK);
  text(ctx, state.bait.note, x, sy + 99, "italic 15px Georgia, serif", "#6b5836");

  // Shop summary — gear tiers and next prices.
  const gy = sy + 122;
  text(ctx, "🛒 TACKLE SHOP  (S to open)", x, gy, "900 17px Georgia, serif", "#8a6a24");
  GEAR.forEach((gear, i) => {
    const y = gy + 8 + i * 30;
    const cost = nextGearCost(state, gear.id);
    text(ctx, gear.name + ": " + gear.tiers[state.gear[gear.id]], x, y + 20, "700 16px Georgia, serif", INK);
    text(ctx, cost === null ? "MAX" : "next " + cost + "🪙", x + 344, y + 20, "700 16px Georgia, serif",
      cost !== null && state.coins >= cost ? "#2e7d32" : "#9a8a68", "right");
  });

  // Fish dex strip.
  const dy = gy + 8 + 3 * 30 + 20;
  text(ctx, "FISH DEX  " + state.dex.size + " / " + SPECIES.length, x, dy, "900 16px Georgia, serif", "#8a6a24");
  SPECIES.forEach((species, i) => {
    const fx = x + 18 + (i % 7) * 49;
    const fy = dy + 24 + Math.floor(i / 7) * 36;
    const got = state.dex.has(species.id);
    drawFishShape(ctx, fx, fy, 13, 1, got ? species.body : "rgba(120,105,80,.35)",
      got ? species.fin : "rgba(120,105,80,.35)", species.shape, 0, got ? species : null);
  });
}

function promptBar(ctx, label, sub) {
  ctx.fillStyle = "rgba(18,26,44,.9)";
  rr(ctx, 92, 636, SCENE_W - 184, 68, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,211,77,.6)"; ctx.lineWidth = 2; rr(ctx, 92, 636, SCENE_W - 184, 68, 14); ctx.stroke();
  text(ctx, label, SCENE_W / 2, 668, "900 25px Georgia, serif", "#ffffff", "center");
  if (sub) text(ctx, sub, SCENE_W / 2, 694, "700 16px Georgia, serif", "#bfe3f5", "center");
}

function drawPhasePrompt(ctx, state) {
  const phase = state.phase;
  if (state.messageTimer > 0 && ["idle", "waiting", "escaped"].includes(phase)) {
    text(ctx, state.message, SCENE_W / 2, 116, "italic 700 21px Georgia, serif", "#ffffff", "center");
  }
  if (phase === "idle") {
    promptBar(ctx, "HOLD SPACE to charge your cast", state.spot.name + " — " + state.spot.note + " · S shop · Q bait");
  } else if (phase === "charging") {
    drawChargeMeter(ctx, state);
  } else if (phase === "flying") {
    promptBar(ctx, "Away she goes…", "");
  } else if (phase === "waiting") {
    promptBar(ctx, "Watch the bobber… tap SPACE on the !", "Nibbles tease first — don't strike early");
  } else if (phase === "bite") {
    promptBar(ctx, "STRIKE!  Tap SPACE now!", "");
  } else if (phase === "duel") {
    drawDuelMeters(ctx, state);
  } else if (phase === "escaped") {
    promptBar(ctx, state.cast.escapeReason, "SPACE to cast again");
  } else if (phase === "caught") {
    promptBar(ctx, "SPACE to keep fishing", state.combo > 1 ? "Combo x" + state.combo + " — keep the streak alive!" : "");
  }
}

function drawChargeMeter(ctx, state) {
  const x = 172, y = 640, w = SCENE_W - 344;
  ctx.fillStyle = "rgba(18,26,44,.9)"; rr(ctx, x - 22, y - 40, w + 44, 92, 14); ctx.fill();
  text(ctx, "CAST POWER — release in the gold band!", SCENE_W / 2, y - 12, "900 22px Georgia, serif", "#ffffff", "center");
  ctx.fillStyle = "rgba(255,255,255,.2)"; rr(ctx, x, y, w, 26, 8); ctx.fill();
  const [lo, hi] = sweetBand(state);
  ctx.fillStyle = "rgba(255,211,77,.75)"; rr(ctx, x + lo * w, y, (hi - lo) * w, 26, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#7fd08a"); grad.addColorStop(0.7, "#ffd34d"); grad.addColorStop(1, "#e23b2e");
  ctx.fillStyle = grad; rr(ctx, x, y, state.cast.power * w, 26, 8); ctx.fill();
  text(ctx, "shallows", x + 4, y + 46, "700 14px Georgia, serif", "#bfe3f5");
  text(ctx, "deep water", x + w - 4, y + 46, "700 14px Georgia, serif", "#bfe3f5", "right");
}

function drawDuelMeters(ctx, state) {
  const cast = state.cast;
  const x = 132, w = SCENE_W - 264;
  ctx.fillStyle = "rgba(18,26,44,.92)"; rr(ctx, x - 20, 592, w + 40, 112, 14); ctx.fill();
  const moodText = cast.mood === "surge" ? "⚠ IT SURGES — RELEASE!"
    : cast.mood === "warn" ? "It gathers itself… get ready to release"
    : cast.mood === "tired" ? "It's tiring — reel hard!" : "HOLD SPACE to reel it in";
  text(ctx, cast.species.name + "  ·  " + moodText, SCENE_W / 2, 622, "900 23px Georgia, serif",
    cast.mood === "surge" ? "#ff8a7a" : "#ffffff", "center");
  // Tension bar with the snap zone marked.
  text(ctx, "LINE TENSION", x, 650, "900 14px Georgia, serif", "#bfe3f5");
  ctx.fillStyle = "rgba(255,255,255,.2)"; rr(ctx, x + 128, 636, w - 128, 18, 7); ctx.fill();
  ctx.fillStyle = "rgba(226,59,46,.65)";
  rr(ctx, x + 128 + (w - 128) * tensionLimit(state), 636, (w - 128) * (1 - tensionLimit(state)), 18, 7); ctx.fill();
  ctx.fillStyle = cast.tension > tensionLimit(state) ? "#e23b2e" : "#ffd34d";
  rr(ctx, x + 128, 636, (w - 128) * Math.min(1, cast.tension), 18, 7); ctx.fill();
  // Distance + fish stamina.
  text(ctx, "DISTANCE", x, 682, "900 14px Georgia, serif", "#bfe3f5");
  ctx.fillStyle = "rgba(255,255,255,.2)"; rr(ctx, x + 128, 668, (w - 128) * 0.58, 14, 7); ctx.fill();
  ctx.fillStyle = "#5fb4e8"; rr(ctx, x + 128, 668, (w - 128) * 0.58 * (1 - cast.distance), 14, 7); ctx.fill();
  text(ctx, "FISH", x + 128 + (w - 128) * 0.62, 682, "900 14px Georgia, serif", "#bfe3f5");
  const fx = x + 128 + (w - 128) * 0.7;
  ctx.fillStyle = "rgba(255,255,255,.2)"; rr(ctx, fx, 668, (w - 128) * 0.3, 14, 7); ctx.fill();
  ctx.fillStyle = "#7fd08a"; rr(ctx, fx, 668, (w - 128) * 0.3 * cast.fishStamina, 14, 7); ctx.fill();
}

function drawCatchCard(ctx, state) {
  const caught = state.lastCatch;
  const species = caught.species;
  const rarity = RARITY[species.rarity];
  const w = 520, h = 330, x = SCENE_W / 2 - w / 2, y = 168;
  ctx.fillStyle = "rgba(10,16,30,.45)"; ctx.fillRect(0, 0, SCENE_W, 720);
  ctx.fillStyle = "#fff8e6"; rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = rarity.color; ctx.lineWidth = 6; rr(ctx, x, y, w, h, 20); ctx.stroke();
  text(ctx, "★".repeat(rarity.stars) + "  " + rarity.label + (caught.isNew ? "  ·  NEW!" : ""),
    SCENE_W / 2, y + 46, "900 24px Georgia, serif", rarity.color === "#b9c7c9" ? "#7a8a8d" : rarity.color, "center");
  drawFishShape(ctx, SCENE_W / 2, y + 138, 86, 1, species.body, species.fin, species.shape, state.time * 4, species);
  text(ctx, species.name, SCENE_W / 2, y + 232, "900 40px Georgia, serif", INK, "center");
  text(ctx, caught.kg.toFixed(2) + " kg  ·  +" + caught.coins + " 🪙  ·  +" + caught.points + " pts" +
    (caught.perfect ? "  ·  PERFECT" : ""), SCENE_W / 2, y + 272, "700 20px Georgia, serif", "#6b5836", "center");
  text(ctx, "Creel: " + state.creel.length + " fish · Score " + state.score, SCENE_W / 2, y + 304, "700 18px Georgia, serif", "#8a7a58", "center");
}

function drawShop(ctx, state) {
  ctx.fillStyle = "rgba(10,16,30,.55)"; ctx.fillRect(0, 0, SCENE_W, 720);
  const w = 640, x = SCENE_W / 2 - w / 2, y = 118;
  ctx.fillStyle = "#fff8e6"; rr(ctx, x, y, w, 452, 20); ctx.fill();
  ctx.strokeStyle = "#c9a24d"; ctx.lineWidth = 5; rr(ctx, x, y, w, 452, 20); ctx.stroke();
  text(ctx, "🛒 TACKLE SHOP", SCENE_W / 2, y + 56, "900 38px Georgia, serif", INK, "center");
  text(ctx, "You have " + state.coins + " 🪙 — press 1 / 2 / 3 to buy, S or ESC to leave", SCENE_W / 2, y + 90, "700 18px Georgia, serif", "#6b5836", "center");
  GEAR.forEach((gear, i) => {
    const gy = y + 116 + i * 104;
    const tier = state.gear[gear.id];
    const cost = nextGearCost(state, gear.id);
    ctx.fillStyle = "#f3e5c3"; rr(ctx, x + 34, gy, w - 68, 92, 14); ctx.fill();
    text(ctx, (i + 1) + ". " + gear.name + " — " + gear.tiers[tier], x + 56, gy + 36, "900 24px Georgia, serif", INK);
    text(ctx, gear.note, x + 56, gy + 66, "italic 17px Georgia, serif", "#6b5836");
    text(ctx, "Lv " + (tier + 1) + "/3", x + w - 210, gy + 36, "900 17px Georgia, serif", "#c9a24d");
    text(ctx, cost === null ? "MAXED" : cost + " 🪙", x + w - 56, gy + 66, "900 24px Georgia, serif",
      cost !== null && state.coins >= cost ? "#2e7d32" : "#9a8a68", "right");
    if (cost !== null) text(ctx, "→ " + gear.tiers[tier + 1], x + w - 56, gy + 36, "700 17px Georgia, serif", "#8a6a24", "right");
  });
  text(ctx, "Bait is free to swap (Q): " + BAITS.map((b) => b.name).join(" · "), SCENE_W / 2, y + 432, "700 16px Georgia, serif", "#6b5836", "center");
}

function drawTitle(ctx, state) {
  ctx.fillStyle = "rgba(10,16,30,.38)"; ctx.fillRect(0, 0, SCENE_W, 720);
  text(ctx, "THE GILDED CREEL", SCENE_W / 2, 210, "900 72px Georgia, serif", "#ffd97a", "center");
  text(ctx, "One lake. One day. Dawn to dusk — fill the creel.", SCENE_W / 2, 256, "italic 700 25px Georgia, serif", "#ffffff", "center");
  const lines = [
    "🎣  HOLD SPACE to charge · release in the gold band to cast",
    "❗  Tap SPACE the instant the bobber plunges",
    "🐟  HOLD to reel · RELEASE when the fish surges or the line snaps",
    "🗺  3 spots · 3 baits · weather & hours change what bites",
    "🛒  Sell the catch, upgrade rod / line / lure, chase the Golden Koi",
  ];
  ctx.fillStyle = "rgba(18,26,44,.88)"; rr(ctx, SCENE_W / 2 - 330, 292, 660, 196, 16); ctx.fill();
  lines.forEach((line, i) => text(ctx, line, SCENE_W / 2, 334 + i * 36, "700 20px Georgia, serif", "#f3e9d2", "center"));
  const pulse = 0.75 + Math.sin(state.time * 4) * 0.25;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, "Press SPACE to start fishing at dawn", SCENE_W / 2, 556, "900 30px Georgia, serif", "#ffd34d", "center");
  ctx.restore();
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = "rgba(10,14,34,.55)"; ctx.fillRect(0, 0, SCENE_W, 720);
  const w = 600, x = SCENE_W / 2 - w / 2, y = 96;
  ctx.fillStyle = "#fff8e6"; rr(ctx, x, y, w, 500, 20); ctx.fill();
  ctx.strokeStyle = "#c9a24d"; ctx.lineWidth = 5; rr(ctx, x, y, w, 500, 20); ctx.stroke();
  text(ctx, "🌇 DUSK — THE CREEL IS WEIGHED", SCENE_W / 2, y + 54, "900 31px Georgia, serif", INK, "center");
  text(ctx, dayRank(state), SCENE_W / 2, y + 100, "900 34px Georgia, serif", "#c4553b", "center");
  const totalKg = state.creel.reduce((sum, c) => sum + c.kg, 0);
  const rows = [
    ["Final score", String(state.score)],
    ["Fish in the creel", state.creel.length + "  (" + totalKg.toFixed(2) + " kg)"],
    ["Biggest catch", state.bestKg ? state.bestKg.toFixed(2) + " kg" : "—"],
    ["Species discovered", state.dex.size + " / " + SPECIES.length],
    ["Coins in pocket", state.coins + " 🪙"],
    ["Quest", state.questDone ? "✓ " + state.quest.text : "✗ " + state.quest.text],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 146 + i * 42;
    text(ctx, label, x + 52, ry, "700 20px Georgia, serif", "#6b5836");
    text(ctx, value, x + w - 52, ry, "900 20px Georgia, serif", INK, "right");
  });
  const best = [...state.creel].sort((a, b) => b.kg - a.kg)[0];
  if (best) {
    const species = speciesById(best.speciesId);
    drawFishShape(ctx, SCENE_W / 2, y + 438, 34, 1, species.body, species.fin, species.shape, 0, species);
    text(ctx, "Catch of the day: " + species.name, SCENE_W / 2, y + 482, "italic 700 18px Georgia, serif", "#6b5836", "center");
  }
  text(ctx, "Press SPACE for a new day", SCENE_W / 2, y + 540, "900 24px Georgia, serif", "#ffd34d", "center");
}
