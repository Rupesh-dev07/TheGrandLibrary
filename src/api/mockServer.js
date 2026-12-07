// MOCK GAME SERVER — answers /init and /spingrid in the browser, so the game
// runs without a launch link or a backend (the GitHub Pages demo).
// Used by gameApi.js when USE_MOCK is on; every function returns exactly what
// the matching gameApi.js function returns, so nothing else in the game changes.
//
// Grid (same as the real server): grid[c] = one reel, top to bottom, 2-7 rows.
// Wins: ways from reel 1, 3+ reels in a row, wilds substitute and multiply.
// 3+ scatters trigger free spins: the player picks Sticky or Raining wilds.
// All results are invented.
import { MAX_ROWS, MIN_ROWS, REEL_COUNT, SYMBOLS } from "../reels/reelConfig.js";
import { BUY_COST_X } from "../config/uiConfig.js";

const DELAY_MS = 250;            // pretend network time
const START_BALANCE = 99999.99;  // currency units, like the server
const SCATTER = "SC";
const WILD = "WD";

// how often each symbol lands (higher = more often)
const WEIGHTS = { A: 3, B: 3, C: 4, D: 4, E: 4, F: 4, G: 7, H: 7, I: 7, J: 7, K: 7, SC: 1, WD: 1 };
const FREE_SPIN_WILD_WEIGHT = 3; // more wilds during free spins

// pays per way, as a multiple of the bet, by how many reels in a row it covers
const PAYS = {
  high: { 3: 0.1, 4: 0.25, 5: 0.5, 6: 1.5 },
  low: { 3: 0.04, 4: 0.08, 5: 0.15, 6: 0.4 },
};
const WILD_VALUES = [1, 1, 1, 2, 3]; // WILD / 2X / 3X
const AWARDS = { sticky: 8, raining: 12 }; // free spins each card offers

let balance = START_BALANCE;
let roundCounter = 0;
// the round in progress: { roundId, bet, bought, mode, total, count, stickyWilds }
let round = null;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const cents = (value) => Math.round(value * 100) / 100;
const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** a random symbol; wilds only land on reels 2-5 */
function randomSymbol(c, wildWeight) {
  const ids = Object.keys(SYMBOLS).filter((id) => id !== WILD || (c >= 1 && c <= 4));
  const weight = (id) => (id === WILD ? wildWeight : WEIGHTS[id] ?? 1);
  let roll = Math.random() * ids.reduce((sum, id) => sum + weight(id), 0);
  for (const id of ids) {
    roll -= weight(id);
    if (roll < 0) return id;
  }
  return ids[ids.length - 1];
}

/** a random board; forceScatters puts that many scatters on different reels */
function randomGrid({ wildWeight = WEIGHTS.WD, forceScatters = 0 } = {}) {
  const grid = Array.from({ length: REEL_COUNT }, (_, c) =>
    Array.from({ length: randomInt(MIN_ROWS, MAX_ROWS) }, () => randomSymbol(c, wildWeight)),
  );
  if (forceScatters > 0) {
    const reels = [...grid.keys()].sort(() => Math.random() - 0.5).slice(0, forceScatters);
    for (const c of reels) {
      if (!grid[c].includes(SCATTER)) grid[c][randomInt(0, grid[c].length - 1)] = SCATTER;
    }
  }
  return grid;
}

/** wd_values_list for every wild on the board: [{ row, col, value }] */
function wildValuesFor(grid, keep = []) {
  const values = [];
  grid.forEach((col, c) =>
    col.forEach((id, row) => {
      if (id !== WILD) return;
      const kept = keep.find((w) => w.col === c && w.row === row);
      values.push({ row, col: c, value: kept?.value ?? pick(WILD_VALUES) });
    }),
  );
  return values;
}

/** total win in currency units: every paying symbol's ways x pay x wild multipliers */
function evaluate(grid, wilds, bet) {
  const multiplierAt = (c, row) => wilds.find((w) => w.col === c && w.row === row)?.value ?? 1;
  const pays = (id) => id !== WILD && id !== SCATTER;
  const candidates = new Set(grid[0].filter(pays));
  if (grid[0].includes(WILD)) Object.keys(SYMBOLS).filter(pays).forEach((id) => candidates.add(id));

  let win = 0;
  for (const id of candidates) {
    let reels = 0;
    let ways = 1;
    while (reels < grid.length) {
      const hits = grid[reels].reduce(
        (sum, s, row) => sum + (s === id ? 1 : s === WILD ? multiplierAt(reels, row) : 0),
        0,
      );
      if (!hits) break;
      ways *= hits;
      reels += 1;
    }
    if (reels < 3) continue;
    win += ways * PAYS[SYMBOLS[id].kind === "high" ? "high" : "low"][reels] * bet;
  }
  return cents(win);
}

const countScatters = (grid) => grid.flat().filter((id) => id === SCATTER).length;

/** the response shape gameApi.spin() returns */
function result(fields) {
  return {
    roundId: "",
    grid: null,
    payout: 0,
    finalPayout: null,
    balanceAfter: balance,
    roundStatus: "completed",
    winLines: [],
    freeGameTrigger: false,
    buyFeatureMode: false,
    freeSpinAwards: { sticky: 0, raining: 0 },
    freeGameStatus: false,
    freeSpinsAward: 0,
    freeSpinsTotal: 0,
    freeSpinCount: 0,
    freeSpinsLeft: 0,
    stickyStatus: false,
    rainingStatus: false,
    scatterCount: 0,
    wildValues: [],
    raw: { mock: true },
    ...fields,
  };
}

/** a base-game board that lands 3+ scatters: the free spins choice comes next */
function triggerSpin(bet, payout, grid, wilds, bought) {
  round = { roundId: `MOCK-${++roundCounter}`, bet, bought, mode: null, total: 0, count: 0, stickyWilds: [], win: payout };
  const balanceAfter = balance; // the round's wins are paid when it ends
  return result({
    roundId: round.roundId,
    grid,
    wildValues: wilds,
    payout,
    balanceAfter,
    roundStatus: "running",
    freeGameTrigger: true,
    buyFeatureMode: bought,
    freeSpinAwards: { ...AWARDS },
    scatterCount: countScatters(grid),
  });
}

/** one free spin of the round in progress */
function freeSpin(feature) {
  if (!round.mode) {
    round.mode = feature.sticky ? "sticky" : "raining";
    round.total = AWARDS[round.mode];
  }
  round.count += 1;

  const grid = randomGrid({ wildWeight: FREE_SPIN_WILD_WEIGHT });
  // sticky: the wilds of earlier free spins stay where they landed
  if (round.mode === "sticky") {
    for (const w of round.stickyWilds) if (w.row < grid[w.col].length) grid[w.col][w.row] = WILD;
  }
  const wilds = wildValuesFor(grid, round.stickyWilds);
  if (round.mode === "sticky") round.stickyWilds = wilds;

  const payout = evaluate(grid, wilds, round.bet);
  round.win = cents(round.win + payout);
  const done = round.count >= round.total;
  const balanceAfter = balance;
  const out = result({
    roundId: round.roundId,
    grid,
    wildValues: wilds,
    payout,
    finalPayout: done ? round.win : null,
    balanceAfter,
    roundStatus: done ? "completed" : "running",
    buyFeatureMode: round.bought,
    freeGameStatus: !done,
    freeSpinsAward: round.total,
    freeSpinsTotal: round.total,
    freeSpinCount: round.count,
    freeSpinsLeft: Math.max(0, round.total - round.count),
    stickyStatus: round.mode === "sticky",
    rainingStatus: round.mode === "raining",
    scatterCount: countScatters(grid),
  });
  if (done) {
    balance = cents(balance + round.win);
    out.balanceAfter = balance;
    round = null;
  }
  return out;
}

export async function initGame() {
  await wait(DELAY_MS);
  return {
    balance,
    currency: null, // ?cur= in the URL, else USD
    minBet: 0.2,
    maxBet: 100,
    openRound: null,
    raw: { mock: true },
  };
}

export async function spin(betAmount, roundId = "", feature = null) {
  await wait(DELAY_MS);
  const bet = Number(betAmount) || 0;

  // a free spin (the choice call is the first one)
  if (round && (feature?.sticky || feature?.raining)) return freeSpin(feature);

  // Buy Free Spins: pay bet x BUY_COST_X, land the scatters
  if (feature?.buy) {
    balance = cents(balance - bet * BUY_COST_X);
    const grid = randomGrid({ forceScatters: randomInt(3, 4) });
    const wilds = wildValuesFor(grid);
    return triggerSpin(bet, evaluate(grid, wilds, bet), grid, wilds, true);
  }

  // a normal spin
  balance = cents(balance - bet);
  const grid = randomGrid();
  const wilds = wildValuesFor(grid);
  const payout = evaluate(grid, wilds, bet);
  if (countScatters(grid) >= 3) return triggerSpin(bet, payout, grid, wilds, false);

  balance = cents(balance + payout);
  return result({
    roundId: `MOCK-${++roundCounter}`,
    grid,
    wildValues: wilds,
    payout,
    finalPayout: payout,
    balanceAfter: balance,
    scatterCount: countScatters(grid),
  });
}

export async function endRound() {
  await wait(DELAY_MS);
  round = null;
  return { success: true, mock: true };
}
