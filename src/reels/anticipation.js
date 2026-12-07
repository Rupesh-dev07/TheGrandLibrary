// Which reels anticipate a scatter (see ANTICIPATION in reelConfig.js).
import { ANTICIPATION as A } from "./reelConfig.js";

/**
 * columns = the outcome grid. For each reel:
 *   anticipate: slow spin under the light effect (enough scatters to its left)
 *   hold:       waits for the reel before it to stop (keeps stops in order)
 */
export function anticipationPlan(columns, symbolConfig, enabled) {
    let landed = 0;
    let chained = false;
    return columns.map((column, i) => {
        const anticipate = enabled && i > 0 && landed >= A.minScatters && landed < A.until;
        const hold = i > 0 && (anticipate || chained);
        if (anticipate) chained = true;
        // unknown codes are skipped, not thrown: a throw here would leave
        // every reel spinning forever without its outcome
        landed += column.filter((id) => id in symbolConfig.defs && symbolConfig.isScatter(id)).length;
        return { anticipate, hold };
    });
}
