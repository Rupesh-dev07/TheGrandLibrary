
import { Container, Graphics, Sprite } from "pixi.js";
import { tex } from "../assets.js";
import { BOARD } from "../config/uiConfig.js";
import { symbolConfig } from "./SymbolConfig.js";
import gsap from "gsap";
import { MAX_ROWS, MIN_ROWS, REEL_COUNT, REEL_WINDOW, SPIN, SPIN_SPEEDS } from "./reelConfig.js";
import { Reel } from "./Reel.js";
import { anticipationPlan } from "./anticipation.js";
import { AnticipationEffect } from "./AnticipationEffect.js";
import { StickyWilds } from "./StickyWilds.js";
import { sound } from "../audio/sound.js";
import { SYMBOL_SOUNDS } from "../audio/soundConfig.js";
import { RainingWilds } from "./RainingWilds.js";

import { createSpine } from "../spine/spineLoader.js";
import {
    SYMBOL_SPINE_FADE_SECONDS,
    SYMBOL_SPINES,
    symbolAnim,
    symbolSpineFit,
} from "../spine/spineConfig.js";
export function createBoard(layer, tweens, { onWays = () => { } } = {}) {
    const root = layer.addChild(new Container());
    const frame = root.addChild(new Sprite(tex("slot-bg-frame")));
    frame.anchor.set(0.5);
    const reelsRoot = root.addChild(new Container());
    const windowWidth = REEL_WINDOW.pitch * (REEL_COUNT - 1) + REEL_WINDOW.width;
    const mask = root.addChild(
        new Graphics()
            .rect(REEL_WINDOW.left, REEL_WINDOW.top, windowWidth, REEL_WINDOW.height)
            .fill(0xffffff),
    );
    reelsRoot.mask = mask;

    const reels = [];
    for (let i = 0; i < REEL_COUNT; i++) {
        reels.push(reelsRoot.addChild(new Reel(i, symbolConfig, tweens)));
    }
    const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    const grid = reels.map(() =>
        Array.from({ length: randomInt(MIN_ROWS, MAX_ROWS) }, () => symbolConfig.randomId()),
    );
    reels.forEach((reel, i) => reel.show(grid[i]));

    // free spin features: above the reels, inside the mask
    const sticky = reelsRoot.addChild(new StickyWilds(symbolConfig));
    // inside the reels' mask: a falling wild shows only once it enters the window
    const raining = reelsRoot.addChild(new RainingWilds(symbolConfig));
    // a landed reel's 2X / 3X wilds flash and pop
    const popMultipliers = (reel, { silent = false } = {}) => {
        let biggest = 1;
        for (let row = 0; row < reel.layout.rows; row++) {
            const symbol = reel.symbolAtRow(row);
            symbol.playMultiplier();
            if (symbol.label.visible) biggest = Math.max(biggest, symbol.wildValue);
        }
        // one pop per reel, higher for a bigger multiplier
        if (biggest > 1 && !silent) sound.play("multiplier", { pitch: Math.min(biggest, 10) - 2 });
    };
    /** a landed reel's symbol sounds: scatters (rising per scatter) and wilds */
    const landSounds = (reel, scattersSoFar, { wilds = true } = {}) => {
        let scatters = 0;
        let hasWild = false;
        for (let row = 0; row < reel.layout.rows; row++) {
            const id = reel.symbolAtRow(row).id;
            if (!id) continue;
            if (symbolConfig.isScatter(id)) scatters++;
            if (symbolConfig.isWild(id)) hasWild = true;
        }
        // every scatter chimes, one step higher each; Scatter.mp3 comes once
        // all reels have landed and free spins are won (controller.js)
        if (scatters) sound.play("scatterLand", { pitch: 2 * (scattersSoFar + scatters - 1) });
        if (hasWild && wilds) sound.play("wildLand");
        return scatters;
    };

    // anticipation light over each reel: above the symbols, not masked
    const effectLayer = root.addChild(new Container());
    const effects = reels.map((_, i) => effectLayer.addChild(new AnticipationEffect(i, tweens)));

    // Megaways = rows on reel 1 x rows on reel 2 x ... (each reel's row count)
    const reportWays = () => onWays(reels.reduce((ways, reel) => ways * reel.layout.rows, 1));
    reportWays();

    // wd_values_list ([{ row, col, value }], col = reel) -> per reel, per row
    const wildValuesByReel = (wilds) => {
        const values = reels.map(() => []);
        for (const { row, col, value } of Array.isArray(wilds) ? wilds : []) {
            if (values[col]) values[col][row] = Number(value) || 1;
        }
        return values;
    };

    const ANIMAL_CALL_GAP_MS = 600; // between two animals' calls in one win
    const now = () => performance.now();
    let lastStopSound = 0;

    // win animations still looping on the reels (until the next spin)
    let activeWins = [];
    const clearWins = () => {
        const wins = activeWins;
        activeWins = [];
        for (const { spine, key, symbol, label, entry, resolve } of wins) {
            entry.listener = null;
            resolve(); // in case it was cleared before its first pass
            if (!symbol.destroyed) {
                symbol.stopPlaqueWin();
                symbol.art.visible = true;
                if (label && !label.destroyed) {
                    symbol.addChild(label);
                    label.position.x -= symbol.x;
                    label.position.y -= symbol.y;
                }
                symbol.plaque.visible = symbolConfig.hasPlaque(symbol.id);
            }
            // a short fade from the spine into the still picture
            gsap.to(spine, {
                alpha: 0,
                duration: SYMBOL_SPINE_FADE_SECONDS,
                onComplete: () => {
                    spine.alpha = 1;
                    giveBack(key, spine);
                },
            });
        }
    };

    const spinePool = new Map(); // spine key -> unused Spine instances
    const takeSpine = (key) => spinePool.get(key)?.pop() ?? createSpine(key);
    const giveBack = (key, spine) => {
        spine.removeFromParent();
        if (!spinePool.has(key)) spinePool.set(key, []);
        spinePool.get(key).push(spine);
    };
    return {
        reels,
        /** wilds: the server's wd_values_list (WILD / 2X / 3X on each wild) */
        showGrid(grid, wilds = []) {
            clearWins();
            const values = wildValuesByReel(wilds);
            reels.forEach((reel, i) => reel.show(grid[i], values[i]));
            reportWays();
        },
        /**
         * Spins every reel and lands them on `grid`: one column per reel,
         * symbols top to bottom (the server's spinData.data.grid). It can be
         * a promise: the reels start at once and keep spinning until it
         * resolves. No grid (or null, e.g. the request failed) = random.
         * It can also be { grid, wilds }: wilds = wd_values_list, so each
         * wild lands showing WILD / 2X / 3X.
         *
         * anticipation: once 2 scatters have landed, each next reel waits
         * for the one before it, slows down under the light effect, then
         * stops (see anticipation.js). Off in Quick / Turbo.
         *
         * stickyWilds: the wilds from the last sticky spin stay still while
         * the reels spin under them (StickyWilds.js). rainingWilds: while
         * the reels spin, the wilds fall onto their cells first; only then
         * do the reels land, one by one, under them (RainingWilds.js).
         * Resolves once all of that has played.
         */
        async spin(grid = null, { anticipation = true, stickyWilds = false, rainingWilds = false, speed = 0 } = {}) {
            clearWins(); // last round's win animations stop as the reels go
            const profile = SPIN_SPEEDS[speed] ?? {}; // Normal / Turbo / Hyper reels
            if (stickyWilds) sticky.lock(reels);
            raining.clear();
            const settles = []; // stuck wilds moving onto their new cells
            // sound: the start, then the spinning loop, quieter with each reel
            // that lands; it gives way to the suspense sound once a reel
            // anticipates, which belongs to that reel (stops as it lands)
            sound.play("spinStart");
            const spinLoop = sound.loop(speed ? "spinLoopFast" : "spinLoop");
            let landed = 0;
            let anticipationLoop = null;
            let scattersLanded = 0; // each next scatter's chime is higher
            // the Megaways count resets (blank) as the reels go, and shows the
            // new count once the last reel has landed
            onWays("");
            const spins = reels.map((reel, i) => reel.spin(profile).then(() => {
                // its 2X / 3X wilds flash and pop as the reel lands (a stuck
                // wild once it is on its new cell)
                if (stickyWilds) settles.push(sticky.settle(reel, i).then(() => popMultipliers(reel)));
                else popMultipliers(reel, { silent: rainingWilds }); // rained wilds popped as they fell
                raining.land(i); // its own wilds are under the rained ones now
                // one stop sound per landing moment (Hyper lands all six at once)
                if (now() - lastStopSound > 60) {
                    lastStopSound = now();
                    sound.play("reelStop");
                }
                // raining: its wilds already arrived with their own sound
                scattersLanded += landSounds(reel, scattersLanded, { wilds: !rainingWilds });
                if (++landed === reels.length) {
                    spinLoop.stop(0.12);
                    anticipationLoop?.stop(0.12);
                    reportWays(); // every reel down: the new Megaways count
                } else {
                    spinLoop.setVolume(1 - (landed / reels.length) * 0.6); // fewer reels spinning, softer
                }
            }));
            Promise.resolve(grid)
                .catch(() => null)
                .then(async (landing) => {
                    const columns = Array.isArray(landing) ? landing : landing?.grid;
                    const values = wildValuesByReel(landing?.wilds);
                    const outcome = reels.map((reel, i) => columns?.[i] ?? reel.randomColumn());
                    // raining: the reels keep spinning while the wilds fall;
                    // then each reel gets its outcome SPIN.durationStagger
                    // after the one before, so they land one by one
                    let gap = 0;
                    if (rainingWilds && columns && raining.cells(outcome).length) {
                        await raining.rain(reels, outcome, values);
                        gap = (profile.durationStagger ?? SPIN.durationStagger) / 1000;
                    }
                    const plan = anticipationPlan(outcome, symbolConfig, anticipation);
                    const after = (i, fn) => (gap ? gsap.delayedCall(i * gap, fn) : fn());
                    reels.forEach((reel, i) => after(i, () => {
                        reel.setPlan(plan[i]); // before setOutcome: the reel reads it next
                        reel.setOutcome(outcome[i], columns?.[i] ? values[i] : []);
                        if (plan[i].hold) {
                            // goes once the reel before it has landed
                            spins[i - 1].then(() => {
                                if (plan[i].anticipate) {
                                    effects[i].show();
                                    // this reel's suspense sound (the normal
                                    // spinning gives way to it)
                                    spinLoop.stop(0.2);
                                    anticipationLoop?.stop(0.1);
                                    anticipationLoop = sound.loop("anticipation");
                                    // suspense: every reel still waiting
                                    // slows down together from here
                                    for (let j = i + 1; j < reels.length; j++) {
                                        if (plan[j].hold) reels[j].suspend();
                                    }
                                }
                                reel.release();
                            });
                        }
                        if (plan[i].anticipate) {
                            spins[i].then(() => {
                                effects[i].hide();
                                // landed: its suspense sound ends with it
                                anticipationLoop?.stop(0.12);
                                anticipationLoop = null;
                            });
                        }
                    }));
                });
            await Promise.all(spins);
            await Promise.all(settles);
            if (stickyWilds) sticky.remember(reels); // every wild now on the reels sticks
        },
        /** Sticky Wilds: forget the stuck wilds (a new round, or the end of one) */
        clearStickyWilds() {
            sticky.clear();
        },
        /** Sticky Wilds: the wilds on the reels now are stuck (resuming a round) */
        rememberStickyWilds() {
            sticky.remember(reels);
        },
        /**
         * Plays the win animation on every cell and keeps it looping until
         * the next spin. Resolves after the first pass, so the round goes on
         * (big win, free spins) while the symbols keep celebrating.
         */
        playWins(cells) {
            clearWins(); // e.g. the scatters' win right after the line wins
            if (cells.length) sound.play("symbolWin");
            // every animal whose ways matched calls out (dragon roar, owl
            // hoot, cats), top payer first, one after another so each is heard
            const ids = new Set(cells.map(({ reel: r, row }) => reels[r].symbolAtRow(row).id));
            Object.keys(SYMBOL_SOUNDS)
                .filter((id) => ids.has(id))
                .forEach((id, i) => setTimeout(
                    () => sound.playOverMusic(SYMBOL_SOUNDS[id]), // music dips so it's heard
                    i * ANIMAL_CALL_GAP_MS,
                ));
            return Promise.all(cells.map(({ reel: r, row }) => new Promise((resolve) => {
                const reel = reels[r];
                const symbol = reel.symbolAtRow(row);
                const spec = SYMBOL_SPINES[symbol.id];
                if (!spec) return resolve();

                const spine = takeSpine(spec.spine);
                // origin is the bottom centre: stand it on the bottom of the
                // cell, then fit it onto the still sprite (SYMBOL_SPINE_FIT)
                const fit = symbolSpineFit(symbol.id, reel.layout.size);
                spine.alpha = 1;
                spine.scale.set(fit.sx, fit.sy);
                spine.position.set(
                    symbol.x + fit.x,
                    symbol.y + fit.y + (fit.sy * reel.layout.cellHeight) / 2,
                );
                reel.addChild(spine); // above the symbols, inside the reel mask
                // a wild's WILD / 2X stays on top of its spine
                const label = symbol.label.visible ? symbol.label : null;
                if (label) {
                    reel.addChild(label);
                    label.position.x += symbol.x;
                    label.position.y += symbol.y;
                }

                symbol.art.visible = false;
                if (spec.hidePlaque) symbol.plaque.visible = false;

                // the win animation loops until the next spin (clearWins);
                // the round goes on after its first pass
                const entry = spine.state.setAnimation(0, symbolAnim(symbol.id, reel.layout.size, "win"), true);
                const seconds = entry.animation.duration / (spine.state.timeScale || 1);
                // 10 J Q K A keep their paper: it glows, pulses and shines
                // along with the letter's animation, every pass
                const plaqueFx = !spec.hidePlaque && symbol.plaque.visible;
                if (plaqueFx) symbol.playPlaqueWin(seconds);
                let firstPass = true;
                entry.listener = {
                    complete: () => {
                        if (firstPass) {
                            firstPass = false;
                            resolve();
                        }
                        if (plaqueFx) symbol.playPlaqueWin(seconds);
                    },
                };
                activeWins.push({ spine, key: spec.spine, symbol, label, entry, resolve });
            })));
        },

        /**
         * Stops the looping win animations (a new spin starts, or new wins
         * play): every symbol goes back to its still picture, its spine
         * fading out into it.
         */
        clearWins,
        setOrientation(landscape) {
            const cfg = landscape ? BOARD.landscape : BOARD.portrait;
            root.position.set(cfg.x, cfg.y);
            root.scale.set(cfg.scale);
        },

        destroy() {
            root.destroy({ children: true })
        }
    }
}