// The currency test page, for any game: every currency's badge side by
// side (to compare sizes), an amount preview that steps through the
// currencies, and pop / shine / flip animations. Uses the game's own fonts
// and settings, so what you see is what the game shows. Dev only.
//
//   // currency-test.html:  <script type="module" src="/src/dev/currencyTest.js"></script>
//   import { mountCurrencyTest } from "game-currency/dev";
//   import { loadAssets } from "../assets.js";
//   import "../ui/currency.js";          // the game's configureCurrency(...)
//   await loadAssets();
//   mountCurrencyTest({ numberFont: "GrandNumbers" });
import { Application, BitmapText, Container, Graphics, Text } from "pixi.js";
import gsap from "gsap";
import { CURRENCIES } from "../src/currencies.js";
import { currencyConfig } from "../src/config.js";
import { formatMoney, formatNumber, setCurrency } from "../src/format.js";
import { currencyBadge } from "../src/pixi.js";

const CONTROLS = `
  <style>
    body { margin: 0; background: #17120d; color: #f0e6d2; font: 14px/1.4 system-ui, sans-serif; }
    #bar { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; gap: 16px; align-items: center;
           padding: 10px 16px; background: #241a12; border-bottom: 1px solid #5a4420; }
    #bar label { display: flex; gap: 6px; align-items: center; }
    #bar output { min-width: 40px; color: #fff; font-variant-numeric: tabular-nums; }
    #bar button { font: inherit; padding: 4px 12px; cursor: pointer; }
    #stage canvas { display: block; margin: 0 auto; }
  </style>
  <div id="bar">
    <strong>Currency test</strong>
    <label>Speed (ms) <input id="speed" type="range" min="100" max="2000" step="50" value="500"><output id="speedOut"></output></label>
    <label>Badge size <input id="size" type="range" min="24" max="160" step="2" value="96"><output id="sizeOut"></output></label>
    <label>Symbol scale <input id="symbol" type="range" min="0.5" max="1.6" step="0.05"><output id="symbolOut"></output></label>
    <button id="pause">Pause</button>
    <label>Animation <select id="anim">
      <option value="all">Pop + shine + flip</option>
      <option value="pop">Pop</option>
      <option value="shine">Shine</option>
      <option value="flip">Flip</option>
    </select></label>
    <button id="playAll">Play all</button>
    <label><input id="loop" type="checkbox" checked> Loop</label>
    <span id="current"></span>
  </div>
  <div id="stage"></div>`;

/**
 * Builds the test page into `container` (default: the page body). The
 * game's assets (its number font with the symbols) must already be loaded
 * and configureCurrency() called. numberFont: the font for the big amount
 * (default: the first configured font).
 */
export async function mountCurrencyTest({ container = document.body, numberFont } = {}) {
    container.insertAdjacentHTML("beforeend", CONTROLS);
    // this page always shows the currency feature, even while the game has it off
    currencyConfig().enabled = true;
    numberFont ??= currencyConfig().fonts[0];

    const $ = (id) => document.getElementById(id);
    const codes = Object.keys(CURRENCIES);
    const COLS = 11;
    const WIDTH = 1240;

    const label = (value, size, fill = 0xf0e6d2) =>
        new Text({ text: value, style: { fontFamily: "system-ui, sans-serif", fontSize: size, fill } });

    const app = new Application();
    await app.init({ width: WIDTH, height: 900, background: 0x17120d, antialias: true });
    $("stage").appendChild(app.canvas);

    // ---- the cycling preview (top) ---------------------------------------------
    const preview = app.stage.addChild(new Container());
    preview.position.set(WIDTH / 2, 110);
    let index = 0;
    let paused = false;

    function drawPreview() {
        preview.removeChildren().forEach((child) => child.destroy({ children: true }));
        const code = codes[index];
        setCurrency(code);
        // big win style: badge + GrandNumbers number
        const row = preview.addChild(new Container());
        const badge = currencyBadge(110);
        const number = row.addChild(new BitmapText({ text: formatNumber(1234500, { trim: true }), style: { fontFamily: numberFont, fontSize: 130 } }));
        number.anchor.set(0, 0.5);
        if (badge) row.addChild(badge);
        const gap = 16;
        const width = (badge ? 110 + gap : 0) + number.width;
        if (badge) badge.x = -width / 2 + 55;
        number.x = -width / 2 + (badge ? 110 + gap : 0);
        // the code and the text format underneath
        const info = preview.addChild(label(`${code}  ·  ${formatMoney(123456)}  ·  ${index + 1}/${codes.length}`, 22));
        info.anchor.set(0.5, 0);
        info.y = 92;
        $("current").textContent = `${code} (${index + 1}/${codes.length})`;
    }

    // ---- every badge side by side (below) ----------------------------------------
    const grid = app.stage.addChild(new Container());
    grid.y = 260;

    const badges = []; // { badge, size } of the grid, for the animations

    function drawGrid() {
        stopAnimations();
        badges.length = 0;
        grid.removeChildren().forEach((child) => child.destroy({ children: true }));
        const size = Number($("size").value);
        const cell = Math.max(size + 30, 100);
        const left = (WIDTH - COLS * cell) / 2 + cell / 2;
        codes.forEach((code, i) => {
            setCurrency(code);
            const x = left + (i % COLS) * cell;
            const y = Math.floor(i / COLS) * (size + 46) + size / 2;
            // a guide ring the size of the badge, to judge the symbol against
            grid.addChild(new Graphics().circle(x, y, size / 2 + 3).stroke({ color: 0x3a2c1c, width: 1 }));
            const badge = currencyBadge(size);
            if (badge) {
                badge.position.set(x, y);
                grid.addChild(badge);
                badges.push({ badge, size });
            }
            const name = grid.addChild(label(code, 13, 0xc9b48a));
            name.anchor.set(0.5, 0);
            name.position.set(x, y + size / 2 + 6);
        });
        setCurrency(codes[index]);
        app.renderer.resize(WIDTH, grid.y + Math.ceil(codes.length / COLS) * (size + 46) + 30);
    }

    // ---- animations: every badge in turn (a wave across the grid) -----------------
    // pop: swells and settles. shine: a light band sweeps across, clipped to the
    // coin. flip: turns once like a spinning coin.
    const WAVE_MS = 60;     // between two badges starting
    const LOOP_PAUSE = 0.6; // s after the last one before the wave repeats
    let waveTimeline = null;

    function shine(badge, size) {
        const holder = badge.addChild(new Container());
        const mask = holder.addChild(new Graphics().circle(0, 0, size / 2).fill(0xffffff));
        holder.mask = mask;
        const band = holder.addChild(new Graphics().rect(-size * 0.12, -size, size * 0.24, size * 2).fill({ color: 0xffffff, alpha: 0.55 }));
        band.rotation = 0.4;
        band.blendMode = "add";
        band.x = -size;
        return gsap.to(band, {
            x: size, duration: 0.55, ease: "power1.inOut",
            onComplete: () => holder.destroy({ children: true }),
        });
    }

    function animate(badge, size, kind) {
        const t = gsap.timeline();
        if (kind === "pop" || kind === "all") {
            t.fromTo(badge.scale, { x: 1, y: 1 }, { x: 1.18, y: 1.18, duration: 0.14, ease: "power2.out" }, 0)
                .to(badge.scale, { x: 1, y: 1, duration: 0.4, ease: "back.out(3)" }, 0.14);
        }
        if (kind === "flip" || kind === "all") {
            // scale.x follows cos: edge-on at a half turn, back at a full turn
            const turn = { a: 0 };
            t.to(turn, {
                a: Math.PI * 2, duration: 0.7, ease: "power1.inOut",
                onUpdate: () => (badge.scale.x = Math.abs(Math.cos(turn.a)) * badge.scale.y || 0.02),
                onComplete: () => (badge.scale.x = badge.scale.y),
            }, kind === "all" ? 0.5 : 0);
        }
        if (kind === "shine" || kind === "all") t.add(shine(badge, size), kind === "all" ? 0.15 : 0);
        return t;
    }

    function stopAnimations() {
        waveTimeline?.kill();
        waveTimeline = null;
        for (const { badge } of badges) {
            gsap.killTweensOf(badge.scale);
            if (badge.destroyed) continue;
            badge.scale.set(1);
            // a shine cut off mid-sweep: its light band goes too
            // (a badge is the coin + the symbol; anything after them is a shine)
            if (badge.children.length > 2) {
                badge.removeChildren(2).forEach((child) => child.destroy({ children: true }));
            }
        }
    }

    function playAll() {
        stopAnimations();
        const kind = $("anim").value;
        waveTimeline = gsap.timeline({
            onComplete: () => { if ($("loop").checked) gsap.delayedCall(LOOP_PAUSE, playAll); },
        });
        badges.forEach(({ badge, size }, i) => waveTimeline.add(animate(badge, size, kind), (i * WAVE_MS) / 1000));
    }

    // ---- controls ------------------------------------------------------------------
    $("symbol").value = currencyConfig().badge.symbolScale ?? 1;
    const show = () => {
        $("speedOut").textContent = $("speed").value;
        $("sizeOut").textContent = $("size").value;
        $("symbolOut").textContent = Number($("symbol").value).toFixed(2);
    };
    let timer = null;
    const restart = () => {
        clearInterval(timer);
        timer = setInterval(() => {
            if (paused) return;
            index = (index + 1) % codes.length;
            drawPreview();
        }, Number($("speed").value));
    };
    $("speed").oninput = () => { show(); restart(); };
    $("size").oninput = () => { show(); drawGrid(); };
    $("symbol").oninput = () => {
        show();
        currencyConfig().badge.symbolScale = Number($("symbol").value); // this page only
        drawGrid();
        drawPreview();
    };
    $("pause").onclick = () => {
        paused = !paused;
        $("pause").textContent = paused ? "Play" : "Pause";
    };

    $("playAll").onclick = playAll;
    $("anim").onchange = playAll;
    $("loop").onchange = () => { if ($("loop").checked) playAll(); };

    show();
    drawGrid();
    drawPreview();
    restart();
    playAll();
    const handle = { app, drawGrid, drawPreview, playAll, badges };
    window.currencyTest = handle; // console / screenshot handle
    return handle;
}
