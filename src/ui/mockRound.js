// STAND-IN FOR THE GAME SERVER. There are no reels yet, so these invented
// results exist only to exercise the HUD. Replace with real round data.

const WIN_TABLE = [
  { upTo: 0.62, x: 0 },
  { upTo: 0.8, x: 0.5 },
  { upTo: 0.9, x: 2 },
  { upTo: 0.97, x: 5 },
  { upTo: 1, x: 12 },
];

export function mockRoundWin(totalBetCents) {
  const roll = Math.random();
  const row = WIN_TABLE.find((entry) => roll < entry.upTo);
  return Math.round(totalBetCents * row.x);
}

export function mockBonusWin(buyCostCents) {
  return Math.round(buyCostCents * (0.4 + Math.random() * 2));
}
