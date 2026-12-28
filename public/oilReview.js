// One continuous pass, with a short ease at both ends.
export function reviewFrame(progress) {
    const t = Math.max(0, Math.min(1, progress));
    const eased = t * t * (3 - 2 * t);
    return { clear: -0.07 + 1.99 * (0.45 * t + 0.55 * eased) };
}
