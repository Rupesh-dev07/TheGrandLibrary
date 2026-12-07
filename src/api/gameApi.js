// Game server API (same backend as Mayan Empire, game S0006).
// Every function returns plain, already-parsed data or throws ApiError, so
// the UI never has to know the raw response shape.
import { http } from "./httpClient.js";
import { SESSION, hasSession } from "./session.js";
import * as mock from "./mockServer.js";

export const GAME_ID = "S0006";

// The mock server (mockServer.js) answers in the browser: always in the GitHub
// Pages demo (VITE_MOCK_SERVER=true), and in `npm run dev` without a launch link.
export const USE_MOCK =
  import.meta.env.VITE_MOCK_SERVER === "true" || (import.meta.env.DEV && !hasSession());

const PATH = {
  init: "/init",
  spin: "/spingrid",
  roundEnd: "/roundend", // TESTING: ends (removes) a round on the server
};

/**
 * TESTING ONLY (dev panel): ends a round on the server so a stuck open round
 * stops coming back from /init. Returns the server's response body.
 */
export async function endRound(roundId) {
  if (USE_MOCK) return mock.endRound(roundId);
  return post(PATH.roundEnd, {
    data: SESSION,
    game_id: GAME_ID,
    round_id: roundId,
  });
}

export class ApiError extends Error {
  constructor(message, { status = null, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status; // HTTP status, null for network errors / timeouts
    this.data = data; // server body, if any (may hold returnURL)
  }
}

/** A number from the server, or null when it's missing or not numeric */
const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

async function post(path, body) {
  try {
    const response = await http.post(path, body);
    const data = response.data ?? {};
    // a 200 can still say the request failed (and the bet was refunded)
    if (data.success === false || data.refunded === true) {
      throw new ApiError(data.message ?? "Request failed", {
        status: response.status,
        data,
      });
    }
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const data = error.response?.data ?? null;
    throw new ApiError(data?.message ?? error.message ?? "Network error", {
      status: error.response?.status ?? null,
      data,
    });
  }
}

/** the spin counts each Select Free Spins card offers (0 = not sent) */
const freeSpinAwards = (d) => ({
  sticky: toNumber(d.sticky_free_spin_award) ?? 0,
  raining: toNumber(d.raining_free_spin_award) ?? 0,
});

/** Starts the session: balance, currency and bet limits */
export async function initGame() {
  if (USE_MOCK) return mock.initGame();
  const data = await post(PATH.init, { data: SESSION });
  const user = data.userresponse ?? {};
  const limits = data.gameData?.betLimits ?? {};
  const config = data.gameData?.gameConfig?.[0] ?? {};
  const open = data.gameData?.openRound;
  const openData = open?.spinData?.data ?? {};
  const featureRound = data.gameData?.featureRound ?? {};
  const freeSpinsTotal = toNumber(openData.free_spins_total_alloted) ?? 0;
  const freeSpinCount = toNumber(openData.free_spin_count) ?? 0;
  return {
    balance: toNumber(user.totalBalance),
    currency: user.currency ?? null,
    minBet: toNumber(limits.minBet ?? config.min_bet),
    maxBet: toNumber(limits.maxBet ?? config.max_bet),
    openRound:
      open?.roundId && open.roundStatus === "running"
        ? {
          roundId: open.roundId,
          betAmount: toNumber(open.betAmount),  // the bet it was played at
          grid: openData.grid ?? null,
          wildValues: Array.isArray(openData.wd_values_list) ? openData.wd_values_list : [],
          freeGameTrigger: openData.free_game_trigger === true,
          buyFeatureMode: openData.buy_feature_mode === true, // a bought round
          freeSpinAwards: freeSpinAwards(openData), // Sticky / Raining card counts
          // free spins already under way (the choice was made): resumed
          // straight into the next free spin
          freeGameStatus: openData.free_game_status === true,
          stickyStatus: openData.sticky_status === true,
          rainingStatus: openData.raining_status === true,
          freeSpinsTotal,                        // free_spins_total_alloted
          freeSpinCount,                         // free spins played so far
          freeSpinsLeft: toNumber(featureRound.spinsLeft) ?? Math.max(0, freeSpinsTotal - freeSpinCount),
          accumulatedWin: toNumber(featureRound.accumulatedWin) ?? 0, // free spins win so far
        }
        : null,
    raw: data,
  };
}

/**
 * Plays one spin. betAmount is in currency units (5 = $5.00).
 * feature = the free spin feature, or null for a normal spin:
 *   buy:        { buy: true }  -> feature_game_status: true, buy_feature: true
 *   free spins: { sticky: true, raining: false } (or the reverse), only the
 *               chosen sticky_status / raining_status true, and
 *               bought: true -> buy_feature: true
 *               featureGame: false -> feature_game_status: false (free
 *               spins won on a normal spin); otherwise true
 */
export async function spin(betAmount, roundId = "", feature = null) {
  if (USE_MOCK) return mock.spin(betAmount, roundId, feature);
  const data = await post(PATH.spin, {
    data: SESSION,
    game_id: GAME_ID,
    round_id: roundId,
    game_mode: "L",
    bet_amount: betAmount,
    // true for the buy request and the free spins of a bought (or resumed)
    // round; feature.featureGame false = free spins won on a normal spin
    feature_game_status:
      feature?.featureGame ??
      (feature?.buy === true || feature?.sticky === true || feature?.raining === true),
    feature_game_data: {
      // the buy request and every free spin of a bought round
      buy_feature: feature?.buy === true || feature?.bought === true,
      sticky_status: feature?.sticky ?? false,
      raining_status: feature?.raining ?? false,
    },
  });

  const spinData = data.spinData?.data ?? {};
  const freeSpinsTotal = toNumber(spinData.free_spins_total_alloted) ?? 0;
  const freeSpinCount = toNumber(spinData.free_spin_count) ?? 0;
  return {
    roundId: data.roundId ?? spinData.round_id ?? "",
    grid: spinData.grid ?? null, // the reels' landing symbols, for the board
    payout: toNumber(spinData.payout) ?? 0,
    finalPayout: toNumber(spinData.final_payout),
    balanceAfter: toNumber(data.balance?.new),
    roundStatus: spinData.round_status ?? null,
    winLines: Array.isArray(spinData.win_lines) ? spinData.win_lines : [],
    // free spins: the trigger spin, and whether the round is still in them
    freeGameTrigger: spinData.free_game_trigger === true,
    buyFeatureMode: spinData.buy_feature_mode === true, // a bought round
    freeSpinAwards: freeSpinAwards(spinData), // Sticky / Raining card counts
    freeGameStatus: spinData.free_game_status === true,
    freeSpinsAward: toNumber(spinData.free_game_spins_award) ?? 0,
    freeSpinsTotal,
    freeSpinCount,
    freeSpinsLeft: Math.max(0, freeSpinsTotal - freeSpinCount),
    stickyStatus: spinData.sticky_status === true,
    rainingStatus: spinData.raining_status === true,
    scatterCount: toNumber(spinData.scatter_count) ?? 0,
    wildValues: Array.isArray(spinData.wd_values_list) ? spinData.wd_values_list : [],
    raw: data,
  };
}
