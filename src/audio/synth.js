// Small sounds made in code (no file needed), rendered once at load into an
// AudioBuffer, so they play exactly like the sounds from files. Used for the
// moments that have no recorded sound yet (soundConfig.js: `synth: "..."`).
//
//   chime    a warm bell              shimmer  a quick rising sparkle
//   pop      a short bright pop       drop     a soft landing thump + glint
//   whoosh   air swooping in          whooshOut  air swooping away
//   riser    a magical build-up that ends on a bell
//   tick     a tiny dry tick

const NOTE = (semitones) => 523.25 * 2 ** (semitones / 12); // from C5

/** white noise source of `seconds` */
function noise(ctx, seconds) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    return source;
}

/** one decaying tone: freq, start time, length, peak, wave */
function tone(ctx, out, { freq, at = 0, length = 1, peak = 0.3, type = "sine", attack = 0.005, glideTo = null }) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, at + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.02);
}

/** bell: a few inharmonic partials, the high ones fading first */
function bell(ctx, out, freq, at, length, peak) {
    tone(ctx, out, { freq, at, length, peak });
    tone(ctx, out, { freq: freq * 2.01, at, length: length * 0.6, peak: peak * 0.45 });
    tone(ctx, out, { freq: freq * 2.76, at, length: length * 0.35, peak: peak * 0.25 });
    tone(ctx, out, { freq: freq * 5.4, at, length: length * 0.15, peak: peak * 0.12 });
}

/** filtered noise sweeping from `from` to `to` Hz */
function sweep(ctx, out, { from, to, at = 0, length, peak, q = 1.2 }) {
    const src = noise(ctx, length + 0.05);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + length * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    src.connect(filter).connect(gain).connect(out);
    src.start(at);
}

const SYNTHS = {
    chime: { length: 1.6, draw: (ctx, out) => bell(ctx, out, NOTE(7), 0, 1.5, 0.35) },
    shimmer: {
        length: 1.2,
        draw: (ctx, out) => {
            [0, 4, 7, 12, 16, 19].forEach((n, i) =>
                tone(ctx, out, { freq: NOTE(n + 12), at: i * 0.05, length: 0.7, peak: 0.12, type: "triangle" }));
            sweep(ctx, out, { from: 3000, to: 9000, length: 0.6, peak: 0.05, q: 4 });
        },
    },
    pop: {
        length: 0.35,
        draw: (ctx, out) => {
            tone(ctx, out, { freq: 1300, glideTo: 520, length: 0.12, peak: 0.4, type: "sine" });
            bell(ctx, out, NOTE(19), 0.02, 0.3, 0.12);
        },
    },
    drop: {
        length: 0.8,
        draw: (ctx, out) => {
            tone(ctx, out, { freq: 190, glideTo: 55, length: 0.28, peak: 0.55 });
            sweep(ctx, out, { from: 900, to: 200, length: 0.12, peak: 0.12 });
            bell(ctx, out, NOTE(24), 0.04, 0.6, 0.08);
        },
    },
    whoosh: { length: 0.45, draw: (ctx, out) => sweep(ctx, out, { from: 350, to: 3200, length: 0.4, peak: 0.35 }) },
    whooshOut: { length: 0.35, draw: (ctx, out) => sweep(ctx, out, { from: 2600, to: 300, length: 0.3, peak: 0.25 }) },
    riser: {
        length: 2.6,
        draw: (ctx, out) => {
            sweep(ctx, out, { from: 200, to: 6000, length: 1.5, peak: 0.25, q: 2 });
            tone(ctx, out, { freq: 110, glideTo: 440, length: 1.5, peak: 0.12, type: "triangle", attack: 1.2 });
            [0, 4, 7, 12].forEach((n, i) => bell(ctx, out, NOTE(n), 1.45 + i * 0.03, 1.1, 0.14));
        },
    },
    tick: { length: 0.08, draw: (ctx, out) => tone(ctx, out, { freq: 2400, length: 0.04, peak: 0.25, type: "square" }) },
};

export const synthNames = Object.keys(SYNTHS);

/** renders synth `name` once into an AudioBuffer at the game's sample rate */
export async function renderSynth(name, sampleRate) {
    const synth = SYNTHS[name];
    if (!synth) throw new Error(`unknown synth "${name}" (have: ${synthNames.join(", ")})`);
    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ctx = new OfflineCtx(2, Math.ceil(sampleRate * synth.length), sampleRate);
    // a soft limiter so stacked partials never clip
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 4;
    comp.connect(ctx.destination);
    synth.draw(ctx, comp);
    return ctx.startRendering();
}
