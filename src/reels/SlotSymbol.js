import { BitmapText, Container, Sprite, Texture } from "pixi.js";
import gsap from "gsap";
import { symTex } from "../assets";
import { PLAQUE_WIN, WILD_LABEL } from "./reelConfig.js";

/** soft round glow (white, tinted gold), drawn once */
let glowTexture = null;
const glow = () => {
    if (glowTexture) return glowTexture;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const g = canvas.getContext("2d");
    const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fill.addColorStop(0, "rgba(255,255,255,1)");
    fill.addColorStop(0.35, "rgba(255,255,255,0.6)");
    fill.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, 128, 128);
    glowTexture = Texture.from(canvas);
    return glowTexture;
};

/** a soft vertical band of light (white, fades out at both sides), drawn once */
let bandTexture = null;
const band = () => {
    if (bandTexture) return bandTexture;
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 8;
    const g = canvas.getContext("2d");
    const fill = g.createLinearGradient(0, 0, 64, 0);
    fill.addColorStop(0, "rgba(255,255,255,0)");
    fill.addColorStop(0.5, "rgba(255,255,255,0.9)");
    fill.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 8);
    bandTexture = Texture.from(canvas);
    return bandTexture;
};

/** "WILD" for 1 (or no value), "2X", "3X"... for higher multipliers */
const wildText = (value) => (value > 1 ? `${value}X` : "WILD");

export class SlotSymbol extends Container {
    constructor(config) {
        super();
        this.config = config;
        this.id = null;
        this.size = 0;
        this.blurred = false;
        this.wildValue = 1;

        this.plaque = this.addChild(new Sprite());
        this.art = this.addChild(new Sprite());
        this.plaque.anchor.set(0.5);
        this.art.anchor.set(0.5);

        // WILD / 2X / 3X on the book (wilds only)
        this.label = this.addChild(new BitmapText({
            text: "WILD",
            style: { fontFamily: WILD_LABEL.font, fontSize: 64, align: "center" },
        }));
        this.label.anchor.set(0.5);
        this.label.visible = false;

        // the gold flash behind a multiplier as it lands (playMultiplier)
        this.flash = this.addChildAt(new Sprite(glow()), 2);
        this.flash.anchor.set(0.5);
        this.flash.tint = WILD_LABEL.effect.flashColor;
        this.flash.blendMode = "add";
        this.flash.visible = false;
    }

    /**
     * A landed 2X / 3X... wild: gold flash, the label pops in, then pulses
     * until the symbol changes (next spin). WILD (value 1) stays still.
     */
    playMultiplier() {
        if (!this.label.visible || this.wildValue <= 1) return;
        const fx = WILD_LABEL.effect;
        const label = this.label;
        const base = label.scale.x;
        this.stopMultiplier();

        const flash = this.flash;
        flash.visible = true;
        flash.position.copyFrom(label.position);
        const size = (this.art.width * fx.flashSize) / flash.texture.width;
        flash.scale.set(size * 0.3);
        flash.alpha = 1;
        gsap.to(flash.scale, { x: size, y: size, duration: fx.flashSeconds, ease: "power2.out" });
        gsap.to(flash, {
            alpha: 0, duration: fx.flashSeconds, ease: "power1.in",
            onComplete: () => (flash.visible = false),
        });

        gsap.timeline()
            .fromTo(label.scale, { x: base * fx.popScale, y: base * fx.popScale },
                { x: base, y: base, duration: fx.popSeconds, ease: "back.out(1.7)" })
            .to(label.scale, {
                x: base * fx.pulseScale, y: base * fx.pulseScale,
                duration: fx.pulseSeconds, ease: "sine.inOut", yoyo: true, repeat: -1,
            });
    }

    /**
     * The paper plaque's win (10 J Q K A), while the letter's win spine plays
     * on top: a gold glow breathes in behind it, the paper pulses, and a band
     * of light sweeps across it (clipped to the paper). `seconds` = the win
     * animation's length; everything ends exactly at rest.
     */
    playPlaqueWin(seconds) {
        this.stopPlaqueWin();
        const fx = PLAQUE_WIN;
        const plaque = this.plaque;
        const base = { x: plaque.scale.x, y: plaque.scale.y };
        const w = plaque.width;
        const h = plaque.height;

        // glow behind the paper
        const halo = this.addChildAt(new Sprite(glow()), 0);
        halo.anchor.set(0.5);
        halo.position.copyFrom(plaque.position);
        halo.tint = fx.glowColor;
        halo.blendMode = "add";
        const haloScale = (Math.max(w, h) * fx.glowSize) / halo.texture.width;
        halo.scale.set(haloScale * 0.6);
        halo.alpha = 0;

        // light band over the paper, masked to its shape
        const sweep = this.addChildAt(new Container(), this.getChildIndex(plaque) + 1);
        const mask = sweep.addChild(new Sprite(plaque.texture));
        mask.anchor.set(0.5);
        mask.scale.copyFrom(plaque.scale);
        mask.position.copyFrom(plaque.position);
        sweep.mask = mask;
        const light = sweep.addChild(new Sprite(band()));
        light.anchor.set(0.5);
        light.blendMode = "add";
        light.alpha = fx.sweepAlpha;
        light.width = w * fx.sweepWidth;
        light.height = Math.hypot(w, h) * 1.2;
        light.rotation = fx.sweepAngle;
        const travel = w / 2 + light.width + h * Math.tan(Math.abs(fx.sweepAngle)) / 2;
        light.position.set(plaque.x - travel, plaque.y);

        const t = gsap.timeline({ onComplete: () => this.stopPlaqueWin() });
        t.to(halo, { alpha: fx.glowAlpha, duration: seconds * 0.25, ease: "power2.out" }, 0)
            .to(halo.scale, { x: haloScale, y: haloScale, duration: seconds * 0.3, ease: "power2.out" }, 0)
            .to(halo, { alpha: 0, duration: seconds * 0.35, ease: "power1.in" }, seconds * 0.65)
            // pulse: swell, dip, settle back exactly to the resting scale
            .to(plaque.scale, { x: base.x * fx.pulseScale, y: base.y * fx.pulseScale, duration: seconds * 0.18, ease: "power2.out" }, 0)
            .to(plaque.scale, { x: base.x * 0.98, y: base.y * 0.98, duration: seconds * 0.2, ease: "sine.inOut" }, seconds * 0.18)
            .to(plaque.scale, { x: base.x, y: base.y, duration: seconds * 0.25, ease: "back.out(2)" }, seconds * 0.38)
            // one sweep across, starting just after the swell
            .to(light, { x: plaque.x + travel, duration: seconds * fx.sweepSeconds, ease: "power1.inOut" }, seconds * 0.12)
            .to({}, { duration: 0 }, seconds); // the whole effect lasts the win
        // the mask follows the pulse
        t.eventCallback("onUpdate", () => mask.scale.copyFrom(plaque.scale));
        this.plaqueWin = { timeline: t, halo, sweep, base };
    }

    stopPlaqueWin() {
        const win = this.plaqueWin;
        if (!win) return;
        this.plaqueWin = null;
        win.timeline.kill();
        if (!this.plaque.destroyed) this.plaque.scale.set(win.base.x, win.base.y);
        win.halo.destroy();
        win.sweep.destroy({ children: true });
    }

    stopMultiplier() {
        gsap.killTweensOf(this.label.scale);
        gsap.killTweensOf(this.flash);
        gsap.killTweensOf(this.flash.scale);
        this.flash.visible = false;
    }

    /** value: the wild's multiplier (wd_values_list), ignored for other symbols */
    setSymbol(id, layout, value = 1) {
        this.stopPlaqueWin(); // a new symbol: no win effect left on it
        this.id = id;
        this.size = layout.size;
        this.wildValue = value;

        this.plaque.visible = this.config.hasPlaque(id);
        this.scale.set(1);
        this.refreshTextures();
    }

    /** a wild that is already on the reel gets its multiplier */
    setWildValue(value = 1) {
        this.wildValue = value;
        this.refreshLabel();
    }

    /** plaque and art both follow the blurred state */
    refreshTextures() {
        if (!this.id) return;
        this.plaque.texture = symTex(
            this.config.plaqueFrame(this.id, this.size, this.blurred),
        );
        this.art.texture = symTex(
            this.config.artFrame(this.id, this.size, this.blurred),
        );
        // ink / key / bonus / book: frame and art sit exactly where their win
        // spine draws them (the blurred images use the same fit: same pixels)
        const plaqueFit = this.config.plaqueFit(this.id, this.size);
        this.plaque.scale.set(plaqueFit.sx, plaqueFit.sy);
        this.plaque.position.set(plaqueFit.x, plaqueFit.y);
        const artFit = this.config.artFit(this.id, this.size);
        this.art.scale.set(artFit.sx, artFit.sy);
        this.art.position.set(artFit.x, artFit.y);
        this.refreshLabel();
    }

    /** sized to the book; hidden while blurred (the label has no blur) */
    refreshLabel() {
        this.stopMultiplier();
        const show = Boolean(this.id) && this.config.isWild(this.id) && !this.blurred;
        this.label.visible = show;
        if (!show) return;
        const label = this.label;
        label.text = wildText(this.wildValue);
        label.style.fontSize = this.art.height * WILD_LABEL.size;
        label.scale.set(1);
        const maxWidth = this.art.width * WILD_LABEL.maxWidth;
        if (label.width > maxWidth) label.scale.set(maxWidth / label.width);
        label.position.set(this.art.x, this.art.y + this.art.height * WILD_LABEL.y);
    }

    destroy(options) {
        this.stopMultiplier();
        this.stopPlaqueWin();
        super.destroy(options);
    }

    setBlurred(blurred) {
        if (blurred === this.blurred) return; // no change, no work
        this.blurred = blurred;
        this.refreshTextures();
    }
}
