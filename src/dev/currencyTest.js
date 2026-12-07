// Currency test page (currency-test.html, dev only): the shared package's
// test page, with this game's fonts and badge settings.
import { mountCurrencyTest } from "game-currency/dev";
import { loadAssets } from "../assets.js";
import "../ui/currency.js"; // this game's configureCurrency(...)

await loadAssets();
mountCurrencyTest({ numberFont: "GrandNumbers" });
