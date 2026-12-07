import { REEL_WINDOW, ROW_TO_SIZE } from "./reelConfig.js";
export class ReelLayout {
    constructor(rows) {
        this.setRows(rows);
    }

    setRows(rows) {
        const size = ROW_TO_SIZE[rows]
        this.rows = rows;
        this.size = size;
        this.cellWidth = REEL_WINDOW.width;
        this.cellHeight = REEL_WINDOW.height / rows; // also the spin "pitch"
        this.poolSize = rows + 1;                    // +1 hidden symbol above the window
    }

    cellCenterY(row) {
        return this.cellHeight * row + this.cellHeight / 2;
    }

    static reelX(index) {
        return REEL_WINDOW.left + index * REEL_WINDOW.pitch;
    }
}