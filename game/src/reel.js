// reel.js — the reel duel. Hold to wind the fish in; release when it surges.
// Reading the fish beats mashing: tension in the red snaps the line, and a
// slack line for too long lets it shake the hook free.
import { recordCatch, say, shout } from "./state.js";
import { clamp, range } from "./rng.js";

export function startDuel(state) {
  const cast = state.cast;
  const species = cast.species;
  cast.kg = Math.round(range(state.rng, species.kg[0], species.kg[1]) * 100) / 100;
  cast.distance = 0.82;                       // 1 = far out, 0 = in the net
  cast.tension = 0.25;
  cast.fishStamina = 1;
  cast.slack = 0;
  cast.mood = "calm";                         // calm | warn | surge | tired
  cast.moodTimer = range(state.rng, 0.7, 1.4);
  cast.leap = 0;
  cast.t = 0;
  state.phase = "duel";
  shout(state, cast.perfect ? "PERFECT HOOK!" : "FISH ON!", 1.1);
}

export function tensionLimit(state) {
  return 0.78 + state.gear.line * 0.11;       // better line, braver hands
}

export function updateDuel(state, dt, holding) {
  const cast = state.cast;
  const species = cast.species;
  cast.t += dt;
  cast.moodTimer -= dt;

  // The fish telegraphs: it flashes and gathers itself before every surge.
  if (cast.moodTimer <= 0) {
    if (cast.mood === "calm" || cast.mood === "tired") {
      cast.mood = cast.fishStamina > 0.22 ? "warn" : "tired";
      cast.moodTimer = 0.55;
    } else if (cast.mood === "warn") {
      cast.mood = "surge";
      cast.moodTimer = range(state.rng, 0.55, 1.0) * (0.7 + species.fight * 0.35);
      cast.leap = 1;
    } else {
      cast.mood = cast.fishStamina > 0.22 ? "calm" : "tired";
      cast.moodTimer = range(state.rng, 0.8, 1.7) / species.fight;
    }
  }
  cast.leap = Math.max(0, cast.leap - dt * 1.6);

  const reelPower = 0.23 + state.gear.rod * 0.05;
  if (holding) {
    cast.distance -= reelPower * dt * (cast.mood === "tired" ? 1.7 : 1);
    cast.tension += dt * (cast.mood === "surge" ? 0.85 : cast.mood === "warn" ? 0.42 : 0.2) * species.fight;
    cast.fishStamina -= dt * 0.085 * (cast.mood === "calm" ? 1.5 : 0.7);
    cast.slack = Math.max(0, cast.slack - dt * 2.2);
  } else {
    cast.tension -= dt * 0.85;
    if (cast.mood === "surge") cast.distance += dt * 0.14 * species.fight;
    cast.slack += dt * (cast.mood === "tired" ? 0.25 : 0.55);
  }
  if (cast.mood === "surge" && holding) cast.distance += dt * 0.05 * species.fight;
  cast.tension = clamp(cast.tension, 0, 1.15);
  cast.distance = clamp(cast.distance, 0, 1);
  cast.fishStamina = clamp(cast.fishStamina, 0, 1);

  if (cast.tension >= 1) return endDuel(state, "The line snapped! " + species.name + " keeps the lure.");
  if (cast.slack >= 1) return endDuel(state, "Slack line — it shook the hook free.");
  if (cast.distance <= 0.02) {
    const caught = recordCatch(state, species, cast.kg, cast.perfect);
    state.phase = "caught";
    cast.t = 0;
    say(state, species.name + " in the creel!", 3);
    return caught;
  }
  return null;
}

function endDuel(state, reason) {
  state.combo = 0;
  state.phase = "escaped";
  state.cast.escapeReason = reason;
  state.cast.t = 0;
  return null;
}

// Where the fish is drawn: distance maps onto the water, leaps arc above it.
export function fishPosition(state) {
  const cast = state.cast;
  const x = 262 + cast.distance * 560;
  const leapArc = Math.sin(Math.min(1, cast.leap) * Math.PI) * 120;
  const y = 452 + cast.distance * 130 - leapArc + Math.sin(state.time * 6) * 4;
  return { x, y, airborne: cast.leap > 0.12 };
}
