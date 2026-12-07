// The Grand Library's settings for the shared currency package
// (game-currency, in packages/game-currency): formats, coin badges and the
// symbols in GrandNumbers all come from there. Everything else in the game
// imports currency things from this file.
import { configureCurrency } from "game-currency";
import { image } from "../assets.js";

configureCurrency({
    // false = every amount as before ("$1,234.56", no badges); true turns it on
    enabled: false,
    // the number font that carries the currency symbols (npm run currency-font)
    fonts: ["GrandNumbers"],
    // the coin behind a symbol, to match this game's gold theme
    badge: {
        image: null,       // or a key of IMAGES in assets.js, for a coin picture
        fill: 0xc0832a,    // deep gold face, so the white symbol reads clearly
        rim: 0x7a4a12,
        rimWidth: 0.14,
        shine: 0xf6d27a,
        symbolTint: 0xffffff,
        symbolScale: 1,
    },
    getImage: image,
});

export * from "game-currency";
export * from "game-currency/pixi";
