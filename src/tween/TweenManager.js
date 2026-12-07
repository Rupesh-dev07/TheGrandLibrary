import { Tween } from "./Tween";

const MAX_STEP = 100; // Long Frame(Tab switch, GC pause) never exceeds this 
export class TweenManager {
    constructor() {
        this.tweens = [];
        this.paused = false;
        this.timeScale = 1;
    }

    to(target, props, options) {
        const tween = new Tween(target, props, options);
        this.tweens.push(tween);
        return tween;
    }

    update(deltaMS) {
        if (this.paused || this.tweens.length === 0) return;
        const dt = Math.min(deltaMS, MAX_STEP) * this.timeScale;
        for (const tween of [...this.tweens]) tween.update(dt);
        this.tweens = this.tweens.filter((tween) => !tween.finished);
    }

    killAll() {
        for (const tween of this.tweens) tween.kill();
        this.tweens = [];
    }

    killTweensOf(target, complete = false) {
        for (const tween of [...this.tweens]) {
            if (tween.target !== target) {
                continue;
            }
            complete ? tween.finish() : tween.kill()
        }
    }
}