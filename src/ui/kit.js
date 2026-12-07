// Small widgets shared by the HUD and the popups.
import {
  Container,
  FillGradient,
  Graphics,
  Rectangle,
  Sprite,
  Text,
} from "pixi.js";
import gsap from "gsap";
import { FONT, symTex , tex} from "../assets.js";
import { sound } from "../audio/sound.js";

export function sprite(name, { x = 0, y = 0, scale = 1, anchor = 0.5 } = {}) {
  const view = new Sprite(tex(name));
  view.anchor.set(anchor);
  view.position.set(x, y);
  view.scale.set(scale);
  return view;
}

const verticalGradient = (stops) =>
  new FillGradient({
    type: "linear",
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    textureSpace: "local",
    colorStops: stops.map((color, i) => ({
      offset: i / (stops.length - 1),
      color,
    })),
  });

export const GOLD = () => verticalGradient(["#ffe27a", "#ffb31a", "#e8791a"]);
export const TEAL = () => verticalGradient(["#7df0ff", "#27b9d6", "#1887a8"]);
export const WIN_GOLD = () => verticalGradient(["#ffd86b", "#f09a1a", "#9c4a0c"]);

export const OUTLINE = { color: "#3b2410", width: 5, join: "round" };

export function text(
  value,
  {
    x = 0,
    y = 0,
    size = 32,
    font = "sans",
    fill = "#ffffff",
    stroke,
    anchor = 0.5,
    anchorX,
    anchorY,
    bold = false,
    wrap,
    align = "center",
    leading,
    shadow = false,
  } = {},
) {
  const view = new Text({
    text: value,
    style: {
      fontFamily: FONT[font],
      fontSize: size,
      fontWeight: bold ? "bold" : "normal",
      fill,
      align,
      ...(stroke ? { stroke } : {}),
      ...(wrap ? { wordWrap: true, wordWrapWidth: wrap } : {}),
      ...(leading ? { lineHeight: leading } : {}),
      ...(shadow
        ? {
            dropShadow: {
              color: "#000000",
              alpha: 0.6,
              blur: 4,
              distance: 3,
              angle: Math.PI / 2,
            },
          }
        : {}),
    },
  });
  view.anchor.set(anchorX ?? anchor, anchorY ?? anchor);
  view.position.set(x, y);
  return view;
}

/**
 * Wraps a view in a pressable button. The press and hover animation runs on an
 * inner container, so the hit area does not shrink under the pointer.
 */
// [currency badge] 1,250.50: from the shared currency package (ui/currency.js)
export { moneyLabel } from "./currency.js";

/** click: false = no click sound (e.g. Spin, which has its own) */
export function button(view, onTap, { x = 0, y = 0, scale = 1, click = true } = {}) {
  const root = new Container();
  const inner = new Container();
  inner.addChild(view);
  root.addChild(inner);
  root.position.set(x, y);
  root.scale.set(scale);
  root.eventMode = "static";
  root.cursor = "pointer";

  let enabled = true;
  const animate = (to, duration = 0.1) =>
    gsap.to(inner.scale, { x: to, y: to, duration, overwrite: true });

  root.on("pointerover", () => enabled && animate(1.05));
  root.on("pointerout", () => animate(1));
  root.on("pointerdown", () => enabled && animate(0.93, 0.06));
  root.on("pointerup", () => animate(1));
  root.on("pointerupoutside", () => animate(1));
  root.on("pointertap", () => {
    if (!enabled) return;
    if (click) sound.play("click");
    onTap();
  });
  root.on("destroyed", () => gsap.killTweensOf(inner.scale));

  root.setEnabled = (value) => {
    if (enabled === value) return;
    enabled = value;
    root.cursor = value ? "pointer" : "default";
    root.alpha = value ? 1 : 0.45;
    if (!value) animate(1);
  };
  return root;
}

/** − [ value ] + */
export function stepper({
  x = 0,
  y = 0,
  spread,
  pillScale,
  minusScale,
  plusScale,
  textSize,
  onStep,
}) {
  const root = new Container();
  root.position.set(x, y);
  root.addChild(sprite("total-bet-bg-box", { scale: pillScale }));
  const value = text("", { size: textSize, stroke: { ...OUTLINE, width: 3 } });
  root.addChild(value);
  root.addChild(
    button(sprite("remove1"), () => onStep(-1), {
      x: -spread,
      scale: minusScale,
    }),
    button(sprite("add1"), () => onStep(1), { x: spread, scale: plusScale }),
  );
  root.setValue = (label) => (value.text = label);
  return root;
}

export function toggle({ x, y, scale = 0.95, onTap }) {
  const on = sprite("on");
  const off = sprite("off");
  const onLabel = text("ON", { x: -28, size: 30, stroke: OUTLINE });
  const offLabel = text("OFF", { x: 28, size: 30, stroke: OUTLINE });
  const face = new Container();
  face.addChild(on, off, onLabel, offLabel);
  const root = button(face, onTap, { x, y, scale });
  root.setOn = (value) => {
    on.visible = onLabel.visible = value;
    off.visible = offLabel.visible = !value;
  };
  return root;
}

export function checkbox({ x, y, lines, onTap }) {
  const size = 88;
  const face = new Container();
  face
    .addChild(new Graphics())
    .roundRect(-size / 2, -size / 2, size, size, 12)
    .fill(0x665b49)
    .stroke({ color: 0xf07f16, width: 4 });
  const tick = new Graphics()
    .moveTo(-26, 2)
    .lineTo(-8, 24)
    .lineTo(30, -26)
    .stroke({ color: 0xf5bf1d, width: 11, cap: "round", join: "round" });
  face.addChild(tick);
  face.addChild(
    text(lines, {
      x: size / 2 + 14,
      size: 34,
      anchorX: 0,
      align: "left",
      stroke: OUTLINE,
      leading: 34,
    }),
  );
  const root = button(face, onTap, { x, y });
  root.setChecked = (value) => (tick.visible = value);
  return root;
}

/** Horizontal drag slider. onChange receives integer values within [min, max]. */
export function slider({ x, y, width, min, max, onChange }) {
  const height = 46;
  const root = new Container();
  root.position.set(x, y);

  root
    .addChild(new Graphics())
    .roundRect(0, -height / 2, width, height, 14)
    .fill(0x2e120d)
    .stroke({ color: 0xc7b08f, width: 3 });

  const fill = root.addChild(new Graphics());
  const thumb = root.addChild(new Graphics());
  thumb
    .roundRect(-34, -36, 68, 72, 14)
    .fill(0xf3b414)
    .stroke({ color: 0x2b1a0a, width: 5 });
  thumb
    .roundRect(-22, -22, 44, 44, 6)
    .fill(0xffcd38);

  let current = min;
  const draw = () => {
    const px = ((current - min) / (max - min)) * width;
    thumb.x = px;
    fill.clear();
    if (px > 4) {
      fill
        .roundRect(5, -height / 2 + 6, Math.max(0, px - 5), height - 12, 8)
        .fill(0xf8c60d);
    }
  };

  const fromPointer = (event) => {
    const local = root.toLocal(event.global);
    const ratio = Math.max(0, Math.min(1, local.x / width));
    const value = Math.round(min + ratio * (max - min));
    if (value !== current) onChange(value);
  };

  root.hitArea = new Rectangle(-40, -50, width + 80, 100);
  root.eventMode = "static";
  root.cursor = "pointer";
  let dragging = false;
  root.on("pointerdown", (event) => {
    dragging = true;
    fromPointer(event);
  });
  root.on("globalpointermove", (event) => dragging && fromPointer(event));
  const release = () => (dragging = false);
  root.on("pointerup", release);
  root.on("pointerupoutside", release);

  root.setValue = (value) => {
    current = value;
    draw();
  };
  return root;
}

/** Full-screen scrim that also blocks input to whatever sits behind it. */
export function dim(alpha, onTap) {
  const scrim = new Graphics()
    .rect(-6000, -6000, 15000, 15000)
    .fill({ color: 0x000000, alpha });
  scrim.eventMode = "static";
  if (onTap) scrim.on("pointertap", onTap);
  return scrim;
}
