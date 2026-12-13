// render.js — painting the lake: dawn-to-dusk sky, pine shore, dock and angler,
// a living underwater, and every fish drawn as its own species.
import { SCENE_W, WATER_Y, skyPalette, sunPosition } from "./lake.js";
import { bobberPosition } from "./cast.js";
import { fishPosition } from "./reel.js";
import { dayFraction } from "./state.js";

export const ROD_TIP = { x: 238, y: 262 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawScene(ctx, state) {
  const pal = skyPalette(state);
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, pal.top); sky.addColorStop(0.62, pal.mid); sky.addColorStop(1, pal.low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, WATER_Y);

  drawSunAndClouds(ctx, state, pal);
  drawFarShore(ctx, state);
  drawWater(ctx, state, pal);
  drawUnderwater(ctx, state);
  drawDockAndAngler(ctx, state);
  drawLineAndBobber(ctx, state);
  if (state.weather === "rain") drawRain(ctx, state);
}

function drawSunAndClouds(ctx, state, pal) {
  const sun = sunPosition(state);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 130);
  glow.addColorStop(0, pal.sun); glow.addColorStop(1, "rgba(255,220,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - 140, sun.y - 140, 280, 280);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, 6.29); ctx.fill();

  ctx.fillStyle = state.weather === "rain" ? "rgba(90,104,124,.85)" : "rgba(255,252,246,.88)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 213 + state.time * (6 + i * 2)) % (SCENE_W + 240)) - 120;
    const cy = 52 + (i % 3) * 44;
    for (const [dx, dy, r] of [[0, 0, 34], [34, 6, 26], [-36, 8, 24], [8, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, 6.29); ctx.fill();
    }
  }
  // Birds heading home as dusk nears.
  ctx.strokeStyle = "rgba(40,44,70,.8)"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const bx = 560 + i * 46 + Math.sin(state.time + i) * 6;
    const by = 96 + i * 16 + Math.cos(state.time * 1.4 + i) * 4;
    const flap = Math.sin(state.time * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx, by - 5, bx, by);
    ctx.quadraticCurveTo(bx, by - 5, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawFarShore(ctx, state) {
  // Layered mountains, then a pine ridge, then a tiny lantern boat far out.
  ctx.fillStyle = "rgba(84,102,148,.75)";
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (const [x, y] of [[0, 300], [150, 196], [290, 292], [430, 172], [570, 286], [700, 214], [884, 310], [884, WATER_Y]]) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (const [x, y] of [[150, 196], [430, 172]]) {
    ctx.beginPath(); ctx.moveTo(x - 26, y + 34); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 34);
    ctx.lineTo(x + 9, y + 26); ctx.lineTo(x, y + 36); ctx.lineTo(x - 11, y + 25); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#2e5d4b";
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= SCENE_W; x += 44) ctx.lineTo(x, 352 + Math.sin(x * 0.017) * 20);
  ctx.lineTo(SCENE_W, WATER_Y); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = 18 + i * 34 + Math.sin(i * 7.3) * 7;
    const base = 366 + Math.sin(x * 0.017) * 20;
    const h = 44 + ((i * 37) % 30);
    ctx.fillStyle = i % 2 ? "#26503f" : "#2f6450";
    for (let tier = 0; tier < 3; tier++) {
      const w = 26 - tier * 6, y = base - tier * (h / 3);
      ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h / 2.4); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
    }
  }
  // Distant rowboat with a lantern — the Lantern Deep's namesake.
  const bx = 742, by = WATER_Y - 6 + Math.sin(state.time * 1.6) * 2;
  ctx.fillStyle = "#4a3423";
  ctx.beginPath(); ctx.moveTo(bx - 42, by); ctx.lineTo(bx + 42, by); ctx.lineTo(bx + 28, by + 13); ctx.lineTo(bx - 28, by + 13); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#4a3423"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx + 6, by); ctx.lineTo(bx + 6, by - 34); ctx.stroke();
  const lamp = ctx.createRadialGradient(bx + 6, by - 40, 2, bx + 6, by - 40, 42);
  lamp.addColorStop(0, "rgba(255,214,110,.95)"); lamp.addColorStop(1, "rgba(255,214,110,0)");
  ctx.fillStyle = lamp; ctx.fillRect(bx - 40, by - 84, 92, 92);
  ctx.fillStyle = "#ffd66e"; rr(ctx, bx, by - 48, 12, 15, 3); ctx.fill();
}

function drawWater(ctx, state, pal) {
  const water = ctx.createLinearGradient(0, WATER_Y, 0, 720);
  const dusk = dayFraction(state);
  water.addColorStop(0, state.weather === "rain" ? "#5d7d8c" : "#5fa8c9");
  water.addColorStop(0.35, "#2e6d96");
  water.addColorStop(1, dusk > 0.8 ? "#173a5e" : "#1d527a");
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, SCENE_W, 720 - WATER_Y);
  // Sun glitter path.
  const sun = sunPosition(state);
  ctx.fillStyle = "rgba(255,226,150,.5)";
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 8 + i * 7;
    const w = 14 + i * 3.4 + Math.sin(state.time * 3 + i * 2.7) * 12;
    ctx.fillRect(sun.x - w / 2 + Math.sin(i * 9.1) * 16, y, w, 3);
  }
  // Rolling surface lines.
  ctx.strokeStyle = "rgba(255,255,255,.34)"; ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= SCENE_W; x += 16) {
      const y = WATER_Y + 4 + row * 13 + Math.sin(x * 0.03 + state.time * (1.6 + row * 0.4)) * 2.6;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = pal.low;
  ctx.globalAlpha = 0.28; ctx.fillRect(0, WATER_Y, SCENE_W, 5); ctx.globalAlpha = 1;
}

function drawUnderwater(ctx, state) {
  // God-rays, weed beds, rocks — and the shadow-fish that promise bites.
  ctx.save();
  ctx.beginPath(); ctx.rect(0, WATER_Y + 6, SCENE_W, 720 - WATER_Y); ctx.clip();
  ctx.fillStyle = "rgba(190,235,255,.10)";
  for (let i = 0; i < 5; i++) {
    const x = 240 + i * 150 + Math.sin(state.time * 0.4 + i) * 18;
    ctx.beginPath(); ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 44, WATER_Y);
    ctx.lineTo(x + 130, 720); ctx.lineTo(x + 40, 720); ctx.closePath(); ctx.fill();
  }
  for (const fish of state.shadows) {
    drawFishShape(ctx, fish.x, fish.y + Math.sin(fish.phase) * 5, fish.size,
      fish.dir, fish.golden ? "rgba(255,205,80,.75)" : "rgba(16,48,72,.62)",
      fish.golden ? "rgba(255,170,40,.75)" : "rgba(16,48,72,.62)", "slim", state.time * 6 + fish.phase);
  }
  // Weed and rocks along the lake bed.
  for (let i = 0; i < 22; i++) {
    const x = 236 + i * 30 + Math.sin(i * 5.1) * 8;
    const h = 44 + ((i * 53) % 66);
    ctx.strokeStyle = i % 3 ? "rgba(46,130,92,.8)" : "rgba(84,168,110,.8)";
    ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, 720);
    ctx.quadraticCurveTo(x + Math.sin(state.time * 1.3 + i) * 12, 720 - h * 0.6,
      x + Math.sin(state.time * 1.3 + i + 1) * 18, 720 - h);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(38,66,88,.9)";
  for (const [x, w, h] of [[300, 90, 26], [520, 130, 34], [760, 110, 28]]) {
    ctx.beginPath(); ctx.ellipse(x, 722, w / 2, h, 0, Math.PI, 6.29); ctx.fill();
  }
  // Rising bubbles.
  ctx.strokeStyle = "rgba(220,245,255,.55)"; ctx.lineWidth = 1.6;
  for (let i = 0; i < 14; i++) {
    const bx = 280 + ((i * 97) % 560);
    const by = 700 - ((state.time * (16 + i * 3) + i * 61) % 250);
    ctx.beginPath(); ctx.arc(bx + Math.sin(state.time * 2 + i) * 4, by, 2.6 + (i % 3), 0, 6.29); ctx.stroke();
  }
  ctx.restore();
}

function drawDockAndAngler(ctx, state) {
  // Reeds at the left bank.
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 13, h = 96 + ((i * 41) % 60);
    ctx.strokeStyle = "#3d7a4e"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, 470);
    ctx.quadraticCurveTo(x + 6, 470 - h * 0.6, x + Math.sin(state.time + i) * 7, 470 - h); ctx.stroke();
    ctx.fillStyle = "#7a5230";
    ctx.beginPath(); ctx.ellipse(x + Math.sin(state.time + i) * 7, 462 - h, 4, 13, 0.2, 0, 6.29); ctx.fill();
  }
  // Wooden dock.
  ctx.fillStyle = "#8a5f38";
  ctx.fillRect(0, 392, 252, 16);
  ctx.fillStyle = "#75502c";
  for (let x = 6; x < 252; x += 34) ctx.fillRect(x, 392, 3, 16);
  ctx.fillStyle = "#5e3f21";
  ctx.fillRect(28, 408, 14, 84); ctx.fillRect(214, 408, 14, 96);
  // Creel basket + lantern post on the dock.
  ctx.fillStyle = "#b5854a"; rr(ctx, 62, 356, 44, 38, 6); ctx.fill();
  ctx.strokeStyle = "#8a5f38"; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(62, 356 + i * 9); ctx.lineTo(106, 356 + i * 9); ctx.stroke(); }
  if (state.creel.length) {
    drawFishShape(ctx, 84, 352, 22, 1, "#c9d6d8", "#8fa5a8", "slim", 0);
  }
  ctx.fillStyle = "#4a3423"; ctx.fillRect(20, 300, 6, 92);
  const lamp = ctx.createRadialGradient(23, 292, 2, 23, 292, 52);
  lamp.addColorStop(0, "rgba(255,214,110,.9)"); lamp.addColorStop(1, "rgba(255,214,110,0)");
  ctx.fillStyle = lamp; ctx.fillRect(-32, 238, 112, 112);
  ctx.fillStyle = "#ffd66e"; rr(ctx, 15, 282, 16, 20, 4); ctx.fill();
  ctx.strokeStyle = "#4a3423"; ctx.lineWidth = 2.4; rr(ctx, 15, 282, 16, 20, 4); ctx.stroke();

  drawAngler(ctx, state);
}

function drawAngler(ctx, state) {
  const x = 158, feet = 392;
  const lean = state.phase === "duel" ? -7 : state.phase === "charging" ? -4 : 0;
  const bob = Math.sin(state.time * 1.8) * 1.6;
  ctx.save();
  ctx.translate(x, feet + bob);
  // Legs and boots.
  ctx.strokeStyle = "#3c4a63"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-3, -52); ctx.lineTo(-9, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -52); ctx.lineTo(16, -6); ctx.stroke();
  ctx.fillStyle = "#4a3423";
  rr(ctx, -20, -9, 22, 9, 4); ctx.fill(); rr(ctx, 8, -9, 24, 9, 4); ctx.fill();
  // Coat.
  ctx.fillStyle = "#c4553b";
  ctx.beginPath();
  ctx.moveTo(-17 + lean, -108); ctx.lineTo(19 + lean, -108); ctx.lineTo(23, -46); ctx.lineTo(-20, -46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a8432c"; ctx.fillRect(-20, -56, 43, 10);
  // Head, beard, wide hat.
  ctx.fillStyle = "#f0c297";
  ctx.beginPath(); ctx.arc(3 + lean, -124, 16, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#e8e2d4";
  ctx.beginPath(); ctx.ellipse(10 + lean, -110, 10, 14, 0.25, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#e5b95c";
  ctx.beginPath(); ctx.ellipse(2 + lean, -136, 30, 7, -0.06, 0, 6.29); ctx.fill();
  rr(ctx, -13 + lean, -154, 31, 20, 7); ctx.fill();
  ctx.fillStyle = "#b03a2a"; ctx.fillRect(-13 + lean, -140, 31, 6);
  // Arms to the rod grip.
  ctx.strokeStyle = "#c4553b"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(12 + lean, -100); ctx.lineTo(40, -84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8 + lean, -92); ctx.lineTo(30, -70); ctx.stroke();
  ctx.fillStyle = "#f0c297";
  ctx.beginPath(); ctx.arc(40, -84, 7, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(30, -70, 7, 0, 6.29); ctx.fill();
  ctx.restore();

  // The rod itself bends with tension — the duel you can see.
  const tension = state.phase === "duel" ? state.cast.tension : state.phase === "charging" ? state.cast.power * 0.5 : 0.08;
  const tipX = ROD_TIP.x - tension * 26;
  const tipY = ROD_TIP.y + tension * 42;
  ctx.strokeStyle = state.gear.rod === 2 ? "#d8a83c" : "#6d4a2a";
  ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x + 26, feet - 66 + bob);
  ctx.quadraticCurveTo(x + 66, feet - 116, tipX, tipY); ctx.stroke();
  ctx.fillStyle = "#39424f";
  ctx.beginPath(); ctx.arc(x + 38, feet - 76 + bob, 8, 0, 6.29); ctx.fill();
  state._rodTip = { x: tipX, y: tipY };
}

function drawLineAndBobber(ctx, state) {
  const tip = state._rodTip || ROD_TIP;
  const phase = state.phase;
  ctx.strokeStyle = "rgba(245,250,255,.92)"; ctx.lineWidth = 1.8;
  if (phase === "duel" && state.cast) {
    const fish = fishPosition(state);
    const sag = state.cast.mood === "surge" ? 4 : 34 * (1 - state.cast.tension);
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fish.x) / 2, (tip.y + fish.y) / 2 + sag, fish.x - 26, fish.y);
    ctx.stroke();
    // Splash ring where the fish fights.
    ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const r = 26 + i * 17 + Math.sin(state.time * 6 - i) * 5;
      ctx.beginPath(); ctx.ellipse(fish.x, WATER_Y + 8, r, r * 0.24, 0, 0, 6.29); ctx.stroke();
    }
    const s = state.cast.species;
    const warnFlash = state.cast.mood === "warn" && Math.sin(state.time * 18) > 0;
    drawFishShape(ctx, fish.x, fish.y, 44 + Math.min(38, state.cast.kg * 3.2), -1,
      warnFlash ? "#ff6b5e" : s.body, s.fin, s.shape, state.time * 11, s);
    if (fish.airborne) drawSplash(ctx, fish.x, WATER_Y + 6, state.time);
    return;
  }
  const bobber = bobberPosition(state);
  if (bobber && ["flying", "waiting", "bite"].includes(phase)) {
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bobber.x) / 2, Math.min(tip.y, bobber.y) - 26, bobber.x, bobber.y);
    ctx.stroke();
    if (phase !== "flying") {
      ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        const r = 15 + i * 15 + Math.sin(state.time * 2.6 - i * 1.2) * 4 + (phase === "bite" ? 9 : 0);
        ctx.beginPath(); ctx.ellipse(bobber.x, WATER_Y + 6, r, r * 0.22, 0, 0, 6.29); ctx.stroke();
      }
      // The hook and bait below the bobber.
      ctx.strokeStyle = "rgba(240,248,255,.65)"; ctx.lineWidth = 1.6;
      const hookY = WATER_Y + 26 + state.cast.depth * 180;
      ctx.beginPath(); ctx.moveTo(bobber.x, bobber.y + 8); ctx.lineTo(bobber.x, hookY); ctx.stroke();
      ctx.fillStyle = state.bait.id === "glowjig" ? "#ffe08a" : state.bait.id === "spinner" ? "#ffd34d" : "#e88ca0";
      ctx.beginPath(); ctx.arc(bobber.x, hookY + 5, 6, 0, 6.29); ctx.fill();
    }
    // Red-and-white bobber, big enough to read across the lake.
    ctx.fillStyle = "#f7f3e8";
    ctx.beginPath(); ctx.arc(bobber.x, bobber.y, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#e23b2e";
    ctx.beginPath(); ctx.arc(bobber.x, bobber.y, 11, Math.PI, 6.29); ctx.fill();
    ctx.strokeStyle = "#8a2a20"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bobber.x, bobber.y - 11); ctx.lineTo(bobber.x, bobber.y - 22); ctx.stroke();
    ctx.fillStyle = "#ffd34d";
    ctx.beginPath(); ctx.arc(bobber.x, bobber.y - 24, 4.5, 0, 6.29); ctx.fill();
    if (phase === "bite") {
      ctx.font = "900 64px Georgia, serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 8; ctx.strokeStyle = "#7a1d12";
      ctx.strokeText("!", bobber.x + 30, bobber.y - 44);
      ctx.fillStyle = "#ffd34d";
      ctx.fillText("!", bobber.x + 30, bobber.y - 44);
    }
  }
}

export function drawSplash(ctx, x, y, time) {
  ctx.fillStyle = "rgba(255,255,255,.9)";
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI;
    const d = 22 + ((i * 37) % 34) + Math.sin(time * 9 + i) * 5;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d * 1.5, y - Math.sin(a) * d * 0.85, 3.4, 0, 6.29);
    ctx.fill();
  }
}

function drawRain(ctx, state) {
  ctx.strokeStyle = "rgba(210,232,245,.55)"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = (i * 53 + state.time * 260) % (SCENE_W + 80) - 40;
    const y = (i * 89 + state.time * 620) % 720;
    ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.4)";
  for (let i = 0; i < 12; i++) {
    const x = 260 + ((i * 71 + Math.floor(state.time * 2) * 37) % 580);
    ctx.beginPath(); ctx.ellipse(x, WATER_Y + 14 + (i % 4) * 16, 12, 3.4, 0, 0, 6.29); ctx.stroke();
  }
}

// One fish, drawn as its species: body plan, fins, markings, whiskers, glow.
export function drawFishShape(ctx, x, y, size, dir, body, fin, shape, wiggle = 0, species = null) {
  const L = size * 2;                       // length
  const H = size * (shape === "round" ? 1.25 : shape === "eel" ? 0.42 : shape === "long" ? 0.62 : 0.92);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(wiggle) * 0.06);
  if (species && species.glow) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.85);
    glow.addColorStop(0, "rgba(255,220,120,.5)"); glow.addColorStop(1, "rgba(255,220,120,0)");
    ctx.fillStyle = glow; ctx.fillRect(-L, -L * 0.7, L * 2, L * 1.4);
  }
  const tailSwing = Math.sin(wiggle * 1.6) * H * 0.22;
  // Tail fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.68, -H * 0.52 + tailSwing);
  ctx.lineTo(-L * 0.6, tailSwing * 0.4);
  ctx.lineTo(-L * 0.68, H * 0.52 + tailSwing);
  ctx.closePath(); ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.55, body); grad.addColorStop(1, "rgba(255,255,255,.75)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.1, -H * 0.62, L * 0.3, -H * 0.34);
  ctx.quadraticCurveTo(L * 0.52, -H * 0.1, L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.52, H * 0.14, L * 0.3, H * 0.36);
  ctx.quadraticCurveTo(-L * 0.1, H * 0.6, -L * 0.46, 0);
  ctx.fill();
  // Dorsal + pectoral fins.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -H * 0.44); ctx.lineTo(L * 0.02, -H * 0.78); ctx.lineTo(L * 0.2, -H * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(L * 0.08, H * 0.2); ctx.lineTo(-L * 0.06, H * 0.52); ctx.lineTo(L * 0.2, H * 0.34);
  ctx.closePath(); ctx.fill();
  // Markings.
  if (species && species.stripes) {
    ctx.strokeStyle = "rgba(60,30,16,.55)"; ctx.lineWidth = Math.max(2, size * 0.09);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.28 + i * L * 0.17, -H * 0.42);
      ctx.quadraticCurveTo(-L * 0.2 + i * L * 0.17, 0, -L * 0.28 + i * L * 0.17, H * 0.42);
      ctx.stroke();
    }
  }
  if (species && species.spots) {
    ctx.fillStyle = "rgba(40,50,44,.5)";
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.34 + (i % 5) * L * 0.16, -H * 0.24 + Math.floor(i / 5) * H * 0.34 + (i % 2) * 4, Math.max(1.8, size * 0.055), 0, 6.29);
      ctx.fill();
    }
  }
  if (species && species.scales) {
    ctx.strokeStyle = "rgba(70,58,30,.4)"; ctx.lineWidth = 1.6;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.3 + i * L * 0.15 + (row % 2) * 7, -H * 0.22 + row * H * 0.22, size * 0.14, 0.2, 2.9);
      ctx.stroke();
    }
  }
  if (species && species.whiskers) {
    ctx.strokeStyle = fin; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.48, s * H * 0.08);
      ctx.quadraticCurveTo(L * 0.66, s * H * 0.3, L * 0.6, s * H * 0.52); ctx.stroke();
    }
  }
  // Gill, eye, mouth.
  ctx.strokeStyle = "rgba(30,40,50,.45)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(L * 0.26, 0, H * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(L * 0.38, -H * 0.14, Math.max(3, size * 0.11), 0, 6.29); ctx.fill();
  ctx.fillStyle = "#16202b";
  ctx.beginPath(); ctx.arc(L * 0.4, -H * 0.14, Math.max(1.8, size * 0.06), 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(30,40,50,.6)";
  ctx.beginPath(); ctx.arc(L * 0.5, H * 0.08, size * 0.09, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}
