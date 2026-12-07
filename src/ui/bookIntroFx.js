import { Container, Particle, ParticleContainer, Sprite, Texture, Ticker } from "pixi.js";
import gsap from "gsap";

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** canvas -> texture, drawn once and shared */
const cache = {};
function canvasTexture(key, size, draw) {
    if (cache[key]) return cache[key];
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    draw(canvas.getContext("2d"), size);
    cache[key] = Texture.from(canvas);
    return cache[key];
}

// soft round glow, white (tinted)
const glowTexture = () =>
    canvasTexture("glow", 256, (g, s) => {
        const fill = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        fill.addColorStop(0, "rgba(255,255,255,1)");
        fill.addColorStop(0.25, "rgba(255,255,255,0.55)");
        fill.addColorStop(0.6, "rgba(255,255,255,0.15)");
        fill.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = fill;
        g.fillRect(0, 0, s, s);
    });

// light rays: wedges from the centre that fade out towards the edge
const raysTexture = (count) =>
    canvasTexture(`rays${count}`, 512, (g, s) => {
        const c = s / 2;
        const fade = g.createRadialGradient(c, c, 0, c, c, c);
        fade.addColorStop(0, "rgba(255,255,255,0.9)");
        fade.addColorStop(0.5, "rgba(255,255,255,0.35)");
        fade.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = fade;
        const step = (Math.PI * 2) / count;
        for (let i = 0; i < count; i++) {
            const a = i * step;
            const half = step * (i % 2 ? 0.12 : 0.2); // alternating wide / thin
            g.beginPath();
            g.moveTo(c, c);
            g.arc(c, c, c, a - half, a + half);
            g.closePath();
            g.fill();
        }
    });

// small four-point star for the sparkles
const sparkTexture = () =>
    canvasTexture("spark", 64, (g, s) => {
        const c = s / 2;
        const core = g.createRadialGradient(c, c, 0, c, c, c);
        core.addColorStop(0, "rgba(255,255,255,1)");
        core.addColorStop(0.18, "rgba(255,255,255,0.8)");
        core.addColorStop(0.4, "rgba(255,255,255,0.1)");
        core.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = core;
        g.fillRect(0, 0, s, s);
        g.fillStyle = "rgba(255,255,255,0.9)";
        g.beginPath();
        g.moveTo(c, 2); g.lineTo(c + 3, c); g.lineTo(c, s - 2); g.lineTo(c - 3, c);
        g.closePath();
        g.fill();
        g.beginPath();
        g.moveTo(2, c); g.lineTo(c, c + 3); g.lineTo(s - 2, c); g.lineTo(c, c - 3);
        g.closePath();
        g.fill();
    });

const additive = (sprite, tint, alpha = 1) => {
    sprite.anchor.set(0.5);
    sprite.tint = tint;
    sprite.alpha = alpha;
    sprite.blendMode = "add";
    return sprite;
};

/**
 * The backdrop behind the opening book, centred on (0,0): a warm pulsing
 * glow, two sets of light rays turning opposite ways, and soft magic dust
 * drifting slowly up around the book.
 * screen = { width, height } of the visible area around (0,0), in this
 * container's pixels, so everything stays on screen. Cleans up on destroy.
 */
export function bookIntroBackdrop(cfg, screen) {
    const root = new Container();
    const short = Math.min(screen.width, screen.height);
    const long = Math.max(screen.width, screen.height);
    const tweens = [];
    const track = (t) => (tweens.push(t), t);

    // 1. warm glow, breathing
    const glow = root.addChild(additive(new Sprite(glowTexture()), cfg.glowColor, 0));
    const glowScale = (short * cfg.glowSize) / glow.texture.width;
    glow.scale.set(glowScale * 0.6);
    track(gsap.to(glow, { alpha: 0.85, duration: 0.8, ease: "power2.out" }));
    track(gsap.to(glow.scale, { x: glowScale, y: glowScale, duration: 1.2, ease: "power2.out" }));
    track(gsap.to(glow, { alpha: 0.6, duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 0.8 }));

    // 2. light rays, two layers turning opposite ways
    const rayScale = (long * 1.1) / 512;
    const rays = [1, -1].map((dir, i) => {
        const r = root.addChild(additive(new Sprite(raysTexture(cfg.rays)), cfg.rayColor, 0));
        r.scale.set(rayScale * (i ? 0.8 : 1));
        r.rotation = i * 0.3;
        track(gsap.to(r, { rotation: r.rotation + dir * Math.PI * 2, duration: cfg.raySeconds * (i ? 1.4 : 1), ease: "none", repeat: -1 }));
        track(gsap.to(r, { alpha: cfg.rayAlpha * (i ? 0.6 : 1), duration: 1.2, delay: 0.3, ease: "power1.out" }));
        return r;
    });

    // 3. magic dust rising around the book, twinkling
    const dust = root.addChild(new ParticleContainer({
        dynamicProperties: { position: true, vertex: true, rotation: true, color: true },
    }));
    const spark = sparkTexture();
    const motes = [];
    const spawn = (p, anywhere) => {
        p.x = rand(-screen.width / 2, screen.width / 2) * 0.9;
        p.y = anywhere ? rand(-screen.height / 2, screen.height / 2) : screen.height / 2 + rand(0, 80);
        p.vy = -rand(...cfg.sparkleRise);
        p.vx = rand(-8, 8);
        p.size = rand(...cfg.sparkleSize);
        p.phase = rand(0, Math.PI * 2);
        p.twinkle = rand(1, 2.5); // slow, gentle twinkle
        p.spin = rand(-0.5, 0.5);
        p.tint = pick(cfg.sparkleColors);
    };
    for (let i = 0; i < cfg.sparkles; i++) {
        const p = new Particle({ texture: spark, anchorX: 0.5, anchorY: 0.5 });
        spawn(p, true);
        dust.addParticle(p);
        motes.push(p);
    }
    dust.blendMode = "add";
    dust.alpha = 0;
    track(gsap.to(dust, { alpha: cfg.sparkleAlpha, duration: 1 }));
    let time = 0;
    const update = (ticker) => {
        const dt = Math.min(ticker.deltaMS, 50) / 1000;
        time += dt;
        for (const p of motes) {
            p.x += (p.vx + Math.sin(time * 0.8 + p.phase) * 8) * dt;
            p.y += p.vy * dt;
            p.rotation += p.spin * dt;
            const s = p.size * (0.55 + 0.45 * Math.sin(time * p.twinkle + p.phase));
            p.scaleX = p.scaleY = Math.max(0.05, s);
            if (p.y < -screen.height / 2 - 40) spawn(p, false);
        }
    };
    Ticker.shared.add(update);

    root.on("destroyed", () => {
        Ticker.shared.remove(update);
        tweens.forEach((t) => t.kill());
        gsap.killTweensOf([glow, glow.scale, dust, ...rays, ...rays.map((r) => r.scale)]);
    });
    return root;
}
