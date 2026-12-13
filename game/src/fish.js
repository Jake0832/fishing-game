// fish.js — the lake's cast of characters: 14 species, 3 spots, 3 baits, gear, quests.
// Every species has a home depth, a favourite spot, hours it feeds, and weather it loves,
// so where / when / with what you cast genuinely changes what bites.

export const RARITY = {
  common:    { label: "COMMON",    color: "#b9c7c9", stars: 1 },
  uncommon:  { label: "UNCOMMON",  color: "#7fd08a", stars: 2 },
  rare:      { label: "RARE",      color: "#5fb4e8", stars: 3 },
  epic:      { label: "EPIC",      color: "#c792ea", stars: 4 },
  legendary: { label: "LEGENDARY", color: "#ffd34d", stars: 5 },
};

// depth: 0 shallow .. 1 deep. hours: [from,to] in day-clock hours. fight: reel-duel strength.
export const SPECIES = [
  { id: "minnow",   name: "Silver Minnow",   rarity: "common",    kg: [0.05, 0.3],  coins: 4,   depth: 0.1,  spot: "reeds", hours: [6, 18], weather: "any",   fight: 0.25, body: "#cfd8da", fin: "#8fa5a8", shape: "slim" },
  { id: "perch",    name: "Ember Perch",     rarity: "common",    kg: [0.2, 0.9],   coins: 8,   depth: 0.3,  spot: "reeds", hours: [6, 18], weather: "any",   fight: 0.4,  body: "#e08a3c", fin: "#a34d1d", shape: "perch", stripes: true },
  { id: "bluegill", name: "Bluegill",        rarity: "common",    kg: [0.15, 0.7],  coins: 7,   depth: 0.25, spot: "dock",  hours: [7, 17], weather: "sun",   fight: 0.35, body: "#5f8fc4", fin: "#2e4d7a", shape: "round" },
  { id: "trout",    name: "Rainbow Trout",   rarity: "uncommon",  kg: [0.5, 2.4],   coins: 18,  depth: 0.45, spot: "dock",  hours: [6, 11], weather: "any",   fight: 0.65, body: "#9fb8a4", fin: "#e26d8a", shape: "slim", spots: true },
  { id: "bass",     name: "Largemouth Bass", rarity: "uncommon",  kg: [0.8, 3.6],   coins: 24,  depth: 0.4,  spot: "reeds", hours: [8, 18], weather: "any",   fight: 0.8,  body: "#6d8f57", fin: "#42592f", shape: "bass" },
  { id: "catfish",  name: "Mud Catfish",     rarity: "uncommon",  kg: [1.2, 5.5],   coins: 26,  depth: 0.85, spot: "deep",  hours: [12, 18], weather: "rain", fight: 0.9,  body: "#6b6f7d", fin: "#3d4049", shape: "cat", whiskers: true },
  { id: "pike",     name: "Pine Pike",       rarity: "rare",      kg: [1.5, 6.5],   coins: 45,  depth: 0.55, spot: "reeds", hours: [6, 13], weather: "wind",  fight: 1.1,  body: "#7a9a52", fin: "#4c652f", shape: "long", spots: true },
  { id: "carp",     name: "Mirror Carp",     rarity: "rare",      kg: [2, 9],       coins: 52,  depth: 0.7,  spot: "deep",  hours: [9, 18], weather: "sun",   fight: 1.0,  body: "#c9a24d", fin: "#8a6a24", shape: "round", scales: true },
  { id: "eel",      name: "Lantern Eel",     rarity: "rare",      kg: [0.8, 3.2],   coins: 58,  depth: 0.95, spot: "deep",  hours: [15, 18], weather: "any",  fight: 1.05, body: "#4d7d86", fin: "#ffe08a", shape: "eel", glow: true },
  { id: "salmon",   name: "Copper Salmon",   rarity: "epic",      kg: [2.5, 8.5],   coins: 95,  depth: 0.5,  spot: "dock",  hours: [6, 10], weather: "rain",  fight: 1.35, body: "#d97f5a", fin: "#8f4526", shape: "slim", spots: true },
  { id: "sturgeon", name: "Old Sturgeon",    rarity: "epic",      kg: [6, 22],      coins: 140, depth: 1.0,  spot: "deep",  hours: [10, 18], weather: "any",  fight: 1.5,  body: "#8b93a1", fin: "#565e6b", shape: "long", scales: true },
  { id: "koi",      name: "Golden Koi",      rarity: "epic",      kg: [1, 4.5],     coins: 160, depth: 0.35, spot: "dock",  hours: [16, 18], weather: "sun",  fight: 1.15, body: "#ffb62e", fin: "#fff3d6", shape: "round", glow: true },
  { id: "moonfish", name: "Moonfish",        rarity: "legendary", kg: [3, 9],       coins: 320, depth: 0.8,  spot: "deep",  hours: [17, 18], weather: "any",  fight: 1.7,  body: "#dfe9ff", fin: "#9db8e8", shape: "round", glow: true },
  { id: "levi",     name: "Grandfather Levi", rarity: "legendary", kg: [14, 40],    coins: 500, depth: 1.0,  spot: "deep",  hours: [6, 18], weather: "rain",  fight: 2.0,  body: "#3f6d6a", fin: "#ffd34d", shape: "bass", glow: true },
];

export const SPOTS = [
  { id: "reeds", key: "1", name: "Reed Shallows", depth: [0.05, 0.55], note: "Perch & bass hide in the reeds" },
  { id: "dock",  key: "2", name: "Pine Dock",     depth: [0.3, 0.75],  note: "Trout at dawn, koi at dusk" },
  { id: "deep",  key: "3", name: "Lantern Deep",  depth: [0.6, 1.0],   note: "Big old fish. Long casts only" },
];

export const BAITS = [
  { id: "worm",    name: "Worm",       note: "Reliable. Everything nibbles.", bite: 1.0, rare: 1.0 },
  { id: "spinner", name: "Spinner",    note: "Predators chase it. Faster bites.", bite: 1.35, rare: 1.15 },
  { id: "glowjig", name: "Glow Jig",   note: "Deep & dusk fish can't resist.", bite: 0.9, rare: 1.7 },
];

export const GEAR = [
  { id: "rod",  name: "Rod",  tiers: ["Bamboo Rod", "Carbon Rod", "Gilded Rod"],    costs: [0, 120, 320], note: "Reels faster, casts farther" },
  { id: "line", name: "Line", tiers: ["Cotton Line", "Braided Line", "Moonwire"],   costs: [0, 90, 260],  note: "Holds more tension before snapping" },
  { id: "lure", name: "Lure", tiers: ["Plain Hooks", "Shiny Lures", "Lantern Lures"], costs: [0, 100, 280], note: "Rarer fish come to look" },
];

export const QUESTS = [
  { id: "q-bass",  text: "Catch 2 Largemouth Bass",        target: { species: "bass", count: 2 }, bonus: 60 },
  { id: "q-heavy", text: "Land a fish over 4 kg",          target: { kg: 4 },                       bonus: 80 },
  { id: "q-rare",  text: "Catch a RARE or better fish",    target: { rarity: 3 },                   bonus: 90 },
  { id: "q-five",  text: "Fill the creel: 5 fish",         target: { total: 5 },                    bonus: 70 },
  { id: "q-koi",   text: "Golden Koi at dusk (16:00+)",    target: { species: "koi", count: 1 },    bonus: 200 },
];

export const WEATHERS = [
  { id: "sun",  name: "Sunny",  icon: "☀" },
  { id: "wind", name: "Breezy", icon: "≋" },
  { id: "rain", name: "Rain",   icon: "☂" },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function rarityRank(species) { return RARITY[species.rarity].stars; }
