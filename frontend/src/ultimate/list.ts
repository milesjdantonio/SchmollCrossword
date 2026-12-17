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
}

/** By the boss's world. The first five bosses have none. */
export const ULTIMATES: Record<string, Entry> = {
  snow: { kind: "glacier", name: "Glacier", icon: "🧊", ready: true, seconds: 15, ink: "#1c4a6e", glow: "#7fd4ff",
    tells: "Ice slides over half your board: nothing there can change. Each word you finish breaks off a third.",
    lines: ["Cold comes down.", "The ink stands still.", "Nothing here will move."] },
  rain: { kind: "eye", name: "Eye of the Page", icon: "🌩️", ready: true, seconds: 12, ink: "#2c3350", glow: "#ffe45c",
    tells: "A bolt falls where your cursor rests. Keep moving; a finished word grounds two bolts.",
    lines: ["The sky looks down.", "It finds you waiting.", "It strikes what rests."] },
  sky: { kind: "leaves", name: "Scattered Leaves", icon: "🍃", ready: true, seconds: 12, ink: "#245a52", glow: "#9fe8d0",
    tells: "Your clues blow off as paper planes. Click a plane to bring its clue back.",
    lines: ["The pages loosen.", "The wind takes them.", "Read them if you can."] },
  desert: { kind: "sand", name: "The Buried Half", icon: "⏳", ready: true, seconds: 12, ink: "#6b4410", glow: "#ffcf6b",
    tells: "Every Across clue sinks under sand. Each Down word you finish digs up the ones it crosses.",
    lines: ["The dunes rise.", "Half the story sinks.", "Dig, or never know."] },
  carnival: { kind: "bigtop", name: "Under the Big Top", icon: "🎪", ready: true, seconds: 12, ink: "#7a1f3d", glow: "#ff8fb0",
    tells: "The four quarters of your board trade places. Each word you finish sends one home.",
    lines: ["Step right up.", "Watch the corners.", "Nothing is where it was."] },
  arcade: { kind: "continue", name: "Continue?", icon: "🕹️", ready: true, seconds: 12, ink: "#3b1670", glow: "#4dfcff",
    tells: "A countdown. At zero your loose letters are lost. Finish a word to end it.",
    lines: ["INSERT COIN.", "TIME IS SHORT.", "GAME OVER?"] },
  library: { kind: "overdue", name: "Overdue", icon: "📚", ready: true, seconds: 12, ink: "#3f2750", glow: "#c9a6ff",
    tells: "Unfinished clues are stamped shut one by one. A word crossing a shut one reopens it.",
    lines: ["Return what you took.", "The date has passed.", "This shelf is closed."] },
  robot: { kind: "belt", name: "Production Line", icon: "⚙️", ready: true, seconds: 12, ink: "#26303a", glow: "#ffb02e",
    tells: "The rows of your board ride a conveyor. A finished word jams the belt.",
    lines: ["LINE ENGAGED.", "ALL ROWS MOVE.", "NO UNIT STOPS."] },
  volcano: { kind: "magma", name: "Rising Lava", icon: "🌋", ready: true, seconds: 15, ink: "#5a1505", glow: "#ff7a2b",
    tells: "Lava climbs from the bottom, and meteors fall on marked squares. A finished word cools the lava a row and turns a meteor aside.",
    lines: ["The mountain wakes.", "It picks its places.", "Stand, or be ash."] },
  space: { kind: "unwritten", name: "Unwritten", icon: "🌠", ready: true, seconds: 12, ink: "#1b1036", glow: "#a98bff",
    tells: "Your finished words unwrite, newest first. Each new word you finish stops one and gives one back.",
    lines: ["Every word was borrowed.", "I take them back.", "It was never written."] },
  rift: { kind: "seals", name: "Seven Seals", icon: "🌟", ready: true, seconds: 15, ink: "#5a3a06", glow: "#ffe08a",
    tells: "Seven squares are sealed and the angel writes faster. A word finished through a seal breaks it.",
    lines: ["I kept every word.", "I sealed them in me.", "Break what you can."] },
  hollow: { kind: "burrows", name: "Burrows", icon: "🕳️", ready: true, seconds: 12, ink: "#4a2a10", glow: "#e0a25c",
    tells: "Holes open in your board and move about. A letter typed into one goes to the boss.",
    lines: ["Dig, dig, dig.", "Every hole is mine.", "So is what falls in."] },
  atlantis: { kind: "court", name: "The King's Court", icon: "🔱", ready: true, seconds: 15, ink: "#083a4e", glow: "#4fe3d0",
    tells: "Three words go on trial. Finish one in time or all three are sealed.",
    lines: ["Rise for the king.", "Three stand accused.", "Answer, or drown."] },
  dunes: { kind: "swallow", name: "Swallowed Whole", icon: "🐛", ready: true, seconds: 12, ink: "#5c3310", glow: "#ffab5e",
    tells: "The worm takes a block of your board. Two words touching the gap make it give it back.",
    lines: ["The ground opens.", "It takes a mouthful.", "It does not chew."] },
  cave: { kind: "iron", name: "Cast in Iron", icon: "🔥", ready: true, seconds: 15, ink: "#2a2226", glow: "#ff9a4d",
    tells: "The next letters you type set for good, right or wrong. A finished word melts wrong ones.",
    lines: ["Pour the metal.", "What you write, stays.", "Strike carefully."] },
  overdrive: { kind: "fork", name: "Fork Bomb", icon: "💣", ready: true, seconds: 12, ink: "#16204a", glow: "#ff4dd2",
    tells: "Windows open over your board. Click them shut.",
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
