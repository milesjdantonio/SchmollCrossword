// Something that happens by chance on each frame, as often in a second at any frame rate (U.chance; in a test, or on a
// page without U, a plain chance).
export const chance = (p: number): boolean => {
  const u = (globalThis as { U?: { chance?: (p: number) => boolean } }).U;
  return u?.chance ? u.chance(p) : Math.random() < p;
};
