// Each game's settings for the package. Call configureCurrency() once at
// start-up, before anything shows an amount.
import { DEFAULT_CURRENCY } from "./currencies.js";

const config = {
    // false = every amount as a plain "$1,234.56" and no icons, whatever the
    // server sends (the game looks exactly as without the package)
    enabled: true,
    defaultCurrency: DEFAULT_CURRENCY,
    // the game's bitmap fonts that carry the currency symbols (tools/build);
    // the first one that has a symbol is used for the badges
    fonts: [],
    // what is drawn BEHIND a symbol (the fonts only carry the symbol, white,
    // on transparent), so every game matches its own theme
    badge: {
        image: null,      // a coin picture: a Texture, or a name for getImage(); null = the Graphics coin
        fill: 0xc0832a,   // Graphics coin: face
        rim: 0x7a4a12,    // edge ring
        rimWidth: 0.14,   // edge ring thickness, x the coin's radius
        shine: 0xf6d27a,  // highlight arc
        symbolTint: 0xffffff, // the symbol's colour (stored white: any tint works)
        symbolScale: 1,   // only the symbol's size on the coin (1.2 = 20% bigger)
    },
    // turns badge.image (a name) into a Texture, e.g. the game's image() helper
    getImage: null,
};

/**
 * Sets this game's options; anything left out keeps its default. badge is
 * merged, so { badge: { fill: 0x2f7d5b } } changes only the face colour.
 */
export function configureCurrency(options = {}) {
    const { badge, ...rest } = options;
    Object.assign(config, rest);
    if (badge) Object.assign(config.badge, badge);
    return config;
}

/** the live settings (the test page changes them on the fly) */
export const currencyConfig = () => config;
