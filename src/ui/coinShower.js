import { Particle, ParticleContainer, Ticker } from "pixi.js";
import { image } from "../assets.js";

const rand = ([min, max]) => min + Math.random() * (max - min);

/**
 * Gold coins thrown up from below the screen: each one flies up, spins
 * (it narrows and widens like a flipping coin), then falls back down with
 * gravity. setRate(coins per second) turns it up per win tier; 0 stops new
 * coins (the ones in the air still fall). Positions are relative to (0,0),
 * the popup's centre, in design pixels.
 */
export function coinShower(cfg) {
    const container = new ParticleContainer({
        // vertex = each coin's size (its flip), rotation = its tumble
        dynamicProperties: { vertex: true, position: true, rotation: true },
    });
    const texture = image("coin");
    const free = [];
    const live = [];
    let rate = 0;
    let owed = 0; // fractional coins carried to the next frame

    const launch = () => {
        let c = free.pop();
        if (!c) {
            if (live.length >= cfg.max) return;
            c = new Particle({ texture, anchorX: 0.5, anchorY: 0.5 });
        }
        container.addParticle(c);
        c.x = (Math.random() - 0.5) * cfg.originWidth;
        c.y = cfg.originY;
        c.vx = (Math.random() - 0.5) * 2 * cfg.spreadX;
        c.vy = -rand(cfg.launch);
        c.size = rand(cfg.scale);
        c.flip = Math.random() * Math.PI * 2;
        c.flipSpeed = rand(cfg.flipSpeed);
        c.spin = (Math.random() - 0.5) * 6;
        c.rotation = Math.random() * Math.PI * 2;
        live.push(c);
    };

    const update = (ticker) => {
        const dt = Math.min(ticker.deltaMS, 50) / 1000;
        owed += rate * dt;
        while (owed >= 1) {
            launch();
            owed -= 1;
        }
        for (let i = live.length - 1; i >= 0; i--) {
            const c = live[i];
            c.vy += cfg.gravity * dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            c.flip += c.flipSpeed * dt;
            c.rotation += c.spin * dt;
            // a flat coin seen edge-on: width follows cos (never quite 0)
            c.scaleX = c.size * Math.max(0.15, Math.abs(Math.cos(c.flip)));
            c.scaleY = c.size;
            if (c.vy > 0 && c.y > cfg.originY + 100) {
                // fell back off the bottom: recycle
                container.removeParticle(c);
                live.splice(i, 1);
                free.push(c);
            }
        }
    };

    Ticker.shared.add(update);
    container.on("destroyed", () => Ticker.shared.remove(update));
    container.setRate = (perSecond) => (rate = perSecond);
    return container;
}
