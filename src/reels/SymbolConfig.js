import { ART_FIT, FRAME_FIT, SYMBOLS } from "./reelConfig";

const SIZE_LETTERS = ["a", "b", "c", "d", "e", "f"];
const NO_FIT = { sx: 1, sy: 1, x: 0, y: 0 };

export class SymbolConfig {
    constructor(defs = SYMBOLS) {
        this.defs = defs;
        this.ids = Object.keys(defs);
    }
    get(id) {
        const def = this.defs[id];
        if (!def) throw new Error(`[SymbolConfig] unknown symbol: ${id}`);
        return def;
    }
    /** the paper ("Paper 3") or, for ink / key / bonus / book, the gold frame ("Frame 1c") */
    plaqueFrame(id, size, blurred = false) {
        const name = this.hasFrame(id) ? `Frame 1${SIZE_LETTERS[size - 1]}` : `Paper ${size}`;
        return blurred ? `${name} blur` : name;
    }
    hasFrame(id) {
        return this.get(id).plaque === "frame";
    }
    /** scale (sx, sy) and offset (x, y) of the plaque sprite: the frames are fitted onto their spines' frame */
    plaqueFit(id, size) {
        return this.hasFrame(id) ? FRAME_FIT[size] ?? NO_FIT : NO_FIT;
    }
    /** scale and offset of the art sprite, fitted onto its win spine's art (ART_FIT) */
    artFit(id, size) {
        return ART_FIT[id]?.[size] ?? NO_FIT;
    }
    artFrame(id, size, blurred = false) {
        const def = this.get(id);
        const suffix = def.suffixes ? def.suffixes[size - 1] : size;
        const name = `${def.art} ${suffix}`;
        return blurred ? `${name} blur` : name;
    }
    hasPlaque(id) {
        return Boolean(this.get(id).plaque);
    }

    isScatter(id) {
        return this.get(id).kind === "scatter";
    }

    isWild(id) {
        return this.get(id).kind === "wild";
    }
    randomId() {
        return this.ids[Math.floor(Math.random() * this.ids.length)];
    }

}

export const symbolConfig = new SymbolConfig();