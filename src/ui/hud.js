import { BitmapText, Circle, Container, Graphics, Rectangle, Sprite } from "pixi.js";
import gsap from "gsap";
import { HUD, WAYS_LABEL } from "../config/uiConfig.js";
import {
  moneyWin,
  selectBuyCost,
  selectTotal,
  store,
} from "./store.js";
import { GOLD, OUTLINE, button, moneyLabel, sprite, text } from "./kit.js";
import { currencyBadge, currencyCode, formatNumber } from "./currency.js";

const dark = { color: "#1a0f06", width: 4, join: "round" };

function buildSpeedDial(cfg, onTap) {
  const face = new Container();
  face.addChild(sprite("auto-tab-bg"));
  const SLOTS = [
    { name: "Arrow1", gold: "C-Arrow1", x: -60, y: -18 },
    { name: "Arrow2", gold: "C-Arrow2", x: 0, y: -34 },
    { name: "Arrow3", gold: "C-Arrow3", x: 60, y: -16 },
  ];
  const golds = SLOTS.map((slot) => {
    face.addChild(sprite(slot.name, slot));
    return face.addChild(sprite(slot.gold, slot));
  });
  const dial = button(face, onTap, cfg);
  dial.setSpeed = (speed) =>
    golds.forEach((gold, index) => (gold.visible = index <= speed));
  return dial;
}

function buildSoundButton(cfg, onTap) {
  const r = cfg.radius;
  const face = new Container();
  face
    .addChild(new Graphics())
    .circle(0, 0, r)
    .fill({ color: 0x1b1712, alpha: 0.75 })
    .stroke({ color: 0xc89b53, width: 2 });
  face
    .addChild(new Graphics())
    .poly([-10, -4, -4, -4, 3, -10, 3, 10, -4, 4, -10, 4])
    .fill(0xf0e6d2);
  const waves = face
    .addChild(new Graphics())
    .arc(4, 0, 9, -0.8, 0.8)
    .stroke({ color: 0xf0e6d2, width: 2 });
  const mute = face
    .addChild(new Graphics())
    .moveTo(-12, 12)
    .lineTo(12, -12)
    .stroke({ color: 0xd8342a, width: 3 });
  const root = button(face, onTap, cfg);
  root.setOn = (on) => {
    waves.visible = on;
    mute.visible = !on;
  };
  return root;
}

/**
 * "FREE SPINS" + spins left, top left. The Megaways box art has its word
 * drawn in, so the box is reused with its inside painted over (the gold
 * frame stays) and FREE SPINS written in the same bitmap font.
 */
function buildFreeSpinsBox(cfg) {
  const root = new Container();
  root.position.set(cfg.x, cfg.y);
  root.scale.set(cfg.scale);
  const box = root.addChild(sprite("megaways-bg-box"));
  const inset = 11; // the gold frame is about 10 px wide
  const w = box.texture.width - inset * 2;
  const h = box.texture.height - inset * 2;
  root.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 6)
      .fill(0x4a2d18)                                  // the box's brown
      .roundRect(-w / 2 + 14, -h / 2 + 10, w - 28, h - 20, 18)
      .fill({ color: 0x6a4428, alpha: 0.35 }),           // its lighter middle
  );
  const label = root.addChild(new BitmapText({
    text: "FREE SPINS",
    style: { fontFamily: "GrandMegaways", fontSize: cfg.labelSize },
  }));
  label.anchor.set(0.5);
  label.y = cfg.labelY;
  if (label.width > w - 16) label.scale.set((w - 16) / label.width);
  const count = root.addChild(text("", {
    y: cfg.textY,
    size: cfg.textSize / cfg.scale,
    font: "serif",
    bold: true,
    fill: GOLD(),
    stroke: OUTLINE,
  }));
  // no free spins left: an empty box, not "0"
  root.setLeft = (left) => (count.text = left > 0 ? String(left) : "");
  return root;
}

function buildBuySign(cfg, landscape, onTap) {
  const face = new Container();
  face.addChild(sprite("bet-popup-bg", { scale: 0.26 }));
  const ink = "#5b2a12";
  face.addChild(
    text("BUY", { y: -108, size: 62, font: "serif", bold: true, fill: ink }),
    text("FREE", { y: -48, size: 62, font: "serif", bold: true, fill: ink }),
    text("SPINS", { y: 12, size: 60, font: "serif", bold: true, fill: ink }),
  );
  // [currency icon] 500
  const price = moneyLabel(text("", {
    y: 92,
    size: 62,
    font: "serif",
    bold: true,
    fill: "#a51d12",
  }), { trim: true });
  face.addChild(price);
  const root = button(face, onTap, {
    x: cfg.x,
    y: cfg.y,
    scale: landscape ? 1 : cfg.scale,
  });
  root.setPrice = (cents) => price.setAmount(cents);
  return root;
}

function buildMessage(cfg) {
  const root = new Container();
  root.position.set(cfg.x, cfg.y);
  const gold = text("", {
    size: cfg.mainSize,
    fill: GOLD(),
    anchorX: 0,
    stroke: dark,
    shadow: true,
  });
  const main = text("", {
    size: cfg.mainSize,
    anchorX: 0,
    stroke: dark,
    shadow: true,
  });
  const sub = text("", { size: cfg.subSize, stroke: dark, shadow: true });
  // a message with an amount ({ amount: cents }): WIN [currency badge] 250
  const iconSize = cfg.mainSize * 0.95;
  let badge = null;
  let badgeCode = null;
  root.addChild(gold, main, sub);

  root.setMessage = (message) => {
    gold.text = message.gold;
    if (currencyCode() !== badgeCode) {
      badge?.destroy({ children: true });
      badge = currencyBadge(iconSize);
      if (badge) root.addChildAt(badge, 1);
      badgeCode = currencyCode();
    }
    const withBadge = Boolean(badge) && message.amount !== undefined;
    main.text = message.amount === undefined ? message.main
      : withBadge ? formatNumber(message.amount, { trim: true }) : moneyWin(message.amount);
    sub.text = message.sub;
    if (badge) badge.visible = withBadge;
    const iconWidth = withBadge ? iconSize + cfg.mainSize * 0.18 : 0;
    const gap = message.gold ? cfg.mainSize * 0.28 : 0;
    const width = (message.gold ? gold.width + gap : 0) + iconWidth + main.width;
    gold.x = -width / 2;
    if (badge) badge.x = -width / 2 + (message.gold ? gold.width + gap : 0) + iconSize / 2;
    main.x = -width / 2 + (message.gold ? gold.width + gap : 0) + iconWidth;
    const twoLines = Boolean(message.sub);
    gold.y = main.y = twoLines ? 0 : cfg.subGap / 3;
    if (badge) badge.y = gold.y;
    sub.y = cfg.subGap;
    sub.visible = twoLines;
  };
  return root;
}

// symbol: false = the value without "$" (portrait BET, as before)
function buildReadout(cfg, label, { symbol = true } = {}) {
  const root = new Container();
  const font = cfg.serif ? "serif" : "sans";
  root.addChild(
    // labelRight: the label ends there (right-aligned), else starts at labelX
    text(label, {
      x: cfg.labelRight ?? cfg.labelX,
      y: cfg.y,
      size: cfg.size,
      font,
      bold: true,
      fill: GOLD(),
      anchorX: cfg.labelRight !== undefined ? 1 : 0,
      stroke: dark,
    }),
  );
  // [currency icon] 99,999.99, starting at valueX
  const value = moneyLabel(text("", {
    x: cfg.valueX,
    y: cfg.y,
    size: cfg.size,
    font,
    bold: true,
    anchorX: 0,
    stroke: dark,
  }), { align: "left", symbol });
  root.addChild(value);
  root.setValue = (cents) => value.setAmount(cents);
  return root;
}

export function createHud(layer, landscape, actions) {
  const cfg = landscape ? HUD.landscape : HUD.portrait;
  const root = layer.addChild(new Container());
  const add = (...views) => root.addChild(...views);

  add(sprite("the-grand-library", cfg.title));

  add(sprite("megaways-bg-box", cfg.ways));
  const waysText = add(
    text(WAYS_LABEL, {
      x: cfg.ways.x,
      y: cfg.ways.y + cfg.ways.textY,
      size: cfg.ways.textSize,
      font: "serif",
      bold: true,
      fill: GOLD(),
      stroke: OUTLINE,
    }),
  );

  const freeSpinsBox = add(buildFreeSpinsBox(cfg.freeSpins));

  const menu = button(sprite("menu"), () => actions.openPopup("settings"), cfg.menu);
  const info = button(sprite("info"), () => actions.openPopup("rules"), cfg.info);
  add(menu, info);

  let soundButton = null;
  if (cfg.sound) {
    soundButton = buildSoundButton(cfg.sound, () =>
      store.getState().toggleAllSound(),
    );
    add(soundButton);
  }

  const buySign = buildBuySign(cfg.buy, landscape, () =>
    actions.openPopup("buy"),
  );
  const message = buildMessage(cfg.message);
  const credit = buildReadout(cfg.credit, "CREDIT");
  const bet = buildReadout(cfg.bet, "BET", { symbol: Boolean(cfg.bet.dollar) });
  add(buySign, message, credit, bet);

  // Tapping the BET readout opens the bet panel
  bet.eventMode = "static";
  bet.cursor = "pointer";
  const betLeft = cfg.bet.labelX ?? cfg.bet.labelRight - cfg.bet.size * 2.5;
  bet.hitArea = new Rectangle(
    betLeft - 24,
    cfg.bet.y - cfg.bet.size,
    cfg.bet.valueX - betLeft + 220,
    cfg.bet.size * 2,
  );
  bet.on("pointertap", () => actions.openPopup("bet"));

  const speed = buildSpeedDial(cfg.speed, () => store.getState().cycleSpeed());
  const spinImage = sprite("play-btn");
  const spin = button(spinImage, actions.spinPressed, { ...cfg.spin, click: false }); // has its own start sound
  // round tap area (the button is round): the speed dial peeking out above
  // it gets its own taps instead of the spin button's square corners
  spin.hitArea = new Circle(0, 0, spinImage.texture.width / 2);
  const openBetPanel = () => actions.openPopup("bet");
  const minus = button(sprite("remove"), openBetPanel, cfg.minus);
  const plus = button(sprite("add"), openBetPanel, cfg.plus);
  const autoplay = button(
    sprite("autoplay"),
    () => actions.openPopup("autoplay"),
    cfg.autoplay,
  );

  const stopFace = new Container();
  stopFace.addChild(sprite("autobet", { scale: 2.45 }));
  const stopLabel = text("", { size: 44 });
  stopFace.addChild(stopLabel);
  const stop = button(stopFace, actions.stopAutoplay, cfg.autoplay);
  add(speed, spin, minus, plus, autoplay, stop);

  let spinTween = null;
  const setSpinning = (on) => {
    if (on && !spinTween) {
      spinTween = gsap.to(spinImage, {
        rotation: Math.PI * 2,
        duration: 0.7,
        ease: "none",
        repeat: -1,
      });
    } else if (!on && spinTween) {
      spinTween.kill();
      spinTween = null;
      gsap.to(spinImage, { rotation: 0, duration: 0.15 });
    }
  };

  const render = (state) => {
    credit.setValue(state.creditCents);
    // "" while the reels spin (reset), the count once they have landed
    waysText.text = state.ways === null ? WAYS_LABEL : String(state.ways);
    freeSpinsBox.visible = state.freeSpinsLeft !== null;
    if (state.freeSpinsLeft !== null) freeSpinsBox.setLeft(state.freeSpinsLeft);
    const total = selectTotal(state);
    bet.setValue(total);
    message.setMessage(state.message);
    buySign.setPrice(selectBuyCost(state));
    speed.setSpeed(state.speed);
    soundButton?.setOn(state.settings.ambientMusic || state.settings.soundFx);

    const idle = state.phase === "idle";
    const betOpen = state.betPanelOpen;
    [menu, info, buySign].forEach((view) => view.setEnabled(idle));
    // the speed dial is never disabled: the player can switch Normal /
    // Turbo / Hyper at any time (it applies from the next spin)
    speed.setEnabled(true);
    [minus, plus, autoplay].forEach((view) =>
      view.setEnabled(idle && !betOpen),
    );
    spin.setEnabled((idle || state.phase === "spinning") && !betOpen);
    setSpinning(state.phase === "spinning");

    const auto = state.autoplayLeft > 0;
    autoplay.visible = !auto;
    stop.visible = auto;
    if (auto) stopLabel.text = `STOP (${state.autoplayLeft})`;
  };

  render(store.getState());
  const unsubscribe = store.subscribe(render);

  return () => {
    unsubscribe();
    spinTween?.kill();
    gsap.killTweensOf(spinImage);
    root.destroy({ children: true });
  };
}
