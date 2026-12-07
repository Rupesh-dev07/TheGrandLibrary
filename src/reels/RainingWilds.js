import { Container } from "pixi.js";
import gsap from "gsap";
import { SlotSymbol } from "./SlotSymbol.js";
import { ReelLayout } from "./ReelLayout.js";
import { RAINING_WILDS } from "./reelConfig.js";
import { sound } from "../audio/sound.js";

/**
 * Raining Wilds free spins. The server grid already has every wild in it;
 * this only changes how they arrive:
 *
 *  rain(reels, outcome, values)  while the reels are still spinning: each
 *                                wild falls in from above the window onto
 *                                the cell it will land in (sized for the
 *                                outcome's rows), one at a time, and
 *                                stays there over the spinning reel.
 *                                Resolves once the last one is down.
 *  land(col)                     reel col has landed (its own wilds are in
 *                                those cells now): its copies go.
 *
 * Lives inside the reels' container, above the reels: masked, so a wild is
 * only seen once it falls into the reel window.
 */
export class RainingWilds extends Container {
    constructor(symbolConfig) {
        super();
        this.symbolConfig = symbolConfig;
        this.byReel = new Map(); // reel index -> the wilds resting on it
    }

    /** cells of the outcome holding a wild: [{ col, row, rows }] */
    cells(outcome) {
        const cells = [];
        outcome.forEach((column, col) =>
            column.forEach((id, row) => {
                if (this.symbolConfig.isWild(id)) cells.push({ col, row, rows: column.length });
            }),
        );
        return cells;
    }

    /** values: wild multiplier per reel, per row (wd_values_list) */
    rain(reels, outcome, values = []) {
        const cfg = RAINING_WILDS;
        return Promise.all(this.cells(outcome).map(({ col, row, rows }, i) => new Promise((resolve) => {
            const reel = reels[col];
            const layout = new ReelLayout(rows); // the rows it will land with
            const value = values[col]?.[row] ?? 1;
            const view = this.addChild(new SlotSymbol(this.symbolConfig));
            view.setSymbol("WD", layout, value);
            view.x = reel.x + layout.cellWidth / 2;
            // above the window, hidden by the mask: it is already falling
            // fast when it comes in at the top of the frame
            view.y = reel.y - layout.cellHeight / 2 - RAINING_WILDS.startAbove;
            view.rotation = (Math.random() - 0.5) * 0.3;
            if (!this.byReel.has(col)) this.byReel.set(col, []);
            this.byReel.get(col).push(view);
            gsap.to(view, {
                y: reel.y + layout.cellCenterY(row),
                rotation: 0,
                duration: cfg.fallSeconds,
                // one at a time: reel by reel, top to bottom, each after
                // the one before has landed
                delay: cfg.startDelaySeconds + i * (cfg.fallSeconds + cfg.gapSeconds),
                ease: "power2.in",
                onComplete: () => {
                    sound.play("wildLand"); // the wild is placed
                    sound.play("wildDrop");
                    if (value > 1) sound.play("multiplier", { pitch: Math.min(value, 10) - 2 });
                    gsap.fromTo(view.scale,
                        { x: cfg.popScale, y: cfg.popScale },
                        { x: 1, y: 1, duration: cfg.popSeconds, ease: "back.out(2)", onComplete: resolve });
                    view.playMultiplier();
                },
            });
        })));
    }

    land(col) {
        for (const view of this.byReel.get(col) ?? []) {
            gsap.killTweensOf(view);
            gsap.killTweensOf(view.scale);
            view.destroy();
        }
        this.byReel.delete(col);
    }

    clear() {
        for (const col of [...this.byReel.keys()]) this.land(col);
    }
}
