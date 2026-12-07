// Every sound in the game: which file plays for which moment, and how loud.
// Files are in public/assets/sound. Change a file here to re-point a moment.
// volume: 0..1 (on top of the music / effects master volume below).
// synth: a sound made in code (audio/synth.js) for moments with no recorded
// sound yet. Replace `synth: "chime"` with `file: "My Sound.wav"` to use a
// real file instead; nothing else changes.

export const SOUND_FILES = {
    music: { file: "Background.mp3", volume: 0.45, loop: true },   // ambient music, always on (setting: AMBIENT MUSIC)

    // reels
    spinStart: { file: "Reel Start.wav", volume: 0.6 },             // the spin button is pressed
    spinLoop: { file: "Reel.wav", volume: 0.35, loop: true },       // reels spinning, normal speed
    spinLoopFast: { file: "Reel Super fast.wav", volume: 0.35, loop: true }, // reels spinning, Turbo / Hyper
    anticipation: { file: "Reel fast.wav", volume: 0.55, loop: true },      // a reel slowing under the light (2 scatters landed)
    reelStop: { file: "Reel stop.wav", volume: 0.55 },              // each reel lands

    // wins
    winSmall: { file: "win.wav", volume: 0.7 },                     // a win under bet x 10 (alternates with winSmall2)
    winSmall2: { file: "win01.wav", volume: 0.7 },
    bigWin: { file: "Mega Win.mp3", volume: 0.85 },                 // a big win starts (NICE! and up, once)
    coins: { file: "Coin.wav", volume: 0.4, loop: true },           // while coins rain (big win, congratulations)
    congrats: { file: "Win.mp3", volume: 0.8 },                     // free spins total win popup

    // symbols (each landing reel)
    scatterLand: { synth: "chime", volume: 0.6 },                   // a scatter lands (one step higher each)
    wildLand: { file: "Wild.mp3", volume: 0.8 },                    // a wild is placed: lands on a reel, or falls in (Raining Wilds)
    multiplier: { synth: "pop", volume: 0.6 },                      // a 2X / 3X... pops (higher for bigger)
    wildDrop: { synth: "drop", volume: 0.45 },                      // Raining Wilds: the soft thump under the wild sound
    stickyMove: { synth: "whoosh", volume: 0.25 },                  // Sticky Wilds: a stuck wild moves to its new cell
    symbolWin: { synth: "tick", volume: 0.3 },                      // the winning symbols start animating
    // the animals' own sounds when they are part of a win (SYMBOL_SOUNDS)
    // (an animal win plays its call instead of the small win jingle, and the
    // music dips while it sounds)
    dragon: { file: "dragon-roar.mp3", volume: 1 },
    owl: { file: "Soft_owl_hoot_echoing.mp3", volume: 1 },
    whiteCat: { file: "CAT_1.mp3", volume: 0.85 },        // this file is louder than the others
    sphynxCat: { file: "CAT_HIT_LEVEL_FAIL.m4a", volume: 1 },
    pageFlip: { file: "Pageflipping.mp3", volume: 0.7 },            // the book opens; the rules turn a page

    // popups and buttons
    click: { file: "click.wav", volume: 4 },                        // any button (the file is very quiet, -52 dB: boosted)
    popupOpen: { synth: "whoosh", volume: 0.4 },                    // menu / rules / autoplay / bet / buy opens
    popupClose: { synth: "whooshOut", volume: 0.3 },                // ...and closes

    // features
    freeSpinsWon: { file: "Scatter.mp3", volume: 0.8 },             // all reels landed and free spins are won (natural or bought)
    featureSelect: { synth: "shimmer", volume: 0.6 },               // the Sticky / Raining cards appear
    featureChosen: { synth: "chime", volume: 0.6 },                 // a card is picked
    bookOpen: { synth: "riser", volume: 0.7 },                      // the book opens before the free spins
};

// symbol -> its sound when it wins. Highest paying first: when several win
// together only the first one listed here plays (no pile-up of animals).
export const SYMBOL_SOUNDS = {
    A: "dragon",    // Dragon
    B: "owl",       // Owl
    C: "whiteCat",  // White Cat
    D: "sphynxCat", // Cat (Sphynx)
};

export const SOUND_MASTER = {
    music: 1,           // master volume for the music
    effects: 1,         // master volume for everything else
    musicDuck: 0.3,     // music drops to this (x its volume) during big win / congratulations
    fadeSeconds: 0.25,  // loops and ducking fade this long
};
