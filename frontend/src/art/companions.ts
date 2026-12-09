// The campaign's companions. Each world's mascot is your companion there, with its own
// story about its world, its page of the Lost Everbook and the boss who took it.
//
//   Companions.click()          clicking the mascot on the map or in a campaign level: the next piece of its story
//                               (saved, so it picks up where it left off), then chat once the story's told
//   Companions.greet(world)     the map scrolls to a world: the companion says hello (its intro, the first time)
//   Companions.level(world, n)  a line for the start of levels 1-4
//   Companions.boss(world, k)   k = before / win / lose / during
//
// Shown with textContent, like every line the mascot says.

export const Companions = (() => {
    const C: Record<string, any> = {
        paper: {
            intro: "Oh! A solver! I'm Pip. I've been sharpening myself for weeks waiting for someone like you.",
            lore: [
                "This Notebook is where words get their first draft. Every word in the Everbook was scribbled here once.",
                "The Big Eraser used to be the nicest eraser on the desk. It fixed mistakes. Then it decided everything was a mistake.",
                "It took our page, the very first page of the Everbook. Without it, new words come out smudged.",
                "See the margins? The doodles get fainter every night. The Eraser rubs a little more while we sleep.",
                "I'm only a pencil, but I've got a whole dictionary's worth of lead left in me. Let's use it well.",
                "Grandpa Graphite said the Everbook was written by everyone who ever solved a puzzle. That includes you now.",
                "Beat the Eraser and our page goes into your book. Fourteen more after that. No pressure!",
                "Fun fact: I'm a number two pencil. We say that proudly."
            ],
            levels: ["Level one! Write the easy ones first. They're stepping stones.", "The lines on this page are crooked. The Eraser's been nibbling at them.",
                "Halfway through the Notebook. I can smell rubber shavings. It's close.", "One more page of practice, then the Eraser. Warm up those hands."],
            boss: { before: "There it is: the Big Eraser. Finish words fast so it can't scrub them!", win: "The page is back! Look, the doodles are coming back to life!",
                lose: "It rubbed us out this time. Erasers get tired too. Let's go again.", during: ["It's wobbling! Keep writing!", "Write faster than it can erase!", "Ha! It missed a spot!"] },
            idle: ["I like your handwriting. Very confident.", "Stuck? Try the shortest word. They're friendly.", "Sharpening... sharpening... okay, ready."],
            done: ["The Notebook feels full again. Thank you.", "The Eraser's back to fixing typos. Honestly, it seems happier."]
        },
        garden: {
            intro: "Bzz! I'm Bumble. The Garden used to hum. Now it barely whispers. Will you help?",
            lore: [
                "Every flower here grew from a word. Roses from 'remember', sunflowers from 'hello'. I'm not making that up.",
                "Queen Thistle came over the hedge one spring and planted the Everbook's page right in the middle bed.",
                "Now nothing grows there but thorns. She says words are weeds, and weeds should be pulled.",
                "The other bees left for the orchard. I stayed. Someone has to keep the flowers company.",
                "Thistle isn't all bad. Thistles feed goldfinches. She's just forgotten that she's part of the garden too.",
                "When the page comes back, the Garden blooms overnight. I saw it happen once, years ago. Best night of my life.",
                "My job is pollen. Yours is letters. Same idea really: carry a little bit from one place to the next.",
                "Bee tip: crossing words are like neighbouring flowers. Fill one and the next gets easier."
            ],
            levels: ["First bed! The soil's still soft here.", "Watch your step. The thorns start around here.",
                "I can see her castle of brambles from here. Keep going!", "Last patch before the Queen. Let's make it bloom."],
            boss: { before: "Queen Thistle! Stay sharp. She'll wrap your words in thorns.", win: "The page is free! Look, the buds are opening!",
                lose: "Ouch. Thorns everywhere. Let's rest and try again.", during: ["Prune her back!", "Keep the words growing!", "Bzz! You're ahead!"] },
            idle: ["I'd offer you honey, but my hands are full of pollen.", "Bzz... sorry, I hum when I think.", "Bees dance to give directions. I'm dancing now. Left a bit."],
            done: ["The Garden hums again. Hear it?", "Thistle's planting daisies now. Small ones. It's a start."]
        },
        squirrel: {
            intro: "Hi hi hi! Hazel! I lost my acorns. Also my words. Mostly the words. Help?",
            lore: [
                "Acorn Woods runs on memory. We bury nuts all autumn and find them again with the words we carve on the trees.",
                "Old Grumbleowl took our page and stuffed it in the hollow of the oldest oak. Now the trees say nothing.",
                "He hoots every clue backwards. Ever tried finding an acorn with a backwards map? Terrible.",
                "Grumbleowl wasn't always grumpy. He used to teach the owlets to read by moonlight.",
                "Then the Void's wind blew through, and he got scared someone would take the last words. So he took them first.",
                "My tail is my blanket, my umbrella and my balance. Very useful tail.",
                "Win the page and everyone in the woods finds their stash. I've got 412 acorns out there somewhere.",
                "Squirrel tip: if one spot's empty, dig somewhere else. Same with clues."
            ],
            levels: ["First tree! Climb, climb!", "I buried something under this one. Probably.",
                "Shh. Owl country starts here. Quiet paws.", "The old oak's just ahead. Let's get you sharp."],
            boss: { before: "Old Grumbleowl! Don't let him hoot your clues upside down!", win: "The page! And my acorns! All 412! Okay, 411.",
                lose: "He hooted us right out of the tree. We'll climb back up.", during: ["Faster than an owl blinks!", "Nuts to him!", "You're winning! I think!"] },
            idle: ["Is that an acorn? No. A pinecone. Rude.", "I'm not fidgeting, I'm thinking with my whole body.", "Squirrels forget most of their nuts. That's how forests grow."],
            done: ["The trees are talking again. Mostly about the weather.", "Grumbleowl teaches the owlets again. He hoots the right way round now."]
        },
        candy: {
            intro: "Hi, I'm Gummy! Sorry if I wobble. Everything's been wobbly since the syrup.",
            lore: [
                "Candy Hills used to taste like whatever word you said. 'Birthday' tasted like cake. 'Monday' tasted like plain toast.",
                "King Sourgum dissolved our page in a vat of sour syrup. Now every word tastes like vinegar.",
                "He was the sweetest king once. Then he ate one sour candy and decided sour was the only honest flavour.",
                "I'm made of gelatin and optimism. Mostly optimism.",
                "The lollipop trees are drooping. They need words to stand up straight. Same as the rest of us.",
                "Fish the page out and the Hills get their flavours back. I want to taste 'sunshine' again.",
                "Candy tip: break hard clues into small pieces. Like a jawbreaker. Lick, lick, crack.",
                "My cousins live in a jar on somebody's desk. They say hi. Probably."
            ],
            levels: ["Gumdrop path! Mind the sticky bits.", "The air's getting sour. Scrunch your nose and keep going.",
                "That's the syrup lake. Don't fall in. It's very puckery.", "The castle's next. It's made of sour gum. Ew."],
            boss: { before: "King Sourgum! Don't let him make your letters sticky!", win: "The page is out of the syrup! Everything tastes sweet again!",
                lose: "Bleh. Too sour. Let's get the taste out and try again.", during: ["Sweet moves!", "Keep it sugary!", "He's turning even greener!"] },
            idle: ["I jiggle when I'm happy. And when I'm nervous. And when I walk.", "Want a gumdrop? It's sour. Sorry.", "If you squeeze me I squeak. Please don't."],
            done: ["Sunshine tastes like lemonade. Who knew?", "Sourgum makes sweet-and-sour now. A compromise!"]
        },
        ocean: {
            intro: "Hello up there! I'm Otto. Eight arms, and all of them ready to help.",
            lore: [
                "The reef glows because of words. Every coral is a sentence that grew a little each day.",
                "The Kraken dragged our page to the deepest trench and wrapped it in eight arms. Eight! Same as me.",
                "Okay, confession: the Kraken is my uncle. Uncle Krak. He used to give the best hugs.",
                "Then the Void's cold current reached the trench, and he got scared of the dark. He's holding the page like a nightlight.",
                "Without the page the fish swim in circles. They forgot the word for 'forward'.",
                "I change colour with my mood. Right now I'm 'hopeful blue'. Earlier I was 'nervous beige'.",
                "Get the page back and I'll invite Uncle Krak up for dinner. He loves kelp lasagne.",
                "Octopus tip: use all your arms. Across and Down, both at once."
            ],
            levels: ["Shallow water! Warm and easy.", "The colours are fading here. Can you see?",
                "Deeper now. Bring a word to light the way.", "The trench is right below us. Deep breath. Well, you breathe. I'm fine."],
            boss: { before: "Uncle Krak! It's me, Otto! ...He can't hear me. Race him!", win: "The page! And Uncle Krak let go. He looks relieved, actually.",
                lose: "His arms are too long today. Let's try again. I believe in you.", during: ["Ink him back!", "Swim faster!", "You've got him on the run!"] },
            idle: ["Octopuses have three hearts. All three of mine like you.", "I'm camouflaged. That's a joke. I'm right here.", "Bloop."],
            done: ["The reef glows again. Uncle Krak's coming to dinner on Thursday.", "The fish know 'forward' again. They're showing off."]
        },
        snow: {
            intro: "Oh good, a visitor! I'm Pebble. Sorry about the cold. It's been cold for a year.",
            lore: [
                "Snow Day was supposed to be one day. One perfect day off, every winter. Now it's Snow Year.",
                "The Yeti froze our page inside a glacier, and the whole valley froze with it.",
                "Everyone thinks the Yeti is scary. He's mostly lonely. Nobody visits a glacier.",
                "I knitted this hat from leftover words. You can still read 'cozy' on the brim if you squint.",
                "The cabin up the hill keeps its fire going. That's where I warm my flippers between levels.",
                "Thaw the page and spring comes all at once. Puddles everywhere. It'll be wonderful.",
                "Penguin tip: slide when you can, waddle when you must. Easy words first, hard ones after.",
                "I can't fly, but I swim very fast. Different skills. Like Across and Down."
            ],
            levels: ["Fresh snow! Leave good footprints.", "The wind's picking up. Keep your scarf on.",
                "That's the glacier glinting up there.", "Last stretch. I'll keep the cocoa warm."],
            boss: { before: "The Yeti! Don't freeze up! Keep your fingers moving!", win: "The ice is cracking! Spring! I can hear it dripping!",
                lose: "Brr. Back to the cabin to thaw out, then again.", during: ["Melt him with speed!", "Keep sliding!", "You're warmer than he is!"] },
            idle: ["Huddle up. It's warmer that way.", "I'm not shivering, I'm vibrating with excitement.", "No two snowflakes are alike. Same with puzzles."],
            done: ["It's spring! I don't know what to do with all this sunshine.", "The Yeti came down to the cabin. He's surprisingly good at checkers."]
        },
        rain: {
            intro: "Ribbit! Puddles, at your service. Mind the gutters. The words are running.",
            lore: [
                "Rainy City loves rain. Rain makes the streets shine. But this storm doesn't stop.",
                "Thunderhead parked over the city and soaked every street sign until the words dripped right off.",
                "Our page is somewhere inside the storm. I've seen it flash between the lightning.",
                "Thunderhead plays jazz on the rooftops. Loud jazz. All night. Saxophone and thunder.",
                "I like rain. I'm a frog. But even I'd like to read a menu sometimes.",
                "This hat was my grandma's. She said a good hat keeps your thoughts dry.",
                "Win the page and the signs come back, the cafés reopen and the jazz gets quieter. A little.",
                "Frog tip: hop between words. One lily pad at a time."
            ],
            levels: ["First puddle! Jump in, it's shallow.", "The gutters are full of loose letters. Grab some.",
                "Thunder's getting closer. Count the seconds.", "Rooftop level. Thunderhead's right above us."],
            boss: { before: "Thunderhead! Don't let the flood wash your words away!", win: "The storm's breaking! The signs are coming back!",
                lose: "Washed out. Dry off and try again, friend.", during: ["Hop to it!", "Faster than lightning!", "He's running out of thunder!"] },
            idle: ["Splish. Sorry, can't help it.", "Want my jazz impression? Ribbit... bop.", "Rain is just the sky saying hello a lot."],
            done: ["Sunshine and a little drizzle. Perfect frog weather.", "Thunderhead plays at the café now. Softly. Mostly."]
        },
        sky: {
            intro: "Pip here! The bird, not the pencil. No relation. People ask.",
            lore: [
                "The Sky Kingdom carries the world's letters. Every word ever sent flew past these islands once.",
                "Sir Squall blew our page so high that it's stuck in his castle in the clouds.",
                "He used to be the royal wind. He helped every kite fly. Then he decided he was king of the air.",
                "I fly the mail route. Well, I did. You can't deliver words when the page is missing.",
                "These goggles have seen a hundred storms. Never one as grumpy as Squall.",
                "Balloon tip: let go of the heavy stuff. If a clue's dragging you down, try another one.",
                "Get the page back and the post flies again. I've got three years of birthday cards to deliver.",
                "I'm round because I'm aerodynamic. That's my story and I'm sticking to it."
            ],
            levels: ["Take-off! Easy winds today.", "Turbulence ahead. Hold on to your letters.",
                "We're above the clouds now. Lovely view, right?", "The castle's in sight. Squall's windows are rattling."],
            boss: { before: "Sir Squall! Don't get blown off course. Finish words fast!", win: "Got it! The page is drifting right into your book!",
                lose: "Blown away. Literally. Let's circle back.", during: ["Fly faster!", "Ride his wind!", "He's out of breath!"] },
            idle: ["Gliding is just resting with style.", "Some birds sleep while flying. Not me. I'd crash.", "Wind check: breezy, with a chance of words."],
            done: ["The post is flying again. Your birthday card's in the bag.", "Squall's back to flying kites. He's very good at it."]
        },
        desert: {
            intro: "Shh, listen. Hear that? Nothing. That's the problem. Hi, I'm Sandy.",
            lore: [
                "Caravans cross these dunes on stories. Every campfire, someone tells one, and stories are made of words.",
                "The Sphinx buried our page under the dunes and guards it with riddles.",
                "Every traveller who answers wrong forgets one word. My uncle forgot 'left'. He walks in circles now.",
                "These ears hear everything. I heard the Sphinx muttering riddles in its sleep. It practises.",
                "The Sphinx isn't cruel. It loves a good riddle more than anything, and it's very, very bored.",
                "Desert tip: the answer's often hiding in plain sight, like a fox in the sand.",
                "Win the page and the caravans can tell stories again. I want to hear the one about the moon.",
                "I sleep all day and run all night. Puzzles fit perfectly in between."
            ],
            levels: ["Soft sand! Easy walking.", "Oasis ahead. Or a mirage. Let's find out.",
                "Dunes everywhere. Stay on the path of letters.", "The Sphinx's shadow is huge from here."],
            boss: { before: "The Sphinx! Answer fast, and don't let it twist your clues!", win: "The page! The dunes are whispering words again!",
                lose: "The sand swallowed us. Shake it off and try again.", during: ["Quick as a fox!", "You out-riddled it!", "Keep digging!"] },
            idle: ["My ears can hear you thinking. It's a nice sound.", "Sand gets everywhere. Everywhere.", "Riddle: what has keys but no locks? A keyboard. You're using one!"],
            done: ["Campfires every night now. Stories everywhere.", "The Sphinx runs a riddle club. Wrong answers get a second try."]
        },
        carnival: {
            intro: "Step right up! Kernel's the name, popping's the game! Okay, puzzles are the game. Popping's a hobby.",
            lore: [
                "The Big Top runs on words. Every act has a name, every ride has a sign, every joke needs a punchline.",
                "The Ringmaster made our page the star of his show: shot from cannons, juggled, hidden under shells.",
                "The crowd loves it. The page is exhausted. Words need rest, you know.",
                "I was popped right here, by the Ferris wheel. Best seat in the house.",
                "The Ringmaster isn't evil. He just never knows when a show should end.",
                "Carnival tip: every trick has a secret. Watch the hands, not the hat.",
                "Win the page and the rides get their names back. The Tilt-a-Whirl is currently just 'Whirl'. It's confused.",
                "If I pop too much, I get smaller. Please don't make me nervous."
            ],
            levels: ["First ride! Keep your arms inside.", "The games booth! Every prize is a word.",
                "The tent's getting louder. Showtime's close.", "Backstage! The Ringmaster's warming up his cane."],
            boss: { before: "The Ringmaster! Steal the show! Don't let him juggle your letters!", win: "Ladies and gentlemen: the page! Take a bow!",
                lose: "Tough crowd. The show must go on. Let's try again.", during: ["Encore!", "You're the main act now!", "He's losing the crowd!"] },
            idle: ["Pop! Sorry. Pop! Sorry.", "Butter makes everything better. Except puzzles. Sticky.", "Ever been on the Ferris wheel at night? Next time."],
            done: ["The Tilt-a-Whirl has its tilt back.", "The Ringmaster gives the page a day off every week. Union rules."]
        },
        arcade: {
            intro: "PLAYER ONE DETECTED. Hi! I'm Bit. One bit, the smallest piece of data. But brave.",
            lore: [
                "The arcade's machines speak in words: GAME OVER, HIGH SCORE, INSERT COIN. Classic poetry.",
                "Glitch crawled into the cabinets and corrupted our page into garbage code.",
                "Now every screen says ERR0R. With a zero. That's how you know it's bad.",
                "Glitch used to be a tiny bug. Nobody fixed it, and it grew.",
                "I'm one bit, so I'm either 0 or 1. Today I'm a 1. Optimistic.",
                "Arcade tip: patterns repeat. Learn the pattern, beat the level.",
                "Restore the page and the high scores come back. I was fourth on the dot-eating game.",
                "Press any key to continue. Kidding. Just keep solving."
            ],
            levels: ["LEVEL 1. Tutorial vibes.", "The scanlines are getting fuzzy. Glitch is close.",
                "Bonus round! Every word is worth double. Not really. But it feels like it.", "Last level before the boss. Save your lives!"],
            boss: { before: "BOSS BATTLE: GLITCH. Don't let it scramble your squares!", win: "PAGE RESTORED. NEW HIGH SCORE!",
                lose: "GAME OVER. Insert coin? Coins are free here. Try again.", during: ["Combo!", "Frame-perfect!", "Glitch is lagging!"] },
            idle: ["01001000 01101001. That's 'Hi'.", "Beep boop. Sorry, wrong arcade.", "Old arcade games ran on less memory than this sentence."],
            done: ["HIGH SCORES RESTORED. You're at the top.", "Glitch is a speedrun trick now. Officially a feature."]
        },
        library: {
            intro: "Oh! A living reader. Welcome. I'm Boo. Please mind the floating candles.",
            lore: [
                "This library holds a copy of every book ever written. Ghosts like me keep them dusted. Forever. It's a long job.",
                "The Phantom Librarian bound our page into a book that reads itself backwards.",
                "I was his apprentice. He taught me to shelve by moonlight and never dog-ear a page.",
                "Then he decided books were too precious to read. Now anyone who reads out loud gets shushed into silence.",
                "These glasses don't help me see. Ghosts see fine. They help me look studious.",
                "Library tip: if a clue sounds strange, read it again slowly. It's usually telling you something.",
                "Free the page and the reading rooms open again. Children, noise, crumbs. I can't wait.",
                "I'm not scary. I'm a little see-through. There's a difference."
            ],
            levels: ["Front desk. Quiet please. Well, quiet-ish.", "The fiction section. The books are whispering.",
                "The restricted section. Keep a candle close.", "The Phantom's office is just past the archive."],
            boss: { before: "The Phantom Librarian! Don't let him possess your clues!", win: "The page! The books are reading forwards again!",
                lose: "Shushed. For now. We'll be back after hours.", during: ["Turn the page faster!", "Read it out loud!", "He's fading!"] },
            idle: ["Boo! Sorry. Habit.", "I've read every book here twice. The dictionary three times.", "Overdue? Don't worry. Ghosts don't charge fines."],
            done: ["The reading rooms are full. Crumbs everywhere. I love it.", "The Phantom reads bedtime stories now. Forwards."]
        },
        robot: {
            intro: "HELLO. I AM BOLT. Sorry, that was loud. Hello. I'm Bolt.",
            lore: [
                "The factory builds everything: toasters, rockets, the spring in your pen. Every machine starts as a word on a blueprint.",
                "Mega Unit X decided words were inefficient and fed our page into the shredder, one line at a time.",
                "Now the machines only beep. I'm the only one who still talks. I keep a dictionary in my chest panel.",
                "Mega Unit X built me, actually. I was its spell-checker. Then it deleted spell-check.",
                "My face is a screen. Right now it shows a smile. I picked a nice one.",
                "Robot tip: if something doesn't compute, reboot. Look away, look back, try the crossing word.",
                "Shut down Mega Unit X and the factory makes words again. I'd like a new font.",
                "I run on batteries and encouragement. You're providing both."
            ],
            levels: ["Assembly line one. Nice and steady.", "Conveyor speed increasing. Keep up.",
                "Warning lights. Normal. Probably.", "Mega Unit X's control room is next. Charging up."],
            boss: { before: "MEGA UNIT X. Its systems are strong. Your words are stronger. Go!", win: "Shutdown complete. The page is safe. Beep of joy!",
                lose: "System failure. Rebooting. Let's run that again.", during: ["Overclocked!", "Error in its favour? Not today!", "Efficiency: yours!"] },
            idle: ["Processing... processing... I like you.", "Fun fact: I'm 40% screws.", "My screen has 12 emotions. This is number 7: proud."],
            done: ["The factory hums with words now. I asked for a new font.", "Mega Unit X is a spell-checker now. A very thorough one."]
        },
        volcano: {
            intro: "Hey hey! I'm Ember. Don't touch me, I'm hot. Literally. Nice to meet you!",
            lore: [
                "Volcano Island is where words get forged. Strong words like 'brave' and 'stubborn' were hammered out right here.",
                "Magma Wyrm swallowed our page and sleeps on it in the heart of the volcano.",
                "Every time it snores, the island shakes and another word melts.",
                "The Wyrm used to guard the forge. It loved warm words. Then it fell asleep and dreamed it owned them.",
                "I'm a lava blob. I was born when a word melted. I think it was 'cheerful'.",
                "Island tip: hard clues are like rock. Heat them up and they soften.",
                "Pull out the page and the forge lights up again. The island stops shaking, too.",
                "The palm trees are my best friends. Very patient. Not very fireproof."
            ],
            levels: ["Beach level! Warm sand, easy words.", "The jungle's steaming. Keep cool.",
                "Rumble... that's the Wyrm snoring.", "The crater's edge. Very hot up here. For you. I love it."],
            boss: { before: "Magma Wyrm! Don't let the lava melt your letters!", win: "The page! It's warm, but it's whole! The island stopped shaking!",
                lose: "Melted. Cool down and try again.", during: ["Hot streak!", "You're on fire! In a good way!", "It's cooling off!"] },
            idle: ["Sizzle. Sorry. Happy sizzle.", "I could toast a marshmallow for you. Carefully.", "Lava is basically rock having a really good day."],
            done: ["The forge is lit. I made you a word: 'champion'.", "The Wyrm guards the forge again. Awake this time."]
        },
        space: {
            intro: "Nova reporting. The signal's weak out here. The Void eats everything, even radio.",
            lore: [
                "This is where it started. The Void tore the Everbook apart and threw its pages to every world you've visited.",
                "The Void isn't a monster, exactly. It's an empty space that wants to stay empty. Words fill things up.",
                "Every page you've won back is in your book. That's why the Void has been watching you.",
                "I was sent to map the stars. Every star has a name, and names are words. You can see the problem.",
                "My suit is rated for the vacuum of space. Not for a vacuum of meaning. Let's be quick.",
                "Space tip: when everything's dark, find the brightest letter and build from there.",
                "Beat the Void and the Everbook is whole again. Every word, back where it belongs.",
                "I've seen fourteen worlds through your eyes. Thank you for the view."
            ],
            levels: ["Launch! Low orbit, easy start.", "Asteroid field. Dodge the hard clues.",
                "The stars are going out ahead. The Void is close.", "Final approach. Everything you've learned, use it now."],
            boss: { before: "The Void. Every word you know against nothing at all. Let's finish the book.", win: "The Everbook is whole! The stars have their names back!",
                lose: "Lost the signal. Regroup, recharge and try again. It can be beaten.", during: ["Hold the line!", "Every word is light!", "It's shrinking!"] },
            idle: ["Beep. That's me thinking in space.", "Zero gravity makes my thoughts float off. Hold on.", "Space is silent, so I hum to keep us company."],
            done: ["Every star has its name back. I'm making a map.", "The Void's quiet now. Turns out it just needed a dictionary."]
        },
        // the secret worlds: each has someone of its own, met inside
        hollow: {
            intro: "A visitor! Down here! I'm Glim. I glow. It's most of what I do.",
            lore: [
                "I grew from a word the Giant Squirrel buried. The word was 'please'. I've been very polite ever since.",
                "Every glowcap in the Hollow is a word that sat in the dark too long. Some of my best friends are adverbs.",
                "The Giant Squirrel was a tiny kit once. One hard winter it ran out of food, and it decided it would never run out of anything again.",
                "It's been hoarding for a hundred winters. Nuts first. Then pinecones. Then words.",
                "The little squirrels work for it. They're not bad. They just get paid in hazelnuts.",
                "This lantern's an acorn that didn't want to be hoarded. We have an understanding.",
                "Dig the hoard back up and the forest gets its words again. Even the ones nobody remembers losing.",
                "Mushroom tip: growth happens underground. If a clue isn't coming, work around it. It'll pop up."
            ],
            levels: ["Mind the roots. They move.", "Smell that? A thousand winters of acorns.", "The glowcaps are brighter here. We're close.", "I can hear it chewing. Big chewing."],
            boss: { before: "That's it. That's the Giant Squirrel. It's a lot of squirrel. Stay in my light!", win: "We beat it! Look at the whole hoard light up!",
                lose: "It sat on us. With its whole tail. We'll glow back.", during: ["Dig, dig, dig!", "Don't let it hoard your letters!", "I've never shone this hard!"] },
            idle: ["If I flicker, that's just me blinking.", "Do mushrooms dream? I dreamed I was a lamp.", "Please. Sorry. I can't stop saying it."],
            done: ["The forest has words it forgot it had.", "The Giant Squirrel is napping. On a much smaller pile."]
        },
        atlantis: {
            intro: "Hear ye, hear ye! Ahem. Hello. I'm Marlow. I used to be the royal herald.",
            lore: [
                "Every morning I swam the streets announcing the news. Atlantis had so much news.",
                "Atlantis didn't sink by accident. Poseidon pulled it down so nobody could take it from him.",
                "At first he only kept the treasure. Then the maps. Then he asked me to stop announcing things, because the words were his too.",
                "A herald with nothing to say is just a seahorse. So I kept this one scroll. It's blank. I'm hopeful.",
                "The lights are still on. Somebody has been changing the bulbs for a thousand years. Probably eels.",
                "Lately he's been spearing letters out of the current with that trident. Whole messages, gone.",
                "When the Coral Reef's page goes home, I get to announce it. I've been practising.",
                "Herald tip: read the clue aloud. Some of them only make sense when you hear them."
            ],
            levels: ["Down the old steps. Watch the jellyfish.", "This was the library. Now it's a fish library.", "The palace gates. Heads down, fins in.", "There's the king's statue. He made it himself."],
            boss: { before: "Presenting His Majesty, Poseidon! Habit. Watch the trident!", win: "Hear ye! The page is free! Oh, that felt wonderful!",
                lose: "He's still king. For today. Regroup in the kelp.", during: ["Snap that trident!", "Let it be known: you're winning!", "The tide's turning our way!"] },
            idle: ["Seahorses swim upright. It's more dignified.", "Announcing: a short pause.", "Down here, bubbles are basically small balloons."],
            done: ["I announce the news every morning again. Today's: you're wonderful.", "Poseidon asked me to read him the headlines. Politely."]
        },
        dunes: {
            intro: "Whoa, careful, I was rolling! I'm Kip. I look after the old road. What's left of it.",
            lore: [
                "Before the dunes came up this high, there was a road with a sign every mile. I polished every one.",
                "Something long lives under the sand. Caravans call it the Sandworm. Nobody calls it to its face.",
                "It eats sentences. Whole ones. You can hear them rattling around in there.",
                "It ate my favourite sign. 'Welcome. Water Ahead.' Very popular sign.",
                "This ball? I roll up loose letters before the worm gets them. So far I've got a K.",
                "The Sphinx and the worm don't talk. Something about a riddle with no ending.",
                "Get the Desert's page back and I can paint the signs again. I've picked a lovely blue.",
                "Beetle tip: big jobs go in small pushes. One word, then the next, then look how far you've rolled."
            ],
            levels: ["Step where I step. The sand here is hungry.", "Ruins! The old road ran through here.", "Shh. The ground just hummed.", "There's a hole in the dune ahead the size of a house."],
            boss: { before: "The Sandworm! Break its sand balls, and don't stand still!", win: "It spat out the road! Every sign, every word!",
                lose: "It swallowed us. Then spat us out, because we're not sentences. Again.", during: ["Break the sand ball!", "It's surfacing!", "Keep rolling, it hates that!"] },
            idle: ["I've counted the grains in this dune. Lost count. Started again.", "Six legs, and I still trip.", "The quiet out here has a sound. It's sand."],
            done: ["The road has its signs back. I painted them twice.", "The Sandworm sleeps deeper now. I put up a sign: Do Not Disturb."]
        },
        cave: {
            intro: "Oh. A person. I'm Pumice. Don't mind me, I'm just a rock. A talking one.",
            lore: [
                "Before the Magma Wyrm, the mountain had a heart. The heart grew a temper. The temper grew legs.",
                "I'm a chip off that heart. I broke off and cooled before the temper got to me.",
                "The Lava Beast melts any word that falls into the fire. The Wyrm only borrows them. Big difference.",
                "The crystals on my head grew from words I caught on the way down. The purple one is 'maybe'.",
                "I float on lava. Very few rocks can say that. Very few rocks can say anything.",
                "The Beast isn't wicked. It's burning because nobody has told it anything cool in a very long time.",
                "When the Volcano's page goes home, I think its heart will settle. Mine will.",
                "Stone tip: pressure makes crystals. A hard clue is only a gem that isn't finished yet."
            ],
            levels: ["Careful, the floor's warm. Warmer. Okay, hot.", "Those crystals hum when you get a word right.", "The river's rising. Float if you can.", "I can see its eyes in the dark. Both of them."],
            boss: { before: "That's the rest of me. Mostly the angry bits. Cool it down with your words.", win: "The fire went out of its eyes. And the words came out of the lava.",
                lose: "Melted. I'll re-form. Give me a minute.", during: ["Cool it down!", "Write through the lava!", "It's cracking!"] },
            idle: ["I'm basically a nightlight with opinions.", "Lava's just rock that got excited.", "I tried skipping myself across the river. Four skips."],
            done: ["The cave is cool enough to sit in now. I'm sitting.", "The Beast is a mountain again. It says hello. Slowly."]
        },
        // Vigil, the little star that kept the Cursed Angel's prison shut
        rift: {
            intro: "Oh. Oh no. You came through the tear. I'm Vigil. I was the light that kept the prison shut, and I... let it go.",
            lore: [
                "A thousand years ago the Cursed Angel guarded the Everbook. It was the brightest thing in the sky.",
                "Then it started reading the book for itself. Every word, over and over. It decided the words should belong to it alone.",
                "The old light caught it trying to carry the Everbook away. They locked it at the edge of the sky, and they made me its keeper.",
                "The Void's darkness was the prison's walls. Nothing gets out of nothing. That was the idea, anyway.",
                "When you beat the Void, the walls fell. I held on as long as I could. I'm only a small star.",
                "See this key? It's the prison's. It doesn't fit anything any more. I carry it so I don't forget.",
                "The angel can't touch the book while you're writing in it. Every word you finish is light it can't take.",
                "Its feathers fall everywhere it goes. The white ones are what it was. The black ones are what it became.",
                "If we win, I want to stay up here and keep watch again. Over everyone this time, not just one prisoner."
            ],
            levels: ["It's watching through the tear. Finish words fast, and swat its tricks away!", "Deeper in. The corruption is thicker here. Keep your light up.",
                "Long words up here. Long words, long shadows. I'll keep shining.", "Last stretch before the angel itself. It's going to try everything."],
            boss: { before: "There it is. The Cursed Angel. Watch for the rows its rays aim at, and don't let it take the book!", win: "It's over. Its light is out, and the rift is closing. Thank you. Truly.",
                lose: "It took the board. But it hasn't taken the book. Again, together.", during: ["Its wings are shaking!", "Every word is light!", "Keep writing, it can't stand it!"] },
            idle: ["Twinkle. That's a star thing, sorry.", "I used to count the feathers. Then I ran out of numbers.", "If you're stuck, start where two words cross. Light gathers there."],
            done: ["The sky feels lighter without the tear.", "I keep watch now. Nothing bad gets past a star that's paying attention."]
        },
        // Bit again, in the arcade after Glitch took it back past every limit
        overdrive: {
            intro: "Player 1! It's still me, Bit. Still one bit. It's just that today the 1 is VERY loud.",
            lore: [
                "Remember the high scores we saved? Glitch watched them come back. It did not enjoy that.",
                "It plugged itself into every cabinet at once. Then the claw machine. Then, I think, a toaster.",
                "That much power doesn't fit in one bug. See the cracks? It's leaking light at the seams.",
                "It tore our page right back out of the Everbook. In front of me. I yelled in binary.",
                "Overdrive rule one: it hits fast. Rule two: it breaks fast. Rule two is our favourite.",
                "Every word you finish knocks pieces off its board. Don't save them up. Throw them.",
                "I'm picking up static from all this. If I say anything strange, it's the WATERMELON.",
                "The machine room is overheating. I'm fine. I'm a little bit pink. Pinker.",
                "When this is over I want a quiet cabinet. One game. No explosions. Maybe one explosion."
            ],
            levels: ["Voltage rising! Finish words before the meter fills.", "Error windows everywhere. Eyes on the board.",
                "It's wired the whole floor to itself. Keep cutting the power.", "The core's right ahead. I can hear it humming. Badly."],
            boss: { before: "SUPERCHARGED GLITCH! It's faster than anything, but it can't take a hit. Hit it with words!", win: "IT BLEW A FUSE! Page restored! NEW HIGHEST SCORE!",
                lose: "Overloaded. Reboot. It's closer to breaking than it looks. Again!", during: ["Crack!", "Hit it again!", "It's shorting out!"] },
            idle: ["Bzzt. Sorry. Bzzt.", "If I touch the screen it goes ZAP. I've checked eleven times.", "I've never had this much energy. I counted to two. Twice."],
            done: ["Power's back to normal. I'm a calm 1 again.", "Glitch is plugged into one nightlight now. Supervised."]
        }
    };

    const state = (): any => U.store.get("companions", {});
    const setState = (s) => U.store.set("companions", s);
    const pick = list => list[Math.floor(Math.random() * list.length)];
    const has = (world: string) => !!C[world];
    // where a world's companion keeps its place in its story
    const NEWCOMERS = ["hollow", "atlantis", "dunes", "cave"];
    const slot = (world: string) => (NEWCOMERS.includes(world) ? world + "-own" : world);
    const inCampaign = () => U.view() === "campaign" || (U.view() === "level" && typeof Campaign !== "undefined" && Campaign.playing && !Campaign.playing.special);

    // the next piece of the companion's story, then chat (and how it feels about its world once the page is back)
    function click() {
        const w = Worlds.current && Worlds.current.id;
        if (!inCampaign() || !has(w)) return null;
        const s = state(), c = C[w], seen = s[slot(w)] || 0;
        if (seen < c.lore.length) { s[slot(w)] = seen + 1; setState(s); return c.lore[seen]; }
        // (a secret world's story is the page its boss took)
        const won = typeof Campaign !== "undefined" && Campaign.pageWon && Campaign.pageWon(Campaign.pageOf(w));
        return pick([...c.idle, ...(won ? c.done : [])]);
    }
    // the map arrives at a world: hello (its intro the first time you see it)
    function greet(w) {
        if (!has(w)) return null;
        const s = state(), key = "met-" + slot(w);
        if (!s[key]) { s[key] = 1; setState(s); return [C[w].intro, "Click me any time and I'll tell you about this place."]; }
        return Math.random() < 0.35 ? pick(C[w].idle) : null;
    }
    const level = (w, n: number) => (has(w) && C[w].levels[n - 1]) || null;
    const boss = (w, k: number) => { if (!has(w)) return null; const v = C[w].boss[k]; return Array.isArray(v) ? pick(v) : v || null; };
    const loreLeft = w => (has(w) ? Math.max(0, C[w].lore.length - (state()[slot(w)] || 0)) : 0);

    return { click, greet, level, boss, loreLeft, has, list: C };
})();
