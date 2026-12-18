// Card pool for The Beekeeper's Gambit. Four suits — Bloom, Wing, Honey,
// Thorn — and three kinds: Bees and Plants hold a garden row, Tricks resolve
// at once. Keywords: Guard (must be attacked first in its row), Swift
// (strikes the moment it is played), Thorns n (reflects n), Bloomheart
// (heals your hive when it reaches the foe), Venom (destroys what it wounds).
export const SUITS = {
  bloom: { name: 'Bloom', glyph: '✿', colour: '#e75d90', combo: 'heal your hive 2' },
  wing: { name: 'Wing', glyph: '≋', colour: '#2e9fd8', combo: 'draw a card' },
  honey: { name: 'Honey', glyph: '⬡', colour: '#e8a013', combo: 'gain 1 nectar' },
  thorn: { name: 'Thorn', glyph: '✳', colour: '#7c4dbd', combo: 'sting the Wasp Queen for 2' },
};

export const CARDS = {
  // --- the beekeeper's deck ---
  scout:   { name: 'Dawn Scout', suit: 'wing', kind: 'Bee', cost: 1, power: 2, guard: 1, text: 'Swift. First light, first sting.', kw: ['swift'] },
  forager: { name: 'Clover Forager', suit: 'bloom', kind: 'Bee', cost: 1, power: 1, guard: 3, text: 'Bloomheart. Brings the meadow home.', kw: ['bloomheart'] },
  poppy:   { name: 'Poppy Sentry', suit: 'bloom', kind: 'Plant', cost: 2, power: 1, guard: 5, text: 'Guard. A red wall that hums.', kw: ['guard'] },
  dancer:  { name: 'Waggle Dancer', suit: 'wing', kind: 'Bee', cost: 2, power: 2, guard: 3, text: 'On play: draw a card.', kw: [], onPlay: 'draw' },
  keeper:  { name: 'Comb Keeper', suit: 'honey', kind: 'Bee', cost: 2, power: 2, guard: 4, text: 'Guard. Seals every crack with wax.', kw: ['guard'] },
  briar:   { name: 'Briar Hedge', suit: 'thorn', kind: 'Plant', cost: 2, power: 0, guard: 6, text: 'Guard, Thorns 1. Mind the fence.', kw: ['guard'], thorns: 1 },
  lancer:  { name: 'Sting Lancer', suit: 'thorn', kind: 'Bee', cost: 3, power: 4, guard: 2, text: 'Venom. One touch suffices.', kw: ['venom'] },
  medic:   { name: 'Honey Medic', suit: 'honey', kind: 'Bee', cost: 3, power: 2, guard: 4, text: 'On play: heal your hive 3.', kw: [], onPlay: 'heal3' },
  orchard: { name: 'Orchard Matriarch', suit: 'bloom', kind: 'Plant', cost: 4, power: 3, guard: 7, text: 'Guard, Bloomheart. Older than the fence.', kw: ['guard', 'bloomheart'] },
  squadron:{ name: 'Amber Squadron', suit: 'wing', kind: 'Bee', cost: 4, power: 5, guard: 3, text: 'Swift. The sky turns gold.', kw: ['swift'] },
  vault:   { name: 'Winter Vault', suit: 'honey', kind: 'Plant', cost: 5, power: 2, guard: 9, text: 'Guard, Thorns 2. Summer, saved.', kw: ['guard'], thorns: 2 },
  royal:   { name: 'The Queen Herself', suit: 'honey', kind: 'Bee', cost: 6, power: 6, guard: 6, text: 'On play: your bees gain +1 Power.', kw: [], onPlay: 'rally' },
  volley:  { name: 'Sting Volley', suit: 'thorn', kind: 'Trick', cost: 2, text: 'Deal 3 to every foe in one row.', trick: 'volley' },
  shower:  { name: 'Petal Shower', suit: 'bloom', kind: 'Trick', cost: 1, text: 'Heal your hive 4 and draw a card.', trick: 'shower' },
  smoke:   { name: 'Smoker’s Puff', suit: 'wing', kind: 'Trick', cost: 2, text: 'Foes in one row lose 2 Power.', trick: 'smoke' },
  feast:   { name: 'Honey Feast', suit: 'honey', kind: 'Trick', cost: 3, text: 'Your board gains +1/+1. Draw a card.', trick: 'feast' },
  // --- the Wasp Queen's deck ---
  drone:   { name: 'Paper Drone', suit: 'wing', kind: 'Wasp', cost: 1, power: 2, guard: 1, text: 'Swift. Cheap, and knows it.', kw: ['swift'] },
  raider:  { name: 'Jam Raider', suit: 'honey', kind: 'Wasp', cost: 2, power: 3, guard: 2, text: 'Here for the preserves.', kw: [] },
  husk:    { name: 'Paper Bastion', suit: 'thorn', kind: 'Nest', cost: 2, power: 1, guard: 5, text: 'Guard, Thorns 1. Chewed walls.', kw: ['guard'], thorns: 1 },
  assassin:{ name: 'Velvet Assassin', suit: 'thorn', kind: 'Wasp', cost: 3, power: 3, guard: 2, text: 'Venom. Polite to the end.', kw: ['venom'] },
  marauder:{ name: 'Orchard Marauder', suit: 'bloom', kind: 'Wasp', cost: 3, power: 4, guard: 3, text: 'Strips a tree in an afternoon.', kw: [] },
  brute:   { name: 'Hornet Brute', suit: 'wing', kind: 'Wasp', cost: 4, power: 5, guard: 4, text: 'The sound arrives first.', kw: [] },
  nest:    { name: 'Hanging Nest', suit: 'honey', kind: 'Nest', cost: 4, power: 2, guard: 8, text: 'Guard. It pulses when it rains.', kw: ['guard'] },
  consort: { name: 'The Pale Consort', suit: 'thorn', kind: 'Wasp', cost: 5, power: 5, guard: 5, text: 'On play: sting your hive for 2.', kw: [], onPlay: 'sting2' },
  swarm:   { name: 'August Swarm', suit: 'wing', kind: 'Wasp', cost: 6, power: 7, guard: 4, text: 'Swift. August, weaponised.', kw: ['swift'] },
  raid:    { name: 'Picnic Raid', suit: 'bloom', kind: 'Trick', cost: 2, text: 'Deal 2 to every defender in one row.', trick: 'raid' },
  venomrain:{ name: 'Venom Rain', suit: 'thorn', kind: 'Trick', cost: 3, text: 'Deal 3 to your strongest defender.', trick: 'venomrain' },
};

export const PLAYER_DECK = [
  'scout', 'scout', 'forager', 'forager', 'poppy', 'poppy', 'dancer', 'dancer',
  'keeper', 'keeper', 'briar', 'briar', 'lancer', 'lancer', 'medic', 'medic',
  'orchard', 'squadron', 'squadron', 'vault', 'royal', 'volley', 'volley',
  'shower', 'smoke', 'feast',
];
export const WASP_DECK = [
  'drone', 'drone', 'drone', 'raider', 'raider', 'husk', 'husk', 'assassin',
  'assassin', 'marauder', 'marauder', 'brute', 'brute', 'nest', 'consort',
  'swarm', 'raid', 'raid', 'venomrain', 'raider', 'marauder', 'brute',
  'drone', 'husk', 'assassin', 'nest',
];

export const ROWS = [
  { name: 'Meadow', glyph: '✿', note: 'open grass' },
  { name: 'Orchard', glyph: '❀', note: 'old trees' },
  { name: 'Bramble', glyph: '✳', note: 'the fence line' },
];

let uid = 1;
export function makeCard(id) {
  const def = CARDS[id];
  return {
    uid: uid++, id, ...def,
    hp: def.guard ?? 0,
    atk: def.power ?? 0,
    justPlayed: false,
  };
}
