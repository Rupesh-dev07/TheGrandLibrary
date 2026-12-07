// The Pixi parts: the symbol textures (from the game's bitmap font), the
// coin badge, and an amount label with the badge in front.
import { Cache, Container, Graphics, Sprite, Texture } from "pixi.js";
import { CURRENCIES, CURRENCY_GLYPH_BASE } from "./currencies.js";
import { currencyConfig } from "./config.js";
import { currencyCode, formatMoney, formatNumber } from "./format.js";

/**
 * The current currency's symbol texture, cut from the first configured font
 * that carries it (no sprite sheet needed). null when there is none, or
 * when the package is switched off.
 */
export function currencyIconTexture() {
    const cfg = currencyConfig();
    if (!cfg.enabled) return null;
    const entry = CURRENCIES[currencyCode()];
    if (!entry) return null;
    const id = String.fromCharCode(CURRENCY_GLYPH_BASE + entry.glyph);
    for (const fontName of cfg.fonts) {
        const font = Cache.get(`${fontName}-bitmap`);
        const glyph = font?.chars?.[id];
        if (glyph?.texture) return glyph.texture;
    }
    return null;
}

const badgeImage = (image) => {
    if (!image) return null;
    if (image instanceof Texture) return image;
    return currencyConfig().getImage?.(image) ?? null;
};

/**
 * The currency's badge, `height` px tall and centred on (0,0): the
 * background (an image, or a coin drawn with Graphics) and the symbol on
 * top. null when the currency has no symbol (show formatMoney() instead).
 */
export function currencyBadge(height) {
    const texture = currencyIconTexture();
    if (!texture) return null;
    const cfg = currencyConfig().badge;
    const badge = new Container();
    const r = height / 2;
    const backdrop = badgeImage(cfg.image);
    if (backdrop) {
        const bg = badge.addChild(new Sprite(backdrop));
        bg.anchor.set(0.5);
        bg.scale.set(height / Math.max(backdrop.width, backdrop.height));
    } else {
        // highlight: an arc on the upper left, started with moveTo so no
        // line joins it to the face circle
        const hr = r * (1 - cfg.rimWidth * 1.6), a0 = Math.PI * 1.05, a1 = Math.PI * 1.7;
        badge.addChild(new Graphics()
            .circle(0, 0, r).fill(cfg.rim)
            .circle(0, 0, r * (1 - cfg.rimWidth)).fill(cfg.fill)
            .moveTo(Math.cos(a0) * hr, Math.sin(a0) * hr)
            .arc(0, 0, hr, a0, a1)
            .stroke({ color: cfg.shine, width: Math.max(1, r * 0.06), alpha: 0.8, cap: "round" }));
    }
    const symbol = badge.addChild(new Sprite(texture));
    symbol.anchor.set(0.5);
    // the coin is `height`; only the symbol takes symbolScale
    symbol.scale.set((height / texture.height) * (cfg.symbolScale ?? 1));
    symbol.tint = cfg.symbolTint ?? 0xffffff; // the fonts carry the symbols white
    return badge;
}

/**
 * An amount with the currency badge in front: [badge] 1,250.50. Wraps a
 * Text / BitmapText (any style) and takes its place. Without a badge it
 * shows the symbol as text ("Rp 1,250"), or just the number with symbol
 * false. align "left": starts where the text was; "center": centred on it.
 * setAmount(cents) shows an amount; call it again after a currency change.
 */
export function moneyLabel(view, { align = "center", trim = false, iconScale = 0.95, symbol = true } = {}) {
    const root = new Container();
    root.position.copyFrom(view.position);
    view.position.set(0, 0);
    view.anchor.set(0, view.anchor.y);
    root.addChild(view);
    let badge = null; // rebuilt when the currency changes
    let badgeCode = null;
    let cents = 0;
    const layout = () => {
        const size = view.style.fontSize;
        if (currencyCode() !== badgeCode) {
            badge?.destroy({ children: true });
            badge = currencyBadge(size * iconScale);
            if (badge) root.addChildAt(badge, 0);
            badgeCode = currencyCode();
        }
        view.text = badge || !symbol ? formatNumber(cents, { trim }) : formatMoney(cents, { trim });
        const iconWidth = badge ? size * iconScale : 0;
        const gap = badge ? size * 0.18 : 0;
        const start = align === "center" ? -(iconWidth + gap + view.width) / 2 : 0;
        if (badge) badge.position.set(start + iconWidth / 2, (0.5 - view.anchor.y) * view.height);
        view.x = start + iconWidth + gap;
    };
    root.setAmount = (value) => {
        cents = value;
        layout();
    };
    return root;
}
