// lake.js — the living lake: passing hours, turning weather, fish shadows that
// drift toward your bobber, ripples, rain and drifting clouds.
import { WEATHERS } from "./fish.js";
import { DAY_END, DAY_SECONDS, dayFraction } from "./state.js";
import { pick, range } from "./rng.js";

export const SCENE_W = 884;      // lake scene width; the log panel owns the rest
export const WATER_Y = 408;      // surface line
export const DOCK_X = 150;       // where the angler stands

export function advanceClock(state, dt) {
  if (state.phase === "title" || state.phase === "dayend") return;
  state.clock += dt * (12 / DAY_SECONDS);
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = range(state.rng, 30, 55);
    const next = pick(state.rng, WEATHERS).id;
    if (next !== state.weather) {
      state.weather = next;
      state.message = next === "rain" ? "Rain rolls in — deep fish wake up."
        : next === "wind" ? "A breeze picks up — pike hunt the reeds."
        : "The sun comes back out.";
      state.messageTimer = 3;
    }
  }
  if (state.clock >= DAY_END && state.phase !== "duel" && state.phase !== "caught") {
    state.clock = DAY_END;
    state.phase = "dayend";
    state.cast = null;
  }
}

export function spawnShadows(state) {
  state.shadows = [];
  for (let i = 0; i < 9; i++) {
    state.shadows.push({
      x: range(state.rng, 260, SCENE_W - 40),
      y: range(state.rng, WATER_Y + 46, 668),
      size: range(state.rng, 16, 44),
      dir: state.rng() < 0.5 ? -1 : 1,
      speed: range(state.rng, 9, 26),
      phase: range(state.rng, 0, 6.28),
      golden: state.rng() < 0.12,
    });
  }
}

export function updateShadows(state, dt) {
  const bobber = state.cast && state.cast.bobberX ? state.cast : null;
  for (const fish of state.shadows) {
    fish.phase += dt * 3;
    let vx = fish.dir * fish.speed;
    // Curious fish drift toward a waiting bobber — a readable promise of a bite.
    if (bobber && (state.phase === "waiting" || state.phase === "bite")) {
      const dx = bobber.bobberX - fish.x;
      if (Math.abs(dx) < 260) vx += Math.sign(dx) * 34;
      const dy = (WATER_Y + 30 + bobber.depth * 190) - fish.y;
      fish.y += Math.max(-16, Math.min(16, dy)) * dt;
    }
    fish.x += vx * dt;
    if (fish.x < 230) { fish.x = 230; fish.dir = 1; }
    if (fish.x > SCENE_W - 30) { fish.x = SCENE_W - 30; fish.dir = -1; }
    if (vx > 2) fish.dir = 1; else if (vx < -2) fish.dir = -1;
  }
}

// Sky colours slide dawn gold -> noon blue -> dusk ember as the clock runs.
export function skyPalette(state) {
  const t = dayFraction(state);
  const stops = [
    { at: 0.0, top: "#3d4a7a", mid: "#e8907a", low: "#ffd9a0", sun: "#ffdf8e" },
    { at: 0.25, top: "#4a90c9", mid: "#8ec9e8", low: "#dff2f7", sun: "#fff3b0" },
    { at: 0.62, top: "#3f83c4", mid: "#7fbede", low: "#e8f4ee", sun: "#fff8c9" },
    { at: 0.86, top: "#4a4a86", mid: "#d9776a", low: "#ffc98a", sun: "#ffb35c" },
    { at: 1.0, top: "#2c2f5e", mid: "#8a5570", low: "#e89a6a", sun: "#ff9a4d" },
  ];
  let a = stops[0], b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i].at && t <= stops[i + 1].at) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const f = (t - a.at) / Math.max(0.0001, b.at - a.at);
  const mix = (c1, c2) => {
    const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const [r1, g1, b1] = p(c1), [r2, g2, b2] = p(c2);
    const m = (x, y) => Math.round(x + (y - x) * f);
    return `rgb(${m(r1, r2)},${m(g1, g2)},${m(b1, b2)})`;
  };
  if (state.weather === "rain") return { top: "#46536b", mid: "#72879b", low: "#a8bcc4", sun: "#cfd8da" };
  return { top: mix(a.top, b.top), mid: mix(a.mid, b.mid), low: mix(a.low, b.low), sun: mix(a.sun, b.sun) };
}

export function sunPosition(state) {
  const t = dayFraction(state);
  return { x: 120 + t * (SCENE_W - 220), y: 300 - Math.sin(t * Math.PI) * 215 };
}
