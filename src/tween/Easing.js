// Each easing takes progress t (0..1) and returns the eased progress
export const Easing = {
    linear: (t) => t,
    quadIn: (t) => t * t,
    quadOut: (t) => 1 - (1 - t) * (1 - t),
    cubicOut: (t) => 1 - Math.pow(1 - t, 3),
    sineInOut: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    // Damped spring: starts at rest, ends exactly at 1, and swings past the
    // end and back on the way (each swing smaller). wobbles = 1.5 gives:
    // past the end, back short of it, settle
    springOut: (wobbles = 1.5) => (t) =>
        1 - Math.cos(2 * Math.PI * wobbles * t) * (1 - t) * (1 - t),
    // speed changes evenly from v0 to v1 (any units): brakes smoothly from
    // one constant speed to another without a jolt
    velocity: (v0, v1) => (t) => (v0 * t + ((v1 - v0) * t * t) / 2) / ((v0 + v1) / 2),
    backOut: (amount = 0.5) => (t) => {
        t -= 1;
        return t * t * ((amount + 1) * t + amount) + 1;
    },
};