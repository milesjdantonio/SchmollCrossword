// Quests: goals that give reward boxes. Eight a day and eight a week, the same for everyone, picked by the date from
// a bank built from families ("Fill In 4 Letter E's", "Fill In 5 Letter A's"...). Each place draws on its own part of
// the bank in turns. Someone who has cleared every campaign level gets no campaign quest. A box is marked given (and
// saved) the moment its quest is done, so a reload never gives it twice. Saved: schmoll.quests, schmoll.dayquests.
// A new quest goes in as a family or variant, and may only read what a win's info carries (game.js).
// Until the new app ships, web/js/quests.js holds the same bank: change both (quests.test.ts compares them).
/* eslint-disable @typescript-eslint/no-explicit-any -- a family's variants are tuples of its own choosing */
import { dayKey, weekKey } from "./score";

/** What a solve was, as game.js hands it to the win listeners. */
export interface Info {
  mode?: string; difficulty?: string; daily?: boolean; counted?: boolean; practice?: boolean; custom?: boolean;
  archive?: boolean; week?: unknown; date?: string; size: number; seconds: number; squares?: number; points?: number;
  mistakes?: number; checked?: number; revealed?: number; items?: number; letters?: string; answers?: string[];
  campaign?: { special?: string; stars: number; level?: number; boss?: boolean };
  campaignStats?: { boss?: unknown; used?: number; blocks: number; combo: number; closest: number; counters: number; hits: number };
  quests?: Moved[]; boxes?: number;
}

export interface Draft {
  text: string; target: number; hard?: number;
  add?: (i: Info) => unknown;
  set?: (i: Info, had: string[]) => string | null | undefined;
}
export interface Quest extends Draft { id: string; family: string; campaign: boolean; hard: number }
export interface Family { key: string; variants: any[][]; make: (...v: any[]) => Draft; ids?: string[] }

export interface Saved {
  v: number; picks: string[]; day?: string; week?: string;
  progress: Record<string, number>; sets: Record<string, string[]>; done: Record<string, boolean>; granted: Record<string, boolean>;
  bonus?: boolean; badge?: boolean; puzzle?: boolean;
}

export interface Moved { id: string; scope: string; text: string; n: number; target: number; done: boolean; reward: string | null; badge?: string }


const VERSION = 3;                       // (an older save, from the fixed lists, is started over)
const COUNT = 8;                                         // quests a day, and a week

// ---- what a solve was (info: game.js checkForWin; campaignStats: campaign.js onWin) ----
const isDaily = (i: Info) => (i.mode === "daily" && i.counted !== false && !i.practice) || (i.daily && i.counted !== false);
const isBoss = (i: Info) => !!(i.daily && i.campaign && i.campaign!.special === "daily" && i.counted !== false);
// today's daily this solve was: "easy", "medium", "hard", "challenge", "boss" (or null)
const kindOf = (i: Info): string | null | undefined => (isBoss(i) ? "boss" : isDaily(i) && i.mode === "daily" ? i.difficulty : null);
const isLevel = (i: Info) => !!(i.campaign && !i.campaign!.special);
const fight = (i: Info): any => (i.campaignStats && i.campaignStats.boss && i.campaignStats.used !== undefined ? i.campaignStats : null);
const answers = (i: Info) => i.answers || [];
const world = () => (Worlds.current ? Worlds.current.id : null);
const today = () => dayKey(new Date());
const noHelp = (i: Info) => !i.checked && !i.revealed;
const weekday = (i: Info) => new Date(i.date + "T12:00").getDay();       // (of an archive puzzle's date)

// ---- words for the quests' names ----
const GRIDS = ["easy", "medium", "hard", "challenge"], KINDS = [...GRIDS, "boss"];
const NAME: Record<string, string> = { easy: "Easy", medium: "Medium", hard: "Hard", challenge: "Challenge", boss: "Boss" };
const a = (k: string) => (k === "easy" ? "an " : "a ") + NAME[k];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const some = (n: number, one: string, many: string) => (n === 1 ? one : `${n} ${many}`);
const list = (names: string[]) => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
// the worlds anyone can put on (the secret ones are earned, so no quest asks for one)
const LOOKS: Record<string, string> = { paper: "Notebook", space: "Deep Space", garden: "Garden", arcade: "Neon Arcade", snow: "Snow Day", squirrel: "Acorn Woods",
    ocean: "Coral Reef", candy: "Candy Hills", library: "Haunted Library", volcano: "Volcano Island", sky: "Sky Kingdom", desert: "Desert Caravan",
    robot: "Robot Factory", carnival: "Big Top Carnival", rain: "Rainy City", classic: "Classic" };
const IDS = Object.keys(LOOKS);

// ---- the bank: families of quests, one quest for each of a family's variants ----
const cross = (...lists: any[][]) => lists.reduce<any[][]>((all, l) => all.flatMap(v => l.map(x => [...v, x])), [[]]);
const one = (values: any[]) => values.map(v => [v]);
const choose = (values: any[], n: number): any[][] => (n === 0 ? [[]] : values.flatMap((v, i) => choose(values.slice(i + 1), n - 1).map(rest => [v, ...rest])));
const range = (from: number, to: number, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
// each letter (or pair of letters) with the targets its share of the grid allows
const shares = (names: any[], per: Record<string, number>, times: number[], least = 2) => names.flatMap(x => [...new Set(times.map(k => Math.max(least, Math.round(([] as string[]).concat(x).reduce((sum, l) => sum + per[l]!, 0) * k))))].map(n => [x, n]));
const count = (target: number, text: string, test: (i: Info) => unknown, hard?: number): Draft => ({ text, target, hard, add: i => (test(i) ? 1 : 0) });
const total = (target: number, text: string, amount: (i: Info) => any, hard?: number): Draft => ({ text, target, hard, add: i => amount(i) || 0 });
const distinct = (target: number, text: string, value: (i: Info) => string | null | undefined, hard?: number): Draft => ({ text, target, hard, set: value });
const fam = (key: string, variants: any[][], make: (...v: any[]) => Draft): Family => ({ key, variants, make });

// letters in a solve's answers
const lettersIn = (i: Info, x: string) => (i.letters || "").split(x).length - 1;                // (squares, so a crossing counts once)
const starting = (i: Info, x: string) => answers(i).filter(w => w.startsWith(x)).length;
const ending = (i: Info, x: string) => answers(i).filter(w => w.endsWith(x)).length;
const vowelStarts = (i: Info) => answers(i).filter(w => "AEIOU".includes(w[0]!)).length;
const longOnes = (i: Info, n: number) => answers(i).filter(w => w.length >= n).length;
const COMMON = ["E", "A", "O", "R", "S", "T", "I", "L", "N"], RARE = ["K", "W", "V", "F", "G", "H", "B", "Y", "P", "M", "C", "D"];
// how many of each a puzzle holds on average (counted over the shipped dailies): squares with the letter, and answers
// starting and ending with it. A day's targets are a puzzle or three's worth, a week's six to twelve
const SQUARES = { E: 4.9, A: 3.2, S: 3, R: 2.2, T: 2.1, O: 2, L: 1.6, N: 1.5, I: 1.4, G: 0.71, H: 0.6, B: 0.47, Y: 0.58, W: 0.43, V: 0.37, K: 0.32, F: 0.3 };
const STARTS = { S: 1.8, A: 1.76, T: 0.91, P: 0.63, D: 0.6, B: 0.5, M: 0.43, C: 0.4 };
const ENDS = { E: 2.76, S: 2.54, T: 1.34, D: 1.08, R: 0.83, Y: 0.63 };
const DAY_SHARE = [1.4, 2.1, 2.8], WEEK_SHARE = [6, 9, 12];

// one solve a day of each daily: a daily quest never asks for more of them than there are
const DAY: Record<string, Family[]> = {
    today: [
        fam("one", one(KINDS), k => count(1, k === "boss" ? "Beat Today's Boss" : `Solve Today's ${NAME[k]}`, i => kindOf(i) === k, k === "boss" ? 4 : GRIDS.indexOf(k) < 2 ? 1 : 3)),
        fam("two", choose(KINDS, 2), (x, y) => distinct(2, `Solve Today's ${NAME[x]} and ${NAME[y]}`, i => ([x, y].includes(kindOf(i)) ? kindOf(i) : null), 2)),
        fam("three", choose(KINDS, 3), (...ks) => distinct(3, `Solve Today's ${list(ks.map(k => NAME[k]))}`, i => (ks.includes(kindOf(i)) ? kindOf(i) : null), 3)),
        fam("count", one(range(2, 5)), n => count(n, `Solve ${n} Dailies`, isDaily, n - 1)),
        fam("squares", one(range(40, 100, 10)), n => total(n, `Fill In ${n} Squares in Today's Dailies`, i => (isDaily(i) ? i.squares : 0), 2)),
        fam("words", one(range(15, 45, 5)), n => total(n, `Solve ${n} Answers in Today's Dailies`, i => (isDaily(i) ? answers(i).length : 0), 2))
    ],
    speed: [
        fam("easy", one([60, 75, 90, 105, 120, 150, 180]), t => count(1, `Solve Today's Easy in Under ${clock(t)}`, i => kindOf(i) === "easy" && i.seconds < t, t < 90 ? 3 : 2)),
        fam("medium", one([90, 105, 120, 150, 180, 210, 240]), t => count(1, `Solve Today's Medium in Under ${clock(t)}`, i => kindOf(i) === "medium" && i.seconds < t, t < 150 ? 3 : 2)),
        fam("hard", one([150, 180, 210, 240, 300, 360]), t => count(1, `Solve Today's Hard in Under ${clock(t)}`, i => kindOf(i) === "hard" && i.seconds < t, t < 240 ? 4 : 3)),
        fam("challenge", one([300, 360, 420, 480, 600, 720]), t => count(1, `Solve Today's Challenge in Under ${clock(t)}`, i => kindOf(i) === "challenge" && i.seconds < t, t < 480 ? 4 : 3)),
        fam("boss", one([120, 150, 180, 240, 300]), t => count(1, `Beat Today's Boss in Under ${clock(t)}`, i => kindOf(i) === "boss" && i.seconds < t, 4)),
        fam("any", one([60, 75, 90, 105, 120, 150, 180]), t => count(1, `Solve a Puzzle in Under ${clock(t)}`, i => i.seconds < t, t < 90 ? 3 : 1)),
        fam("several", cross([2, 3], [120, 150, 180, 240]), (n, t) => count(n, `Solve ${n} Puzzles in Under ${clock(t)} Each`, i => i.seconds < t, 3)),
        fam("small", one([70, 80, 100, 110, 135, 165]), t => count(1, `Solve a 5×5 in Under ${clock(t)}`, i => i.size === 5 && i.seconds < t, t < 100 ? 3 : 2)),
        fam("pair", cross(choose(GRIDS.slice(0, 3), 2), [150, 180, 240, 300]), ([x, y], t) => distinct(2, `${NAME[x]} and ${NAME[y]} Today, Under ${clock(t)} Each`, i => ([x, y].includes(kindOf(i)) && i.seconds < t ? kindOf(i) : null), 3))
    ],
    accuracy: [
        fam("clean", one(KINDS), k => count(1, `${k === "boss" ? "Beat Today's Boss" : `Solve Today's ${NAME[k]}`} Without a Wrong Letter`, i => kindOf(i) === k && !i.mistakes, 3)),
        fam("few", cross(GRIDS, [1, 2, 3]), (k, n) => count(1, `Solve Today's ${NAME[k]} With Under ${n + 1} Wrong Letters`, i => kindOf(i) === k && (i.mistakes || 0) <= n, 2)),
        fam("nohelp", one(KINDS), k => count(1, `${k === "boss" ? "Beat Today's Boss" : `Solve Today's ${NAME[k]}`} Without Check or Reveal`, i => kindOf(i) === k && noHelp(i), 2)),
        fam("noreveal", one(KINDS), k => count(1, `${k === "boss" ? "Beat Today's Boss" : `Solve Today's ${NAME[k]}`} Without Revealing`, i => kindOf(i) === k && !i.revealed, 1)),
        fam("cleans", one(range(1, 4)), n => count(n, `Solve ${some(n, "a Puzzle", "Puzzles")} Without a Wrong Letter`, i => !i.mistakes, Math.min(4, n + 1))),
        fam("nearly", one(range(2, 5)), n => count(n, `Solve ${n} Puzzles With 2 Wrong Letters at Most`, i => (i.mistakes || 0) <= 2, 2)),
        fam("pure", one(range(2, 5)), n => count(n, `Solve ${n} Dailies Without Check or Reveal`, i => isDaily(i) && noHelp(i), n - 1)),
        fam("sharp", one([105, 135, 180, 240, 300]), t => count(1, `Solve in Under ${clock(t)} With No Wrong Letters`, i => !i.mistakes && i.seconds < t, 3)),
        fam("bothclean", choose(KINDS, 2), (x, y) => distinct(2, `${NAME[x]} and ${NAME[y]} Today, No Wrong Letters`, i => ([x, y].includes(kindOf(i)) && !i.mistakes ? kindOf(i) : null), 4)),
        fam("bothpure", choose(KINDS, 2), (x, y) => distinct(2, `${NAME[x]} and ${NAME[y]} Today, No Help`, i => ([x, y].includes(kindOf(i)) && noHelp(i) ? kindOf(i) : null), 3)),
        fam("quickclean", [...cross(["easy"], [120, 150, 180]), ...cross(["medium"], [180, 240]), ...cross(["hard"], [300, 360]), ...cross(["challenge"], [600, 720])],
            (k, t) => count(1, `Clean ${NAME[k]} Daily in Under ${clock(t)}`, i => kindOf(i) === k && !i.mistakes && i.seconds < t, 4))
    ],
    look: [
        fam("any", one(IDS), w => count(1, `Solve a Puzzle in the ${LOOKS[w]} World`, () => world() === w, 1)),
        fam("daily", one(IDS), w => count(1, `Solve a Daily in the ${LOOKS[w]} World`, i => isDaily(i) && world() === w, 1)),
        fam("two", one(IDS), w => count(2, `Solve 2 Puzzles in the ${LOOKS[w]} World`, () => world() === w, 2)),
        fam("today", cross(IDS, GRIDS), (w, k) => count(1, `Solve Today's ${NAME[k]} in the ${LOOKS[w]} World`, i => kindOf(i) === k && world() === w, 2)),
        fam("pure", one(IDS), w => count(1, `A Daily With No Help in the ${LOOKS[w]} World`, i => isDaily(i) && noHelp(i) && world() === w, 2)),
        fam("quick", cross(IDS, [120, 180, 240]), (w, t) => count(1, `Under ${clock(t)} in the ${LOOKS[w]} World`, i => i.seconds < t && world() === w, 2)),
        fam("clean", one(IDS), w => count(1, `A Clean Solve in the ${LOOKS[w]} World`, i => !i.mistakes && world() === w, 3)),
        fam("tour", one(range(2, 5)), n => distinct(n, `Solve Puzzles in ${n} Different Worlds`, world, n - 1))
    ],
    words: [
        fam("letter", shares(COMMON, SQUARES, DAY_SHARE), (x, n) => total(n, `Fill In ${n} Letter ${x}'s`, i => lettersIn(i, x), n > 6 ? 2 : 1)),
        fam("rare", one(RARE), x => total(1, `Solve an Answer With the Letter ${x}`, i => Math.min(1, lettersIn(i, x)), 1)),
        fam("start", shares(Object.keys(STARTS), STARTS, DAY_SHARE), (x, n) => total(n, `Solve ${n} Answers Starting With ${x}`, i => starting(i, x), 2)),
        fam("end", shares(Object.keys(ENDS), ENDS, DAY_SHARE), (x, n) => total(n, `Solve ${n} Answers Ending in ${x}`, i => ending(i, x), 2)),
        fam("vowel", one(range(3, 8)), n => total(n, `Solve ${n} Answers Starting With a Vowel`, vowelStarts, 2)),
        fam("long", [...cross([5], [8, 12, 16, 20]), ...cross([6], [2, 3])], (len, n) => total(n, `Solve ${n} Answers of ${len} Letters or More`, i => longOnes(i, len), 2)),
        fam("total", one(range(18, 45, 3)), n => total(n, `Solve ${n} Answers`, i => answers(i).length, n > 30 ? 3 : 2)),
        fam("either", shares(choose(COMMON, 2), SQUARES, DAY_SHARE), ([x, y], n) => total(n, `Fill In ${n} Letters That Are ${x} or ${y}`, i => lettersIn(i, x) + lettersIn(i, y), n > 12 ? 2 : 1))
    ],
    archive: [
        fam("count", one(range(1, 4)), n => count(n, `Solve ${some(n, "a Puzzle", "Puzzles")} From the Archive`, i => i.archive, Math.min(3, n))),
        fam("kind", cross(GRIDS, [1, 2]), (k, n) => count(n, n === 1 ? `Solve ${a(k)} From the Archive` : `Solve 2 ${NAME[k]} Puzzles From the Archive`, i => i.archive && i.difficulty === k, n + 1)),
        fam("weekday", one(range(0, 6)), d => count(1, `Solve a ${WEEKDAYS[d]} From the Archive`, i => i.archive && weekday(i) === d, 1)),
        fam("quick", one([90, 120, 150, 180, 240, 300]), t => count(1, `Solve an Archive Puzzle in Under ${clock(t)}`, i => i.archive && i.seconds < t, 2)),
        fam("clean", one(range(1, 4)), n => count(n, `${some(n, "An Archive Solve", "Archive Solves")} With No Wrong Letters`, i => i.archive && !i.mistakes, Math.min(4, n + 1))),
        fam("pure", one(range(1, 4)), n => count(n, `${some(n, "An Archive Solve", "Archive Solves")} Without Check or Reveal`, i => i.archive && noHelp(i), n)),
        fam("dated", cross(range(0, 6), GRIDS), (d, k) => count(1, `Solve a ${WEEKDAYS[d]} ${NAME[k]} From the Archive`, i => i.archive && i.difficulty === k && weekday(i) === d, 2)),
        fam("look", one(IDS), w => count(1, `An Archive Solve in the ${LOOKS[w]} World`, i => i.archive && world() === w, 1))
    ],
    campaign: [
        fam("levels", one(range(1, 5)), n => count(n, `Clear ${some(n, "a Campaign Level", "Campaign Levels")}`, isLevel, Math.min(4, n))),
        fam("stars", one([3, 5, 6, 8, 9, 12]), n => total(n, `Earn ${n} Stars in the Campaign`, i => (isLevel(i) ? i.campaign!.stars : 0), n > 6 ? 3 : 2)),
        fam("three", one(range(1, 4)), n => count(n, `Get 3 Stars on ${some(n, "a Level", "Levels")}`, i => isLevel(i) && i.campaign!.stars >= 3, Math.min(4, n + 1))),
        fam("quick", one([60, 90, 120, 180, 240]), t => count(1, `Clear a Level in Under ${clock(t)}`, i => isLevel(i) && i.seconds < t, t < 120 ? 3 : 2)),
        fam("clean", one(range(1, 4)), n => count(n, `Clear ${some(n, "a Level", "Levels")} With No Wrong Letters`, i => isLevel(i) && !i.mistakes, Math.min(4, n + 1))),
        fam("bare", one(range(1, 4)), n => count(n, `Clear ${some(n, "a Level", "Levels")} Without Items`, i => isLevel(i) && !i.items, n)),
        fam("number", one(range(1, 4)), n => count(1, `Clear a Level ${n} in Any World`, i => isLevel(i) && i.campaign!.level === n, 2)),
        fam("boss", [[1, 1], [1, 2], [1, 3], [2, 1]], (n, s) => count(n, n === 2 ? "Beat 2 Campaign Bosses" : s === 1 ? "Beat a Campaign Boss" : `Beat a Campaign Boss With ${s} Stars`, i => isLevel(i) && i.campaign!.boss && i.campaign!.stars >= s, 3 + (s > 1 ? 1 : 0)))
    ],
    // any boss fight: a campaign boss or the day's
    boss: [
        fam("win", one(range(1, 3)), n => count(n, `Win ${some(n, "a Boss Fight", "Boss Fights")}`, i => fight(i), n + 1)),
        fam("block", one(range(1, 5)), n => total(n, `Block ${some(n, "a Boss Attack", "Boss Attacks")} and Win`, i => fight(i) && fight(i).blocks, Math.min(4, n))),
        fam("combo", one(range(2, 4)), n => count(1, `Win a Fight With a ×${n} Combo`, i => fight(i) && fight(i).combo >= n, n)),
        fam("ahead", one([85, 75, 65, 60, 50]), p => count(1, `Win a Fight With the Boss Under ${p}%`, i => fight(i) && fight(i).closest < p / 100, p < 65 ? 4 : 2)),
        fam("quick", one([90, 120, 150, 180, 240, 300]), t => count(1, `Win a Boss Fight in Under ${clock(t)}`, i => fight(i) && i.seconds < t, 3)),
        fam("powers", one(range(1, 4)), n => total(n, `Use ${some(n, "an Ability", "Abilities")} in a Winning Fight`, i => fight(i) && fight(i).used, 2)),
        fam("unhurt", one(range(1, 4)), n => count(1, `Win While at Most ${some(n, "1 Attack Lands", "Attacks Land")}`, i => fight(i) && fight(i).hits <= n, n < 3 ? 4 : 3)),
        fam("tidy", one([1, 3, 5, 8]), n => count(1, `Win a Fight With Under ${n + 1} Wrong Letters`, i => fight(i) && (i.mistakes || 0) <= n, 3))
    ],
    // stands in for the campaign's quest once every level is cleared
    late: [
        fam("solves", one(range(3, 8)), n => count(n, `Solve ${n} Puzzles`, () => true, n > 5 ? 3 : 2)),
        fam("minutes", one([10, 15, 20, 25, 30]), n => total(n, `Spend ${n} Minutes on Puzzles You Solve`, i => Math.max(1, Math.round(i.seconds / 60)), 2)),
        fam("squares", one(range(100, 300, 25)), n => total(n, `Fill In ${n} Squares`, i => i.squares, n > 200 ? 3 : 2)),
        fam("big", one(range(1, 4)), n => count(n, `Solve ${some(n, "a Grid", "Grids")} Bigger Than 5×5`, i => i.size > 5, Math.min(4, n + 1))),
        fam("minis", one(range(3, 7)), n => count(n, `Solve ${n} 5×5 Puzzles`, i => i.size === 5, 2)),
        fam("rival", one([2, 3, 4, 5]), s => (s < 4 ? count(1, `Beat Today's Boss With ${s} Stars`, i => isBoss(i) && i.campaign!.stars >= s, s + 1)
            : count(1, s === 4 ? "Beat Today's Boss Using No Abilities" : "Beat Today's Boss and Block an Attack", i => isBoss(i) && fight(i) && (s === 4 ? !fight(i).used : fight(i).blocks > 0), 4)))
    ]
};

const WEEK: Record<string, Family[]> = {
    dailies: [
        fam("count", one([7, 9, 10, 12, 14, 16, 18, 20]), n => count(n, `Solve ${n} Dailies`, isDaily)),
        fam("days", one(range(3, 6)), n => distinct(n, `Solve a Daily on ${n} Different Days`, i => (isDaily(i) ? today() : null))),
        fam("kind", cross(GRIDS, range(2, 5)), (k, n) => count(n, `Solve ${n} ${NAME[k]} Dailies`, i => kindOf(i) === k)),
        fam("bossdays", one(range(2, 5)), n => distinct(n, `Beat Today's Boss on ${n} Days`, i => (isBoss(i) ? today() : null))),
        fam("kinds", one(range(3, 5)), n => distinct(n, n === 5 ? "Solve All Five Kinds of Daily" : `Solve ${n} Kinds of Daily`, kindOf)),
        fam("points", one(range(800, 2500, 100)), n => total(n, `Earn ${n} Points From Dailies`, i => (isDaily(i) ? i.points : 0))),
        fam("squares", one(range(150, 450, 25)), n => total(n, `Fill In ${n} Squares in Dailies`, i => (isDaily(i) ? i.squares : 0)))
    ],
    speed: [
        fam("dailies", cross([3, 4, 5, 6], [120, 150, 180, 240, 300]), (n, t) => count(n, `Solve ${n} Dailies in Under ${clock(t)} Each`, i => isDaily(i) && i.seconds < t)),
        fam("kind", [...cross(["easy"], [2, 3, 4], [90, 120]), ...cross(["medium"], [2, 3, 4], [150, 180]), ...cross(["hard"], [2, 3], [240, 300]), ...cross(["challenge"], [2, 3], [480, 600])],
            (k, n, t) => count(n, `Solve ${n} ${NAME[k]} Dailies in Under ${clock(t)}`, i => kindOf(i) === k && i.seconds < t)),
        fam("best", [...cross(["easy"], [50, 60, 70]), ...cross(["medium"], [75, 90, 105]), ...cross(["hard"], [135, 150, 180]), ...cross(["challenge"], [270, 300, 360])],
            (k, t) => count(1, `Solve ${a(k)} Daily in Under ${clock(t)}`, i => kindOf(i) === k && i.seconds < t)),
        fam("small", cross([4, 6, 8], [90, 120, 150]), (n, t) => count(n, `Solve ${n} 5×5s in Under ${clock(t)}`, i => i.size === 5 && i.seconds < t)),
        fam("archive", cross([3, 4, 5], [120, 150, 180]), (n, t) => count(n, `Solve ${n} Archive Puzzles Under ${clock(t)}`, i => i.archive && i.seconds < t)),
        fam("boss", cross([2, 3], [150, 180, 240]), (n, t) => count(n, `Beat ${n} Bosses in Under ${clock(t)}`, i => fight(i) && i.seconds < t))
    ],
    accuracy: [
        fam("clean", one(range(5, 12)), n => count(n, `Solve ${n} Puzzles Without a Wrong Letter`, i => !i.mistakes)),
        fam("pure", one(range(6, 13)), n => count(n, `Solve ${n} Dailies Without Check or Reveal`, i => isDaily(i) && noHelp(i))),
        fam("kindpure", cross(GRIDS, [2, 3, 4]), (k, n) => count(n, `Solve ${n} ${NAME[k]} Dailies With No Help`, i => kindOf(i) === k && noHelp(i))),
        fam("kindclean", cross(GRIDS, [2, 3]), (k, n) => count(n, `Solve ${n} ${NAME[k]} Dailies With No Mistakes`, i => kindOf(i) === k && !i.mistakes)),
        fam("nearly", one(range(5, 14)), n => count(n, `Solve ${n} Puzzles With 3 Wrong Letters at Most`, i => (i.mistakes || 0) <= 3)),
        fam("sharp", cross([2, 3, 4], [150, 240]), (n, t) => count(n, `${n} Clean Solves in Under ${clock(t)} Each`, i => !i.mistakes && i.seconds < t))
    ],
    look: [
        fam("any", cross(IDS, [3, 5]), (w, n) => count(n, `Solve ${n} Puzzles in the ${LOOKS[w]} World`, () => world() === w)),
        fam("daily", cross(IDS, [3, 4]), (w, n) => count(n, `Solve ${n} Dailies in the ${LOOKS[w]} World`, i => isDaily(i) && world() === w)),
        fam("clean", cross(IDS, [2, 3]), (w, n) => count(n, `${n} Clean Solves in the ${LOOKS[w]} World`, i => !i.mistakes && world() === w)),
        fam("words", cross(IDS, [40, 60]), (w, n) => total(n, `Solve ${n} Answers in the ${LOOKS[w]} World`, i => (world() === w ? answers(i).length : 0))),
        fam("tour", one(range(6, 11)), n => distinct(n, `Solve Puzzles in ${n} Different Worlds`, world)),
        fam("dailytour", one(range(3, 7)), n => distinct(n, `Solve Dailies in ${n} Different Worlds`, i => (isDaily(i) ? world() : null))),
        fam("kind", cross(IDS, GRIDS), (w, k) => count(2, `2 ${NAME[k]} Dailies in the ${LOOKS[w]} World`, i => kindOf(i) === k && world() === w)),
        fam("archive", cross(IDS, [3, 5]), (w, n) => count(n, `${n} Archive Solves in the ${LOOKS[w]} World`, i => i.archive && world() === w))
    ],
    words: [
        fam("letter", shares(COMMON, SQUARES, WEEK_SHARE, 3), (x, n) => total(n, `Fill In ${n} Letter ${x}'s`, i => lettersIn(i, x))),
        fam("rare", shares(RARE.slice(0, 8), SQUARES, WEEK_SHARE, 3), (x, n) => total(n, `Fill In ${n} Letter ${x}'s`, i => lettersIn(i, x))),
        fam("start", shares(Object.keys(STARTS), STARTS, WEEK_SHARE, 3), (x, n) => total(n, `Solve ${n} Answers Starting With ${x}`, i => starting(i, x))),
        fam("end", shares(Object.keys(ENDS), ENDS, WEEK_SHARE, 3), (x, n) => total(n, `Solve ${n} Answers Ending in ${x}`, i => ending(i, x))),
        fam("long", [...cross([5], [40, 50, 60, 70]), ...cross([6], [6, 8])], (len, n) => total(n, `Solve ${n} Answers of ${len} Letters or More`, i => longOnes(i, len))),
        fam("total", one(range(80, 180, 20)), n => total(n, `Solve ${n} Answers`, i => answers(i).length)),
        fam("either", shares(choose(COMMON, 2), SQUARES, WEEK_SHARE, 3), ([x, y], n) => total(n, `Fill In ${n} Letters That Are ${x} or ${y}`, i => lettersIn(i, x) + lettersIn(i, y)))
    ],
    archive: [
        fam("count", one(range(5, 13)), n => count(n, `Solve ${n} Puzzles From the Archive`, i => i.archive)),
        fam("kind", cross(GRIDS, [3, 4, 5]), (k, n) => count(n, `Solve ${n} ${NAME[k]} Puzzles From the Archive`, i => i.archive && i.difficulty === k)),
        fam("weekdays", one(range(3, 7)), n => distinct(n, `Archive Puzzles From ${n} Different Weekdays`, i => (i.archive ? String(weekday(i)) : null))),
        fam("dated", cross(range(0, 6), [2, 3, 4]), (d, n) => count(n, `Solve ${n} ${WEEKDAYS[d]} Puzzles From the Archive`, i => i.archive && weekday(i) === d)),
        fam("clean", one(range(5, 9)), n => count(n, `${n} Archive Solves With No Wrong Letters`, i => i.archive && !i.mistakes)),
        fam("pure", one(range(5, 10)), n => count(n, `${n} Archive Solves Without Check or Reveal`, i => i.archive && noHelp(i))),
        fam("weekly", [["plain"], ["reveal"], ["help"], ["20"], ["30"]], v => count(1, v === "plain" ? "Solve the Puzzle of the Week" : v === "reveal" ? "Solve the Puzzle of the Week, No Reveals"
            : v === "help" ? "Solve the Puzzle of the Week With No Help" : `Solve the Puzzle of the Week in ${v} Minutes`,
            i => i.week && i.counted && (v === "plain" || (v === "reveal" ? !i.revealed : v === "help" ? noHelp(i) : i.seconds < Number(v) * 60))))
    ],
    campaign: [
        fam("levels", one([7, 8, 10, 12, 15, 18]), n => count(n, `Clear ${n} Campaign Levels`, isLevel)),
        fam("stars", one([14, 16, 18, 20, 24, 28]), n => total(n, `Earn ${n} Stars in the Campaign`, i => (isLevel(i) ? i.campaign!.stars : 0))),
        fam("three", one(range(5, 9)), n => count(n, `Get 3 Stars on ${n} Levels`, i => isLevel(i) && i.campaign!.stars >= 3)),
        fam("bosses", one(range(3, 5)), n => count(n, `Beat ${some(n, "a Campaign Boss", "Campaign Bosses")}`, i => isLevel(i) && i.campaign!.boss)),
        fam("clean", one(range(5, 10)), n => count(n, `Clear ${n} Levels With No Wrong Letters`, i => isLevel(i) && !i.mistakes)),
        fam("bare", one(range(5, 10)), n => count(n, `Clear ${n} Levels Without Items`, i => isLevel(i) && !i.items)),
        fam("quick", cross([3, 5], [120, 180, 240]), (n, t) => count(n, `Clear ${n} Levels in Under ${clock(t)} Each`, i => isLevel(i) && i.seconds < t))
    ],
    boss: [
        fam("wins", one(range(4, 9)), n => count(n, `Win ${n} Boss Fights`, i => fight(i))),
        fam("block", one([5, 8, 10, 12, 15]), n => total(n, `Block ${n} Attacks in Fights You Win`, i => fight(i) && fight(i).blocks)),
        fam("counter", one(range(2, 5)), n => total(n, `Turn ${n} Attacks Back in Fights You Win`, i => fight(i) && fight(i).counters)),
        fam("combo", cross([3, 4], [2, 3]), (c, n) => count(n, `Win ${n} Fights With a ×${c} Combo`, i => fight(i) && fight(i).combo >= c)),
        fam("ahead", cross([2, 3, 4], [75, 60]), (n, p) => count(n, `Win ${n} Fights With the Boss Under ${p}%`, i => fight(i) && fight(i).closest < p / 100)),
        fam("powers", one([4, 5, 6, 8, 10, 12]), n => total(n, `Use ${n} Abilities in Fights You Win`, i => fight(i) && fight(i).used)),
        fam("bare", one(range(1, 3)), n => count(n, `Win ${some(n, "a Fight", "Fights")} Without Abilities or Items`, i => fight(i) && !fight(i).used))
    ],
    late: [
        fam("solves", one([12, 15, 18, 20, 25]), n => count(n, `Solve ${n} Puzzles`, () => true)),
        fam("minutes", one([45, 60, 75, 90, 120]), n => total(n, `Spend ${n} Minutes on Puzzles You Solve`, i => Math.max(1, Math.round(i.seconds / 60)))),
        fam("squares", one([400, 500, 600, 700, 800]), n => total(n, `Fill In ${n} Squares`, i => i.squares)),
        fam("big", one(range(5, 10)), n => count(n, `Solve ${n} Grids Bigger Than 5×5`, i => i.size > 5)),
        fam("mix", cross([4, 6], [3, 5]), (d, x) => distinct(d + x, `Solve ${d} Dailies and ${x} Archive Puzzles`, () => null)),
        fam("bossstars", one([6, 8, 10, 12]), n => total(n, `Earn ${n} Stars Against Today's Bosses`, i => (isBoss(i) ? i.campaign!.stars : 0)))
    ]
};
// (the two-part quest keeps each part to its own share)
for (const f of WEEK.late.filter(x => x.key === "mix")) f.make = (d, x) => ({ text: `Solve ${d} Dailies and ${x} Archive Puzzles`, target: d + x,
    set: (i: Info, had: string[]) => {
        const part = isDaily(i) ? ["d", d] : i.archive ? ["a", x] : null;
        if (!part) return null;
        const n = had.filter((v: string) => v[0] === part[0]).length;
        return n < (part[1] as number) ? String(part[0]) + n : null;
    } });

// every quest, by its id ("d.speed.easy.90": a day's, the bank, the family, the variant)
const ALL: Record<string, Quest> = {};
for (const [scope, bank] of [["d", DAY], ["w", WEEK]] as const)
    for (const [cat, families] of Object.entries(bank))
        for (const f of families) {
            f.ids = f.variants.map(v => {
                const id = `${scope}.${cat}.${f.key}.${v.join("-")}`;
                ALL[id] = Object.assign(f.make(...v), { id, family: `${scope}.${cat}.${f.key}`, campaign: cat === "campaign" }) as Quest;
                if (!ALL[id]!.hard) ALL[id]!.hard = 1;
                return id;
            });
        }
const CATS = ["today", "speed", "accuracy", "look", "words", "archive", "campaign", "boss"];
const WEEK_CATS = ["dailies", "speed", "accuracy", "look", "words", "archive", "campaign", "boss"];
const campaignDone = () => typeof Campaign !== "undefined" && Campaign.complete();

// ---- picking: a pure function of the date, so everyone gets the same ----
// Each of the eight places has its own bank. A bank's families take turns (every one once before any comes round
// again, in a new order each time), and each turn a family shows its next variant, so a quest only returns after
// all of its family's others have had their turn.
const shuffled = <T>(items: T[], R: () => number): T[] => items.map(x => [R(), x] as const).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const mix = (text: string) => U.rng(U.hash(text));
function turnOrder(name: string, size: number, cycle: number) {
    const order = (c: number) => shuffled(Array.from({ length: size }, (_, i) => i), mix(`${name} turn ${c}`));
    const now = order(cycle);
    if (cycle > 0 && now[0] === order(cycle - 1)[size - 1]) [now[0], now[1]] = [now[1]!, now[0]!];    // never twice running
    return now;
}
function pick(bank: Record<string, Family[]>, scope: string, cat: string, n: number): string {
    const families = bank[cat]!, size = families.length, cycle = Math.floor(n / size);
    const f = families[turnOrder(`${scope} ${cat}`, size, cycle)[n % size]!]!;
    const order = shuffled(f.ids!, mix(`${scope} ${cat} ${f.key}`));
    return order[cycle % order.length]!;
}
// days and weeks counted from 1970 (the player's own calendar date)
const dayNumber = (key: string) => Math.round(Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6)) / 864e5);
const weekNumber = (sunday: string) => Math.floor((dayNumber(sunday) - 3) / 7);
const dayPick = (day: string, cat: string) => pick(DAY, "d", cat === "campaign" && campaignDone() ? "late" : cat, dayNumber(day));
const weekPick = (week: string, cat: string) => pick(WEEK, "w", cat === "campaign" && campaignDone() ? "late" : cat, weekNumber(week));

// with the campaign finished, its quest still open makes way for another, in the same place (so the place keeps
// its box); true if it did
function retire(s: Saved, next: () => string) {
    if (!campaignDone()) return false;
    let changed = false;
    s.picks.forEach((id, k) => {
        if (!ALL[id] || !ALL[id].campaign || s.done[id]) return;
        s.picks[k] = next();
        delete s.progress[id];
        delete s.sets[id];
        changed = true;
    });
    return changed;
}
// the box a daily quest gives (the two hardest of the day are likelier to give one of a single kind)
function dayBox(d: Saved, id: string) {
    const top = d.picks.map((p, i) => [ALL[p]!.hard, -i, p] as const).sort((x, y) => y[0] - x[0] || y[1] - x[1]).slice(0, 2).map(x => x[2]);
    return Boxes.kindFor(`${d.day} ${id}`, top.includes(id) ? 0.4 : 0.08);
}
const dayBonus = (d: Saved) => Boxes.kindFor(d.day + " all", 1);
// the week's boxes of one kind, in the week's own order, so its quests give different ones
const weekKinds = (s: Saved) => shuffled(Boxes.SPECIAL, U.rng(U.hash(s.week + " boxes")));
const weekBoxes = (s: Saved, id: string) => { const kinds = weekKinds(s); return [kinds[s.picks.indexOf(id) % kinds.length]!, "general"]; };
const WEEK_BONUS_BOXES = 3;
const weekBonus = (s: Saved) => { const kinds = weekKinds(s); return Array.from({ length: WEEK_BONUS_BOXES }, (_, i) => kinds[(s.picks.length + i) % kinds.length]!); };
const nameOf = (kind: string) => Boxes.KINDS[kind]!.name;

// ---- the week and the day ----
function weekOf(d = new Date()) { return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay())); }   // its Sunday
function nextReset() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay() + 7); }
function nextDay() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); }
// (swap = false: leave retiring campaign quests for later, while a solve that may have finished it is counted)
const retireWeek = (s: Saved) => retire(s, () => weekPick(s.week!, "campaign"));
const retireDay = (s: Saved) => retire(s, () => dayPick(s.day!, "campaign"));
const usable = (s: Saved | null, scope: string): s is Saved => !!(s && s.v === VERSION && Array.isArray(s.picks) && s.picks.length === COUNT && s.picks.every(id => ALL[id] && id[0] === scope));
function state(swap = true): Saved {
    const week = weekOf();
    let s = U.store.get<Saved | null>("quests", null);
    if (!usable(s, "w") || s.week !== week) {
        s = { v: VERSION, week, picks: WEEK_CATS.map(cat => weekPick(week, cat)), progress: {}, sets: {}, done: {}, granted: {}, badge: false };
        U.store.set("quests", s);
    } else if (swap && retireWeek(s)) U.store.set("quests", s);
    return s;
}
function dayState(swap = true): Saved {
    const day = today();
    let s = U.store.get<Saved | null>("dayquests", null);
    if (!usable(s, "d") || s.day !== day) {
        s = { v: VERSION, day, picks: CATS.map(cat => dayPick(day, cat)), progress: {}, sets: {}, done: {}, granted: {}, bonus: false };
        U.store.set("dayquests", s);
    } else if (swap && retireDay(s)) U.store.set("dayquests", s);
    return s;
}

// one quest's progress from one solve: true if it moved
function advance(s: Saved, q: Quest, info: Info) {
    const before = s.progress[q.id] || 0;
    if (q.set) {
        const had = s.sets[q.id] || [], v = q.set(info, had);
        if (v && !had.includes(v)) (s.sets[q.id] = had).push(v);
        s.progress[q.id] = (s.sets[q.id] || []).length;
    } else s.progress[q.id] = before + (Number(q.add!(info)) || 0);
    if (s.progress[q.id] >= q.target) s.done[q.id] = true;
    return s.progress[q.id] !== before;
}

// ---- progress: every solved puzzle (game.js's "win") ----
function onWin(info: Info) {
    if (info.custom) return;                       // someone's own puzzle (a player could make a one-word one) never counts
    const moved: Moved[] = [], boxes: [string, string][] = [];
    // a level that finishes the campaign still counts toward the campaign quests it was for
    const level = isLevel(info);
    const d = dayState(!level);
    for (const id of d.picks) {
        const q = ALL[id];
        if (d.done[id] || !advance(d, q, info)) continue;
        const kind = dayBox(d, id);
        moved.push({ id, scope: "Today", text: q.text, n: Math.min(q.target, d.progress[id]), target: q.target, done: !!d.done[id], reward: d.done[id] ? nameOf(kind) : null });
        if (d.done[id] && !d.granted[id]) { d.granted[id] = true; boxes.push([kind, q.text]); }
    }
    if (d.picks.every(id => d.done[id]) && !d.bonus) {
        d.bonus = true;
        boxes.push([dayBonus(d), "All eight today"]);
        moved.push({ id: "day-bonus", scope: "Today", text: "All Eight Today", n: COUNT, target: COUNT, done: true, reward: nameOf(dayBonus(d)) });
    }
    const s = state(!level);
    for (const id of s.picks) {
        const q = ALL[id];
        if (s.done[id] || !advance(s, q, info)) continue;
        moved.push({ id, scope: "This Week", text: q.text, n: Math.min(q.target, s.progress[id]), target: q.target, done: !!s.done[id], reward: s.done[id] ? `${nameOf(weekBoxes(s, id)[0])} +1` : null });
        if (s.done[id] && !s.granted[id]) { s.granted[id] = true; for (const kind of weekBoxes(s, id)) boxes.push([kind, q.text]); }
    }
    if (s.picks.every(id => s.done[id]) && !s.badge) {
        s.badge = true;
        for (const kind of weekBonus(s)) boxes.push([kind, "All eight this week"]);
        const r = Collection.store();
        if (!r.badges.includes(s.week!)) { r.badges.push(s.week!); Collection.save(r); }
        moved.push({ id: "badge", scope: "This Week", text: "All Eight This Week", n: COUNT, target: COUNT, done: true, reward: `${WEEK_BONUS_BOXES} Boxes and the Badge`, badge: s.week });
    }
    if (info.mode === "weekly" && info.counted && !s.puzzle) {
        s.puzzle = true;
        for (const kind of puzzleBoxes(s)) boxes.push([kind, PUZZLE]);
        moved.push({ id: "puzzle", scope: "This Week", text: PUZZLE, n: 1, target: 1, done: true, reward: `${nameOf(puzzleBoxes(s)[0])} +1` });
    }
    if (level) { retireDay(d); retireWeek(s); }
    // the quests' state (with "given") is saved before the boxes are added
    U.store.set("dayquests", d);
    U.store.set("quests", s);
    for (const [kind, from] of boxes) Boxes.add(kind, from);
    if (moved.length) { info.quests = moved; info.boxes = Boxes.count(); }       // the results card shows them (game.js)
    return moved;
}

// ---- a week's badge: a medal in its own colours and shape (the same for everyone that week) ----
const BADGE_COLORS = [["#ffcf3a", "#e2343e"], ["#7ad7ff", "#2f5fd0"], ["#8be07a", "#2f8f63"], ["#ffb3d1", "#a03a8a"], ["#ffd08a", "#c8641e"], ["#c9b8ff", "#5a3ac8"]];
function badgeSvg(week: string) {
    const n = Number(week) || 0, R = U.rng(n), [face, ribbon] = BADGE_COLORS[Math.floor(R() * BADGE_COLORS.length)];
    const points = 5 + Math.floor(R() * 4), d = new Date(+week.slice(0, 4), +week.slice(4, 6) - 1, +week.slice(6));
    const star = Array.from({ length: points * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / points, r = i % 2 ? 9 : 19; return `${(32 + Math.cos(a) * r).toFixed(1)},${(40 + Math.sin(a) * r).toFixed(1)}`; }).join(" ");
    const label = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    return `<svg viewBox="0 0 64 80" aria-hidden="true"><path d="M20 2 L32 22 L44 2 L52 2 L38 28 L26 28 L12 2Z" fill="${ribbon}" stroke="#2b2233" stroke-width="2.5" stroke-linejoin="round"/>` +
        `<circle cx="32" cy="46" r="26" fill="${face}" stroke="#2b2233" stroke-width="3"/><circle cx="32" cy="46" r="19" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>` +
        `<polygon points="${star}" transform="translate(0 6)" fill="#fff" stroke="#2b2233" stroke-width="2" stroke-linejoin="round"/>` +
        `<text x="32" y="78" text-anchor="middle" font-size="9" font-weight="800" fill="currentColor">${U.esc(label)}</text></svg>`;
}

// ---- Home's card ----
function timeLeft(until: Date) {
    const ms = until.getTime() - Date.now(), h = Math.floor(ms / 36e5), dd = Math.floor(h / 24);
    return dd ? `${dd}d ${h % 24}h` : `${h}h ${Math.floor(ms / 6e4) % 60}m`;
}
// the reward, named: its box (and "+1" when a second one comes with it)
function boxChip(kinds: string[], done: boolean) {
    const [kind] = kinds, names = kinds.map(nameOf).join(" and a ");
    return U.el("span", { class: "qx-box" + (done ? " got" : ""), style: { "--bx": Boxes.KINDS[kind].colors[0], "--bxd": Boxes.KINDS[kind].colors[1] },
        title: done ? `${names}: yours` : `Reward: a ${names}` },
        U.el("span", { html: Boxes.boxSvg(kind, 24) }), U.el("b", { text: nameOf(kind) + (kinds.length > 1 ? " +1" : "") }));
}
// the Puzzle of the Week: the last tile of the week, as wide as four quests. Solving it gives two boxes, like a
// weekly quest (it isn't one of the badge's eight)
const PUZZLE = "Solve the Puzzle of the Week";
const puzzleBoxes = (s: Saved) => [weekKinds(s)[COUNT % weekKinds(s).length], "general"];
function puzzleTile(s: Saved) {
    const record = Game.weeklyRecords()[weekKey(new Date())], done = !!record && !record.surrendered;
    return U.el("li", { class: "qx qx-puzzle" + (done ? " done" : "") },
        U.el("a", { href: "#weekly" },
            U.el("span", { class: "qx-grid", "aria-hidden": "true" }, ...Array.from({ length: 25 }, (_, i) => U.el("i", { class: [4, 7, 12, 17, 20].includes(i) ? "b" : "" }))),
            U.el("span", { class: "qx-text" }, U.el("b", { text: "Puzzle of the Week" }), U.el("small", { text: "A Big 11\u00d711, New Every Sunday" })),
            boxChip(puzzleBoxes(s), done || !!s.puzzle),
            U.el("span", { class: "chip-state", text: !record ? "Play" : record.surrendered ? "Revealed" : `✓ ${record.points} pts` })));
}
function draw(el: HTMLElement | null) {
    if (!el) return;
    const s = state(), r = Collection.store(), waiting = Boxes.count();
    const head = U.el("header", { class: "card-head" }, U.el("h2", { text: "Quests" }),
        waiting ? U.el("button", { type: "button", class: "qx-open", onclick: () => { Sound.play("select"); Boxes.openAll(); } },
            U.el("span", { class: "qx-open-box", html: Boxes.boxSvg(r.boxes[0].kind, 30) }), U.el("b", { text: waiting === 1 ? "Open Your Box" : `Open ${waiting} Boxes` })) : null);
    // today's: six small tiles, each with its box
    const d = dayState(), dayAll = d.picks.every(id => d.done[id]);
    const todayEl = U.el("section", { class: "qx-day" },
        U.el("header", { class: "qx-sub" }, U.el("h3", { text: "Today" }), U.el("span", { text: dayAll ? "All Done · Back Tomorrow" : `New in ${timeLeft(nextDay())} · All Eight: One More Box` })),
        U.el("ol", { class: "qx-day-list" }, ...d.picks.map(id => {
            const q = ALL[id], n = Math.min(q.target, d.progress[id] || 0), done = !!d.done[id];
            return U.el("li", { class: "qd" + (done ? " done" : "") },
                U.el("span", { class: "qd-check", "aria-hidden": "true" }, done ? U.icon("check") : null),
                U.el("span", { class: "qd-text", text: q.text + (q.target > 1 && !done ? ` (${n} of ${q.target})` : "") }),
                boxChip([dayBox(d, id)], done));
        })));
    const weekHead = U.el("header", { class: "qx-sub" }, U.el("h3", { text: "This Week" }), U.el("span", { text: `New Quests in ${timeLeft(nextReset())}` }));
    const rows = s.picks.map(id => {
        const q = ALL[id], n = Math.min(q.target, s.progress[id] || 0), done = !!s.done[id];
        return U.el("li", { class: "qx" + (done ? " done" : "") },
            U.el("span", { class: "qx-text" }, U.el("b", { text: q.text }), U.el("span", { class: "qx-bar", "aria-hidden": "true" }, U.el("i", { style: { width: (n / q.target * 100) + "%" } }))),
            U.el("span", { class: "qx-n", text: done ? "Done" : `${n} of ${q.target}` }),
            boxChip(weekBoxes(s, id), done));
    });
    // the week's badge, across the bottom of the card: a step for each quest, what they all give, the medal
    const finished = s.picks.filter(id => s.done[id]).length, all = finished === s.picks.length;
    const goal = U.el("section", { class: "qx-goal" + (all ? " done" : ""), "aria-label": "This week's badge" },
        U.el("span", { class: "qx-medal", html: badgeSvg(s.week!) }),
        U.el("div", { class: "qx-goal-text" },
            U.el("div", { class: "qx-goal-head" }, U.el("h3", { text: all ? "Badge Won" : "Finish All Eight Weekly Quests" }), U.el("b", { text: `${finished} of ${s.picks.length}` })),
            U.el("div", { class: "qx-goal-steps", "aria-hidden": "true" }, ...s.picks.map((_, i) => U.el("i", { class: i < finished ? "on" : "" }))),
            U.el("p", { text: all ? "Three boxes and this week's badge are yours." : `${WEEK_BONUS_BOXES} Special Boxes and this week's badge` })),
        U.el("span", { class: "qx-goal-boxes", "aria-hidden": "true" }, ...weekBonus(s).map(k => U.el("span", { html: Boxes.boxSvg(k, 62), title: nameOf(k) }))));
    const badges = r.badges.length ? U.el("div", { class: "qx-badges" }, U.el("small", { text: `${r.badges.length} ${r.badges.length === 1 ? "Badge" : "Badges"}` }),
        ...r.badges.slice(-8).map(w => U.el("span", { class: "qx-medal small", title: "Week of " + w, html: badgeSvg(w) }))) : null;
    el.replaceChildren(head, todayEl, weekHead, U.el("ol", { class: "qx-list" }, ...rows, puzzleTile(s)), ...(badges ? [U.el("div", { class: "qx-won" }, badges)] : []), goal);
}

/**
 * Listens for solves and new rewards. Call once the old scripts have run. This puts the win listener after theirs,
 * which is safe: info.quests and info.boxes are read by the results card, after every listener has had the win.
 */
export function startQuests(): void {
  Bus.on("win", info => { try { onWin(info); } catch (err) { console.error("quests", err); } });
  Bus.on("collection", () => { const el = document.getElementById("home-quests"); if (el && !el.closest("[hidden]")) draw(el); });
}

export const quests = { owns: (id: string) => Collection.owns(id), onWin, draw, badgeSvg, state, dayState, bank: ALL, banks: { DAY, WEEK, CATS, WEEK_CATS }, dayPick, weekPick, looks: LOOKS };
