<p align="center">
  <a href="https://www.schmollcrossword.com"><img src=".github/assets/banner.svg" width="100%" alt="Schmoll Crossword: Daily Crosswords, A Campaign and Boss Fights"></a>
</p>

<p align="center">
  <b>A crossword game with a whole world behind it.</b><br>
  Solve five new puzzles a day, then sail between fifteen islands and race their bosses to the last word.<br>
  It runs in your browser and it's free, with no ads and no account needed.
</p>

<p align="center">
  <a href="https://www.schmollcrossword.com"><img src=".github/assets/play-button.svg" height="64" alt="Play Free at schmollcrossword.com"></a>
</p>

<p align="center">
  <a href="https://github.com/milesjdantonio/SchmollCrossword/actions/workflows/test.yml"><img src="https://github.com/milesjdantonio/SchmollCrossword/actions/workflows/test.yml/badge.svg?branch=main" alt="Tests"></a>
  <img src="https://img.shields.io/badge/version-0.9.6-ffb02e" alt="Version 0.9.6">
  <img src="https://img.shields.io/badge/official%20release-January%205%2C%202027-7a2580" alt="Official release: January 5, 2027">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-all%20rights%20reserved-34155f" alt="License: all rights reserved"></a>
</p>

<p align="center">
  <a href="#five-puzzles-a-day">Daily</a> ·
  <a href="#fifteen-islands">Campaign</a> ·
  <a href="#a-boss-on-every-island">Bosses</a> ·
  <a href="#more-than-500-rewards">Rewards</a> ·
  <a href="#how-a-puzzle-is-made">How It Works</a> ·
  <a href="#run-it-yourself">Run It</a> ·
  <a href="#credits-and-licenses">Credits</a>
</p>

<p align="center">
  Follow the game on <a href="https://www.tiktok.com/@schmoll.crossword">TikTok</a> and <a href="https://www.instagram.com/schmollcrossword">Instagram</a>
</p>

## Five Puzzles a Day

<img src=".github/assets/daily.webp" width="100%" alt="The last two words of a daily puzzle are typed with a comet trail, then the solved board falls into a black hole and a rocket flies out">

Easy, Medium, Hard, a bigger Challenge and a Boss. Everyone gets the same five, and new ones arrive at your own midnight.

- **Keep a streak.** Streak freezes save it when you miss a day.
- **Climb the leaderboard,** or keep one with just your friends.
- **Send a challenge.** A friend plays the same puzzle, then you both see the results side by side.
- **Take your time.** The Puzzle of the Week is a big 11×11, and the Archive keeps every past daily.
- **Make your own.** Draw a grid in the Builder, write the clues and share it with a link.

## Fifteen Islands

<img src=".github/assets/islands.webp" width="100%" alt="The fifteen islands: Notebook, Garden, Acorn Woods, Candy Hills, Coral Reef, Snow Day, Rainy City, Sky Kingdom, Desert Caravan, Big Top Carnival, Neon Arcade, Haunted Library, Robot Factory, Volcano Island and Deep Space">

The Everbook held every word there is, until it was torn into fifteen pages. Make a hero, meet a companion on each island and win the pages back.

Every level teaches a real crossword skill, from plain definitions to wordplay and misdirection. Every island is also a look for the whole game, with its own animated scene, sounds and win, in light and dark. A few more worlds are hidden, and finding them is up to you.

## A Boss on Every Island

<img src=".github/assets/boss-fight.webp" width="100%" alt="A race against the Magma Wyrm: small dragons fly across the crossword and burn letters off it, and the player types them back">

You and the boss each have a crossword, and the first to finish wins. It will burn your letters, freeze your squares and hide your clues. Finish a word to block a move, click its weak spot to turn it back, or answer with abilities of your own.

## More Than 500 Rewards

<img src=".github/assets/rewards.webp" width="100%" alt="Three decorated boards side by side: falling leaves with a vine trail, a rainstorm with a lightning trail, and glowing lava with a phoenix feather trail">

Boards that move, highlights, fonts, typing trails, win effects, icons and banners. You earn all of them by playing, and nothing costs real money.

## Made for Phones Too

<img src=".github/assets/phones.webp" width="100%" alt="Four phone screens: a daily puzzle in space, the map of the islands, the Garden island and a boss fight in the snow">

Play in the browser or add it to your home screen. Signing in with Google is optional and carries your progress between devices. There are no trackers, and visits are only counted as daily totals.

## How a Puzzle Is Made

The game builds its own puzzles. Each daily is made once and saved, which is how everyone gets the same one.

<picture><source media="(max-width: 600px)" srcset=".github/assets/how-a-puzzle-is-made-phone.svg"><img src=".github/assets/how-a-puzzle-is-made.svg" width="100%" alt="Six steps: words sorted by difficulty, black squares picked by the date, a solver fills the grid, every answer gets a clue, a second look rewrites weak clues, and the puzzle is saved once so everyone gets the same one"></picture>

- **The solver** always fills the slot with the fewest words left that fit, and looks patterns up in a letter tree. It never repeats an answer or uses two forms of one word, and it steers away from recent answers.
- **The clues** are written with help from Claude, an AI model by Anthropic. When the server asks it for clues, it sends only the answer words, never anything about a player.
- **More than 5,000 puzzles come with the game,** including the whole campaign and every daily through June 20, 2027. Those need no AI calls at all.

## Under the Hood

<picture><source media="(max-width: 600px)" srcset=".github/assets/how-it-fits-together-phone.svg"><img src=".github/assets/how-it-fits-together.svg" width="100%" alt="Your browser loads the website (TypeScript, React, PixiJS and GSAP). The website talks to the server (Java and Spring Boot), which keeps the puzzles, the leaderboards and shared puzzles. Cloud saves are only used if you sign in."></picture>

- **Fast on purpose.** The game aims for up to 120 frames a second and lowers the detail by itself on slower devices.
- **Tested on every push:** the puzzle solver, the shipped puzzles, the scoring, the screens, and a real browser opening the finished site.
- **The music** changes with every boss phase, and some of it was composed for the game.

## Run It Yourself

You need **Java 17+**, **Maven** and **Node 22+**.

```bash
git clone https://github.com/milesjdantonio/SchmollCrossword.git
cd SchmollCrossword

# build the website
cd frontend
npm ci
npm run build
cd ..

# start the game, then open http://localhost:8080
mvn spring-boot:run -Dweb.dir=frontend/dist
```

Everything that comes with the game works without an API key.

<details>
<summary><b>Run the tests</b></summary>
<br>

```bash
mvn test                           # the server and the shipped puzzles
node --test src/test/js/*.mjs      # the game's rules, clues and scoring
cd frontend && npm test            # the screens and effects
```

The checks that call the paid Claude API only run with `-Dlive=true`.

</details>

<details>
<summary><b>Make new puzzles with your own API key</b></summary>
<br>

Dailies past the shipped ones need an Anthropic API key. The server reads it from the `ANTHROPIC_API_KEY` environment
variable, or from `~/.schmoll-crossword/anthropic-api-key.txt`. Keep the key out of the repository, and set a spending
limit on it.

</details>

<details>
<summary><b>Host it</b></summary>
<br>

[`render.yaml`](render.yaml) describes the way the live site is hosted on Render: the website as a static site (built from
`frontend/`), and the server as a Docker web service that the site passes `/api/*` and `/r/*` on to. Make a Blueprint from the
repository and type in the values it asks for. If your server gets a different address than
`schmoll-crossword-api.onrender.com`, change the two rewrite destinations.

The [`Dockerfile`](Dockerfile) builds the server only. Give it a persistent disk at `/data` so saved puzzles, the
leaderboard and reports survive restarts.

| Variable | Default | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | (none) | The Claude API key, for new puzzles |
| `PORT` | `8080` | The port the server listens on |
| `PUZZLE_DIR` | `/data` in Docker, `puzzles` locally | Where generated puzzles, the leaderboard and reports are saved |
| `ADMIN_KEY` | (none) | Opens the admin page (`/admin.html`): player reports, hiding a name, switching a puzzle off |
| `MAKE_DAILIES_AHEAD` | `0` (off) | How many days of dailies to keep made ahead (each costs a little) |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | (none) | Turn on sign-in with Google ([SUPABASE.md](SUPABASE.md)); the public (anon) key only |
| `SPRING_MAIL_HOST`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `REPORT_EMAIL_TO` | (none) | A daily email to the developer, and a warning when the month's traffic runs low |
| `TRAFFIC_LIMIT_GB` | `5` | The month's traffic the host includes; the warnings come at 50%, 80% and 100% of it |
| `SHOW_DEMO` | `true` (`false` in Docker) | The local design pages at `/demo` |
| `TZ` | `America/New_York` | The server's time zone |
| `SITE_URL` | (the request's) | The website's public address, for share links, when the pages are served elsewhere |

</details>

<details>
<summary><b>Find your way around the code</b></summary>
<br>

```
frontend/src/                    the game: TypeScript and React
    campaign/, game/             the islands, boss fights and the crossword board
    effects/, rewards/, art/     scenes, win effects, typing trails and drawings
    features/                    the screens: stats, collection, account, builder...
web/                             the page, styles, pictures, fonts and audio
src/main/java/com/crossword/     the server: puzzle generator, clues, leaderboard and API
src/main/resources/
    campaign/, daily/, weekly/   the puzzles that come with the game
    words.txt and *-words.txt    the answer list and its difficulty filters
src/test/                        tests for the server and the game's rules
supabase/schema.sql              the tables for cloud saves
render.yaml, Dockerfile          hosting
```

</details>

## What's New

**v0.9.6, Rewards Remade:** new boards, highlights, typing trails and win effects, a full-screen preview for every reward, and new shapes for the daily puzzles.

<details>
<summary><b>Earlier versions</b></summary>
<br>

| Version | Name | Date | What's new |
|---|---|---|---|
| v0.9.5 | Bug Fix | December 27, 2026 | Saving never reloads the page, and nothing is counted twice |
| v0.9.4 | Bug Fix | December 26, 2026 | Settings and your world follow your account, a slider and a preview for every kind of sound, easier streak freezes |
| v0.9.3 | Saved & Synced | December 26, 2026 | Cloud saves start for everyone signed in, a saving icon, Save Now, erasing local or cloud data |
| v0.9.2 | Play Anywhere | December 26, 2026 | Cloud saves, streak freezes, installing the game, a daily reminder, Reduce Flashing on the start screen, a Contact page |
| v0.9.1 | Bug Fix | December 26, 2026 | Longer hero names, whole boss pictures, sounds that start on time |
| v0.9.0 | Performance & Ability Rework | December 26, 2026 | Up to 120 frames a second, 80 new boss moves, new ultimates, Performance settings |

The full list is in the game: Settings > Help & Legal > Changelog.

</details>

Found a bug? [Open an issue](https://github.com/milesjdantonio/SchmollCrossword/issues), or press Report a Problem under any puzzle. For anything about security, see [SECURITY.md](SECURITY.md).

## Credits and Licenses

Made by Miles D'Antonio. The music composed for the game was composed by Claude, an AI model by Anthropic.

- **Code, art, animations, story and characters:** © 2026 Miles D'Antonio, all rights reserved. You're welcome to read the
  code and play the game, but not to republish it or build on it without permission: see [LICENSE](LICENSE). It's no longer
  under the MIT License; only copies that were published with that license keep it.
- **Word lists, puzzles and clues:** [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), because
  the answer list is adapted from [Spread the Word(list)](https://www.spreadthewordlist.com/) by Brooke Husic and
  Enrique Henestroza Anguiano. It is also built from [SCOWL](http://wordlist.aspell.net/) by Kevin Atkinson
  (`SCOWL-Copyright.txt`). Non-commercial use only, which is why the game stays free.
- **Music and sounds:** from [Kenney](https://kenney.nl/) and artists on [OpenGameArt](https://opengameart.org/).
  Almost all are public domain (CC0); some songs need credit (CC BY, CC BY-SA or OGA-BY). Every track and author is in
  `web/audio/CREDITS.txt` and on the game's Credits page.
- **Fonts:** SIL Open Font License, served from the site (`web/fonts/OFL/`).

[NOTICE.md](NOTICE.md) lists exactly which license covers which files.

Inspired by daily mini crosswords such as the NYT Mini. Not affiliated with The New York Times.

<p align="center">
  <a href="https://www.schmollcrossword.com"><b>Play Schmoll Crossword</b></a>
</p>
