// Every currency the games can show.
//
//   symbol    shown in normal text when no icon is drawn (rules, paytable)
//   after     true: "12,50 zł" (symbol after the number)
//   decimals  how many decimals amounts show (the games keep cents inside)
//   glyph     the symbol's slot in the bitmap fonts: character U+E000 + glyph.
//             Never renumber: game fonts are built from these numbers
//             (tools/build, icon file = icons/<CODE>.png).
//
// Adding a currency: a new line with the next free glyph number, its
// icons/<CODE>.png, a new package version, then each game re-runs its
// font build.

export const CURRENCY_GLYPH_BASE = 0xe000;
export const DEFAULT_CURRENCY = "USD";

export const CURRENCIES = {
    USD: { symbol: "$", glyph: 0 },
    NPR: { symbol: "Rs", glyph: 1 },
    PHP: { symbol: "₱", glyph: 2 },
    PKR: { symbol: "Rs", glyph: 3 },
    PLN: { symbol: "zł", after: true, glyph: 4 },
    POL: { symbol: "POL", after: true, glyph: 5 },
    SGD: { symbol: "S$", glyph: 6 },
    SOL: { symbol: "SOL", after: true, glyph: 7 },
    THB: { symbol: "฿", glyph: 8 },
    TON: { symbol: "TON", after: true, glyph: 9 },
    HKD: { symbol: "HK$", glyph: 10 },
    IDR: { symbol: "Rp", decimals: 0, glyph: 11 },
    INR: { symbol: "₹", glyph: 12 },
    KHR: { symbol: "៛", decimals: 0, glyph: 13 },
    LKR: { symbol: "Rs", glyph: 14 },
    LTC: { symbol: "LTC", after: true, glyph: 15 },
    MAD: { symbol: "DH", after: true, glyph: 16 },
    MYR: { symbol: "RM", glyph: 17 },
    USDC: { symbol: "USDC", after: true, glyph: 18 },
    EOS: { symbol: "EOS", after: true, glyph: 19 },
    ETH: { symbol: "ETH", after: true, glyph: 20 },
    EUR: { symbol: "€", glyph: 21 },
    GBP: { symbol: "£", glyph: 22 },
    BND: { symbol: "B$", glyph: 23 },
    BRL: { symbol: "R$", glyph: 24 },
    BTC: { symbol: "BTC", after: true, glyph: 25 },
    BTD: { symbol: "৳", glyph: 26 },     // Bangladeshi taka (also sent as BDT)
    BUSD: { symbol: "BUSD", after: true, glyph: 27 },
    CAD: { symbol: "C$", glyph: 28 },
    CNY: { symbol: "¥", glyph: 29 },
    COP: { symbol: "COL$", glyph: 30 },
    DOGE: { symbol: "DOGE", after: true, glyph: 31 },
    EGP: { symbol: "E£", glyph: 32 },
    ADA: { symbol: "ADA", after: true, glyph: 33 },
    AED: { symbol: "AED", glyph: 34 },
    AFN: { symbol: "؋", glyph: 35 },
    AUD: { symbol: "A$", glyph: 36 },
    BCH: { symbol: "BCH", after: true, glyph: 37 },
    GEL: { symbol: "₾", glyph: 38 },
    ZAR: { symbol: "R", glyph: 39 },
    USDS: { symbol: "USDS", after: true, glyph: 40 },
    USDT: { symbol: "USDT", after: true, glyph: 41 },
    VND: { symbol: "₫", after: true, decimals: 0, glyph: 42 },
    XRP: { symbol: "XRP", after: true, glyph: 43 },
};

// other codes a server may send for the same currency
export const CURRENCY_ALIASES = { BDT: "BTD", MATIC: "POL" };
