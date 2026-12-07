// TEMPORARY dev panel: reel speed and blur, anticipation tuning, end round. Only mounted by
// `npm run dev` (see game.js); never part of a build.
//
// Both controls write straight into SPIN (reels/reelConfig.js), and each reel
// reads SPIN when a spin starts, so a change shows on the next spin. Values
// are remembered in this browser until you copy them into reelConfig.js.
import { ANTICIPATION, SPIN } from "../reels/reelConfig.js";
import { endRound } from "../api/gameApi.js";
import { store } from "../ui/store.js";

const STORAGE_KEY = "grand-library-spin-tuning";

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function save() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ speed: SPIN.speed, blur: SPIN.blur }),
    );
  } catch {
    // private mode etc: values just last for this page load
  }
}

// ---- Anticipation sliders (temp): write straight into ANTICIPATION -------
const ANTICIPATION_KEY = "grand-library-anticipation-tuning";
const ANTICIPATION_SLIDERS = [
  { key: "effectSpeed", label: "Light anim speed (x)", min: 0.25, max: 6, step: 0.25 },
  { key: "speed", label: "Crawl speed (px/ms)", min: 0.3, max: 3, step: 0.1 },
  { key: "slowMs", label: "Tease time (ms)", min: 300, max: 5000, step: 100 },
  { key: "brakeMs", label: "Brake time (ms)", min: 100, max: 1500, step: 50 },
];
// the reelConfig.js values, for Reset
const ANTICIPATION_DEFAULTS = Object.fromEntries(
  ANTICIPATION_SLIDERS.map(({ key }) => [key, ANTICIPATION[key]]),
);

function loadAnticipation() {
  try {
    const saved = JSON.parse(localStorage.getItem(ANTICIPATION_KEY) ?? "{}");
    for (const { key } of ANTICIPATION_SLIDERS) {
      if (typeof saved[key] === "number") ANTICIPATION[key] = saved[key];
    }
  } catch {
    // nothing saved / no storage
  }
}

function saveAnticipation() {
  try {
    const values = Object.fromEntries(ANTICIPATION_SLIDERS.map(({ key }) => [key, ANTICIPATION[key]]));
    localStorage.setItem(ANTICIPATION_KEY, JSON.stringify(values));
  } catch {
    // private mode etc: values just last for this page load
  }
}

/**
 * board = the object from createBoard (needs board.spin()).
 * endRoundOnly: show just the "End round" box (no sliders, and the saved
 * slider values are not applied to the game).
 */
export function createSpinPanel({ board, endRoundOnly = false }) {
  if (!endRoundOnly) {
    const saved = loadSaved();
    if (typeof saved.speed === "number") SPIN.speed = saved.speed;
    if (typeof saved.blur === "boolean") SPIN.blur = saved.blur;
    loadAnticipation();
  }

  const root = document.createElement("div");
  root.innerHTML = `
    <style>
      .sp-panel { position: fixed; top: 8px; left: 8px; z-index: 1000; width: 220px;
        padding: 10px 12px; background: rgba(12, 8, 10, 0.88); color: #f3e6c8;
        border: 1px solid #8a6a2c; border-radius: 8px;
        font: 12px/1.3 system-ui, sans-serif; user-select: none; }
      .sp-title { font-weight: 700; margin-bottom: 6px; }
      .sp-head { display: flex; justify-content: space-between; align-items: center; }
      .sp-head .sp-title { margin-bottom: 0; }
      .sp-toggle { width: 22px; height: 20px; padding: 0; border-radius: 4px;
        border: 1px solid #8a6a2c; background: #2a1c10; color: #f3e6c8;
        font: 700 13px/1 system-ui, sans-serif; cursor: pointer; }
      .sp-panel > .sp-head { margin-bottom: 6px; }
      .sp-panel.sp-min { width: auto; }
      .sp-panel.sp-min > .sp-head { margin-bottom: 0; gap: 10px; }
      .sp-panel.sp-min > .sp-body { display: none; }
      .sp-ant .sp-head { margin-bottom: 2px; }
      .sp-ant.sp-min .sp-ant-body { display: none; }
      .sp-row label { display: flex; justify-content: space-between; }
      .sp-row output { color: #fff; font-variant-numeric: tabular-nums; }
      .sp-row input { width: 100%; margin: 2px 0 0; accent-color: #d4a94a; }
      .sp-check { display: flex; gap: 6px; align-items: center; margin: 8px 0 0; }
      .sp-spin { width: 100%; margin-top: 10px; padding: 6px; border-radius: 5px;
        border: 1px solid #8a6a2c; background: #8a6a2c; color: #120a06;
        font: inherit; font-weight: 700; cursor: pointer; }
      .sp-ant { margin-top: 12px; padding-top: 8px; border-top: 1px solid #5a4420; }
      .sp-ant .sp-arow { margin-top: 6px; }
      .sp-ant label { display: flex; justify-content: space-between; }
      .sp-ant output { color: #fff; font-variant-numeric: tabular-nums; }
      .sp-ant input { width: 100%; margin: 2px 0 0; accent-color: #b46cff; }
      .sp-ant-reset { width: 100%; margin-top: 8px; padding: 5px; border-radius: 5px;
        border: 1px solid #6a4a9a; background: #3a2458; color: #f3e6c8; font: inherit;
        cursor: pointer; }
      .sp-end { margin-top: 12px; padding-top: 8px; border-top: 1px solid #5a4420; }
      .sp-end input { width: 100%; box-sizing: border-box; margin: 4px 0 0; padding: 5px 6px;
        border-radius: 4px; border: 1px solid #8a6a2c; background: #1c130e; color: #fff;
        font: 11px/1.2 ui-monospace, monospace; user-select: text; }
      .sp-end button { width: 100%; margin-top: 6px; padding: 6px; border-radius: 5px;
        border: 1px solid #a33; background: #7a2020; color: #fff; font: inherit;
        font-weight: 700; cursor: pointer; }
      .sp-end button:disabled { opacity: 0.5; cursor: default; }
      .sp-end-status { margin-top: 5px; min-height: 1.3em; word-break: break-all; }
      .sp-end-only .sp-row, .sp-end-only .sp-check, .sp-end-only .sp-spin,
      .sp-end-only .sp-ant, .sp-end-only .sp-end > .sp-title { display: none; }
      .sp-end-only .sp-end { margin-top: 0; padding-top: 0; border-top: 0; }
    </style>
    <div class="sp-panel${endRoundOnly ? " sp-end-only" : ""}">
      <div class="sp-head">
        <div class="sp-title">${endRoundOnly ? "End round (testing)" : "Spin (dev)"}</div>
        <button class="sp-toggle" data-part="panel" title="Minimize / maximize"></button>
      </div>
      <div class="sp-body">
      <div class="sp-row">
        <label><span>Speed (px/ms)</span><output></output></label>
        <input type="range" min="0.5" max="12" step="0.1">
      </div>
      <label class="sp-check"><input type="checkbox"> Blur while spinning</label>
      <button class="sp-spin">Test spin (no server)</button>
      <div class="sp-ant">
        <div class="sp-head">
          <div class="sp-title">Anticipation (temp)</div>
          <button class="sp-toggle" data-part="ant" title="Minimize / maximize"></button>
        </div>
        <div class="sp-ant-body">
        ${ANTICIPATION_SLIDERS.map((sl) => `
        <div class="sp-arow">
          <label><span>${sl.label}</span><output data-key="${sl.key}"></output></label>
          <input type="range" data-key="${sl.key}" min="${sl.min}" max="${sl.max}" step="${sl.step}">
        </div>`).join("")}
        <button class="sp-ant-reset">Reset to reelConfig.js</button>
        </div>
      </div>
      <div class="sp-end">
        <div class="sp-title">End round (testing)</div>
        <input class="sp-end-id" type="text" placeholder="S0006-xxxxxxxx-..." spellcheck="false">
        <button class="sp-end-send">Send /roundend</button>
        <div class="sp-end-status"></div>
      </div>
      </div>
    </div>`;

  // ---- Minimize / maximize: whole panel and the Anticipation section ------
  // (remembered in this browser)
  const COLLAPSE_KEY = "grand-library-panel-collapsed";
  let collapsed = {};
  try {
    collapsed = JSON.parse(localStorage.getItem(COLLAPSE_KEY) ?? "{}") ?? {};
  } catch {
    collapsed = {};
  }
  const parts = {
    panel: root.querySelector(".sp-panel"),
    ant: root.querySelector(".sp-ant"),
  };
  const applyCollapse = (part) => {
    const min = collapsed[part] === true;
    parts[part].classList.toggle("sp-min", min);
    const toggle = root.querySelector(`.sp-toggle[data-part="${part}"]`);
    toggle.textContent = min ? "+" : "–";
    toggle.title = min ? "Maximize" : "Minimize";
  };
  for (const toggle of root.querySelectorAll(".sp-toggle")) {
    const part = toggle.dataset.part;
    toggle.addEventListener("click", () => {
      toggle.blur(); // keep Space from re-clicking it
      collapsed[part] = !collapsed[part];
      try {
        localStorage.setItem(COLLAPSE_KEY, JSON.stringify(collapsed));
      } catch {
        // no storage: lasts for this page load
      }
      applyCollapse(part);
    });
    applyCollapse(part);
  }

  const speed = root.querySelector(".sp-row input");
  const speedText = root.querySelector(".sp-row output");
  const blur = root.querySelector(".sp-check input");

  speed.value = SPIN.speed;
  speedText.textContent = SPIN.speed;
  blur.checked = SPIN.blur;

  speed.addEventListener("input", () => {
    SPIN.speed = Number(speed.value);
    speedText.textContent = SPIN.speed;
    save();
  });
  blur.addEventListener("change", () => {
    SPIN.blur = blur.checked;
    save();
  });

  const spinButton = root.querySelector(".sp-spin");
  spinButton.addEventListener("click", () => {
    spinButton.blur(); // keep Space from re-clicking this button
    board.spin();
  });

  // ---- Anticipation sliders: changes apply on the next anticipation -------
  const antInputs = [...root.querySelectorAll(".sp-ant input[data-key]")];
  const antOutputs = Object.fromEntries(
    [...root.querySelectorAll(".sp-ant output[data-key]")].map((o) => [o.dataset.key, o]),
  );
  const showAnticipation = () => {
    for (const input of antInputs) {
      input.value = ANTICIPATION[input.dataset.key];
      antOutputs[input.dataset.key].textContent = ANTICIPATION[input.dataset.key];
    }
  };
  for (const input of antInputs) {
    input.addEventListener("input", () => {
      ANTICIPATION[input.dataset.key] = Number(input.value);
      antOutputs[input.dataset.key].textContent = input.value;
      saveAnticipation();
    });
  }
  root.querySelector(".sp-ant-reset").addEventListener("click", (event) => {
    event.currentTarget.blur();
    Object.assign(ANTICIPATION, ANTICIPATION_DEFAULTS);
    saveAnticipation();
    showAnticipation();
  });
  showAnticipation();

  // ---- End round (testing): POST /roundend with the typed round id ---------
  const endInput = root.querySelector(".sp-end-id");
  const endButton = root.querySelector(".sp-end-send");
  const endStatus = root.querySelector(".sp-end-status");
  // the round still open: from /init, or the last spin's round while it is
  // still running (e.g. mid free spins). Kept filled in unless being typed in.
  const currentRound = (s) =>
    s.openRound?.roundId ??
    (s.lastSpin?.roundStatus === "running" ? s.lastSpin.roundId : "") ?? "";
  endInput.value = currentRound(store.getState());
  const unsubscribeRound = store.subscribe((s, prev) => {
    if (document.activeElement === endInput) return;
    if (s.openRound !== prev.openRound || s.lastSpin !== prev.lastSpin) {
      endInput.value = currentRound(s);
    }
  });

  const sendEndRound = async () => {
    const roundId = endInput.value.trim();
    if (!roundId) {
      endStatus.textContent = "Enter a round id first.";
      endStatus.style.color = "#ffb4a8";
      return;
    }
    endButton.disabled = true;
    endStatus.style.color = "#f3e6c8";
    endStatus.textContent = "Sending…";
    try {
      const response = await endRound(roundId);
      console.log("[roundend]", roundId, response);
      endStatus.style.color = "#9fe39f";
      endStatus.textContent = `Done: ${response?.message ?? "round ended"}`;
      // the game must not try to resume it any more
      if (store.getState().openRound?.roundId === roundId) {
        store.setState({ openRound: null });
      }
    } catch (error) {
      console.error("[roundend] failed:", roundId, error.message, error.data);
      endStatus.style.color = "#ffb4a8";
      endStatus.textContent = `Failed: ${error.data?.message ?? error.message}`;
    } finally {
      endButton.disabled = false;
    }
  };
  endButton.addEventListener("click", () => {
    endButton.blur();
    sendEndRound();
  });
  endInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") sendEndRound();
  });

  // keyboard on the panel must not reach the game (Space = spin)
  root.addEventListener("keydown", (event) => event.stopPropagation());

  document.body.appendChild(root);
  return () => {
    unsubscribeRound();
    root.remove();
  };
}
