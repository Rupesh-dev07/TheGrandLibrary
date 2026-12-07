// The player's currency and how amounts are written. No Pixi here, so it
// works anywhere (HTML, server-side, tests).
import { CURRENCIES, CURRENCY_ALIASES, CURRENCY_GLYPH_BASE } from "./currencies.js";
import { currencyConfig } from "./config.js";

let code = null; // null = the configured default

const normalise = (value) => {
    const upper = String(value ?? "").trim().toUpperCase();
    return CURRENCY_ALIASES[upper] ?? upper;
};

/**
 * Sets the player's currency (the code /init sends, e.g. "INR"; any case,
 * aliases like BDT accepted). Returns the code now in use. With the package
 * switched off (enabled: false) it changes nothing.
 */
export function setCurrency(value) {
    if (!currencyConfig().enabled) return currencyCode();
    const next = normalise(value);
    if (!next) return currencyCode();
    code = next;
    if (!CURRENCIES[code]) console.warn(`[currency] no icon / format for "${code}": showing its code`);
    return code;
}

export const currencyCode = () =>
    (currencyConfig().enabled && code) || currencyConfig().defaultCurrency;

const info = () => CURRENCIES[currencyCode()] ?? { symbol: currencyCode(), after: true };
export const currencyDecimals = () => info().decimals ?? 2;

/**
 * The number only, in this currency's decimals: "1,250.50" ("1,251" for
 * IDR). trim: drop ".00" when there are no cents (big win figures).
 */
export function formatNumber(cents, { trim = false } = {}) {
    const decimals = currencyDecimals();
    const value = decimals === 0 ? Math.round(cents / 100) : cents / 100;
    const min = decimals === 0 || (trim && cents % 100 === 0) ? 0 : decimals;
    return value.toLocaleString("en-US", { minimumFractionDigits: min, maximumFractionDigits: decimals });
}

/**
 * With the currency's symbol, for normal text: "$1,250.50", "12.50 zł",
 * "0.25 BTC". space: "$ 250" (big win style).
 */
export function formatMoney(cents, { trim = false, space = false } = {}) {
    const { symbol, after } = info();
    const number = formatNumber(cents, { trim });
    if (after) return `${number} ${symbol}`;
    return `${symbol}${space || symbol.length > 1 ? " " : ""}${number}`;
}

/** the symbol as a character of the game's bitmap fonts (U+E000 + glyph), or "" */
export function currencyGlyph() {
    if (!currencyConfig().enabled) return "";
    const entry = CURRENCIES[currencyCode()];
    return entry ? String.fromCharCode(CURRENCY_GLYPH_BASE + entry.glyph) : "";
}

/**
 * For bitmap text in a font that carries the symbols: "<symbol>1,250"; just
 * the number when there is no symbol (the number fonts have no letters).
 */
export function formatMoneyGlyph(cents, { trim = true } = {}) {
    return `${currencyGlyph()}${formatNumber(cents, { trim })}`;
}
