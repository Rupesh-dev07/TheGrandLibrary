import { Container, NineSliceSprite } from "pixi.js";
import gsap from "gsap";
import { tex } from "../assets.js";
import {
  AUTOPLAY_MAX,
  AUTOPLAY_MIN,
  BET_MULTIPLIER,
  POPUP_CENTER,
  POPUP_SCALE,
  RULES_INTRO,
  RULES_LETTERS,
  RULES_PAGE_COUNT,
  RULES_PAYS,
  RULES_PREMIUM,
  RULES_WAYS,
  RULES_WILD,
  BET_LEVELS,
  COIN_CENTS,
  rulesPages,
  SPEED,
} from "../config/uiConfig.js";
import {
  money,
  moneyPlain,
  selectBuyCost,
  selectTotal,
  store,
  totalCents,
} from "./store.js";
import { sound } from "../audio/sound.js";
import {
  GOLD,
  OUTLINE,
  button,
  checkbox,
  dim,
  moneyLabel,
  slider,
  sprite,
  stepper,
  text,
  toggle,
} from "./kit.js";

const CORNER = 130;
// the plain middle of the START AUTOPLAY button (bet-max-btn, 667 px wide
// with a purple gem at each end)
const START_LABEL_WIDTH = 460;

function parchment(width, height) {
  const panel = new NineSliceSprite({
    texture: tex("popup-bg"),
    leftWidth: CORNER,
    rightWidth: CORNER,
    topHeight: CORNER,
    bottomHeight: CORNER,
  });
  panel.width = width;
  panel.height = height;
  panel.position.set(-width / 2, -height / 2);
  return panel;
}

const ribbonTitle = (label, y, size = 44) => {
  const root = new Container();
  root.position.set(0, y);
  root.addChild(sprite("popup-upar-box"));
  root.addChild(
    text(label, {
      size,
      font: "serif",
      bold: true,
      fill: GOLD(),
      stroke: { color: "#2a0d08", width: 4, join: "round" },
    }),
  );
  return root;
};

const closeButton = (x, y, onTap, scale = 1.15) =>
  button(sprite("cross"), onTap, { x, y, scale });

function framedPanel(root, { width, height, title, close }) {
  root.addChild(parchment(width, height));
  root.addChild(ribbonTitle(title, -height / 2 + 18));
  root.addChild(closeButton(width / 2 - 34, -height / 2 + 26, close));
}

/** Runs `render` now and on each store change; returns the unsubscribe call. */
function bind(render) {
  render(store.getState());
  return store.subscribe(render);
}

// ---------------------------------------------------------------------------

function buildAutoplay({ root, close, actions }) {
  framedPanel(root, {
    width: 1190,
    height: 780,
    title: "AUTOPLAY SETTINGS",
    close,
  });

  const state = store.getState;
  const turbo = checkbox({
    x: 0,
    y: -172,
    lines: "TURBO\nSPIN",
    onTap: () => state().toggleSpeed(SPEED.TURBO),
  });
  const hyper = checkbox({
    x: 0,
    y: -172,
    lines: "HYPER\nSPIN",
    onTap: () => state().toggleSpeed(SPEED.HYPER),
  });
  const skip = checkbox({
    x: 0,
    y: -172,
    lines: "SKIP\nSCREENS",
    onTap: () => store.setState({ skipScreens: !state().skipScreens }),
  });
  // the three side by side, the row centred in the panel
  const options = [turbo, hyper, skip];
  const OPTION_GAP = 90;
  const widths = options.map((o) => o.getLocalBounds());
  const rowWidth = widths.reduce((sum, b) => sum + b.width, 0) + OPTION_GAP * (options.length - 1);
  let left = -rowWidth / 2;
  options.forEach((option, i) => {
    option.x = left - widths[i].minX;
    left += widths[i].width + OPTION_GAP;
  });
  root.addChild(...options);

  root.addChild(
    text("NUMBER OF AUTOSPINS", { y: -56, size: 28, stroke: OUTLINE }),
  );
  // slider + count (room for "100"), centred together
  const SLIDER_WIDTH = 680;
  const sliderLeft = -(SLIDER_WIDTH + 40 + 90) / 2;
  const count = slider({
    x: sliderLeft,
    y: 24,
    width: SLIDER_WIDTH,
    min: AUTOPLAY_MIN,
    max: AUTOPLAY_MAX,
    onChange: (value) => store.setState({ autoplayCount: value }),
  });
  const countLabel = text("", {
    x: sliderLeft + SLIDER_WIDTH + 40,
    y: 24,
    size: 50,
    anchorX: 0,
    stroke: OUTLINE,
  });
  root.addChild(count, countLabel);

  const startFace = new Container();
  startFace.addChild(sprite("bet-max-btn"));
  const startLabel = text("", {
    size: 46,
    font: "serif",
    bold: true,
    stroke: OUTLINE,
  });
  startFace.addChild(startLabel);
  root.addChild(
    button(startFace, () => {
      const n = state().autoplayCount;
      close();
      actions.startAutoplay(n);
    }, { y: 190 }),
  );

  return bind((s) => {
    turbo.setChecked(s.speed === SPEED.TURBO);
    hyper.setChecked(s.speed === SPEED.HYPER);
    skip.setChecked(s.skipScreens);
    count.setValue(s.autoplayCount);
    countLabel.text = String(s.autoplayCount);
    startLabel.text = `START AUTOPLAY (${s.autoplayCount})`;
    // stays between the purple gems at both ends of the button
    startLabel.scale.set(1);
    if (startLabel.width > START_LABEL_WIDTH) startLabel.scale.set(START_LABEL_WIDTH / startLabel.width);
  });
}

function buildBet({ root, close }) {
  root.addChild(sprite("bet-popup-bg"));
  root.addChild(
    ribbonTitle(`BET MULTIPLIER ${BET_MULTIPLIER}x`, -640, 46),
  );
  root.addChild(closeButton(378, -618, close, 1.5));

  const state = store.getState;
  const makeRow = (label, labelY, rowY, onStep) => {
    root.addChild(text(label, { y: labelY, size: 44, stroke: OUTLINE }));
    const row = stepper({
      y: rowY,
      spread: 240,
      pillScale: 1,
      minusScale: 1,
      plusScale: 1.9,
      textSize: 76,
      onStep,
    });
    root.addChild(row);
    return row;
  };

  const bet = makeRow("BET", -509, -383, (d) => state().stepBet(d));
  const coin = makeRow("COIN VALUE", -242, -117, (d) => state().stepCoin(d));
  const total = makeRow("TOTAL BET", 27, 152, (d) => state().stepTotal(d));

  const maxFace = new Container();
  maxFace.addChild(sprite("bet-max-btn"));
  maxFace.addChild(
    text("BET MAX", { size: 54, bold: true, stroke: OUTLINE }),
  );
  root.addChild(button(maxFace, () => state().betMax(), { y: 398 }));

  return bind((s) => {
    bet.setValue(String(s.bet));
    coin.setValue(moneyPlain(s.coinCents));
    total.setValue(moneyPlain(selectTotal(s)));
  });
}

function buildSettings({ root, close }) {
  framedPanel(root, {
    width: 1190,
    height: 780,
    title: "SYSTEM SETTINGS",
    close,
  });

  root.addChild(sprite("game-history-bg-box", { y: -228, scale: 1.2 }));
  root.addChild(
    text("GAME HISTORY", { y: -228, size: 34, stroke: OUTLINE }),
  );

  const state = store.getState;
  root.addChild(text("TOTAL BET", { y: -122, size: 32, stroke: OUTLINE }));
  const total = stepper({
    y: -58,
    spread: 124,
    pillScale: 0.52,
    minusScale: 0.52,
    plusScale: 1,
    textSize: 48,
    onStep: (d) => state().stepTotal(d),
  });
  root.addChild(total, sprite("divider", { y: 52, scale: 1.1 }));

  const ROWS = [
    {
      key: "batterySaver",
      x: -502,
      y: 108,
      toggleX: -126,
      title: "BATTERY SAVER",
      desc: "SAVE BATTERY LIFE BY\nREDUCING ANIMATION SPEED",
    },
    {
      key: "ambientMusic",
      x: 50,
      y: 108,
      toggleX: 436,
      title: "AMBIENT MUSIC",
      desc: "TURN ON OR OFF THE GAME\nMUSIC",
    },
    {
      key: "soundFx",
      x: -502,
      y: 204,
      toggleX: -116,
      title: "SOUND FX",
      desc: "TURN ON OR OFF THE GAME\nSOUND",
    },
    {
      key: "introScreen",
      x: 50,
      y: 204,
      toggleX: 436,
      title: "INTRO SCREEN",
      desc: "SHOW THE INTRO SCREEN\nBEFORE STARTING THE GAME",
    },
  ];

  const toggles = ROWS.map((row) => {
    root.addChild(
      text(row.title, {
        x: row.x,
        y: row.y,
        size: 36,
        anchorX: 0,
        stroke: OUTLINE,
      }),
      text(row.desc, {
        x: row.x,
        y: row.y + 44,
        size: 22,
        anchorX: 0,
        align: "left",
        stroke: { ...OUTLINE, width: 4 },
        leading: 21,
      }),
    );
    const widget = toggle({
      x: row.toggleX,
      y: row.y + 28,
      onTap: () => state().toggleSetting(row.key),
    });
    root.addChild(widget);
    return { key: row.key, widget };
  });

  return bind((s) => {
    total.setValue(moneyPlain(selectTotal(s)));
    toggles.forEach(({ key, widget }) => widget.setOn(s.settings[key]));
  });
}

// ---- Game rules -----------------------------------------------------------

const rulesText = (value, opts) =>
  text(value, { size: 26, stroke: { ...OUTLINE, width: 4 }, ...opts });

function addPayColumn(page, x, y, total) {
  const pays = RULES_PAYS.map(
    ([count, atFive]) => `${count} - ${money((atFive * total) / 500)}`,
  ).join("\n");
  page.addChild(
    rulesText(pays, {
      x,
      y,
      size: 23,
      anchorX: 0,
      align: "left",
      leading: 28,
    }),
  );
}

function drawPaytablePage(page, total) {
  const premiumX = [-733, -461, -190, 81, 352, 623];
  RULES_PREMIUM.forEach((symbol, i) => {
    page.addChild(sprite(symbol, { x: premiumX[i], y: -262, scale: 0.62 }));
    addPayColumn(page, premiumX[i] + 74, -262, total);
  });

  const letterX = [-588, -317, -46, 223, 492];
  RULES_LETTERS.forEach((symbol, i) => {
    page.addChild(sprite(symbol, { x: letterX[i], y: -122, scale: 0.55 }));
    addPayColumn(page, letterX[i] + 66, -122, total);
  });

  page.addChild(sprite("10", { x: -465, y: 58, scale: 0.2 }));
  page.addChild(
    rulesText(RULES_WILD, { x: -465, y: 200, wrap: 680 }),
    sprite("game-icons-pattern", { x: 312, y: 70, scale: 1.45 }),
    rulesText(RULES_WAYS, { x: 312, y: 215, wrap: 680 }),
  );
}

const RULES_TOP = -395;     // first block's top, panel pixels
const RULES_BOTTOM = 300;   // above the page arrows
const RULES_WRAP = 1380;
const RULES_SIZE = 32;      // body text
const RULES_HEADING = 42;

/**
 * Pages 2 to 7 (rulesPages in uiConfig): blocks stacked top to bottom,
 * centred. The whole page shrinks a little if it would run into the arrows.
 */
function drawTextPage(page, blocks) {
  const body = page.addChild(new Container());
  let y = RULES_TOP;
  blocks.forEach((block, i) => {
    if (block.heading) {
      y += i ? 22 : 0; // a little room above every heading but the first
      const heading = rulesText(block.heading, { y, size: RULES_HEADING, fill: GOLD(), anchorY: 0 });
      body.addChild(heading);
      y += heading.height + 10;
      return;
    }
    if (block.icon) {
      const icon = body.addChild(sprite(block.icon, { scale: 0.62 }));
      const words = rulesText(block.text, { size: RULES_SIZE, wrap: RULES_WRAP - 260, anchorY: 0 });
      // icon and text side by side, centred together
      const width = icon.width + 30 + words.width;
      icon.position.set(-width / 2 + icon.width / 2, y + icon.height / 2);
      words.position.set(-width / 2 + icon.width + 30 + words.width / 2, y + (icon.height - words.height) / 2);
      body.addChild(words);
      y += Math.max(icon.height, words.height) + 18;
      return;
    }
    const words = rulesText(block.text, { y, size: RULES_SIZE, wrap: RULES_WRAP, anchorY: 0 });
    body.addChild(words);
    y += words.height + 18;
  });
  const room = RULES_BOTTOM - RULES_TOP;
  const used = y - 18 - RULES_TOP;
  if (used > room) {
    body.scale.set(room / used);
    body.y = RULES_TOP * (1 - room / used); // keep the top where it was
  } else {
    body.y = (room - used) / 2; // centred in the space above the arrows
  }
}

let rulesPage = 0;

function buildRules({ root, close }) {
  framedPanel(root, { width: 1760, height: 960, title: "GAME RULES", close });
  root.children[2].position.set(846, -448);

  const page = root.addChild(new Container());
  const number = text("", { y: 347, size: 30, stroke: OUTLINE });
  root.addChild(number);

  const draw = () => {
    page.removeChildren().forEach((child) => child.destroy());
    if (rulesPage === 0) {
      page.addChild(rulesText(RULES_INTRO, { y: -372 }));
      drawPaytablePage(page, selectTotal(store.getState()));
    } else {
      const pages = rulesPages({
        minBet: money(totalCents(BET_LEVELS[0], COIN_CENTS[0])),
        maxBet: money(totalCents(BET_LEVELS.at(-1), COIN_CENTS.at(-1))),
      });
      drawTextPage(page, pages[rulesPage - 1]);
    }
    number.text = `PAGE ${rulesPage + 1}/${RULES_PAGE_COUNT}`;
  };

  const turn = (delta) => {
    sound.play("pageFlip");
    rulesPage = (rulesPage + delta + RULES_PAGE_COUNT) % RULES_PAGE_COUNT;
    draw();
  };
  root.addChild(
    button(sprite("l-arrow"), () => turn(-1), { x: -130, y: 347, scale: 1.35 }),
    button(sprite("r-arrow"), () => turn(1), { x: 130, y: 347, scale: 1.35 }),
  );

  draw();
}

function buildBuy({ root, close, actions }) {
  root.addChild(sprite("free-spin-bg-popup"));
  const ink = "#6b3312";
  root.addChild(
    text("Buy Free Spins", {
      y: -92,
      size: 92,
      font: "serif",
      bold: true,
      fill: ink,
    }),
  );
  // [currency icon] 500
  const price = moneyLabel(text("", {
    y: 38,
    size: 98,
    font: "serif",
    bold: true,
    fill: GOLD(),
    stroke: { color: "#5a1d0a", width: 7, join: "round" },
  }), { trim: true });
  root.addChild(price);

  const yes = button(
    sprite("R"),
    () => {
      close();
      actions.buyFreeSpins();
    },
    { x: -132, y: 212 },
  );
  root.addChild(yes, button(sprite("C"), close, { x: 132, y: 212 }));

  return bind((s) => {
    const cost = selectBuyCost(s);
    price.setAmount(cost);
    yes.setEnabled(s.creditCents >= cost);
  });
}

const BUILDERS = {
  autoplay: buildAutoplay,
  bet: buildBet,
  settings: buildSettings,
  rules: buildRules,
  buy: buildBuy,
};

export function createPopups(layer, actions) {
  let landscape = true;
  let openName = null;
  let holder = null;
  let unbind = null;

  function discard() {
    unbind?.();
    unbind = null;
    if (holder) {
      gsap.killTweensOf(holder);
      gsap.killTweensOf(holder.scale);
      holder.parent.destroy({ children: true });
      holder = null;
    }
  }

  function close() {
    if (!openName) return;
    openName = null;
    store.setState({ betPanelOpen: false });
    const leaving = holder;
    const stopRender = unbind;
    holder = null;
    unbind = null;
    stopRender?.();
    sound.play("popupClose");
    leaving.parent.interactiveChildren = false; // fading out: let taps through
    gsap.to(leaving.parent, {
      alpha: 0,
      duration: 0.14,
      onComplete: () => leaving.parent.destroy({ children: true }),
    });
  }

  function open(name, animate = true) {
    discard();
    openName = name;
    if (animate) sound.play("popupOpen"); // not when re-made for a rotation
    const orientation = landscape ? "landscape" : "portrait";
    const shell = layer.addChild(new Container());
    // The bet panel sits over the live screen: no darkening, but a tap
    // anywhere outside it still closes it.
    shell.addChild(dim(name === "bet" ? 0 : 0.72, close));
    store.setState({ betPanelOpen: name === "bet" });
    const root = shell.addChild(new Container());
    const [x, y] = POPUP_CENTER[orientation][name];
    const scale = POPUP_SCALE[orientation][name] ?? 1;
    root.position.set(x, y);
    root.scale.set(scale);
    root.eventMode = "static"; // taps on the panel must not reach the scrim
    holder = root;
    unbind = BUILDERS[name]({ root, close, actions, landscape }) ?? null;
    if (animate) {
      shell.alpha = 0;
      gsap.to(shell, { alpha: 1, duration: 0.15 });
      root.scale.set(scale * 0.9);
      gsap.to(root.scale, {
        x: scale,
        y: scale,
        duration: 0.22,
        ease: "back.out(1.6)",
      });
    }
  }

  return {
    open,
    close,
    isOpen: () => openName !== null,
    setOrientation(isLandscape) {
      landscape = isLandscape;
      if (openName) open(openName, false);
    },
  };
}
