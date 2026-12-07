const ROOT = "/assets/spines";

export const SPINES = {
    dragon: "Symbol_dragon/dragon",
    owl: "Symbol_ullu/ullu",
    cat: "Symbol_cat/cat",          // C White Cat (fluffy)
    dog: "Symbol_dog/dog",          // D Cat (Sphynx)
    ink: "Symbol_Ink/ink-bottle",
    key: "Symbol_key/key",
    a: "Symbol_A/A",
    k: "Symbol_K/K",
    q: "Symbol_Q/q",
    j: "Symbol_J/j",
    ten: "Symbol_10/10",
    bonus: "Symbol_bonus/bonus",
    book: "Symbol_book/book",
    // light pillar over a reel while it anticipates a scatter
    reelEffect: "reel_line_special_effect/Reel_Frame",
    // the book opening before the first free spin
    bookOpen: "Book_Open/Book_Open",
    // NICE! / MEGA! / SUPERB! / SENSATIONAL! big win titles
    bigWin: "the_grand_win/the grand_Win",
};

export const spinePath = (key, ext) => `${ROOT}/${SPINES[key]}.${ext}`;
export const SYMBOL_SPINES = {
    A: { spine: "dragon", prefix: "frame", hidePlaque: true },
    B: { spine: "owl", prefix: "frame", hidePlaque: true },
    C: { spine: "cat", prefix: "frame", hidePlaque: true },
    D: { spine: "dog", prefix: "frame", hidePlaque: true },
    E: { spine: "ink", prefix: "box", hidePlaque: true },
    F: { spine: "key", prefix: "box", hidePlaque: true },
    G: { spine: "a", prefix: "box", hidePlaque: false },
    H: { spine: "k", prefix: "box", hidePlaque: false },
    I: { spine: "q", prefix: "box", hidePlaque: false },
    J: { spine: "j", prefix: "box", hidePlaque: false },
    K: { spine: "ten", prefix: "box", hidePlaque: false },
    SC: { spine: "bonus", prefix: "box", hidePlaque: true },
    WD: { spine: "book", prefix: "box", hidePlaque: true },
};

/**
 * The letter spines (A K Q J 10) are not drawn at the same size / place as
 * their still sprites, so they jumped when a win started and ended. Per
 * symbol and plaque size (1..6): scale (sx, sy) and offset (x, y, px from the
 * symbol's centre) that put the win animation's first frame exactly on the
 * sprite. Measured from the rendered pixels of both (within 1 px). Symbols
 * without an entry use the spine as it is.
 */
export const SYMBOL_SPINE_FIT = {
    G: { // A
        1: { sx: 1.0867, sy: 1.2671, x: -0.5, y: 4.57 },
        2: { sx: 0.9, sy: 0.9072, x: 0, y: 1.36 },
        3: { sx: 0.9167, sy: 0.9231, x: 0, y: -6 },
        4: { sx: 1.2, sy: 0.9221, x: 0, y: 5.49 },
        5: { sx: 0.8, sy: 0.8068, x: 0, y: -1.31 },
        6: { sx: 0.8851, sy: 0.8819, x: -0.5, y: -5.79 },
    },
    H: { // K
        1: { sx: 0.9259, sy: 1.1152, x: -5.63, y: -23.98 },
        2: { sx: 1.075, sy: 1.061, x: -1.07, y: 1.62 },
        3: { sx: 0.9381, sy: 0.9478, x: -2.35, y: -3.82 },
        4: { sx: 1.0781, sy: 1.0597, x: -0.5, y: 3.21 },
        5: { sx: 0.8625, sy: 0.8659, x: -1.36, y: 1.23 },
        6: { sx: 0.7654, sy: 0.7697, x: -4.83, y: -0.65 },
    },
    I: { // Q
        1: { sx: 1.0473, sy: 1.1235, x: -5.74, y: -17.98 },
        2: { sx: 0.7767, sy: 0.7768, x: -2.72, y: -1.28 },
        3: { sx: 0.813, sy: 0.8134, x: -3.66, y: -7.01 },
        4: { sx: 0.9306, sy: 0.9114, x: -1.43, y: 0.46 },
        5: { sx: 0.8333, sy: 0.7889, x: -1.67, y: 0.29 },
        6: { sx: 0.8099, sy: 0.8129, x: -4.55, y: -10.97 },
    },
    J: { // J
        1: { sx: 0.8175, sy: 0.8288, x: 3.5, y: -14.26 },
        2: { sx: 0.9636, sy: 0.9888, x: 0.95, y: -4.45 },
        3: { sx: 1.0781, sy: 1.0865, x: 3.81, y: -5.93 },
        4: { sx: 1.1622, sy: 1.1864, x: -4.57, y: 1.78 },
        5: { sx: 0.7818, sy: 0.7865, x: 0.67, y: -1.18 },
        6: { sx: 0.8462, sy: 0.8581, x: 9.23, y: -14.23 },
    },
    K: { // 10
        1: { sx: 1.2123, sy: 1.4409, x: 3.14, y: -19.95 },
        2: { sx: 1.0412, sy: 1.0476, x: 3.1, y: -7.33 },
        3: { sx: 1.0684, sy: 1.0792, x: 3.17, y: -8.59 },
        4: { sx: 1.0385, sy: 1.0441, x: 2.58, y: 1.59 },
        5: { sx: 1.0513, sy: 1.0441, x: 2.1, y: -0.5 },
        6: { sx: 1, sy: 1.0079, x: 3, y: -2.52 },
    },
};
const NO_FIT = { sx: 1, sy: 1, x: 0, y: 0 };
export const symbolSpineFit = (code, size) => SYMBOL_SPINE_FIT[code]?.[size] ?? NO_FIT;

// the win spine fades into the still symbol at the end instead of a hard
// swap, so the last frame's small size difference doesn't pop
export const SYMBOL_SPINE_FADE_SECONDS = 0.12;

export const symbolAnim = (code, size, type) =>
    `${SYMBOL_SPINES[code].prefix}${size}_${type}`