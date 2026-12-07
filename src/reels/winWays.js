export const WIN_MIN_REELS = 3;

/** grid = server columns -> [{ reel, row }] of every winning cell */
export function findWinningCells(grid, symbolConfig) {
    const cells = new Map();
    const add = (reel, row) => cells.set(`${reel},${row}`, { reel, row });
    const isWild = (id) => symbolConfig.isWild(id);
    const pays = (id) => !isWild(id) && !symbolConfig.isScatter(id);

    // symbols on reel 1 (a wild there could start any symbol)
    const candidates = new Set(grid[0].filter(pays));
    if (grid[0].some(isWild)) symbolConfig.ids.filter(pays).forEach((id) => candidates.add(id));

    for (const id of candidates) {
        let reels = 0;
        while (reels < grid.length && grid[reels].some((s) => s === id || isWild(s))) reels++;
        if (reels < WIN_MIN_REELS) continue;
        for (let r = 0; r < reels; r++) {
            grid[r].forEach((s, row) => (s === id || isWild(s)) && add(r, row));
        }
    }

    const scatters = [];
    grid.forEach((col, r) => col.forEach((s, row) => symbolConfig.isScatter(s) && scatters.push([r, row])));
    if (scatters.length >= 3) scatters.forEach(([r, row]) => add(r, row));

    return [...cells.values()];
}