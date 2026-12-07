// Every position is in design pixels (see utils/scaleManager.js).

export const BET_MULTIPLIER = 20;
export const BET_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const COIN_CENTS = [1, 2, 5, 10, 25, 50, 100];
export const DEFAULT_BET = 5;
export const DEFAULT_COIN_CENTS = 5;
export const STARTING_CREDIT_CENTS = 9999999;

export const BUY_COST_X = 100; // buy free spins = total bet x 100 ($5 bet = $500)
export const BONUS_SPINS = 7;

// The "Select Free Spins" choice shown after a buy. `font` is the bitmap
// font for the feature name (assets.js BITMAP_FONTS).
export const FREE_SPIN_OPTIONS = [
  { id: "sticky", name: "STICKY\nWILDS", font: "GrandCyan", spins: 7 },
  { id: "raining", name: "RAINING\nWILDS", font: "GrandYellow", spins: 15 },
];

export const AUTOPLAY_MIN = 1;
export const AUTOPLAY_MAX = 100;
export const AUTOPLAY_DEFAULT = 65;

// reel speed setting (reelConfig SPIN_SPEEDS); the dial lights 1, 2, 3 arrows
export const SPEED = { NORMAL: 0, TURBO: 1, HYPER: 2 };
export const SPIN_SECONDS = [1.4, 0.8, 0.35];

export const WAYS_LABEL = "720";

export const HUD = {
  landscape: {
    title: { x: 980, y: 88, scale: 1 },
    ways: { x: 1540, y: 88, scale: 1.02, textY: 26, textSize: 56 },
    // mirrors the Megaways box on the left of the title, free spins only
    freeSpins: { x: 420, y: 88, scale: 1.02, labelY: -32, labelSize: 46, textY: 26, textSize: 56 },
    // menu top left, rules top right (sound is in the settings menu)
    menu: { x: 70, y: 63, scale: 0.42 },
    info: { x: 1850, y: 63, scale: 0.42 },
    buy: { x: 153, y: 580 },
    message: { x: 960, y: 995, mainSize: 62, subSize: 36, subGap: 57 },
    // bottom left corner, labels right-aligned on the values
    credit: { labelRight: 148, valueX: 162, y: 1010, size: 34 },
    bet: { labelRight: 148, valueX: 162, y: 1050, size: 34, dollar: true },
    // bottom right corner: speed dial behind the top of the spin button
    spin: { x: 1765, y: 982, scale: 0.42 },
    speed: { x: 1765, y: 912, scale: 0.46 },
    minus: { x: 1650, y: 998, scale: 0.38 },
    plus: { x: 1883, y: 998, scale: 0.38 },
    autoplay: { x: 1765, y: 1052, scale: 0.38 },
  },
  portrait: {
    title: { x: 610, y: 786, scale: 0.82 },
    ways: { x: 1079, y: 782, scale: 0.85, textY: 26, textSize: 54 },
    freeSpins: { x: 141, y: 782, scale: 0.85, labelY: -32, labelSize: 46, textY: 26, textSize: 54 },
    menu: { x: 114, y: 114, scale: 0.85 },
    info: { x: 1128, y: 114, scale: 0.85 },
    buy: { x: 120, y: 400, scale: 0.72 },
    message: { x: 620, y: 1712, mainSize: 92, subSize: 54, subGap: 100 },
    credit: { labelX: 34, valueX: 262, y: 2598, size: 52 },
    bet: { labelX: 945, valueX: 1079, y: 2598, size: 52 },
    spin: { x: 620, y: 2193, scale: 0.98 },
    speed: { x: 620, y: 2030, scale: 0.95 },
    minus: { x: 322, y: 2218, scale: 0.96 },
    plus: { x: 920, y: 2218, scale: 0.96 },
    autoplay: { x: 620, y: 2370, scale: 1 },
  },
};

export const BOARD = {
  landscape: {
    x: 997,
    y: 480,
    scale: 0.97
  },
  portrait: {
    x: 621,
    y: 1110,
    scale: 0.806
  }
}
// Gold dust around the Select Free Spins cards (card pixels)
export const GOLD_DUST = {
  count: 400,                                 // particles per card
  origin: { width: 200, height: 700 },        // where they start, centred on the card (frame is 984 x 1086)
  colors: [0xffd76a, 0xffb52e, 0xfff2b8, 0xffc94a],
  scale: [0.1, 0.3],                        // size range (texture is 64 px)
  speed: [350, 750],                          // px per second out to the left / right at the start
  lift: [40, 220],                            // px per second upward at the start
  drag: 1.2,                                  // how quickly they slow down (0 = never)
  sway: 6,                                    // px up/down wobble
  life: [1.2, 2.6],                           // seconds per particle
};
// Where each popup is centred
export const POPUP_CENTER = {
  landscape: {
    autoplay: [960, 528],
    settings: [960, 528],
    rules: [960, 540],
    bet: [1465, 495],
    buy: [960, 530],
    congrats: [960, 530],
    nice: [960, 530],
    select: [960, 540],
    book: [960, 540],
    bigwin: [960, 540],
  },
  portrait: {
    autoplay: [621, 1344],
    settings: [621, 1225],
    rules: [621, 1340],
    bet: [621, 1290],
    buy: [621, 1324],
    congrats: [621, 1170],
    nice: [621, 1330],
    select: [621, 1150],
    book: [621, 1150],
    bigwin: [621, 1200],
  },
};

// The book opening (spines/Book_Open) between the Sticky / Raining choice
// and the first free spin
export const BOOK_INTRO = {
  animation: "animation", // 2.33 s, plays once
  speed: 1,               // 2 = twice as fast
  // everything the animation ever covers, at scale 1 (spine pixels, from
  // the popup centre): measured over the whole animation. The book opens
  // to 1555 x 442 and rises above the centre on the way.
  bounds: { x: -780, y: -515, width: 1555, height: 856 },
  margin: 40,             // px kept clear at the screen edges
  // never bigger than this. The frames are 832 x 480 images that the
  // animation itself stretches 1.87x (to 1555 wide), so 1 / 1.87 = 0.535
  // draws the open book at its real resolution: bigger looks pixelated
  maxScale: 0.535,
  dimAlpha: 0.88,         // the dark layer behind it
  // s into the animation the page flip sound starts: the closed book turns
  // until ~0.9 s, then the pages open until 1.53 s (the sound is 1.3 s)
  flipSoundAt: 0.85,
  // the backdrop behind the book (ui/bookIntroFx.js)
  fx: {
    glowColor: 0xffb547,      // warm gold glow behind the book
    glowSize: 1.15,           // x the screen's shorter side
    rayColor: 0xffd27a,
    rays: 18,                 // light rays turning behind the book
    raySeconds: 40,           // one full turn
    rayAlpha: 0.55,
    sparkles: 90,             // magic dust drifting up around the book
    sparkleColors: [0xffe9a8, 0xffc14d, 0xfff6d6, 0x9fe8ff],
    sparkleRise: [12, 40],    // px per second upward (slow drift)
    sparkleSize: [0.15, 0.45],// x the 64 px star
    sparkleAlpha: 0.6,        // how bright the dust is overall
  },
};

// Big wins (spines/the_grand_win): a win of at least total bet x `from`
// gets that title. The amount counts up through every tier it passes
// (NICE! -> MEGA! -> SUPERB! -> SENSATIONAL!), each with more coins.
export const BIG_WIN = {
  tiers: [
    { id: "nice", from: 10, coins: 20 },         // bet x 10 - 30, coins per second
    { id: "mega", from: 30, coins: 45 },         // bet x 30 - 60
    { id: "superb", from: 60, coins: 80 },       // bet x 60 - 100
    { id: "sensational", from: 100, coins: 130 }, // bet x 100+
  ],
  stageSeconds: 2,   // count-up time per tier
  holdSeconds: 2.5,  // shows the final amount this long, then closes
  dimAlpha: 0.7,
  // the titles sit above the spine's origin, so it is moved down to centre
  // the title + amount on the screen
  spine: { landscape: { y: 320, scale: 1 }, portrait: { y: 290, scale: 0.85 } },
  // the bottom of each title in the spine (measured; SENSATIONAL! is taller)
  titleBottom: { nice: -173, mega: -163, superb: -173, sensational: -125 },
  // the counting win, just under the title: gap = px between them
  amount: { landscape: { gap: 10, size: 130 }, portrait: { gap: 10, size: 120 } },
  coins: {
    max: 400,                 // coins in the air at once
    originY: 640,             // thrown from here (below the screen; popup centre = 0)
    originWidth: 900,         // ...across this width
    launch: [1300, 2000],     // upward speed, px per second
    spreadX: 520,             // sideways speed up to this, px per second
    gravity: 1900,            // px per second per second
    scale: [1.2, 2.2],        // coin size (coin.png is 30 x 27)
    flipSpeed: [6, 14],       // how fast each coin flips
  },
};

// coins on the free spins Congratulations popup: BIG_WIN.coins with these
// changes. They fly behind the popup, out of both sides and over its top.
export const CONGRATS_COINS = {
  rate: 55,           // coins per second
  originWidth: 1900,  // thrown from across the whole width
};

// seconds for the light behind each "Select Free Spins" card to turn once
// (bigger = slower)
export const SELECT_GLOW_SECONDS_PER_TURN = 12;

// Text on each "Select Free Spins" card, in the card frame's own pixels
// (984 x 1086, centre 0,0). maxWidth keeps each line inside the wood panel.
export const SELECT_CARD_TEXT = {
  maxWidth: 560,
  nameSize: 120, nameY: -225,   // "STICKY / WILDS"
  spinsSize: 200, spinsY: -32,  // "7": centred between the name and FREE SPINS
  freeSize: 116, freeY: 210,    // "FREE / SPINS"
};

// "Select Free Spins": card size and the gap between card centres
export const SELECT_LAYOUT = {
  landscape: { cardScale: 0.6, spread: 390, titleY: -440 },
  portrait: { cardScale: 0.58, spread: 305, titleY: -440 },
};

// The UI is laid out at one size and scaled per orientation
export const POPUP_SCALE = {
  landscape: { rules: 1, bet: 0.52, buy: 0.92 },
  portrait: { rules: 0.67, bet: 1, buy: 0.92 },
};

// ---- Game rules -----------------------------------------------------------

export const RULES_INTRO =
  "All symbols pay from left to right on adjacent reels starting from the leftmost reel";

export const RULES_PREMIUM = ["1", "2", "3", "4", "11", "12"];
export const RULES_LETTERS = ["9", "5", "6", "7", "8"];

// pay at a $5.00 total bet (multiplied up or down for the current bet)
export const RULES_PAYS = [
  [6, 1500],
  [5, 600],
  [4, 400],
  [3, 150],
];

// page 1, under the pay table: the wild (book) and how ways pay
export const RULES_WILD =
  "The BOOK is WILD and stands in for every symbol except the SCATTER.\n" +
  "Each WILD shows WILD or a multiplier (2X, 3X...). When WILDS with " +
  "multipliers are part of the same win, their multipliers are multiplied together.";
export const RULES_WAYS =
  "Wins pay for matching symbols on adjacent reels, starting from the " +
  "leftmost reel, in any row. Every spin each reel shows 2 to 7 symbols, " +
  "for up to 117,649 ways to win.";

/**
 * Pages 2 to 7, top to bottom. A block is { heading }, { text }, or
 * { icon, text } (a symbol beside the text). Numbers that follow the game's
 * settings (bet range, buy price) come in as arguments.
 */
export const rulesPages = ({ minBet, maxBet }) => [
  [
    { heading: "FREE SPINS" },
    {
      icon: "bonus",
      text:
        "This is the SCATTER. It can land on any reel.\n" +
        "Land 3 or more SCATTERS anywhere on the reels to win FREE SPINS.",
    },
    {
      text:
        "When FREE SPINS start, choose one of two features. Each feature's card " +
        "shows how many free spins it gives.",
    },
    { heading: "STICKY WILDS" },
    {
      text:
        "Every WILD that lands during the round stays on the reels until the round " +
        "ends, keeping its WILD or multiplier. When a reel changes size, its sticky " +
        "WILDS move with it to their new places.",
    },
    { text: "The total FREE SPINS win is added to your balance when the round ends." },
  ],
  [
    { heading: "RAINING WILDS" },
    {
      text:
        "On every free spin, WILDS fall onto the reels one at a time while they are " +
        "spinning, each with WILD or a multiplier. The reels then stop under them, " +
        "one by one.",
    },
    { heading: "BUY FREE SPINS" },
    {
      text:
        `FREE SPINS can be bought from the base game for ${BUY_COST_X}x the current ` +
        "total bet. A bought spin always lands enough SCATTERS to start the round, " +
        "and you then choose STICKY WILDS or RAINING WILDS.",
    },
    {
      text:
        "If a FREE SPINS round is interrupted, it carries on from where it stopped " +
        "the next time the game is opened.",
    },
  ],
  [
    { heading: "GAME RULES" },
    {
      text:
        "Only the highest win is paid on each way. Wins on different ways are " +
        "added together.",
    },
    { text: "The pays in this table follow the current total bet." },
    { text: "Press SPACE to start a spin." },
    { text: `MINIMUM BET: ${minBet}\nMAXIMUM BET: ${maxBet}` },
    { text: "A malfunction voids all pays and plays." },
  ],
  [
    { heading: "HOW TO PLAY" },
    {
      text:
        "Press + or - (or tap BET) to open the bet menu and choose your bet.\n" +
        "Press SPIN to play.",
    },
    { heading: "MAIN GAME INTERFACE" },
    { text: "MENU (top left) opens the settings." },
    { text: "? (top right) opens these rules." },
    { text: "The arrows above SPIN switch the spin speed: normal, turbo and hyper." },
    { text: "CREDIT shows your balance and BET your total bet." },
    {
      text:
        "SPIN starts a spin. AUTOPLAY opens the autoplay menu; press STOP to end " +
        "autoplay.",
    },
  ],
  [
    { heading: "SETTINGS MENU" },
    {
      text:
        "BATTERY SAVER - slows animations down to save battery\n" +
        "AMBIENT MUSIC - turns the game music on or off\n" +
        "SOUND FX - turns the game sounds on or off\n" +
        "INTRO SCREEN - shows the intro screen before the game starts\n" +
        "GAME HISTORY - shows your past rounds",
    },
    { heading: "INFORMATION SCREEN" },
    { text: "The arrows move between pages. The cross closes the rules." },
    { heading: "BET MENU" },
    {
      text:
        "Set the BET and the COIN VALUE, or step the TOTAL BET directly.\n" +
        `TOTAL BET = BET x COIN VALUE x ${BET_MULTIPLIER}.`,
    },
  ],
  [
    { heading: "AUTOPLAY" },
    { text: "Choose the number of spins with the slider, then press START AUTOPLAY." },
    {
      text:
        "TURBO SPIN and HYPER SPIN make the reels spin faster. Tick one, or " +
        "neither for normal speed.",
    },
    { text: "SKIP SCREENS skips the big win screens." },
    {
      text:
        "Autoplay stops when STOP is pressed, when FREE SPINS are won, or when the " +
        "balance is too low for the next spin.",
    },
  ],
];

export const RULES_PAGE_COUNT = 7;
