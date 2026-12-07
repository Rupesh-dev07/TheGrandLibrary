import { BitmapText, Container, Graphics, Sprite } from "pixi.js";
import gsap from "gsap";
import { image } from "../assets.js";
import { createSpine } from "../spine/spineLoader.js";
import {
  BIG_WIN,
  CONGRATS_COINS,
  BOOK_INTRO,
  FREE_SPIN_OPTIONS,
  GOLD_DUST,
  POPUP_CENTER,
  SELECT_CARD_TEXT,
  SELECT_GLOW_SECONDS_PER_TURN,
  SELECT_LAYOUT,
} from "../config/uiConfig.js";
import { moneyWin } from "./store.js";
import { currencyBadge, formatNumber } from "./currency.js";

/** big win figures without a symbol: "12,345", "250.50" */
const moneyPlainTrim = (cents) => formatNumber(cents, { trim: true });
import { TEAL, WIN_GOLD, button, dim, moneyLabel, sprite, text } from "./kit.js";
import { goldDust } from "./goldDust.js";
import { coinShower } from "./coinShower.js";
import { bookIntroBackdrop } from "./bookIntroFx.js";
import { sound } from "../audio/sound.js";
import { DESIGN } from "../utils/scaleManager.js";

/** centred bitmap text (fonts from tools/bitmap-fonts) */
function bitmapText(value, fontFamily, fontSize, y = 0) {
  const view = new BitmapText({
    text: value,
    style: { fontFamily, fontSize, align: "center", lineHeight: fontSize * 0.95 },
  });
  view.anchor.set(0.5);
  view.y = y;
  return view;
}

/** shrinks a view (never grows it) so it is at most maxWidth wide */
function fitWidth(view, maxWidth) {
  if (view.width > maxWidth) view.scale.set(maxWidth / view.width);
  return view;
}

/** one "Select Free Spins" card: glow, frame, feature name, spin count */
function selectCard(option) {
  const card = new Container();
  const glow = card.addChild(new Sprite(image("select-glow")));
  glow.anchor.set(0.5);
  glow.scale.set(1.15);
  glow.alpha = 0.85;
  // slow, endless turn of the light behind the card
  gsap.to(glow, {
    rotation: Math.PI * 2,
    duration: SELECT_GLOW_SECONDS_PER_TURN,
    ease: "none",
    repeat: -1,
  });
  glow.on("destroyed", () => gsap.killTweensOf(glow));
  card.addChild(goldDust(GOLD_DUST)); // all its settings: GOLD_DUST in uiConfig.js
  const frame = card.addChild(new Sprite(image("select-card")));
  frame.anchor.set(0.5);
  // laid out in the frame's own pixels (984 x 1086); the wooden panel inside
  // the border is about 600 px wide, so every line is kept within that
  const t = SELECT_CARD_TEXT;
  card.addChild(
    fitWidth(bitmapText(option.name, option.font, t.nameSize, t.nameY), t.maxWidth),
    fitWidth(bitmapText(String(option.spins), "GrandNumbers", t.spinsSize, t.spinsY), t.maxWidth),
    fitWidth(bitmapText("FREE\nSPINS", "GrandGold", t.freeSize, t.freeY), t.maxWidth),
  );
  return card;
}

export function createCelebrations(layer) {
  let landscape = true;
  let finish = null; // closes whichever celebration is showing

  /**
   * Shows a celebration. build(root, landscape, end) fills it; end(value)
   * closes it and resolves the returned promise with value. With
   * tapToClose false only end() closes it (the player must choose).
   */
  function present(name, build, autoCloseSeconds, { tapToClose = true, dimAlpha = 0.72, pop = true } = {}) {
    finish?.();
    return new Promise((resolve) => {
      const orientation = landscape ? "landscape" : "portrait";
      const shell = layer.addChild(new Container());
      let done = false;
      let timer = null;

      const end = (value) => {
        if (done) return;
        done = true;
        finish = null;
        timer?.kill();
        shell.interactiveChildren = false;
        gsap.to(shell, {
          alpha: 0,
          duration: 0.2,
          onComplete: () => shell.destroy({ children: true }),
        });
        resolve(value);
      };

      shell.addChild(dim(dimAlpha, tapToClose ? () => end() : null));
      const root = shell.addChild(new Container());
      root.position.set(...POPUP_CENTER[orientation][name]);
      build(root, landscape, end);

      shell.alpha = 0;
      gsap.to(shell, { alpha: 1, duration: 0.18 });
      if (pop) {
        root.scale.set(0.7);
        gsap.to(root.scale, { x: 1, y: 1, duration: 0.4, ease: "back.out(2)" });
      }
      if (autoCloseSeconds) timer = gsap.delayedCall(autoCloseSeconds, end);
      finish = end;
    });
  }

  return {
    setOrientation(isLandscape) {
      landscape = isLandscape;
      finish?.();
    },

    /**
     * "Select Free Spins" after a buy: one card per FREE_SPIN_OPTIONS entry.
     * Resolves with the chosen option. Only a card closes it.
     */
    async showSelectFreeSpins(awards = {}) {
      // spin counts from the server (sticky_free_spin_award /
      // raining_free_spin_award); the config's counts when it sent none
      const options = FREE_SPIN_OPTIONS.map((o) => ({ ...o, spins: awards[o.id] || o.spins }));
      // a rotation closes it (finish() resolves undefined): ask again
      for (; ;) {
        const choice = await present(
          "select",
          (root, isLandscape, end) => {
            const cfg = SELECT_LAYOUT[isLandscape ? "landscape" : "portrait"];
            sound.play("featureSelect");
            root.addChild(bitmapText("SELECT FREE SPINS", "GrandGold", 96, cfg.titleY));
            const half = (options.length - 1) / 2;
            options.forEach((option, i) => {
              root.addChild(
                button(selectCard(option), () => {
                  sound.play("featureChosen");
                  end(option);
                }, {
                  x: (i - half) * cfg.spread * 2,
                  y: 30,
                  scale: cfg.cardScale,
                }),
              );
            });
          },
          0,
          { tapToClose: false },
        );
        if (choice) return choice;
      }
    },

    /**
     * The book opening on a black layer after the Sticky / Raining choice.
     * Resolves when the animation has played once (not tappable).
     */
    showBookIntro() {
      return present(
        "book",
        (root, isLandscape, end) => {
          const orientation = isLandscape ? "landscape" : "portrait";
          const design = isLandscape ? DESIGN.LANDSCAPE : DESIGN.PORTRAIT;
          const [cx, cy] = POPUP_CENTER[orientation].book;
          // the screen around the popup centre, kept symmetric so the book
          // (centred on its whole movement) never leaves it
          const room = {
            width: 2 * Math.min(cx, design.width - cx) - 2 * BOOK_INTRO.margin,
            height: 2 * Math.min(cy, design.height - cy) - 2 * BOOK_INTRO.margin,
          };
          const b = BOOK_INTRO.bounds;
          const scale = Math.min(BOOK_INTRO.maxScale, room.width / b.width, room.height / b.height);

          root.addChild(bookIntroBackdrop(BOOK_INTRO.fx, {
            width: 2 * Math.min(cx, design.width - cx),
            height: 2 * Math.min(cy, design.height - cy),
          }));
          const spine = root.addChild(createSpine("bookOpen"));
          sound.play("bookOpen");
          // the page flip sounds while the pages actually open
          const flip = gsap.delayedCall(BOOK_INTRO.flipSoundAt / BOOK_INTRO.speed, () => sound.play("pageFlip"));
          root.on("destroyed", () => flip.kill());
          spine.scale.set(scale);
          // the middle of everything it covers sits on the popup centre
          spine.position.set(-(b.x + b.width / 2) * scale, -(b.y + b.height / 2) * scale);
          spine.state.timeScale = BOOK_INTRO.speed;
          const entry = spine.state.setAnimation(0, BOOK_INTRO.animation, false);
          entry.listener = { complete: () => end() };
        },
        0,
        { tapToClose: false, dimAlpha: BOOK_INTRO.dimAlpha, pop: false },
      );
    },

    /**
     * NICE! / MEGA! / SUPERB! / SENSATIONAL! for a win of at least total
     * bet x BIG_WIN.tiers[0].from (resolves at once for smaller wins). The
     * amount counts up through every tier it reaches; each tier switches
     * the title (its _Start, then _Loop) and throws more coins. Tap once:
     * straight to the final tier and amount. Tap again (or after
     * holdSeconds): the title plays its _End and it closes.
     */
    showBigWin(cents, betCents) {
      const tiers = BIG_WIN.tiers.filter((t) => betCents > 0 && cents >= betCents * t.from);
      if (!tiers.length) return Promise.resolve();
      const last = tiers.length - 1;
      return present(
        "bigwin",
        (root, isLandscape, end) => {
          const orientation = isLandscape ? "landscape" : "portrait";
          // invisible full-screen layer: taps skip, then close
          const hit = root.addChild(
            new Graphics().rect(-4000, -4000, 8000, 8000).fill({ color: 0, alpha: 0.001 }),
          );
          hit.eventMode = "static";
          hit.cursor = "pointer";

          const coins = root.addChild(coinShower(BIG_WIN.coins));
          const spine = root.addChild(createSpine("bigWin"));
          const place = BIG_WIN.spine[orientation];
          spine.scale.set(place.scale);
          spine.y = place.y;
          const at = BIG_WIN.amount[orientation];
          // [currency badge] 12,345: the badge (background + symbol from the
          // font) and the number, centred together
          const amount = root.addChild(new Container());
          const number = amount.addChild(bitmapText(moneyPlainTrim(0), "GrandNumbers", at.size));
          number.anchor.set(0, 0.5);
          const badgeSize = at.size * 0.82;
          const badge = currencyBadge(badgeSize);
          if (badge) amount.addChild(badge);
          // no badge (currency feature off, or no icon): "$ 12,345" as before
          if (!badge) number.text = moneyWin(0);
          const layoutAmount = () => {
            const gap = badge ? at.size * 0.12 : 0;
            const width = (badge ? badgeSize + gap : 0) + number.width;
            if (badge) badge.x = -width / 2 + badgeSize / 2;
            number.x = -width / 2 + (badge ? badgeSize + gap : 0);
          };
          layoutAmount();
          // centre of the amount: just under this tier's title
          const amountY = (id) => place.y + BIG_WIN.titleBottom[id] * place.scale + at.gap + at.size / 2;
          amount.y = amountY(tiers[0].id);

          let tier = -1;
          let closing = false;
          let holdCall = null;
          // sound: music ducks, coins rain, the big win stinger once
          sound.duck(true);
          const coinsLoop = sound.loop("coins");
          let stingerPlayed = false;
          const tierSound = () => {
            if (stingerPlayed) return;
            stingerPlayed = true;
            sound.play("bigWin");
          };
          const counter = { value: 0 };
          const show = (value) => {
            if (amount.destroyed) return;
            number.text = badge ? moneyPlainTrim(Math.round(value)) : moneyWin(Math.round(value));
            layoutAmount();
          };

          const enterTier = (i) => {
            if (spine.destroyed || i === tier) return;
            tier = i;
            const id = tiers[i].id;
            spine.state.setAnimation(0, `${id}_Start`, false);
            spine.state.addAnimation(0, `${id}_Loop`, true, 0);
            coins.setRate(tiers[i].coins);
            tierSound(id);
            gsap.fromTo(amount.scale, { x: 1.25, y: 1.25 }, { x: 1, y: 1, duration: 0.35, ease: "back.out(2)" });
            gsap.to(amount, { y: amountY(id), duration: 0.3, ease: "power2.out" }); // SENSATIONAL! is taller
          };

          const close = () => {
            if (closing || spine.destroyed) return;
            closing = true;
            count.kill();
            holdCall?.kill();
            show(cents);
            coins.setRate(0);
            coinsLoop.stop(0.6);
            gsap.to(amount, { alpha: 0, duration: 0.4 });
            const entry = spine.state.setAnimation(0, `${tiers[tier].id}_End`, false);
            entry.listener = { complete: () => end() };
          };

          const hold = () => {
            show(cents);
            holdCall = gsap.delayedCall(BIG_WIN.holdSeconds, close);
          };

          // one stretch per tier: from where it starts to the next tier's
          // threshold (the last one ends on the win itself)
          const count = gsap.timeline({ onComplete: hold });
          tiers.forEach((t, i) => {
            count.call(() => enterTier(i));
            count.to(counter, {
              value: i === last ? cents : tiers[i + 1].from * betCents,
              duration: BIG_WIN.stageSeconds,
              ease: i === last ? "power1.out" : "none",
              onUpdate: () => show(counter.value),
            });
          });

          hit.on("pointertap", () => {
            if (count.isActive()) {
              // skip the count-up: last tier, full amount
              count.kill();
              counter.value = cents;
              enterTier(last);
              hold();
            } else {
              close();
            }
          });

          root.on("destroyed", () => {
            coinsLoop.stop(0.3);
            sound.duck(false);
            count.kill();
            holdCall?.kill();
            gsap.killTweensOf(amount);
            gsap.killTweensOf(amount.scale);
          });
        },
        0,
        { tapToClose: false, dimAlpha: BIG_WIN.dimAlpha, pop: false },
      );
    },

    showCongratulations(cents, spins) {
      return present("congrats", (root) => {
        // coins behind the popup (they show around it), until it closes
        const coins = root.addChild(coinShower({ ...BIG_WIN.coins, ...CONGRATS_COINS }));
        coins.setRate(CONGRATS_COINS.rate);
        // sound: music ducks, the win tune, coins until it closes
        sound.duck(true);
        sound.play("congrats");
        const coinsLoop = sound.loop("coins");
        root.on("destroyed", () => {
          coinsLoop.stop(0.4);
          sound.duck(false);
        });
        const line = { color: "#123a4d", width: 8, join: "round" };
        // [currency icon] 1,250
        const total = moneyLabel(text("", {
          y: -20,
          size: 128,
          font: "serif",
          bold: true,
          fill: WIN_GOLD(),
          stroke: { color: "#4a1a08", width: 8, join: "round" },
        }), { trim: true });
        total.setAmount(cents);
        root.addChild(
          sprite("cong-popup-bg", { scale: 0.85 }),
          sprite("cong", { y: -271, scale: 0.88 }),
          text("YOU HAVE WON", {
            y: -145,
            size: 76,
            font: "serif",
            bold: true,
            fill: TEAL(),
            stroke: line,
          }),
          total,
          text(`IN ${spins} FREE SPINS`, {
            y: 117,
            size: 66,
            font: "serif",
            bold: true,
            fill: TEAL(),
            stroke: line,
          }),
          text("PRESS ANYWHERE", {
            y: 229,
            size: 44,
            font: "serif",
            bold: true,
            fill: "#ffcc33",
            stroke: { color: "#4a1a08", width: 6, join: "round" },
          }),
        );
      });
    },
  };
}
