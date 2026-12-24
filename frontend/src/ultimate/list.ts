// "The Boss Is Using the Page": which bosses have an ultimate, and when a fight can have one. This is the only part
// of the ultimates in the main script; the rest (entry.ts) is fetched for a fight that can use it.

export type Kind = "avalanche" | "codex" | "panic" | "syscrash" | "circus" | "ride" | "fleet" | "chapter" | "factory" | "tomb" | "nutstorm" | "titan" | "horizon" | "revelation" | "thunder" | "tornado" | "sandglass" | "bigtop" | "crash" | "overdue" |
  "belt" | "eruption" | "magma" | "armada" | "solar" | "fortress" | "tempest" | "iceage" | "stampede" | "deep" | "swallow" | "cavein" | "fork";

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
  /** What the boss holds and writes in: a loose page of the Everbook unless this says the whole book. */
  holds?: "book";
  /** Its arrival scene: a wash of colour that comes over the whole screen, and the matter that flies through it. */
  scene?: { wash: string; bits: string[]; from: "top" | "bottom" | "centre"; cue: "low" | "high" | "zap" | "bell" | "rush" };
}

/** By the boss's world. The first five bosses have none. */
export const ULTIMATES: Record<string, Entry> = {
  snow: { kind: "iceage", name: "Ice Age", icon: "🏔️", ready: true, seconds: 30, ink: "#1c4a6e", glow: "#bfe9ff",
    tells: "A blizzard takes the whole screen and your cursor slides on the ice. Waves of frost lock letters in ice you can't type through: click the heat vent that opens beside each wave to thaw it, or finish a word. The first square a wave touches always cracks, and a spike wipes a whole row if the frost is left. Then the board seals in ice and the Yeti raises its fist: click the three heat vents twice each to thaw the board, because whatever is still frozen when the fist lands breaks, and its knuckles break four squares even through the thaw.",
    lines: ["The mountain breathes.", "Everything freezes.", "Melt it, or it breaks."] },
  rain: { kind: "tempest", name: "The Storm Breaks", icon: "🌩️", ready: true, seconds: 30, ink: "#1b2a4a", glow: "#9fd0ff",
    tells: "The sky turns black and the water rises over your whole board. Bolts are aimed at squares and strike them, then the water carries the shock outward through every wet square around. Click the struck square while it crackles to ground it, or finish a word to ground the next bolt. Then a mega-bolt takes two columns: click the storm's eye four times to shut it down to a thin bolt.",
    lines: ["The sky breaks.", "Everything is wet.", "Ground it, if you can."] },
  sky: { kind: "fortress", name: "Sky Fortress", icon: "🛩️", ready: true, seconds: 28, ink: "#1d3b4a", glow: "#8fd8ff",
    tells: "A giant airship slides over your board. Its four cannons mark squares and shell them, leaving craters you can't type in, and its drones strafe your rows with red lasers. Click a cannon's breech twice to jam it (a finished word jams the next to fire) and a drone once to shoot it down. Then the main gun charges for a 5 by 5 blast: click its crystal five times to crack it, though a thin beam still gets through.",
    lines: ["Ports open.", "Every gun on the board.", "Hold your fire? Never."] },
  desert: { kind: "tomb", name: "The Sand Tomb", icon: "⏳", ready: true, seconds: 29, ink: "#5c3f10", glow: "#ffd66a",
    tells: "Carved walls grind in from both sides, one column at a time. The tablet shows an order of hieroglyphs for a moment, then sand covers it: click the keys in that order from memory to hold the wall. A wrong key starts the order again, with one more quick look. Even a held wall crumbles part of its next column. Scarabs crawl out of a pit to steal letters: click to squash them. Last, both walls rush to meet: press five keys in order to jam them. A finished word presses the next key.",
    lines: ["The doors are closing.", "No one leaves the tomb.", "Sleep beside the kings."] },
  carnival: { kind: "circus", name: "The Greatest Show", icon: "🎪", ready: true, seconds: 31, ink: "#5a1020", glow: "#ff6a7a",
    tells: "The whole circus comes. Lions leap your rows through burning hoops (two clicks tame one), popcorn cannons bury 3 by 3 (two clicks jam one), a tightrope walker drops things (click to catch), fireworks aim at squares (click to snuff), and a human cannonball flies at your board: raise the net four times. A finished word stops the nearest act.",
    lines: ["Ladies and gentlemen!", "Step right up.", "The greatest show on your board."] },
  arcade: { kind: "syscrash", name: "Total System Crash", icon: "🕹️", ready: true, seconds: 27, ink: "#3b1670", glow: "#4dfcff",
    tells: "Corruption spreads square to square: click a corrupted square to repair it before its letter is lost. Then the system goes down and you must type the reboot code while its letters change. Type it and a third of your letters are still lost; fail and they all are. A finished word repairs a square.",
    lines: ["FATAL ERROR.", "CORE DUMP.", "REBOOT, IF YOU CAN."] },
  library: { kind: "chapter", name: "The Last Chapter", icon: "📚", ready: true, seconds: 29, ink: "#3f2750", glow: "#c9a6ff",
    tells: "Ink pours along your top rows: catch the quill (two clicks) and only one blot lands. Ghost hands take your finished words into books for the boss: two clicks slap a hand away. Then a great book closes over the board: hold its ribbon (three clicks) and it only takes a column. A finished word crosses out the next line of ink.",
    lines: ["Silence in the library.", "Every word is overdue.", "This is your last chapter."] },
  robot: { kind: "factory", name: "Factory Overload", icon: "⚙️", ready: true, seconds: 28, ink: "#26303a", glow: "#ffb02e",
    tells: "Alarms. Steel presses stamp 3 by 3 blocks: click a press's power cable twice and it only dents the middle. The rows ride a conveyor, and welding arms burn letters out unless you click them away. Last, a press as wide as your board comes down: throw the main breaker three times and it only takes one row. A finished word cuts the next cable.",
    lines: ["OVERLOAD PROTOCOL.", "ALL PRESSES LIVE.", "NO UNIT STOPS."] },
  volcano: { kind: "armada", name: "Dragon Armada", icon: "🐉", ready: true, seconds: 30, ink: "#5a1505", glow: "#ff7a2b",
    tells: "Dragons dive on your board breathing fire, a pair at a time. Click a dragon three times to cool it, or finish a word. Then the Elder breathes into the middle: click it four times to make it flinch.",
    lines: ["The sky is theirs.", "Every wing, every flame.", "Nothing stays unburnt."] },
  space: { kind: "solar", name: "The Solar System", icon: "🪐", ready: true, seconds: 30, ink: "#1b1036", glow: "#a98bff",
    tells: "The Void takes the solar system and throws it at your board, a planet at a time, each with its own weather: Mercury burns a row, Venus rots a cloud, Earth and its Moon crater two places, Mars turns letters into the wrong ones, Jupiter drags them in, Saturn's rings come off and carry words to the Void, Uranus freezes two columns, Neptune's wind shoves rows aside. Click a planet three times to knock it back, or finish a word, but even a planet turned aside still grazes the board. Click a ring to take its word back. Last comes the Sun and its heat ray: click it four times to make the Void drop it, though its last flare still falls.",
    lines: ["I hold the whole sky.", "Every world, thrown at you.", "Nothing orbits you now."] },
  rift: { kind: "codex", name: "The Unwritten Book", icon: "📖", ready: true, holds: "book", seconds: 30, ink: "#5a3a06", glow: "#ffe08a",
    tells: "For three minutes its own moves give way to the book: five other bosses' ultimates, one whole chapter at a time, with a short breath between them. Each chapter spares some of your squares, different ones every time. Words you've finished are safe all through it. Each word you finish while it's still writing rips chapters out, and three words slam it shut.",
    lines: ["Behold the Everbook.", "Every word is mine.", "Endure them all."] },
  hollow: { kind: "nutstorm", name: "Nut Meteor Shower", icon: "🐿️", ready: true, seconds: 26, ink: "#4a2a10", glow: "#e0a25c",
    tells: "Squirrels load two catapults and sling acorns, pinecones and walnuts that burst over 3 by 3 blocks: click a nut in the air to knock it apart, so only a shell fragment lands. Then a walnut far too big drops over 5 by 5: click it five times to crack it down to 3 by 3. A finished word knocks apart the next nut.",
    lines: ["Here they come.", "Load the catapults.", "Nuts, nuts, nuts."] },
  atlantis: { kind: "fleet", name: "Fleet of the Deep", icon: "🔱", ready: true, seconds: 29, ink: "#083a4e", glow: "#4fe3d0",
    tells: "The sea comes up over your board, and every animal has its own trick. Seals swim along a row and steal letters (one click shoos one and it drops all but the first). Jellyfish settle in threes and throw lightning to each other, frying every square between them (pop them). Whales breach over 3 by 3 (click the blowhole twice). Orcas surge along a row and wash your letters one square out of place (two clicks). Last, a blue whale brings the tide across the whole board: turn the trident five times. A finished word drives off the nearest.",
    lines: ["The sea is mine.", "All my fleet, rise.", "Drown with your words."] },
  dunes: { kind: "ride", name: "The Sandworm Ride", icon: "🐛", ready: true, seconds: 29, ink: "#5c3310", glow: "#ffab5e",
    tells: "The worm comes with four riders on its back. No worm can resist an apple: click the one on the rod five times before it arrives to fling it aside, and the worm swerves after it. Then it only takes two lanes, and they never leave it: they shoot arrows and lob sand bombs from its back while it circles (click them out of the air). Miss the apple and it takes three lanes, and all four leap onto your board with a maul, sand bombs, a blade and a bow (two clicks knock a rider off). Then it comes back for them. A finished word stops a shot or a rider.",
    lines: ["Feel the sand move.", "Dinner time, my pet.", "My riders take the rest."] },
  cave: { kind: "titan", name: "The Obsidian Titan", icon: "🪨", ready: true, seconds: 29, ink: "#2a1014", glow: "#ff8a2b",
    tells: "A giant of black rock rises behind your board, and each limb has its own blow: the right hand tears out a block of squares and hurls it, the left claws sweep a whole row, the tail splits a burning crack across the board. When a joint glows, click it three times to stop that blow (the rubble still takes a few letters). Stop a limb twice and it breaks off for good. Last it breathes magma down the middle: click its jaws five times to choke it to one column. A finished word cracks a joint too.",
    lines: ["The mountain stands up.", "Nothing under it lives.", "Burn in its breath."] },
  overdrive: { kind: "panic", name: "Kernel Panic", icon: "💣", ready: true, seconds: 29, ink: "#16204a", glow: "#ff4dd2",
    tells: "Error windows fork open over your board, faster and faster: click them shut or each takes a letter. A bar fills toward a wipe: press the four arrows shown to shut every window and hold it back. Finish the last set and only part of the board is wiped, less for each earlier set; miss it and all of it is. A finished word shuts a window.",
    lines: ["run me", "run me again", "kernel panic"] },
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
