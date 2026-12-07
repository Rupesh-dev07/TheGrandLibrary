// Spin, autoplay and free spin flow for the UI. Every spin goes to the game
// server (api/gameApi.js) and the reels land on its grid.
//
// Free spins (both ways in end the same):
//   buy:     /spingrid with feature_game_status: true and
//            feature_game_data.buy_feature: true -> reels land the scatters
//   natural: a normal spin answers with free_game_trigger: true
//   then:    the player picks Sticky or Raining Wilds (card counts from the
//            server's sticky_free_spin_award / raining_free_spin_award), and
//            every free spin is /spingrid with the round's round_id and only
//            the chosen sticky_status / raining_status true, until the
//            server's free_game_status goes false. Bought round:
//            feature_game_status true, buy_feature true. Won on a normal
//            spin: feature_game_status false, buy_feature false.
import gsap from "gsap";
import { BIG_WIN, SPEED } from "../config/uiConfig.js";
import { sound } from "../audio/sound.js";
import { SYMBOL_SOUNDS } from "../audio/soundConfig.js";

let smallWinSounds = 0; // alternates the two small win sounds
import { spin as requestSpin } from "../api/gameApi.js";
import {
  IDLE_MESSAGE,
  moneyWin,
  selectBuyCost,
  selectTotal,
  store,
} from "./store.js";
import { findWinningCells } from "../reels/winWays.js";
import { symbolConfig } from "../reels/SymbolConfig.js";

const NO_SESSION_MESSAGE = { gold: "", main: "NO SESSION", sub: "OPEN THE GAME FROM ITS LAUNCH LINK" };
const SPIN_FAILED_MESSAGE = { gold: "", main: "SPIN FAILED", sub: "YOUR BET WAS RETURNED" };

const AUTOPLAY_GAP_SECONDS = 0.35;
const FREE_SPIN_GAP_SECONDS = 0.5; // pause between free spins
const MAX_FREE_SPINS = 200; // safety stop if the server never ends the round

/** every scatter on the grid as { reel, row } */
const scatterCells = (grid) =>
  grid.flatMap((column, reel) =>
    column.flatMap((id, row) => (symbolConfig.isScatter(id) ? [{ reel, row }] : [])),
  );

export function createController({ popups, celebrations, board }) {
  const get = store.getState;
  const set = store.setState;
  let skipWait = null;
  let resumeTimer = null;

  const wait = (seconds) =>
    new Promise((resolve) => {
      const finish = () => {
        skipWait = null;
        resolve();
      };
      const timer = gsap.delayedCall(seconds, finish);
      skipWait = () => {
        timer.kill();
        finish();
      };
    });

  /** one /spingrid call; never throws: resolves { result } or { error } */
  const fetchSpin = (betAmount, roundId, feature) =>
    requestSpin(betAmount, roundId, feature).then(
      (result) => ({ result }),
      (error) => ({ error }),
    );

  // amount: the bar shows it with the player's currency icon (hud.js)
  const winMessage = (cents, sub = "") => ({
    gold: "WIN",
    main: moneyWin(cents), // text fallback
    amount: cents,
    sub,
  });

  /**
   * One /spingrid call with the reels: takes stakeCents off the balance,
   * spins, lands on the server grid, takes the server balance and plays the
   * win animations. Returns the result, or null when the request failed
   * (the stake goes back).
   *
   * prefetched = a request already made with fetchSpin() (e.g. the free
   * spin choice, whose answer is already spin 1): the reels play it and no
   * new call is made.
   */
  async function serverSpin({
    betAmount, roundId = "", stakeCents = 0, feature = null, message, celebrate = true, prefetched = null,
  }) {
    set({
      phase: "spinning",
      creditCents: get().creditCents - stakeCents,
      message,
    });
    const request = prefetched ?? fetchSpin(betAmount, roundId, feature);
    // reels start now and land on the server grid once it arrives
    await board.spin(
      // wilds = wd_values_list: each wild lands as WILD / 2X / 3X
      request.then(({ result }) => (result ? { grid: result.grid, wilds: result.wildValues } : null)),
      {
        anticipation: get().speed === SPEED.NORMAL, // no anticipation in Turbo / Hyper
        speed: get().speed, // reel speed: Normal / Turbo / Hyper
        stickyWilds: Boolean(feature?.sticky),
        rainingWilds: Boolean(feature?.raining),
      },
    );
    const { result, error } = await request;

    if (error) {
      // the server kept nothing: what was taken goes back on the balance
      console.error("[spin] failed:", error.message, error.data);
      set({
        phase: "idle",
        autoplayLeft: 0,
        creditCents: get().creditCents + stakeCents,
        message: SPIN_FAILED_MESSAGE,
      });
      return null;
    }

    console.log("[spin] result:", result.raw);
    console.log(
      `[spin] free game: trigger=${result.freeGameTrigger} status=${result.freeGameStatus} ` +
      `award=${result.freeSpinsAward} total=${result.freeSpinsTotal} count=${result.freeSpinCount} ` +
      `sticky=${result.stickyStatus} raining=${result.rainingStatus} round=${result.roundStatus}`,
    );

    const win = Math.round(result.payout * 100);
    // the server balance is authoritative; while a round is still "running"
    // its payout is not in balance.new yet, so it is added for display
    const unsettled = result.roundStatus === "running" ? result.payout : 0;
    const creditCents =
      result.balanceAfter !== null
        ? Math.round((result.balanceAfter + unsettled) * 100)
        : get().creditCents + win;

    set({
      phase: "busy",
      creditCents,
      lastSpin: result,
      // still "running" = the next spin must continue this round
      openRound:
        result.roundStatus === "running"
          ? {
            roundId: result.roundId,
            betAmount,
            grid: result.grid,
            freeGameTrigger: result.freeGameTrigger,
            buyFeatureMode: result.buyFeatureMode,
            freeSpinAwards: result.freeSpinAwards,
          }
          : null,
      ...(message.keep ? {} : { message: win > 0 ? winMessage(win) : IDLE_MESSAGE }),
    });

    // a small win's sound (big wins get theirs with NICE! / MEGA! ...). A win
    // with an animal in it has the animal's own call instead (board.playWins),
    // so the jingle doesn't drown it.
    const betCents = Math.round(betAmount * 100);
    const animalWins =
      win > 0 && result.grid &&
      findWinningCells(result.grid, symbolConfig).some(({ reel, row }) => SYMBOL_SOUNDS[result.grid[reel]?.[row]]);
    if (win > 0 && win < betCents * BIG_WIN.tiers[0].from && !animalWins) {
      smallWinSounds = (smallWinSounds + 1) % 2;
      sound.play(smallWinSounds ? "winSmall" : "winSmall2");
    }
    if (win > 0 && result.grid) {
      const cells = findWinningCells(result.grid, symbolConfig);
      if (cells.length) await board.playWins(cells);
    }
    // NICE! / MEGA! / SUPERB! / SENSATIONAL! (nothing below total bet x 10)
    if (celebrate && !get().skipScreens) {
      await celebrations.showBigWin(win, Math.round(betAmount * 100));
    }
    return result;
  }

  /**
   * The free spins after a trigger (bought or natural): scatters, the
   * Sticky / Raining choice, then every free spin until the server ends the
   * round. trigger = the spin result that awarded them.
   */
  // bought: true after Buy Free Spins, false after a normal spin's trigger;
  // a round resumed from /init at the choice uses the server's buy_feature_mode
  async function playFreeSpins(trigger, betAmount, bought = trigger.buyFeatureMode === true) {
    set({ autoplayLeft: 0, message: { gold: "", main: "FREE SPINS WON", sub: "" } });
    // every reel has landed and the feature is won: Scatter.mp3
    sound.play("freeSpinsWon");

    // the scatters that triggered it
    if (trigger.grid) {
      const scatters = scatterCells(trigger.grid);
      if (scatters.length) await board.playWins(scatters);
    }

    // the player picks Sticky Wilds or Raining Wilds
    set({ message: { gold: "", main: "SELECT FREE SPINS", sub: "" } });
    const option = await celebrations.showSelectFreeSpins(trigger.freeSpinAwards);
    set({ lastFreeSpinChoice: option.id });
    // free spins send feature_game_status true, buy_feature true when the
    // round was bought, and only the chosen feature true
    const feature = {
      buy: false,
      bought,
      // feature_game_status: true only for a bought round; free spins won on
      // a normal spin send false (with sticky / raining status as chosen)
      featureGame: bought,
      sticky: option.id === "sticky",
      raining: option.id === "raining",
    };

    let roundId = trigger.roundId;

    // the choice call: the server's answer is already free spin 1
    // (spin_no 1). It runs while the book opens on a dark layer; the reels
    // then play that answer, and spin 2 on calls the server again.
    console.log(`[free spins] ${option.id} chosen: requesting /spingrid (its response is spin 1)`);
    let prefetched = fetchSpin(betAmount, roundId, feature);
    await Promise.all([celebrations.showBookIntro(), prefetched]);

    // the chosen card's count (server's award) until the server's own total arrives
    const total = trigger.freeSpinsTotal || option.spins || trigger.freeSpinsAward;
    await runFreeSpins({ betAmount, roundId, feature, total, prefetched });
  }

  /**
   * The free spins themselves, one /spingrid each, until the server ends
   * the round. Used after the choice, and to resume a round that was left
   * mid free spins (/init): played / winCents = what was already played.
   * prefetched = the choice call, whose answer is spin 1.
   */
  async function runFreeSpins({ betAmount, roundId, feature, total, played = 0, winCents = 0, prefetched = null }) {
    let totalWinCents = winCents;
    let last = null;
    const firstSpin = played;
    // Sticky Wilds: a new round starts with none stuck; a resumed one keeps
    // the wilds on the reels (/init's grid, already shown)
    if (feature.sticky && played > 0) board.rememberStickyWilds();
    else board.clearStickyWilds();
    // the bar during free spins: the win so far stays up the whole time
    // ("WIN $4.27" over "FREE SPINS LEFT 2"); before any win, just the count
    const freeSpinMessage = (left) =>
      totalWinCents > 0
        ? { gold: "WIN", main: moneyWin(totalWinCents), amount: totalWinCents, sub: `FREE SPINS LEFT ${left}`, keep: true }
        : { gold: "", main: `FREE SPINS LEFT ${left}`, sub: "", keep: true };

    for (let i = 0; i < MAX_FREE_SPINS; i++) {
      // left after the one now spinning
      const message = freeSpinMessage(Math.max(0, total - played - 1));
      set({ freeSpinsLeft: Math.max(0, total - played - 1) }); // the FREE SPINS box
      console.log(
        prefetched
          ? `[free spins] spin ${played + 1}: from the choice response, no new request`
          : `[free spins] spin ${played + 1}: requesting /spingrid`,
      );
      // a big free spin gets its NICE! / MEGA! ... too (total bet x 10+)
      const result = await serverSpin({ betAmount, roundId, feature, message, prefetched });
      prefetched = null; // only spin 1 comes from the choice call
      if (!result) {
        // the round stays open on the server; /init offers it again
        console.warn("[free spins] a free spin failed; stopping at", played, "of", total);
        break;
      }
      last = result;
      played += 1;
      roundId = result.roundId || roundId;
      if (result.freeSpinsTotal) total = result.freeSpinsTotal;
      totalWinCents += Math.round(result.payout * 100);
      set({ message: freeSpinMessage(Math.max(0, total - played)), freeSpinsLeft: Math.max(0, total - played) });

      // the round ends when the server says so (free_game_status false) or
      // once every awarded spin has played (the count includes spin 1 from
      // the choice call, so no extra spin at the end)
      if (!result.freeGameStatus || played >= total) break;
      await wait(FREE_SPIN_GAP_SECONDS);
    }

    console.log(
      `[free spins] done: played=${played} total=${total} win=${totalWinCents / 100} ` +
      `server final_payout=${last?.finalPayout}`,
    );
    // played > firstSpin: nothing played here (a failed first request) = no popup
    if (played > firstSpin || played >= total) {
      await celebrations.showCongratulations(totalWinCents, played);
      // back to the normal game through the book: it plays on its dark
      // layer while the free spins' leftovers are cleared behind it
      const book = celebrations.showBookIntro();
      board.clearWins();
      board.clearStickyWilds();
      set({ freeSpinsLeft: null, message: winMessage(totalWinCents, "FREE SPINS COMPLETED") });
      await book;
    }
    board.clearWins();
    board.clearStickyWilds();
    set({ freeSpinsLeft: null }); // hides the FREE SPINS box
    set({ message: winMessage(totalWinCents, "FREE SPINS COMPLETED") });
  }

  /** Plays one server round. Returns false when it could not be played. */
  async function playRound() {
    const open = get().openRound;
    const total = selectTotal(get());
    if (!get().sessionReady) {
      set({ phase: "idle", autoplayLeft: 0, message: NO_SESSION_MESSAGE });
      return false;
    }
    // a resumed round was already paid for: no funds check, no stake taken
    if (!open && get().creditCents < total) {
      set({
        phase: "idle",
        autoplayLeft: 0,
        message: { gold: "", main: "INSUFFICIENT FUNDS", sub: "" },
      });
      return false;
    }

    // an open round already in its free spins (the Sticky / Raining choice
    // was made, /init sends free_game_status + sticky or raining true):
    // straight into the next free spin, with the same feature flags.
    // Nothing is charged.
    if (open?.freeGameStatus && (open.stickyStatus || open.rainingStatus)) {
      set({ phase: "busy", openRound: null, autoplayLeft: 0 });
      const feature = {
        buy: false,
        bought: true, // a resumed free spins round always sends buy_feature true
        sticky: open.stickyStatus,
        raining: open.rainingStatus,
      };
      console.log(
        `[free spins] resuming round ${open.roundId}: ${open.freeSpinCount} of ${open.freeSpinsTotal} played, ` +
        `${open.freeSpinsLeft} left, ${open.stickyStatus ? "sticky" : "raining"}, buy_feature=true`,
      );
      await runFreeSpins({
        betAmount: open.betAmount,
        roundId: open.roundId,
        feature,
        total: open.freeSpinCount + open.freeSpinsLeft,
        played: open.freeSpinCount,
        winCents: Math.round(open.accumulatedWin * 100),
      });
      return true;
    }

    // an open round that had triggered free spins (e.g. from /init):
    // straight to the choice and the free spins, nothing is charged
    if (open?.freeGameTrigger) {
      set({ phase: "busy", openRound: null });
      await playFreeSpins(
        {
          roundId: open.roundId,
          grid: open.grid,
          freeSpinsTotal: 0,
          freeSpinsAward: 0,
          freeSpinAwards: open.freeSpinAwards,
          buyFeatureMode: open.buyFeatureMode, // a resumed bought round stays bought
        },
        open.betAmount,
      );
      return true;
    }

    const stakeCents = open ? 0 : total;
    const betAmount = open ? open.betAmount : total / 100; // the open round's bet
    const roundId = open?.roundId ?? "";

    const result = await serverSpin({
      betAmount,
      roundId,
      stakeCents,
      message: { gold: "", main: open ? "RESUMING ROUND" : "GOOD LUCK!", sub: "" },
    });
    if (!result) return false;

    // natural trigger: 3+ scatters on a normal spin. Not bought, so every
    // free spin sends feature_game_status false and buy_feature false
    // (whatever buy_feature_mode the server reports)
    if (result.freeGameTrigger) await playFreeSpins(result, betAmount, false);
    return true;
  }

  async function spinPressed() {
    clearTimeout(resumeTimer);
    const { phase } = get();
    if (phase === "spinning") {
      skipWait?.();
      return;
    }
    if (phase !== "idle" || popups.isOpen()) return;
    if (await playRound()) set({ phase: "idle" });
  }

  /** an unfinished round from /init: continue it after a short pause */
  function scheduleResume(ms) {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      resumeTimer = null;
      // only if the player hasn't already continued it with a click
      if (get().openRound && get().phase === "idle") spinPressed();
    }, ms);
  }

  async function startAutoplay(count) {
    if (get().phase !== "idle") return;
    set({ autoplayLeft: count });
    while (get().autoplayLeft > 0) {
      set({ autoplayLeft: get().autoplayLeft - 1 });
      const played = await playRound();
      if (!played) return;
      if (get().autoplayLeft > 0) {
        set({ phase: "busy" });
        await wait(AUTOPLAY_GAP_SECONDS);
      }
    }
    set({ phase: "idle" });
  }

  const stopAutoplay = () => set({ autoplayLeft: 0 });

  /**
   * Buy Free Spins (after the player confirms the price): one /spingrid with
   * feature_game_status + buy_feature true lands the scatters, then the
   * free spins play.
   */
  async function buyFreeSpins() {
    const cost = selectBuyCost(get());
    if (get().phase !== "idle") return;
    if (!get().sessionReady) {
      set({ message: NO_SESSION_MESSAGE });
      return;
    }
    if (get().creditCents < cost) return;

    const betAmount = selectTotal(get()) / 100;
    const result = await serverSpin({
      betAmount,
      stakeCents: cost, // shown at once; the server balance replaces it
      feature: { buy: true },
      message: { gold: "", main: "FREE SPINS", sub: "GOOD LUCK!" },
    });
    if (!result) return;

    if (result.freeGameTrigger || result.freeGameStatus) {
      await playFreeSpins(result, betAmount, true);
    } else {
      console.warn("[buy] the buy spin did not start free spins:", result.raw);
    }
    set({ phase: "idle" });
  }

  function openPopup(name) {
    if (get().phase === "idle") popups.open(name);
  }

  return { spinPressed, startAutoplay, stopAutoplay, buyFreeSpins, openPopup, scheduleResume };
}
