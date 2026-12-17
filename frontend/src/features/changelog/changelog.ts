// The changelog (the old web/js/changelog.js): each update with its number, release date and changes, shown from
// Settings > Help & Legal. A player who has played before is told once when an update they haven't heard about has
// been released. Same name and members as before.
//
// An update gathers every change made for it. Until it's released its date is null and nobody is told about it; at
// release, give it the date ("2027-01-15") and write its changes. A later update goes at the top of RELEASES.
// Until the new app ships, a change to RELEASES goes in web/js/changelog.js too (changelog.test.ts checks).

export interface Release {
  version: string;
  date: string | null;
  changes: string[];
}

const RELEASES: Release[] = [
  {
    version: "Schmoll Crossword Beta 2", date: "2026-12-17", changes: [
      "A new look: the campaign is now an island you can fly around, with an Atlas of every world and the Everbook for your shop, skills and pages",
      "Unlimited and online multiplayer are gone; a Daily Archive lets you replay any past daily for practice",
      "The Puzzle of the Week, 8 daily quests and 8 weekly quests, and a weekly leaderboard",
      "Friends: share a code and compare scores on the Leaderboard page",
      "A Builder for your own puzzles, shareable with a link",
      "Four secret worlds, each with its own boss, companion and corruption levels",
      "Every boss is fought in its own painted lair, with new intros and music",
      "New boss moves, with a counter for each, and the Magma Wyrm's ultimate",
      "New rewards: living boards, board shows, typing trails, moving fonts, and icons and banners that move",
      "Stats rebuilt, with a bigger puzzle stage and a streak card",
      "Sign in with Google to keep your progress across devices",
      "Faster loading and smoother play, and a hundred smaller fixes",
    ],
  },
];

const VERSION = RELEASES[0]!.version;
const KEY = "release";

// seen: the update this browser last heard about (null if none was ever saved)
const shouldPrompt = (seen: unknown, release: { version: string; date: string | null }, playedBefore: unknown): boolean =>
  !!(playedBefore && release.date && seen !== release.version);

const seenVersion = () => U.store.get<string | null>(KEY, null);
const markSeen = () => { if (RELEASES[0]!.date && seenVersion() !== VERSION) U.store.set(KEY, VERSION); };

// screens with no clock running; the note waits for one of them
const calm = () => /^#?(home|stats|settings)?$/.test(location.hash);

let asked = false;
async function offer(): Promise<void> {
  if (asked || !shouldPrompt(seenVersion(), RELEASES[0]!, window.SCHMOLL_RETURNING)) return;
  if (!calm()) { addEventListener("hashchange", offer, { once: true }); return; }
  asked = true;
  const open = await U.ask({ title: "An Update While You Were Away", yes: "Open Changelog", no: "Close", foot: VERSION });
  markSeen();
  if (open) Legal.open("changelog");
}

const day = (iso: string): string => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
};

function body(): HTMLElement[] {
  markSeen();
  return RELEASES.map(r => U.el("section", { class: "cl-release" },
    U.el("h3", {}, U.el("span", { class: "cl-version", text: r.version })),
    r.date ? U.el("time", { class: "cl-date", datetime: r.date, text: "Released " + day(r.date) }) : U.el("p", { class: "cl-date", text: "No Release Date Yet" }),
    r.changes.length ? U.el("ul", {}, ...r.changes.map(c => U.el("li", { text: c }))) : U.el("p", { text: "The changes will be listed here when the update is released." })));
}

export const changelog = { VERSION, RELEASES, shouldPrompt, offer, body };

/** A brand-new player starts on the released update, so there's nothing to catch them up on. Needs U. */
export function startChangelog(): void {
  if (!window.SCHMOLL_RETURNING) markSeen();
}
