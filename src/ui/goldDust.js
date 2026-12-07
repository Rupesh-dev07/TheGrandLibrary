import { Particle, ParticleContainer, Texture, Ticker } from "pixi.js";
import { GOLD_DUST } from "../config/uiConfig.js";

const rand = ([min, max]) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// one soft white dot, drawn once and shared; tint makes it gold
let dotTexture = null;
function dot() {
    if (dotTexture) return dotTexture;
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.6, "rgba(255,255,255,1)");     // solid core: a hard speck
    g.addColorStop(0.8, "rgba(255,255,255,0.3)");   // thin edge
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    dotTexture = Texture.from(canvas);
    return dotTexture;
}

/**
 * A looping spray of twinkling gold dots: each one starts near the card's
 * centre (0,0), shoots out to the left or the right with a little lift,
 * slows down and fades. Drawn behind the frame, so it shows as dust
 * streaming out of both sides of the card.
 */
export function goldDust(cfg = GOLD_DUST) {
    const container = new ParticleContainer({
        // what changes per frame. In Pixi v8 a particle's size (scaleX/Y) is
        // part of "vertex"; there is no "scale" key, and without vertex the
        // sizes are uploaded once and every dot stays at full texture size
        dynamicProperties: { vertex: true, position: true, color: true },
    });
    container.blendMode = "add"; // glow: overlapping dots get brighter

    const { width, height } = cfg.origin;
    const k = cfg.drag; // how fast they slow down (per second)
    // distance covered after `age` s by something starting at v px/s and
    // slowing down exponentially (v * e^-k*t)
    const travel = (v, age) => (k > 0 ? (v * (1 - Math.exp(-k * age))) / k : v * age);
    const dots = [];

    // gives a particle a fresh life: a start near the centre, a direction
    const respawn = (d, firstTime) => {
        d.life = rand(cfg.life);
        d.age = firstTime ? Math.random() * d.life : 0; // first batch: mid-flight, no "pop"
        d.x0 = (Math.random() - 0.5) * width;
        d.y0 = (Math.random() - 0.5) * height;
        const side = Math.random() < 0.5 ? -1 : 1; // left or right
        d.vx = side * rand(cfg.speed);
        d.vy = -rand(cfg.lift);                     // a little upward
        d.size = rand(cfg.scale);
        d.phase = Math.random() * Math.PI * 2;      // so they don't twinkle in sync
        d.twinkleSpeed = 4 + Math.random() * 6;
        d.swaySpeed = 1 + Math.random() * 2;
        d.p.tint = pick(cfg.colors);
    };

    for (let i = 0; i < cfg.count; i++) {
        const p = new Particle({ texture: dot(), anchorX: 0.5, anchorY: 0.5 });
        container.addParticle(p);
        const d = { p };
        respawn(d, true);
        dots.push(d);
    }

    const update = (ticker) => {
        const dt = ticker.deltaMS / 1000; // seconds since last frame
        for (const d of dots) {
            d.age += dt;
            if (d.age >= d.life) respawn(d, false);

            const t = d.age / d.life;                                   // 0 -> 1 over its life
            const fade = Math.min(1, t * 8) * (1 - t);                  // quick in, slow out
            const twinkle = 0.8 + 0.2 * Math.sin(d.age * d.twinkleSpeed + d.phase);

            d.p.x = d.x0 + travel(d.vx, d.age);
            d.p.y = d.y0 + travel(d.vy, d.age) + Math.sin(d.age * d.swaySpeed + d.phase) * cfg.sway;
            d.p.alpha = fade * twinkle;
            d.p.scaleX = d.p.scaleY = d.size * (0.7 + 0.3 * twinkle);
        }
    };

    Ticker.shared.add(update);
    // stop updating when the popup is destroyed (same pattern as the glow)
    container.on("destroyed", () => Ticker.shared.remove(update));
    return container;
}