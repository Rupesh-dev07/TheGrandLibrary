import { Easing } from "./Easing";

export class Tween {
    constructor(target, props, options = {}) {
        this.target = target;
        this.props = props;
        this.duration = options.duration ?? 0;
        this.delay = options.delay ?? 0;
        this.ease = options.ease ?? Easing.linear;
        this.onUpdate = options.onUpdate ?? null;
        this.onComplete = options.onComplete ?? null;
        this.elapsed = 0;
        this.from = null; // start values, captured when the delay is over
        this.finished = false;
        this.promise = new Promise((resolve) => (this.resolve = resolve));
    }
    get progress() {
        if (this.duration <= 0) return this.from ? 1 : 0;
        return Math.min(1, Math.max(0, (this.elapsed - this.delay) / this.duration));
    }

    /** ms of the last frame left over after the tween ended. A tween that
     * follows on should start with this, or the hand-off frame stalls */
    get overflow() {
        return Math.max(0, this.elapsed - this.delay - this.duration);
    }

    update(dt) {
        if (this.finished) return;
        this.elapsed += dt;
        if (this.elapsed < this.delay) return;
        this.captureStart();
        const eased = this.ease(this.progress);
        for (const key in this.props) {
            this.target[key] = this.from[key] + (this.props[key] - this.from[key]) * eased;
        }
        this.onUpdate?.(this);

        if (this.progress >= 1) this.finish();
    }
    finish() {
        if (this.finished) return;
        this.captureStart();
        for (const key in this.props) this.target[key] = this.props[key];
        this.finished = true;
        this.onComplete?.(this);
        this.resolve(this);
    }
    kill() {
        if (this.finished) return;
        this.finished = true;
        this.resolve(this);
    }
    captureStart() {
        if (this.from) return;
        this.from = {};
        for (const key in this.props) this.from[key] = this.target[key];
    }
}