// Puts rectangles on square pages, tallest first in rows.
export interface Item { w: number; h: number }
export interface Spot { page: number; x: number; y: number }

export function pack(items: readonly Item[], size: number, gap = 2): { spots: Spot[]; pages: { w: number; h: number }[] } {
  const spots: Spot[] = new Array(items.length);
  const rows: { page: number; y: number; h: number; x: number }[] = [];
  const pages: { w: number; h: number }[] = [];
  const order = items.map((_, i) => i).sort((a, b) => items[b]!.h - items[a]!.h);
  for (const i of order) {
    const w = items[i]!.w + gap, h = items[i]!.h + gap;
    // the lowest row it fits in without wasting much
    let row = rows.find(r => r.h >= h && r.h <= h * 1.5 + 32 && r.x + w <= size);
    if (!row) {
      let page = pages.findIndex(p => p.h + h <= size);
      if (page < 0) page = pages.push({ w: 0, h: 0 }) - 1;
      row = { page, y: pages[page]!.h, h, x: 0 };
      pages[page]!.h += h;
      rows.push(row);
    }
    spots[i] = { page: row.page, x: row.x, y: row.y };
    row.x += w;
    pages[row.page]!.w = Math.max(pages[row.page]!.w, row.x);
  }
  return { spots, pages };
}
