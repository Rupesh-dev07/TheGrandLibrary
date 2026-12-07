import { createStore } from "zustand/vanilla";
import {
  AUTOPLAY_DEFAULT,
  BET_LEVELS,
  BET_MULTIPLIER,
  BUY_COST_X,
  COIN_CENTS,
  DEFAULT_BET,
  DEFAULT_COIN_CENTS,
  SPEED,
  STARTING_CREDIT_CENTS,
} from "../config/uiConfig.js";
import { formatMoney, formatMoneyGlyph, formatNumber } from "./currency.js";

const SETTINGS_KEY = "grand-library-settings";

const DEFAULT_SETTINGS = {
  batterySaver: false,
  ambientMusic: true,
  soundFx: true,
  introScreen: true,
};

function loadSettings() {
  try {
    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}"),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // private mode etc: settings just last for this session
  }
}

export const IDLE_MESSAGE = { gold: "", main: "SPIN TO WIN!", sub: "" };

export const totalCents = (bet, coinCents) => bet * coinCents * BET_MULTIPLIER;

// every (bet, coin) pair, one per distinct total, cheapest first
const TOTAL_STEPS = (() => {
  const byTotal = new Map();
  for (const bet of BET_LEVELS) {
    for (const coinCents of COIN_CENTS) {
      const total = totalCents(bet, coinCents);
      if (!byTotal.has(total)) byTotal.set(total, { bet, coinCents });
    }
  }
  return [...byTotal.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([total, pair]) => ({ total, ...pair }));
})();

const stepWithin = (list, value, delta) => {
  const index = list.indexOf(value) + delta;
  return list[Math.max(0, Math.min(list.length - 1, index))];
};

export const store = createStore((set, get) => ({
  creditCents: STARTING_CREDIT_CENTS,
  bet: DEFAULT_BET,
  coinCents: DEFAULT_COIN_CENTS,
  phase: "idle", // idle | spinning | busy
  autoplayCount: AUTOPLAY_DEFAULT,
  autoplayLeft: 0,
  betPanelOpen: false,
  speed: SPEED.NORMAL,
  skipScreens: false,
  message: IDLE_MESSAGE,
  settings: loadSettings(),
  sessionReady: false, // true once /init has answered; spins need it
  lastSpin: null, // last /spingrid result (grid, payout, ...) for the board
  lastFreeSpinChoice: null, // "sticky" | "raining", picked after a buy
  openRound: null,
  ways: null, // Megaways on the reels now (board updates it as each reel lands)
  freeSpinsLeft: null, // the FREE SPINS box (top left) while free spins play; null = hidden
  currency: "USD", // the player's currency (ui/currency.js); amounts and icons follow it
  stepBet: (delta) => set({ bet: stepWithin(BET_LEVELS, get().bet, delta) }),
  stepCoin: (delta) =>
    set({ coinCents: stepWithin(COIN_CENTS, get().coinCents, delta) }),
  stepTotal: (delta) => {
    const current = totalCents(get().bet, get().coinCents);
    const steps = TOTAL_STEPS;
    let index = steps.findIndex((step) => step.total >= current);
    if (index < 0) index = steps.length - 1;
    const next = steps[Math.max(0, Math.min(steps.length - 1, index + delta))];
    set({ bet: next.bet, coinCents: next.coinCents });
  },
  betMax: () =>
    set({
      bet: BET_LEVELS[BET_LEVELS.length - 1],
      coinCents: COIN_CENTS[COIN_CENTS.length - 1],
    }),

  cycleSpeed: () => set({ speed: (get().speed + 1) % 3 }),
  // Turbo and Hyper are one speed setting, so ticking one clears the other
  toggleSpeed: (speed) =>
    set({ speed: get().speed === speed ? SPEED.NORMAL : speed }),

  toggleSetting: (key) => {
    const settings = { ...get().settings, [key]: !get().settings[key] };
    saveSettings(settings);
    set({ settings });
  },
  toggleAllSound: () => {
    const { ambientMusic, soundFx } = get().settings;
    const on = !(ambientMusic || soundFx);
    const settings = { ...get().settings, ambientMusic: on, soundFx: on };
    saveSettings(settings);
    set({ settings });
  },
}));

export const selectTotal = (s) => totalCents(s.bet, s.coinCents);
export const selectBuyCost = (s) => selectTotal(s) * BUY_COST_X;

// All amounts follow the player's currency (ui/currency.js, set from /init).

/** the number only: "1,250.50" (where an icon stands in for the symbol) */
export const moneyPlain = (cents) => formatNumber(cents);

/** "$1,250.50", "₹1,250.50", "12.50 zł" */
export const money = (cents) => formatMoney(cents);

/** Large win figures: "$ 250", or "$ 250.50" when there are cents */
export const moneyWin = (cents) => formatMoney(cents, { trim: true, space: true });

export const moneyWhole = (cents) => formatMoney(cents, { trim: true });

/** for the number fonts that carry the icons: "<icon>250" */
export const moneyGlyph = (cents) => formatMoneyGlyph(cents);
