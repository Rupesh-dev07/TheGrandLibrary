// The light-pillar spine (spines/reel_line_special_effect) over one reel
// while it anticipates a scatter. Fitted to the reel window from the
// skeleton's own bounds, looped while shown, faded in and out.
import { Container, Graphics } from "pixi.js";
import { createSpine } from "../spine/spineLoader.js";
import { ReelLayout } from "./ReelLayout.js";
import { ANTICIPATION, REEL_WINDOW } from "./reelConfig.js";

export class AnticipationEffect extends Container {
    constructor(index, tweens) {
        super();
        this.tweens = tweens;
        this.spine = this.addChild(createSpine("reelEffect"));

        // fit the light pillar (ANTICIPATION.effectBox, measured in the
        // spine's own pixels) exactly over the reel window
        const box = ANTICIPATION.effectBox;
        const scaleX = (REEL_WINDOW.width / box.width) * ANTICIPATION.effectScale;
        const scaleY = (REEL_WINDOW.height / box.height) * ANTICIPATION.effectScale;
        this.spine.scale.set(scaleX, scaleY);
        const centreX = box.x + box.width / 2;
        const centreY = box.y + box.height / 2;
        this.position.set(
            ReelLayout.reelX(index) + REEL_WINDOW.width / 2,
            REEL_WINDOW.top + REEL_WINDOW.height / 2,
        );
        this.spine.position.set(-centreX * scaleX, -centreY * scaleY);

        // the export also holds a long faint strip above and below the
        // pillar; clip to the reel's height (a little wider for the edge glow)
        const w = REEL_WINDOW.width * ANTICIPATION.effectScale * ANTICIPATION.effectGlowWidth;
        const h = REEL_WINDOW.height * ANTICIPATION.effectScale;
        const mask = this.addChild(new Graphics().rect(-w / 2, -h / 2, w, h).fill(0xffffff));
        this.spine.mask = mask;

        this.on = false;
        this.visible = false;
        this.alpha = 0;
        this.spine.autoUpdate = false; // only animates while shown (see show/hide)
    }

    show() {
        if (this.on) return;
        this.on = true;
        this.visible = true;
        this.spine.autoUpdate = true;
        this.spine.state.timeScale = ANTICIPATION.effectSpeed;
        this.spine.state.setAnimation(0, ANTICIPATION.effectAnimation, true);
        this.tweens.killTweensOf(this);
        this.tweens.to(this, { alpha: 1 }, { duration: ANTICIPATION.fadeMs });
    }

    hide() {
        if (!this.on) return;
        this.on = false;
        this.tweens.killTweensOf(this);
        this.tweens.to(this, { alpha: 0 }, {
            duration: ANTICIPATION.fadeMs,
            onComplete: () => {
                if (this.on) return; // shown again meanwhile
                this.visible = false;
                this.spine.autoUpdate = false;
                this.spine.state.clearTracks();
            },
        });
    }
}
