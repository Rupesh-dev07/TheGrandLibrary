// game-currency: the player's currency for the slot games.
//   import { configureCurrency, setCurrency, formatMoney } from "game-currency";
//   import { currencyBadge, moneyLabel } from "game-currency/pixi";
export { CURRENCIES, CURRENCY_ALIASES, CURRENCY_GLYPH_BASE, DEFAULT_CURRENCY } from "./currencies.js";
export { configureCurrency, currencyConfig } from "./config.js";
export {
    currencyCode,
    currencyDecimals,
    currencyGlyph,
    formatMoney,
    formatMoneyGlyph,
    formatNumber,
    setCurrency,
} from "./format.js";
