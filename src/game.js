import { Application, Container, Sprite } from "pixi.js";
import gsap from "gsap";
import { BACKGROUND, backgroundTexture, loadAssets } from "./assets.js";
import { assetUrl } from "./utils/assetUrl.js";
import { createCelebrations } from "./ui/celebrations.js";
import { createController } from "./ui/controller.js";
import { createHud } from "./ui/hud.js";
import { createPopups } from "./ui/popups.js";
import { store } from "./ui/store.js";
import { getScaleInfo } from "./utils/scaleManager.js";
import { createBoard } from "./reels/board.js";
import { TweenManager } from "./tween/TweenManager.js";
import { initGame, USE_MOCK } from "./api/gameApi.js";
import { hasSession } from "./api/session.js";
import { loadSpines } from "./spine/spineLoader.js";
import { sound } from "./audio/sound.js";
import { setCurrency } from "./ui/currency.js";
await Promise.all([loadAssets(), loadSpines(), startSession()]);
const BATTERY_FPS = 30;
// the dev spin / anticipation sliders (debug/spinPanel.js): true to show them again
const SHOW_DEV_PANEL = false;
// TEMPORARY, dev server only: just the "End round" box (POST /roundend for
// the open round), top left. false to hide it.
const SHOW_END_ROUND = false;

/** /init: real balance in, spins enabled. Errors leave spins disabled. */
async function startSession() {
  // the player's currency: ?cur=XXX in the launch URL until /init says
  // otherwise (USD when neither does)
  const urlCurrency = new URLSearchParams(window.location.search).get("cur");
  if (urlCurrency) store.setState({ currency: setCurrency(urlCurrency) });
  if (!hasSession() && !USE_MOCK) {
    console.error("Session missing: open the game with its launch link (?<params>).");
    store.setState({
      message: { gold: "", main: "NO SESSION", sub: "OPEN THE GAME FROM ITS LAUNCH LINK" },
    });
    return;
  }
  try {
    const session = await initGame();
    console.log("[init]", session.raw);
    console.log(session.raw.gameData?.openRound?.roundId);
    // the player's currency from the server wins over ?cur=
    if (session.currency) store.setState({ currency: setCurrency(session.currency) });
    if (session.balance !== null) {
      store.setState({ creditCents: Math.round(session.balance * 100) });
    }
    store.setState({ sessionReady: true });
    store.setState({ openRound: session.openRound });
  } catch (error) {
    console.error("[init] failed:", error.message, error.data);
    store.setState({
      message: { gold: "", main: "CONNECTION ERROR", sub: "PLEASE RELOAD THE GAME" },
    });
    // the server can send the player back to the lobby (same as Mayan Empire)
    const returnURL = error.data?.returnURL;
    if (returnURL) setTimeout(() => (window.location.href = returnURL), 2000);
  }
}

function hideLoader() {
  const overlay = document.getElementById("loader-overlay");
  if (!overlay) return;
  overlay.classList.add("hidden");
  setTimeout(() => (overlay.style.display = "none"), 450);
}

/** the window size (visualViewport: the part not hidden by mobile browser bars) */
const windowSize = () => ({
  width: window.visualViewport?.width || window.innerWidth,
  height: window.visualViewport?.height || window.innerHeight,
});

export async function bootGame(host) {
  // Fixed resolution, as in Mayan Empire: the renderer is always the design
  // size (1920 x 1080 landscape, 1242 x 2688 portrait, at resolution 1) and
  // CSS scales the canvas to fit the window and centres it. A resize only
  // changes the CSS; the backbuffer is reallocated only on an orientation flip.
  const startSize = windowSize();
  const start = getScaleInfo(startSize.width, startSize.height, startSize.width > startSize.height);
  const app = new Application();
  await app.init({
    width: start.designW,
    height: start.designH,
    background: "#000000",
    antialias: true,
    resolution: 1,
    autoDensity: false,
  });

  // the letterbox / pillarbox bars show the background blurred and dimmed
  const barFill = document.createElement("div");
  Object.assign(barFill.style, {
    position: "absolute",
    inset: "-40px",
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    filter: "blur(18px) brightness(0.55)",
    pointerEvents: "none",
  });
  host.style.overflow = "hidden";
  host.style.background = "#000";
  host.appendChild(barFill);
  Object.assign(app.canvas.style, {
    position: "absolute",
    top: "0",
    left: "0",
    transformOrigin: "top left",
    touchAction: "none",
    display: "block",
  });
  host.appendChild(app.canvas);
  await Promise.all([loadAssets(), startSession()]);
  const tweens = new TweenManager()
  app.ticker.add((ticker) => tweens.update(ticker.deltaMS));
  const background = app.stage.addChild(new Sprite());
  background.anchor.set(0.5);

  const designRoot = app.stage.addChild(new Container());
  // designRoot.addChild(new Container()).label = "reelLayer";
  const reelLayer = designRoot.addChild(new Container());
  reelLayer.label = "reelLayer";
  const hudLayer = designRoot.addChild(new Container());
  // The reels and board mount here when gameplay is built
  const popupLayer = designRoot.addChild(new Container());
  const celebrationLayer = designRoot.addChild(new Container());

  // HUD actions are filled in once the controller exists
  const actions = {};
  // the Megaways box follows the reels (updated as each one lands)
  const board = createBoard(reelLayer, tweens, { onWays: (ways) => store.setState({ ways }) });
  const popups = createPopups(popupLayer, actions);
  const celebrations = createCelebrations(celebrationLayer);
  Object.assign(actions, createController({ popups, celebrations, board }));

  let currentLandscape = null;
  let destroyHud = null;

  function layout() {
    const { width, height } = windowSize();
    const landscape = width > height;
    const info = getScaleInfo(width, height, landscape);
    // the backbuffer only changes size on an orientation flip
    if (app.renderer.width !== info.designW || app.renderer.height !== info.designH) {
      app.renderer.resize(info.designW, info.designH);
    }
    const canvas = app.canvas;
    canvas.style.width = `${info.designW}px`;
    canvas.style.height = `${info.designH}px`;
    canvas.style.transform = `translate(${info.offsetX}px, ${info.offsetY}px) scale(${info.scale})`;

    if (landscape !== currentLandscape) {
      currentLandscape = landscape;
      const orientation = landscape ? "landscape" : "portrait";
      background.texture = backgroundTexture(orientation);
      barFill.style.backgroundImage = `url("${assetUrl(BACKGROUND[orientation])}")`;
      destroyHud?.();
      destroyHud = createHud(hudLayer, landscape, actions);
      popups.setOrientation(landscape);
      celebrations.setOrientation(landscape);
      board.setOrientation(landscape);
    }

    // the background covers the design canvas
    background.position.set(info.designW / 2, info.designH / 2);
    background.scale.set(
      Math.max(
        info.designW / background.texture.width,
        info.designH / background.texture.height,
      ),
    );
  }

  window.addEventListener("resize", layout);
  window.visualViewport?.addEventListener("resize", layout);
  layout();

  const applyBatterySaver = (saving) => {
    app.ticker.maxFPS = saving ? BATTERY_FPS : 0;
    gsap.ticker.fps(saving ? BATTERY_FPS : 240);
  };
  applyBatterySaver(store.getState().settings.batterySaver);
  // sound: loads in the background (the game doesn't wait); music starts
  // on the player's first tap (browser rule). AMBIENT MUSIC / SOUND FX
  // in the settings switch it.
  sound.init(store.getState().settings);
  if (import.meta.env.DEV) window.sound = sound; // console: sound.status()
  const unsubscribe = store.subscribe((state, previous) => {
    if (state.settings.batterySaver !== previous.settings.batterySaver) {
      applyBatterySaver(state.settings.batterySaver);
    }
    if (state.settings !== previous.settings) sound.setSettings(state.settings);
  });

  const onKeyDown = (event) => {
    if (event.code !== "Space" || event.repeat) return;
    event.preventDefault();
    actions.spinPressed();
  };
  window.addEventListener("keydown", onKeyDown);

  // TEMPORARY: spin tuning sliders, dev server only (left out of builds)
  let destroySpinPanel = null;
  if (import.meta.env.DEV && (SHOW_DEV_PANEL || SHOW_END_ROUND)) {
    const { createSpinPanel } = await import("./debug/spinPanel.js");
    destroySpinPanel = createSpinPanel({ board, endRoundOnly: !SHOW_DEV_PANEL });
  }

  hideLoader();
  const RESUME_DELAY_MS = 1500;
  const open = store.getState().openRound;
  if (open) {
    if (open.grid) board.showGrid(open.grid, open.wildValues);   // the player sees where they left off
    const inFreeSpins = open.freeGameStatus && (open.stickyStatus || open.rainingStatus);
    store.setState({
      message: inFreeSpins
        ? { gold: "", main: "RESUMING FREE SPINS", sub: `FREE SPINS LEFT ${open.freeSpinsLeft}` }
        : { gold: "", main: "UNFINISHED ROUND", sub: "RESUMING..." },
      // the FREE SPINS box shows the spins left straight away
      freeSpinsLeft: inFreeSpins ? open.freeSpinsLeft : null,
    });
    actions.scheduleResume(RESUME_DELAY_MS);
  }
  return () => {
    destroySpinPanel?.();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", layout);
    window.visualViewport?.removeEventListener("resize", layout);
    barFill.remove();
    unsubscribe();
    destroyHud?.();
    board.destroy();
    tweens.killAll();
    app.destroy(true, { children: true });
  };
}
