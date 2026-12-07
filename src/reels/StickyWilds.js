import { Container } from "pixi.js";
import gsap from "gsap";
import { SlotSymbol } from "./SlotSymbol.js";
import { STICKY_WILDS } from "./reelConfig.js";
import { sound } from "../audio/sound.js";

/** centre of a row's cell, in the reels' container (same as Reel.placeSymbols at rest) */
const cellCenter = (reel, row) => ({
    x: reel.x + reel.layout.cellWidth / 2,
    y: reel.y + reel.layout.cellCenterY(row),
});

/**
 * Sticky Wilds free spins. The server grid already has every wild in it;
 * this only makes the stuck ones look stuck:
 *
 *  lock(reels)      spin starts: a copy of each stuck wild is drawn over its
 *                   cell, so it stays still while the reel spins under it
 *  settle(reel, i)  reel i has landed: each copy slides / resizes onto the
 *                   wild the reel now shows (nearest row, the row count may
 *                   have changed), then goes, and the reel's own wild shows.
 *                   A copy with no wild left on that reel fades out.
 *  remember(reels)  all landed: every wild now on the reels is stuck
 *
 * Lives inside the reels' container, above the reels (so it is masked).
 */
export class StickyWilds extends Container {
    constructor(symbolConfig) {
        super();
        this.symbolConfig = symbolConfig;
        this.stuck = []; // { col, row, rows, value, view }
    }

    /** the wilds on the reels now become the stuck ones (also used on resume) */
    remember(reels) {
        this.clear();
        reels.forEach((reel, col) => {
            for (let row = 0; row < reel.layout.rows; row++) {
                const symbol = reel.symbolAtRow(row);
                if (symbol.id && this.symbolConfig.isWild(symbol.id)) {
                    this.stuck.push({ col, row, rows: reel.layout.rows, value: symbol.wildValue, view: null });
                }
            }
        });
    }

    lock(reels) {
        for (const wild of this.stuck) {
            const reel = reels[wild.col];
            const view = this.addChild(new SlotSymbol(this.symbolConfig));
            view.setSymbol("WD", reel.layout, wild.value);
            const { x, y } = cellCenter(reel, wild.row);
            view.position.set(x, y);
            wild.view = view;
        }
    }

    settle(reel, col) {
        const rows = reel.layout.rows;
        const free = [];
        for (let row = 0; row < rows; row++) {
            const id = reel.symbolAtRow(row).id;
            if (id && this.symbolConfig.isWild(id)) free.push(row);
        }
        const moves = this.stuck
            .filter((wild) => wild.col === col && wild.view)
            .map((wild) => {
                // nearest wild on the landed reel, by height in the window
                const at = (wild.row + 0.5) / wild.rows;
                let best = -1;
                free.forEach((row, k) => {
                    if (best < 0 || Math.abs((row + 0.5) / rows - at) < Math.abs((free[best] + 0.5) / rows - at)) best = k;
                });
                const row = best < 0 ? null : free.splice(best, 1)[0];
                return this.move(wild, reel, row);
            });
        return Promise.all(moves);
    }

    move(wild, reel, row) {
        const view = wild.view;
        wild.view = null;
        return new Promise((resolve) => {
            const done = () => {
                view.destroy();
                resolve();
            };
            if (row === null) {
                gsap.to(view, { alpha: 0, duration: STICKY_WILDS.fadeSeconds, onComplete: done });
                return;
            }
            const target = reel.symbolAtRow(row);
            const { x, y } = cellCenter(reel, row);
            if (wild.rows === reel.layout.rows && wild.row === row) return done(); // same cell
            // the copy takes the new cell's art, starting at its old size
            const oldHeight = view.art.height;
            view.setSymbol("WD", reel.layout, target.wildValue);
            view.scale.set(oldHeight / view.art.height);
            target.alpha = 0; // the reel's wild shows once the copy is on it
            sound.play("stickyMove");
            gsap.to(view.scale, { x: 1, y: 1, duration: STICKY_WILDS.moveSeconds, ease: "power2.out" });
            gsap.to(view, {
                x, y, duration: STICKY_WILDS.moveSeconds, ease: "power2.out",
                onComplete: () => {
                    target.alpha = 1;
                    done();
                },
            });
        });
    }

    clear() {
        for (const wild of this.stuck) {
            if (wild.view) {
                gsap.killTweensOf(wild.view);
                gsap.killTweensOf(wild.view.scale);
                wild.view.destroy();
            }
        }
        this.stuck = [];
    }
}
