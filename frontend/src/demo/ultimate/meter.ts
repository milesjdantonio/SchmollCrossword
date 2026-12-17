// Frame times, and a count of what is still scheduled, so "nothing keeps running afterwards" can be read off the page.
// Imported before the rest so it sees every frame request and timer asked for from then on.

const frames = new Set<number>(), timeouts = new Set<number>(), intervals = new Set<number>();
const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
const si = window.setInterval.bind(window), ci = window.clearInterval.bind(window);

window.requestAnimationFrame = callback => {
  const id = raf(time => { frames.delete(id); callback(time); });
  frames.add(id);
  return id;
};
window.cancelAnimationFrame = id => { frames.delete(id); caf(id); };
window.setTimeout = ((callback: (...a: unknown[]) => void, ms?: number, ...args: unknown[]) => {
  const id: number = st(() => { timeouts.delete(id); callback(...args); }, ms);
  timeouts.add(id);
  return id;
}) as typeof window.setTimeout;
window.clearTimeout = ((id: number) => { timeouts.delete(id); ct(id); }) as typeof window.clearTimeout;
window.setInterval = ((callback: () => void, ms?: number) => {
  const id: number = si(callback, ms);
  intervals.add(id);
  return id;
}) as typeof window.setInterval;
window.clearInterval = ((id: number) => { intervals.delete(id); ci(id); }) as typeof window.clearInterval;

export const pending = () => ({ frames: frames.size, timeouts: timeouts.size, intervals: intervals.size });

let times: number[] = [], last = 0;

export const meter = {
  reset() { times = []; last = 0; },
  tick(now: number) {
    if (last) times.push(now - last);
    last = now;
  },
  summary(): string {
    if (!times.length) return "No frames yet";
    const sorted = [...times].sort((a, b) => a - b);
    const average = times.reduce((a, b) => a + b, 0) / times.length;
    const slow = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))]!;
    return `Frames ${times.length}, average ${average.toFixed(1)} ms, slowest 1% ${slow.toFixed(1)} ms, worst ${sorted[sorted.length - 1]!.toFixed(1)} ms`;
  },
};
