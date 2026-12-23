// Dates and numbers in the player's own language. The browser's formatters are kept once made: toLocaleDateString builds
// a new one on every call, and a page with a year of days on it asked for hundreds.
const made = new Map<string, Intl.DateTimeFormat>();
let numbers: Intl.NumberFormat | null = null;

export function formatDate(date: Date, options: Intl.DateTimeFormatOptions): string {
  const key = JSON.stringify(options);
  let format = made.get(key);
  if (!format) made.set(key, format = new Intl.DateTimeFormat(undefined, options));
  return format.format(date);
}

export function formatNumber(n: number): string {
  return (numbers ||= new Intl.NumberFormat()).format(n);
}
