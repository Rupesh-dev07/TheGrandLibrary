export const REEL_COUNT = 6;
export const MIN_ROWS = 2;
export const MAX_ROWS = 7;

export const REEL_WINDOW = {
    left: -669,
    top: -284,
    width: 219,
    pitch: 224,
    height: 688,
};

export const ROW_TO_SIZE = { 2: 1, 3: 6, 4: 3, 5: 2, 6: 5, 7: 4 };

// plaque: false = none, true = the paper ("Paper N"), "frame" = the gold
// frame ("Frame 1a".."Frame 1f"), the same frame their win spines draw
export const SYMBOLS = {
    A: { art: "Dragon", plaque: false, kind: "high" },
    B: { art: "Owl", plaque: false, kind: "high" },
    C: { art: "White Cat", plaque: false, kind: "high" },
    D: { art: "Cat", plaque: false, kind: "high" },
    E: { art: "Ink", plaque: "frame", kind: "high" },
    F: { art: "Key", plaque: "frame", kind: "high" },
    G: { art: "A", plaque: true, kind: "low" },
    H: { art: "K", plaque: true, kind: "low" },
    I: { art: "Q", plaque: true, kind: "low" },
    J: { art: "J", plaque: true, kind: "low" },
    K: { art: "10", plaque: true, kind: "low", suffixes: ["a", "b", "c", "d", "e", "f"] },
    SC: { art: "bonus", plaque: "frame", kind: "scatter" },
    WD: { art: "Book", plaque: "frame", kind: "wild" },
};

// The still symbols of ink, key, bonus and book are fitted onto their win
// spines' first frame (measured from the rendered pixels), so nothing jumps
// when a win animation starts or ends. Per plaque size 1..6: scale (sx, sy)
// and offset (x, y, px from the symbol's centre).
// FRAME_FIT: "Frame 1a".."Frame 1f" onto the spines' frame (one frame,
// shared by all four; 1a and 1f are high-res images, hence ~0.35)
export const FRAME_FIT = {
    1: { sx: 0.3468, sy: 0.348, x: 1.5, y: 1.17 },
    2: { sx: 0.9907, sy: 0.9926, x: 0, y: -2.5 },
    3: { sx: 0.9899, sy: 0.9874, x: 0, y: 2.99 },
    4: { sx: 0.9847, sy: 0.989, x: 0.5, y: -1.51 },
    5: { sx: 0.9951, sy: 0.9907, x: 0.5, y: -0.5 },
    6: { sx: 0.3464, sy: 0.3498, x: 0, y: 0.67 },
};
// ART_FIT: the art sprite onto the spine's art (its resting size, same as
// the idle pose; the sprites were drawn about 25% too big)
export const ART_FIT = {
    E: { // Ink
        1: { sx: 0.6667, sy: 0.6886, x: -7, y: -12.5 },
        2: { sx: 0.7638, sy: 0.7953, x: -1.12, y: -0.1 },
        3: { sx: 0.7532, sy: 0.7898, x: -3.5, y: 0.39 },
        4: { sx: 0.6897, sy: 0.7045, x: 1.66, y: -1 },
        5: { sx: 0.7308, sy: 0.7573, x: -7, y: 0.38 },
        6: { sx: 0.601, sy: 0.5607, x: -10.7, y: -3 },
    },
    F: { // Key
        1: { sx: 0.7336, sy: 0.7301, x: 0.63, y: 0.5 },
        2: { sx: 0.8359, sy: 0.8346, x: 1.5, y: 0.42 },
        3: { sx: 0.7885, sy: 0.7806, x: 1.5, y: 3.89 },
        4: { sx: 0.7143, sy: 0.7111, x: 1.14, y: 1 },
        5: { sx: 0.7944, sy: 0.7905, x: 1.1, y: -1.1 },
        6: { sx: 0.7796, sy: 0.7371, x: 1.5, y: 3.5 },
    },
    SC: { // bonus
        1: { sx: 0.738, sy: 0.7351, x: -1.13, y: 1.87 },
        2: { sx: 0.7391, sy: 0.7438, x: 0, y: -1.63 },
        3: { sx: 0.7979, sy: 0.7481, x: -0.6, y: 3.87 },
        4: { sx: 0.6985, sy: 0.6813, x: 1.5, y: -0.66 },
        5: { sx: 0.7152, sy: 0.7143, x: 0.5, y: 1.86 },
        6: { sx: 0.8579, sy: 0.855, x: -1.07, y: 6.43 },
    },
    WD: { // Book
        1: { sx: 0.8186, sy: 0.9068, x: 0.41, y: -4.09 },
        2: { sx: 0.7717, sy: 0.8633, x: 2.39, y: -0.43 },
        3: { sx: 0.7651, sy: 0.8528, x: 1.38, y: 3.93 },
        4: { sx: 0.7412, sy: 0.828, x: 2.87, y: -0.09 },
        5: { sx: 0.697, sy: 0.8019, x: 2.85, y: 1.5 },
        6: { sx: 0.6588, sy: 0.7359, x: 0.83, y: -0.63 },
    },
};

// The paper plaque when 10 J Q K A win (SlotSymbol.playPlaqueWin), timed to
// the letter's win animation: a gold glow behind, a pulse, a light sweep.
export const PLAQUE_WIN = {
    glowColor: 0xffc14d,  // warm gold halo behind the paper
    glowSize: 1.5,        // halo size = the paper's longer side x this
    glowAlpha: 0.85,
    pulseScale: 1.08,     // the paper swells to this, then settles back
    sweepAlpha: 0.7,      // brightness of the light band
    sweepWidth: 0.35,     // band width = paper width x this
    sweepAngle: 0.35,     // band tilt (radians, ~20 degrees)
    sweepSeconds: 0.55,   // share of the win animation the sweep takes
};

// The label on every wild (Book): "WILD" for value 1, "2X", "3X"... from the
// server's wd_values_list. Sizes are fractions of the book art.
export const WILD_LABEL = {
    font: "GrandGold",   // bitmap font (assets.js BITMAP_FONTS)
    size: 0.3,           // font size = book height x this
    y: 0.2,              // centre, below the book's middle (+ = lower)
    maxWidth: 0.85,      // never wider than book width x this
    // when a 2X / 3X... wild lands (WILD itself stays still)
    effect: {
        flashColor: 0xffc94a, // the glow burst behind the label
        flashSize: 1.6,       // burst size = book width x this
        flashSeconds: 0.7,
        popScale: 2.2,        // the label lands this big, then settles
        popSeconds: 0.45,
        pulseScale: 1.12,     // then breathes up to this size...
        pulseSeconds: 0.55,   // ...this long each way, until the next spin
    },
};

// Sticky Wilds free spins (reels/StickyWilds.js): every wild stays in place
// while the reels spin under it, then moves onto its cell in the new rows.
export const STICKY_WILDS = {
    moveSeconds: 0.3,  // a stuck wild slides / resizes onto its new cell
    fadeSeconds: 0.25, // a stuck wild the server no longer has fades out
};

// Raining Wilds free spins (reels/RainingWilds.js): while the reels spin,
// the wilds fall from the top of the screen onto their cells, then the
// reels land one by one under them.
export const RAINING_WILDS = {
    startDelaySeconds: 0.2, // after the last reel has landed
    fallSeconds: 0.6,       // from its start onto the cell
    startAbove: 300,        // starts this far above the window (hidden), so it
    // enters the frame already moving fast
    gapSeconds: 0.1,        // one wild lands, this long, then the next starts falling
    popScale: 1.2,          // the wild lands this big, then settles
    popSeconds: 0.3,
};

// Timings measured from the reference game (Pragmatic Megaways recording).
export const SPIN = {
    startStagger: 40,
    windUp: 65,
    windUpDuration: 200,
    accelDuration: 100,
    speed: 5,
    duration: 1800,
    durationStagger: 300, // extra ms for each next reel (gap between stops)
    sharpBefore: 60,      // px before the stop where textures turn sharp
    blur: true,           // false = never swap to the blur textures

    // 3. Landing. stopStyle "slide": brakes smoothly into the stop, glides a
    // little past it and eases back (soft, sliding feel). "hit": runs into
    // the stop at full speed, then a damped spring wobble (the old feel).
    stopStyle: "slide",
    slideMs: 420,         // ms the smooth braking takes (longer = softer slide)
    slideOvershoot: 10,   // px it glides past the stop before easing back
    slideSettleMs: 200,   // ms to ease back onto the stop
    slideSharpBefore: 150, // px before the stop where a sliding reel turns sharp
    // "hit" style:
    bounce: 24,           // px it runs past the stop (capped at half a cell)
    springDuration: 260,  // ms the wobble takes to settle
    springWobbles: 1.5,   // 1.5 = past the stop, back above it, settle
};
// Reel speed per setting (uiConfig SPEED: 0 Normal, 1 Turbo, 2 Hyper). Each
// entry overrides SPIN for that spin; Normal is SPIN as it is.
export const SPIN_SPEEDS = [
    {}, // Normal
    {   // Turbo: faster, the reels still stop one by one
        speed: 7,
        startStagger: 20,
        windUpDuration: 130,
        accelDuration: 80,
        duration: 800,
        durationStagger: 130,
        springDuration: 200,
        slideMs: 260,
        slideSettleMs: 150,
    },
    {   // Hyper: fastest, every reel stops at once
        speed: 9,
        startStagger: 0,
        windUp: 0,
        windUpDuration: 40,
        accelDuration: 60,
        duration: 300,
        durationStagger: 0,
        bounce: 14,
        springDuration: 160,
        slideMs: 180,
        slideSettleMs: 120,
    },
];

// Scatter anticipation: once enough scatters have landed, each next reel
// spins on, slows down under the light-pillar spine
// (spines/reel_line_special_effect) and only then stops. See
// reels/anticipation.js. Normal speed only.
export const ANTICIPATION = {
    minScatters: 2,   // scatters already landed (reels to the left) to start it
    until: 3,         // stop once this many have landed (3 = free spins won)
    speed: 1.2,       // px per ms while anticipating (SPIN.speed is the normal speed)
    brakeMs: 350,     // ms to slow from SPIN.speed down to speed
    slowMs: 1800,     // ms at the slow speed before the reel stops
    followMs: 250,    // a waiting reel that doesn't anticipate stops this long after
    effectAnimation: "animation", // the spine's looping animation
    effectSpeed: 3,   // animation speed (2 = twice as fast)
    // where the light pillar is in the spine (its pixels, y-down). The
    // lightning_spin_v2 frames (512 x 1024) are the whole pillar, so this is
    // one frame placed by its bone (x 112.12, y -20.7, scale 0.6125 x 0.6806),
    // NOT the skeleton's 1920 x 1080 setup bounds. Fitted onto the reel window.
    // x / width = the two magenta inner lines (frame px 74 and 436 of 512,
    // measured), so they sit exactly on the reel's left and right borders.
    // Whole frame: x -44.68, width 313.6. Height = the whole frame.
    effectBox: { x: 0.65, y: -327.77, width: 221.7, height: 696.93 },
    effectScale: 1,   // 1 = inner lines exactly on the reel borders; >1 makes it bigger
    effectGlowWidth: 1.42, // the glow outside the lines (1.42 = the whole frame, 1 = cut at the lines)
    fadeMs: 200,      // effect fade in / out
};
