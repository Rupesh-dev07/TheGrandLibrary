import { Container } from "pixi.js";
import { ReelLayout } from "./ReelLayout.js";
import { SlotSymbol } from "./SlotSymbol.js";
import { ANTICIPATION, MAX_ROWS, MIN_ROWS, REEL_WINDOW, ROW_TO_SIZE, SPIN } from "./reelConfig.js";
import { Easing } from "../tween/Easing.js";

export class Reel extends Container {
    constructor(index, symbolConfig, tweens) {
        super();
        this.index = index;
        this.symbolConfig = symbolConfig;
        this.tweens = tweens;
        this.layout = new ReelLayout(3);
        this.symbols = [];

        this.position.set(ReelLayout.reelX(index), REEL_WINDOW.top);
        this.spinning = false;
        this.previousPosition = 0;
        this.reelPosition = 0;
    }
    /** values: wild multiplier per row (wd_values_list), optional */
    show(ids, values = []) {
        this.setRows(ids.length);
        this.symbols.forEach((symbol, j) => {
            if (!symbol.visible) return;
            const id = j === 0 ? this.symbolConfig.randomId() : ids[j - 1];
            symbol.setSymbol(id, this.layout, j === 0 ? 1 : values[j - 1] ?? 1);
        });

        this.reelPosition = 0;
        this.previousPosition = 0;
        this.placeSymbols(); // places every symbol, so no position.set needed in the loop
    }

    /** resizes the reel to `rows` (2..7) and fills it with random symbols */
    setRows(rows) {
        this.layout.setRows(rows);
        const pool = this.layout.poolSize;
        while (this.symbols.length < pool) {
            this.symbols.push(this.addChild(new SlotSymbol(this.symbolConfig)));
        }
        this.symbols.forEach((symbol, j) => {
            symbol.visible = j < pool; // spares from a taller reel stay hidden
            if (symbol.visible) symbol.setSymbol(this.symbolConfig.randomId(), this.layout);
        });
        this.placeSymbols();
    }

    /**
     * The symbols this reel must stop on, top to bottom: one column of the
     * server grid (spinData.data.grid[reelIndex]). Can arrive any time during
     * the spin; the reel keeps spinning at full speed until it has them.
     */
    setOutcome(ids, values = []) {
        const valid = Array.isArray(ids) && ids.length in ROW_TO_SIZE &&
            ids.every((id) => id in this.symbolConfig.defs);
        if (!valid) console.error(`[reel ${this.index}] bad outcome, landing random:`, ids);
        this.outcome = valid ? ids : this.randomColumn();
        this.outcomeValues = valid ? values : []; // wild multiplier per row
    }

    /** from the board: { anticipate, hold } (see anticipation.js) */
    setPlan({ anticipate, hold }) {
        this.anticipating = anticipate;
        this.held = hold;
        this.followUp = hold && !anticipate;
    }

    /** suspense has started: slow down to ANTICIPATION.speed while waiting */
    suspend() {
        this.suspendRequested = true;
    }

    /** the reel before this one has stopped: this one may stop now */
    release() {
        this.held = false;
    }

    randomColumn() {
        const rows = MIN_ROWS + Math.floor(Math.random() * (MAX_ROWS - MIN_ROWS + 1));
        return Array.from({ length: rows }, () => this.symbolConfig.randomId());
    }

    async spin(speed = {}) {
        if (this.spinning) return;
        const S = { ...SPIN, ...speed };
        this.spinning = true;
        this.outcome = null;     // set by setOutcome(), maybe mid-spin
        this.target = Infinity;  // the stop, known once the outcome is in
        this.anticipating = false; // set by the board with setPlan()
        this.held = false;
        this.followUp = false;
        this.suspendRequested = false; // board: slow down while waiting
        this.slowed = false;           // already at ANTICIPATION.speed
        this.landSpeed = S.speed; // speed it hits the stop at

        // 1 and 2a use the rows the reel has now
        const oldPitch = this.layout.cellHeight;
        const start = Math.round(this.reelPosition);
        // bounces are set in px; never more than half a cell, so a small
        // 7-row cell can't bounce a whole symbol out of place
        const lift = start - Math.min(S.windUp, oldPitch / 2) / oldPitch;
        // quadIn ends at twice its average speed, so covering speed * ms / 2
        // px in accelDuration makes it end at exactly S.speed
        const accelEnd = lift + (S.speed * S.accelDuration) / 2 / oldPitch;

        const WAIT_MS = 100; // one step of "still waiting for the server"
        let waitedMs = 0;
        let over = 0;
        let slideFrom = 0; // slide stop: where the smooth braking starts
        // px before the stop where textures turn sharp; a sliding reel is
        // already slow there, so it sharpens earlier (no smeared crawl)
        this.sharpBefore = S.stopStyle === "slide" ? S.slideSharpBefore : S.sharpBefore;

        await this.runSteps([
            {
                phase: "windUp", to: lift, ms: S.windUpDuration, ease: Easing.sineInOut,
                delay: this.index * S.startStagger,
            },

            // 2a. drop: speed up like falling (quadIn) to full speed
            {
                phase: "spin", blurred: true, to: accelEnd, ease: Easing.quadIn,
                ms: S.accelDuration,
            },

            // 2w. no outcome yet (slow server): keep going at full speed,
            // WAIT_MS at a time, until it arrives
            () => ({
                phase: "spin", repeatWhile: () => !this.outcome, ease: Easing.linear,
                ms: WAIT_MS,
                to: this.reelPosition + (S.speed * WAIT_MS) / this.layout.cellHeight,
                onDone: () => (waitedMs += WAIT_MS),
            }),

            // 2r. switch to the outcome's row count (the reel is blurred at
            // full speed, so the resize doesn't show). An action, not a tween.
            () => {
                this.setRows(this.outcome.length);
                this.setBlurred(true); // new symbols start blurred too
                return null;
            },

            // 2h. anticipation: a reel before this one is still anticipating,
            // keep spinning until the board releases this one (so the reels
            // stop in order). Once the suspense starts (suspend()), brake to
            // ANTICIPATION.speed and crawl there while waiting.
            () => {
                const pitch = this.layout.cellHeight;
                if (this.suspendRequested && !this.slowed) {
                    this.slowed = true;
                    return {
                        phase: "spin", repeatWhile: () => this.held, ms: ANTICIPATION.brakeMs,
                        ease: Easing.velocity(S.speed, ANTICIPATION.speed),
                        to: this.reelPosition +
                            (((S.speed + ANTICIPATION.speed) / 2) * ANTICIPATION.brakeMs) / pitch,
                    };
                }
                const speed = this.slowed ? ANTICIPATION.speed : S.speed;
                return {
                    phase: "spin", repeatWhile: () => this.held, ease: Easing.linear,
                    ms: WAIT_MS,
                    to: this.reelPosition + (speed * WAIT_MS) / pitch,
                };
            },

            // 2d. anticipation: brake smoothly down to ANTICIPATION.speed
            // (skipped if it already slowed down while waiting)
            () => this.anticipating && !this.slowed ? {
                phase: "spin", ms: ANTICIPATION.brakeMs,
                ease: Easing.velocity(S.speed, ANTICIPATION.speed),
                to: this.reelPosition +
                    (((S.speed + ANTICIPATION.speed) / 2) * ANTICIPATION.brakeMs) /
                    this.layout.cellHeight,
            } : null,

            // 2b. constant speed to the stop. Same pixels per ms on every
            // reel; the stop time stays S.duration unless the server was
            // late. Anticipating reels run slower and longer.
            () => {
                const pitch = this.layout.cellHeight;
                const slow = this.anticipating || this.slowed;
                const speed = slow ? ANTICIPATION.speed : S.speed;
                this.landSpeed = speed;
                const ms = this.anticipating ? ANTICIPATION.slowMs
                    : this.followUp ? ANTICIPATION.followMs
                        : Math.max(
                            0,
                            S.duration + this.index * S.durationStagger -
                            S.windUpDuration - S.accelDuration - waitedMs,
                        );
                const cells = Math.max(
                    this.layout.poolSize, // every symbol must wrap once to get its outcome
                    Math.round((speed * ms) / pitch),
                );
                this.target = Math.ceil(this.reelPosition) + cells;
                if (S.stopStyle === "slide") {
                    // slide: brake smoothly into the stop instead of hitting
                    // it. cubicOut starts at 3x its average speed, so a
                    // braking stretch of speed * slideMs / 3 px begins at
                    // exactly the running speed: no jolt where it starts
                    over = this.target + Math.min(S.slideOvershoot, pitch / 3) / pitch;
                    const brakeCells = (speed * S.slideMs) / 3 / pitch;
                    slideFrom = Math.max(this.reelPosition, over - brakeCells);
                    return slideFrom > this.reelPosition ? {
                        phase: "spin", to: slideFrom, ease: Easing.linear,
                        ms: ((slideFrom - this.reelPosition) * pitch) / speed,
                    } : null;
                }
                over = this.target + Math.min(S.bounce, pitch / 2) / pitch;
                return {
                    phase: "spin", to: this.target, ease: Easing.linear,
                    ms: ((this.target - this.reelPosition) * pitch) / speed,
                };
            },

            // 3a. slide: the smooth brake to just past the stop (stays
            // blurred until the last few px, like the constant stretch).
            // hit: run past the stop, braking hard; quadOut starts at twice
            // its average speed, so it starts at exactly the running speed
            () => S.stopStyle === "slide" ? {
                phase: "spin", to: over, ease: Easing.cubicOut,
                ms: (3 * (over - this.reelPosition) * this.layout.cellHeight) / this.landSpeed,
            } : {
                phase: "overshoot", blurred: false, to: over, ease: Easing.quadOut,
                ms: (2 * (over - this.target) * this.layout.cellHeight) / this.landSpeed,
            },

            // 3b. slide: ease gently back onto the stop (one soft settle).
            // hit: damped spring back onto the stop (past it, back, settle)
            () => S.stopStyle === "slide" ? {
                phase: "settle", blurred: false, to: this.target, ms: S.slideSettleMs,
                ease: Easing.sineInOut,
            } : {
                phase: "settle", to: this.target, ms: S.springDuration,
                ease: Easing.springOut(S.springWobbles),
            },
        ]);

        this.phase = "idle";
        this.spinning = false;
    }

    runSteps(steps) {
        return new Promise((resolve) => {
            const run = (index, leftoverMs) => {
                if (index >= steps.length) return resolve();
                const step = typeof steps[index] === "function" ? steps[index]() : steps[index];
                if (!step) return run(index + 1, leftoverMs); // null = skipped / an action
                if (step.repeatWhile && !step.repeatWhile()) return run(index + 1, leftoverMs);

                this.phase = step.phase;
                if (step.blurred !== undefined) this.setBlurred(step.blurred);

                const tween = this.tweens.to(this, { reelPosition: step.to }, {
                    duration: step.ms,
                    delay: step.delay ?? 0,
                    ease: step.ease,
                    onUpdate: () => this.update(),
                    onComplete: (done) => {
                        this.update(); // finish() set the exact end value
                        step.onDone?.();
                        run(step.repeatWhile ? index : index + 1, done.overflow);
                    },
                });
                if (leftoverMs > 0) tween.update(leftoverMs);
            };
            run(0, 0);
        });
    }

    landingSlot(j) {
        const pool = this.layout.poolSize;
        if (this.outcome && this.target - this.reelPosition < pool) {
            return (((this.target + j) % pool) + pool) % pool;
        }
        return 0;
    }

    update() {
        if (this.reelPosition === this.previousPosition) return;

        const pitch = this.layout.cellHeight;
        for (let j = 0; j < this.layout.poolSize; j++) {
            const prevTop = this.topOf(j, this.previousPosition);
            const top = this.topOf(j, this.reelPosition);
            if (prevTop - top > pitch) {
                // slot > 0: its last wrap, it lands on that outcome row
                const slot = this.landingSlot(j);
                this.symbols[j].setSymbol(
                    slot > 0 ? this.outcome[slot - 1] : this.symbolConfig.randomId(),
                    this.layout,
                    slot > 0 ? this.outcomeValues?.[slot - 1] ?? 1 : 1,
                );
            }
        }

        this.previousPosition = this.reelPosition;
        this.placeSymbols();

        // sharp for the last stretch (in px, so every row count behaves the
        // same), so the landing symbols are crisp
        if (this.phase === "spin") {
            const pxLeft = (this.target - this.reelPosition) * this.layout.cellHeight;
            this.setBlurred(pxLeft > (this.sharpBefore ?? SPIN.sharpBefore));
        }
    }
    setBlurred(blurred) {
        const on = blurred && SPIN.blur;
        for (const symbol of this.symbols) symbol.setBlurred(on);
    }
    symbolAtRow(row) {
        const pool = this.layout.poolSize;
        const pos = Math.round(this.reelPosition);
        return this.symbols[(((row + 1 - pos) % pool) + pool) % pool];
    }
    topOf(j, position) {
        const pitch = this.layout.cellHeight;
        const pool = this.layout.poolSize;
        // positive modulo: during the wind-up the reel moves UP, so the
        // spare symbol must come in at the bottom, not leave a gap there
        const slot = (((position + j) % pool) + pool) % pool;
        return slot * pitch - pitch;
    }

    placeSymbols() {
        const pitch = this.layout.cellHeight;
        for (let j = 0; j < this.layout.poolSize; j++) {
            this.symbols[j].position.set(
                this.layout.cellWidth / 2,
                this.topOf(j, this.reelPosition) + pitch / 2,
            );
        }
    }
}