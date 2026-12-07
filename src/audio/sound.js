import { assetUrl } from "../utils/assetUrl.js";
import { SOUND_FILES, SOUND_MASTER } from "./soundConfig.js";
import { renderSynth } from "./synth.js";

/**
 * The game's sound, on the Web Audio API (no library). One shared instance:
 * `sound`.
 *
 *  sound.init(settings)      load every file (soundConfig.js); call once
 *  sound.setSettings(s)      { ambientMusic, soundFx } from the store
 *  sound.play(name)          a one-shot effect; returns a handle
 *  sound.loop(name)          a looping effect; returns a handle,
 *                            handle.stop() fades it out
 *  sound.duck(on)            music quieter (big win / congratulations)
 *
 * Browsers only allow sound after the player has touched the page: the
 * first tap / key unlocks it, and the music starts then. While the tab is
 * hidden everything is paused.
 */
function createSound() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const ctx = AudioContextClass ? new AudioContextClass() : null;
    const buffers = {};
    let settings = { ambientMusic: true, soundFx: true };
    let musicGain = null;
    let effectsGain = null;
    let musicSource = null;
    let ducked = false;
    let duckCount = 0;
    let unlocked = false;
    const live = new Set(); // playing loops, so a mute can stop them

    if (ctx) {
        musicGain = ctx.createGain();
        effectsGain = ctx.createGain();
        musicGain.connect(ctx.destination);
        effectsGain.connect(ctx.destination);
    }

    const ramp = (param, value, seconds = SOUND_MASTER.fadeSeconds) => {
        const now = ctx.currentTime;
        param.cancelScheduledValues(now);
        param.setValueAtTime(param.value, now);
        param.linearRampToValueAtTime(value, now + seconds);
    };

    const musicLevel = () =>
        settings.ambientMusic ? SOUND_MASTER.music * (ducked ? SOUND_MASTER.musicDuck : 1) : 0;
    const effectsLevel = () => (settings.soundFx ? SOUND_MASTER.effects : 0);

    async function load(name) {
        const { file, synth } = SOUND_FILES[name];
        try {
            if (synth) {
                buffers[name] = await renderSynth(synth, ctx.sampleRate);
                return;
            }
            const response = await fetch(assetUrl(`/assets/sound/${file}`));
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            buffers[name] = await ctx.decodeAudioData(await response.arrayBuffer());
        } catch (error) {
            console.warn(`[sound] could not load ${file ?? synth}:`, error.message ?? error);
        }
    }

    function startMusic() {
        if (!ctx || musicSource || !buffers.music || !unlocked) return;
        const source = ctx.createBufferSource();
        source.buffer = buffers.music;
        source.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = SOUND_FILES.music.volume;
        source.connect(gain).connect(musicGain);
        source.start();
        musicSource = source;
    }

    /**
     * plays buffer `name` into the effects bus; loop = keep going until
     * stop(). pitch: semitones up (+) or down (-), e.g. one step higher for
     * each scatter. volume: x the sound's own volume.
     */
    function start(name, loop, { pitch = 0, volume = 1 } = {}) {
        const handle = { stop() {}, setVolume() {} };
        // away: skipped (a suspended context would save it up and burst on return)
        if (!ctx || !buffers[name] || !settings.soundFx || away) return handle;
        const source = ctx.createBufferSource();
        source.buffer = buffers[name];
        source.loop = loop;
        if (pitch) source.playbackRate.value = 2 ** (pitch / 12);
        const gain = ctx.createGain();
        gain.gain.value = (SOUND_FILES[name].volume ?? 1) * volume;
        source.connect(gain).connect(effectsGain);
        source.start();
        const entry = { source, gain };
        live.add(entry);
        source.onended = () => live.delete(entry);
        // x the sound's own volume (e.g. a loop fading as reels land)
        handle.setVolume = (level, fade = 0.15) => {
            if (live.has(entry)) ramp(gain.gain, (SOUND_FILES[name].volume ?? 1) * volume * level, fade);
        };
        handle.stop = (fade = SOUND_MASTER.fadeSeconds) => {
            if (!live.has(entry)) return;
            live.delete(entry);
            ramp(gain.gain, 0, fade);
            source.stop(ctx.currentTime + fade + 0.02);
        };
        return handle;
    }

    // Browsers start audio only from a real player gesture, and not every
    // event counts (on phones a touch's pointerdown doesn't, its release
    // does). Every likely event tries; they are removed only once the audio
    // is really running. Capture phase, so the game canvas can't swallow them.
    const UNLOCK_EVENTS = ["pointerdown", "pointerup", "touchend", "mousedown", "click", "keydown"];
    const unlock = () => {
        if (!ctx || unlocked) return;
        away = false; // a tap / key means the player is here
        // Safari: playing a silent buffer inside the gesture is what unlocks it
        const silent = ctx.createBufferSource();
        silent.buffer = ctx.createBuffer(1, 1, 22050);
        silent.connect(ctx.destination);
        silent.start(0);
        ctx.resume().then(() => {
            if (ctx.state !== "running" || unlocked) return;
            unlocked = true;
            UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlock, true));
            console.log("[sound] audio unlocked");
            startMusic();
        });
    };
    UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, unlock, true));
    // some browsers allow audio from the start (or after an earlier visit):
    // whenever the engine is running, the music may start
    const onRunning = () => {
        if (!ctx || ctx.state !== "running" || document.hidden) return;
        if (away) {
            ctx.suspend(); // something resumed it while the game is away
            return;
        }
        if (!unlocked) {
            unlocked = true;
            UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlock, true));
        }
        startMusic();
    };
    if (ctx) ctx.onstatechange = onRunning;

    // The game away (another tab, another window or app, phone locked):
    // all sound pauses where it is, and carries on from there on return.
    // Sounds asked for while away are skipped, not saved up for later.
    let away = document.hidden; // opened in a background tab: away until shown
    const pause = () => {
        if (away) return;
        away = true;
        if (ctx && ctx.state === "running") ctx.suspend();
    };
    const resume = () => {
        if (!away || document.hidden) return;
        away = false;
        if (ctx && unlocked) ctx.resume();
    };
    document.addEventListener("visibilitychange", () => (document.hidden ? pause() : resume()));
    window.addEventListener("pagehide", pause);   // phones: app switched / page put away
    window.addEventListener("pageshow", resume);
    window.addEventListener("blur", pause);       // another window or app in front
    window.addEventListener("focus", resume);
    document.addEventListener("freeze", pause);   // Chrome freezing a background tab
    document.addEventListener("resume", resume);

    return {
        async init(initial) {
            if (initial) this.setSettings(initial);
            if (!ctx) {
                console.warn("[sound] this browser has no Web Audio: no sound");
                return;
            }
            await Promise.all(Object.keys(SOUND_FILES).map(load));
            const total = Object.keys(SOUND_FILES).length;
            const loaded = Object.keys(buffers).length;
            if (loaded < total) {
                console.warn(`[sound] only ${loaded} of ${total} sounds loaded. A new folder under ` +
                    "public/assets needs a dev server restart (Vite doesn't watch it).");
            } else {
                console.log(`[sound] ${loaded} sounds loaded`);
            }
            onRunning(); // already allowed: music now; otherwise on the first tap
            startMusic();
        },

        /** for checking from the console: sound.status() */
        status() {
            return {
                audio: ctx ? ctx.state : "not supported",
                unlocked,
                away,
                loaded: Object.keys(buffers),
                settings,
                music: Boolean(musicSource),
                musicVolume: musicGain?.gain.value,
                effectsVolume: effectsGain?.gain.value,
            };
        },

        setSettings({ ambientMusic, soundFx }) {
            settings = { ambientMusic, soundFx };
            if (!ctx) return;
            ramp(musicGain.gain, musicLevel());
            ramp(effectsGain.gain, effectsLevel());
            if (!soundFx) for (const entry of [...live]) entry.source.stop(), live.delete(entry);
        },

        play: (name, options) => start(name, false, options),
        loop: (name, options) => start(name, true, options),

        // several things can duck at once (a big win, an animal call):
        // the music comes back when the last of them is done
        duck(on) {
            duckCount = Math.max(0, duckCount + (on ? 1 : -1));
            ducked = duckCount > 0;
            if (ctx) ramp(musicGain.gain, musicLevel(), 0.4);
        },

        /** plays `name` with the music dipped while it sounds (e.g. an animal call) */
        playOverMusic(name, options) {
            const handle = start(name, false, options);
            const seconds = buffers[name]?.duration ?? 0;
            if (!seconds || !settings.soundFx) return handle;
            this.duck(true);
            setTimeout(() => this.duck(false), seconds * 1000);
            return handle;
        },
    };
}

export const sound = createSound();
