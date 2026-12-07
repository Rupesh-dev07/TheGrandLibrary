# game-currency

The player's currency for the slot games (Pixi v8):

- **Formats** amounts in the player's currency: `$1,234.56`, `₹1,234.56`, `Rp 1,235`, `12.50 zł`.
- **Coin badges**: the currency symbol (white, from the game's own bitmap number font) on a coin drawn
  by the game, from Graphics or an image, so each game matches its theme.
- **A build tool** that puts the 44 currency symbols into a game's bitmap number font.
- **A test page** that shows every badge side by side, cycles through the currencies and animates them.
- **An off switch**: with `enabled: false` a game looks exactly as without the package.

```
src/currencies.js   the currencies: symbol, decimals, glyph number (never renumber)
src/config.js       configureCurrency(): per-game settings
src/format.js       setCurrency, formatMoney, formatNumber ... (no Pixi)
src/pixi.js         currencyBadge, moneyLabel, currencyIconTexture
dev/currencyTest.js the test page (mountCurrencyTest)
tools/              the font build tool (server.mjs + build.html)
icons/              the 44 original icons (<CODE>.png); only their symbols are used
```

## Adding it to a game

### 1. Install

From the game's folder. While the package sits next to the games:

```
npm install ../game-currency
```

Once it is in its own Bitbucket repository, use a tagged version instead, so every game updates only when
you choose:

```
npm install git+https://bitbucket.org/<team>/game-currency.git#v1.0.0
```

In the game's `vite.config.js`, so the package uses the game's own Pixi (one copy, which it needs to find
the game's fonts; also needed to build with a linked folder):

```js
resolve: { dedupe: ["pixi.js", "gsap"] },
```

### 2. Configure it for the game

One file, e.g. `src/ui/currency.js`, that the rest of the game imports currency things from:

```js
import { configureCurrency } from "game-currency";
import { image } from "../assets.js";          // optional: the game's image loader

configureCurrency({
    enabled: false,                 // start off: the game looks exactly as now
    fonts: ["MayanNumbers"],        // the game's bitmap number font(s) that will carry the symbols
    badge: {                        // the coin behind a symbol (merged with the defaults)
        fill: 0x2f7d5b, rim: 0x14402c, shine: 0x9fe3c2,
        // image: "coin",           // or a coin picture: a Texture, or a name for getImage
        symbolTint: 0xffffff,       // the symbol's colour
        symbolScale: 1,             // only the symbol's size on the coin
    },
    getImage: image,
});

export * from "game-currency";
export * from "game-currency/pixi";
```

### 3. Build the symbols into the game's number font

Add a script to the game's `package.json`:

```json
"currency-font": "node node_modules/game-currency/tools/server.mjs --fonts public/assets/fonts/bitmap --font MayanNumbers --theme currency-theme.json"
```

Run `npm run currency-font`, open <http://localhost:5191> and press **Build**. It adds the symbols to
`MayanNumbers.fnt` on an extra page, `MayanNumbers-currency.webp`. It's safe to run again. Re-run it after
the font is regenerated, or after a package update that adds currencies.

`currency-theme.json` (optional) sets the symbols' look in the font. Keep them white; the coin and the
symbol's colour come from the badge settings:

```json
{ "symbolColor": "#ffffff", "symbolScale": 0.78, "engrave": false, "coin": "" }
```

### 4. Set the player's currency at start

Where the game handles `/init`:

```js
setCurrency(session.currency);   // e.g. "INR"; any case; aliases like BDT accepted
```

For testing without a session, `?cur=INR` in the URL can be passed to `setCurrency` too.

### 5. Show amounts through the package

This is the only part that differs per game, because every HUD is laid out differently.

- **Text with a symbol** (rules, pay table): `formatMoney(cents)` gives `"$1,234.56"`. Use
  `{ trim: true }` to drop `.00`, and `{ space: true }` for the big-win style `"$ 250"`.
- **Text with a badge in front** (credit, bet, win bar, buy price, totals): wrap the game's existing
  text object, then call `setAmount(cents)` whenever the value changes:
  ```js
  const credit = moneyLabel(myCreditText, { align: "left" });
  credit.setAmount(state.creditCents);
  ```
  Without a badge it shows `formatMoney()`. Pass `{ symbol: false }` to show just the number.
- **A badge on its own** (e.g. beside a bitmap big-win number): `currencyBadge(heightPx)` gives a
  Container centred on (0,0), or `null` when there is no badge; then show `formatMoney()` instead.
- **Inside bitmap text**: `formatMoneyGlyph(cents)` gives the symbol as a character of the font, then
  the number, with no coin behind it.

All amounts are in **cents** (the games keep money as whole cents).

### 6. Test, then switch on

- Add a test page `currency-test.html` at the game's root, loading `/src/dev/currencyTest.js`:
  ```js
  import { mountCurrencyTest } from "game-currency/dev";
  import { loadAssets } from "../assets.js";
  import "../ui/currency.js";
  await loadAssets();
  mountCurrencyTest({ numberFont: "MayanNumbers" });
  ```
  Open `/currency-test.html` on the dev server. It's never part of the build, and it turns the feature on
  for itself only.
- Try the game with `?cur=XXX` once `enabled` is `true`.
- Upload the rebuilt `.fnt` and `-currency.webp` to the CDN.

## Adding a currency

1. Add a line to `src/currencies.js` with the **next free glyph number**. Never reuse or renumber one:
   the games' fonts are built from these numbers.
2. Add its icon as `icons/<CODE>.png`: a symbol on a coloured circle, 200 × 200, like the others.
3. Tag a new version (`v1.1.0`). In each game: update the dependency, run `npm run currency-font`,
   and upload the font files.

## Notes

- Money is in whole cents, so crypto shows 2 decimals. Showing more (e.g. 0.00012 BTC) would need a
  smaller unit in the games' money maths; it belongs here once it's needed.
- `CURRENCY_ALIASES` maps other codes a server may send (`BDT` → `BTD`, `MATIC` → `POL`).
