/** How strong a full-screen flash may be right now (0 = leave it out): the game's own limit, shared by everything that flashes. */
export function flashNow(peak: number): number {
  const game = (window as unknown as { U?: { flash?(peak: number): number } }).U;
  return game?.flash ? game.flash(peak) : peak;
}
