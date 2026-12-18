// "The Boss Is Using the Page": which bosses have an ultimate, and when a fight can have one. This is the only part
// of the ultimates in the main script; the rest (entry.ts) is fetched for a fight that can use it.

export type Kind = "glacier" | "unwritten" | "seals" | "eye" | "leaves" | "sand" | "bigtop" | "continue" | "overdue" |
  "belt" | "eruption" | "magma" | "burrows" | "court" | "swallow" | "iron" | "fork";

export interface Entry {
  kind: Kind;
  name: string;
  icon: string;
  /** What it does and the way out, for the boss's level sheet. */
  tells: string;
  /** What its page writes: three lines. */
  lines: [string, string, string];
  /** How long it lasts when no line was torn out. */
  seconds: number;
  /** Its page's colours: the ink it writes with, and the glow around it. */
  ink: string;
  glow: string;
  /** Built and in the game. */
  ready?: boolean;
  /** Its arrival scene: a wash of colour that comes over the whole screen, and the matter that flies through it. */
  scene?: { wash: string; bits: string[]; from: "top" | "bottom" | "centre"; cue: "low" | "high" | "zap" | "bell" | "rush" };
}

/** By the boss's world. The first five bosses have none. */
export const ULTIMATES: Record<string, Entry> = {
  snow: { kind: "glacier", name: "Glacier", icon: "🧊", ready: true, seconds: 15, ink: "#1c4a6e", glow: "#7fd4ff",
    tells: "Ice slides over half your board: nothing there can change. Each word you finish breaks off a third.",
    scene: { wash: "linear-gradient(180deg, rgba(220,244,255,.95) 0, rgba(120,190,240,.7) 45%, rgba(40,90,160,.5) 100%)", bits: ["❄️", "❅", "❆"], from: "top", cue: "low" },
    lines: ["Cold comes down.", "The ink stands still.", "Nothing here will move."] },
  rain: { kind: "eye", name: "Eye of the Page", icon: "🌩️", ready: true, seconds: 12, ink: "#2c3350", glow: "#ffe45c",
    tells: "A bolt falls where your cursor rests. Keep moving; a finished word grounds two bolts.",
    scene: { wash: "linear-gradient(180deg, rgba(10,12,30,.92), rgba(40,48,90,.7))", bits: ["⚡", "🌧️", "💧"], from: "top", cue: "zap" },
    lines: ["The sky looks down.", "It finds you waiting.", "It strikes what rests."] },
  sky: { kind: "leaves", name: "Scattered Leaves", icon: "🍃", ready: true, seconds: 12, ink: "#245a52", glow: "#9fe8d0",
    tells: "Your clues blow off as paper planes. Click a plane to bring its clue back.",
    scene: { wash: "linear-gradient(180deg, rgba(220,250,240,.9), rgba(120,200,180,.6))", bits: ["🍃", "📄", "🍂"], from: "centre", cue: "rush" },
    lines: ["The pages loosen.", "The wind takes them.", "Read them if you can."] },
  desert: { kind: "sand", name: "The Buried Half", icon: "⏳", ready: true, seconds: 12, ink: "#6b4410", glow: "#ffcf6b",
    tells: "Every Across clue sinks under sand. Each Down word you finish digs up the ones it crosses.",
    scene: { wash: "linear-gradient(0deg, rgba(231,189,106,.95), rgba(210,159,69,.65) 60%, transparent)", bits: ["⏳", "🏺", "𓂀"], from: "bottom", cue: "low" },
    lines: ["The dunes rise.", "Half the story sinks.", "Dig, or never know."] },
  carnival: { kind: "bigtop", name: "Under the Big Top", icon: "🎪", ready: true, seconds: 12, ink: "#7a1f3d", glow: "#ff8fb0",
    tells: "The four quarters of your board trade places. Each word you finish sends one home.",
    scene: { wash: "linear-gradient(180deg, rgba(122,31,61,.92), rgba(255,143,176,.6))", bits: ["🎪", "🎈", "🎭"], from: "top", cue: "bell" },
    lines: ["Step right up.", "Watch the corners.", "Nothing is where it was."] },
  arcade: { kind: "continue", name: "Continue?", icon: "🕹️", ready: true, seconds: 12, ink: "#3b1670", glow: "#4dfcff",
    tells: "A countdown. At zero your loose letters are lost. Finish a word to end it.",
    scene: { wash: "linear-gradient(180deg, rgba(8,4,32,.95), rgba(59,22,112,.8))", bits: ["▮", "◆", "👾"], from: "centre", cue: "zap" },
    lines: ["INSERT COIN.", "TIME IS SHORT.", "GAME OVER?"] },
  library: { kind: "overdue", name: "Noise and Overdue", icon: "📚", ready: true, seconds: 32, ink: "#3f2750", glow: "#c9a6ff",
    tells: "Every key fills a noise meter; full, a shriek blows your unfinished letters off. A ghostly hand takes a finished word every 4 seconds for the boss. A new word slaps it away once.",
    scene: { wash: "linear-gradient(180deg, rgba(20,8,30,.94), rgba(63,39,80,.7))", bits: ["📚", "🕯️", "📜"], from: "top", cue: "low" },
    lines: ["Silence in the library.", "Every word is overdue.", "Return them. Now."] },
  robot: { kind: "belt", name: "Assembly Line", icon: "⚙️", ready: true, seconds: 15, ink: "#26303a", glow: "#ffb02e",
    tells: "The rows of your board ride a conveyor, and Auto-Correct turns every fifth right letter wrong. A finished word jams the belt.",
    scene: { wash: "linear-gradient(0deg, rgba(38,48,58,.95), rgba(255,176,46,.5))", bits: ["⚙️", "🔩", "⚡"], from: "bottom", cue: "rush" },
    lines: ["LINE ENGAGED.", "ALL ROWS MOVE.", "NO UNIT STOPS."] },
  volcano: { kind: "magma", name: "Rising Lava", icon: "🌋", ready: true, seconds: 15, ink: "#5a1505", glow: "#ff7a2b",
    tells: "Lava climbs from the bottom, and meteors fall on marked squares. A finished word cools the lava a row and turns a meteor aside.",
    lines: ["The mountain wakes.", "It picks its places.", "Stand, or be ash."] },
  space: { kind: "unwritten", name: "Unwritten", icon: "🌠", ready: true, seconds: 12, ink: "#1b1036", glow: "#a98bff",
    tells: "Your finished words unwrite, newest first. Each new word you finish stops one and gives one back.",
    scene: { wash: "radial-gradient(ellipse at center, rgba(0,0,0,.98) 0, rgba(27,16,54,.9) 70%)", bits: ["✦", "☄️", "✧"], from: "centre", cue: "low" },
    lines: ["Every word was borrowed.", "I take them back.", "It was never written."] },
  rift: { kind: "seals", name: "Seven Seals", icon: "🌟", ready: true, seconds: 15, ink: "#5a3a06", glow: "#ffe08a",
    tells: "Seven squares are sealed and the angel writes faster. A word finished through a seal breaks it.",
    scene: { wash: "radial-gradient(ellipse at 50% 0%, rgba(255,240,180,.95), rgba(90,58,6,.6) 70%)", bits: ["✦", "🪶", "🌟"], from: "top", cue: "bell" },
    lines: ["I kept every word.", "I sealed them in me.", "Break what you can."] },
  hollow: { kind: "burrows", name: "Burrows", icon: "🕳️", ready: true, seconds: 12, ink: "#4a2a10", glow: "#e0a25c",
    tells: "Holes open in your board and move about. A letter typed into one goes to the boss.",
    scene: { wash: "linear-gradient(0deg, rgba(74,42,16,.95), rgba(224,162,92,.45))", bits: ["🌰", "🍂", "🕳️"], from: "bottom", cue: "low" },
    lines: ["Dig, dig, dig.", "Every hole is mine.", "So is what falls in."] },
  atlantis: { kind: "court", name: "The King's Court", icon: "🔱", ready: true, seconds: 15, ink: "#083a4e", glow: "#4fe3d0",
    tells: "Three words go on trial. Finish one in time or all three are sealed.",
    scene: { wash: "linear-gradient(0deg, rgba(8,58,78,.95), rgba(79,227,208,.45))", bits: ["🫧", "🔱", "🐚"], from: "bottom", cue: "bell" },
    lines: ["Rise for the king.", "Three stand accused.", "Answer, or drown."] },
  dunes: { kind: "swallow", name: "Swallowed", icon: "🐛", ready: true, seconds: 15, ink: "#5c3310", glow: "#ffab5e",
    tells: "You are in its belly. The board is digested from the edges inward, and each word you finish spits the newest ring back out.",
    scene: { wash: "linear-gradient(0deg, rgba(92,51,16,.95), rgba(255,171,94,.5))", bits: ["⏳", "🪨", "🐛"], from: "bottom", cue: "low" },
    lines: ["The ground opens.", "Down the throat.", "Nothing leaves whole."] },
  cave: { kind: "iron", name: "Cast in Iron", icon: "🔥", ready: true, seconds: 15, ink: "#2a2226", glow: "#ff9a4d",
    tells: "The next letters you type set for good, right or wrong. A finished word melts wrong ones.",
    scene: { wash: "linear-gradient(180deg, rgba(42,34,38,.95), rgba(255,154,77,.55))", bits: ["🪨", "🔥", "💥"], from: "top", cue: "low" },
    lines: ["Pour the metal.", "What you write, stays.", "Strike carefully."] },
  overdrive: { kind: "fork", name: "Fork Bomb", icon: "💣", ready: true, seconds: 15, ink: "#16204a", glow: "#ff4dd2",
    tells: "Windows open over your board, faster and faster, and each open window overclocks the boss. Click them shut.",
    scene: { wash: "linear-gradient(180deg, rgba(22,32,74,.95), rgba(255,77,210,.55))", bits: ["▮", "⚡", "💣"], from: "centre", cue: "zap" },
    lines: ["run me", "run me again", "run run run run"] },
};

/** The ultimate a world's boss has in the game now, or null. */
export const ultimateOf = (world: string): Entry | null => {
  const found = Object.hasOwn(ULTIMATES, world) ? ULTIMATES[world]! : null;
  return found && found.ready ? found : null;
};

export interface Fight {
  world: string;
  /** The Daily Boss and the like: never. */
  special: boolean;
  /** This boss has been beaten before: you hold its page. */
  beaten: boolean;
  /** The switch on the boss's level sheet, for a replay. */
  replayOn: boolean;
}

/** Whether this boss may use its page in this fight. */
export function possible(f: Fight): boolean {
  return !!ultimateOf(f.world) && !f.special && (!f.beaten || f.replayOn);
}

export const Ultimates = { of: ultimateOf, possible };
