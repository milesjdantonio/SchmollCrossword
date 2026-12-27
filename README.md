# Schmoll Crossword

A free crossword game for the browser: small daily puzzles and a campaign through floating island worlds with boss fights. The puzzles are made by the game itself, and it stays free, with no ads and no account needed.

**Play it: [schmollcrossword.com](https://www.schmollcrossword.com)** · **Official release: January 5, 2027** (you can already play it)

Inspired by daily mini crosswords such as the NYT Mini. Not affiliated with The New York Times.

## What's in it

**Daily.** Five puzzles a day, the same for everyone, new at each player's midnight: Easy, Medium and Hard 5×5 grids,
a bigger Challenge grid (6×6 up to 9×9), and the Daily Boss. Scores count toward a streak, a world leaderboard and a leaderboard of just you and the friends you add.
Every earlier day's dailies stay in the **Daily Archive**, a calendar of past puzzles to replay for practice.
The **Puzzle of the Week** is a big 11×11 grid, new every Sunday, with a leaderboard of its own, and you can send
any daily to a friend as a challenge: they play the same puzzle and see both results side by side.
The **Builder** lets you draw a grid, write your own answers and clues, and share it with a link.

**Campaign.** Fifteen worlds, each a floating island with five levels, from the Notebook to Deep Space, plus five
harder secret worlds hidden along the way. The Atlas shows every island at once on a twilight sea, and the
Everbook holds the shop, your skills, your hero and the story so far. Every level teaches a crossword skill (fill-in-the-blanks, wordplay,
misdirection, long answers...), and every world ends in a boss: a race against a rival solving its own board, with
moves to dodge and counter, your own abilities, items from the shop, and a story about a torn book of every word.
Make a hero, meet each world's companion, and watch your hero travel from world to world.

**Worlds.** Every campaign world is also a look for the whole game, with a light and a dark mode, its own animated
scene, sounds, mascot and win animation, plus a plain Classic look.

**Rewards.** Daily and weekly quests, boxes, and a Collection of player icons, banners, board colors, fonts,
highlights, win effects and typing trails, all earned by playing. Nothing is for sale.

**Yours.** Progress, scores, streaks, stats, achievements and settings are saved in your browser. No account is
needed. Signing in with Google is optional and carries your progress to your other devices (off unless the host sets it
up: see [SUPABASE.md](SUPABASE.md)). There are no cookies or trackers; visits are counted only as daily totals.

## Versions

| Version | Name | Date | What's new |
|---|---|---|---|
| v0.9.7 | Rewards in Motion | December 27, 2026 | Every icon, banner, boss and companion acts out its own press |
| v0.9.6 | Rewards Remade | December 27, 2026 | Every painted reward redone, with a full-screen preview |
| v0.9.5 | Bug Fix | December 27, 2026 | Saving never reloads the page, and nothing is counted twice |
| v0.9.4 | Bug Fix | December 26, 2026 | Settings and your world follow your account, a slider and a preview for every kind of sound, easier streak freezes |
| v0.9.3 | Saved & Synced | December 26, 2026 | Cloud saves start for everyone signed in, a saving icon, Save Now, erasing local or cloud data |
| v0.9.2 | Play Anywhere | December 26, 2026 | Cloud saves, streak freezes, installing the game, a daily reminder, Reduce Flashing on the start screen, a Contact page |
| v0.9.1 | Bug Fix | December 26, 2026 | Longer hero names, whole boss pictures, sounds that start on time |
| v0.9.0 | Performance & Ability Rework | December 26, 2026 | Up to 120 frames a second, 80 new boss moves, new ultimates, Performance settings |

The full list is in the game: Settings > Help & Legal > Changelog.

## How the puzzles are made

1. **Words.** The answers come from a list of everyday words, sorted into difficulty tiers, with offensive and
   crossword-only words left out. Easier puzzles draw from the easier tiers.
2. **Grid.** A backtracking solver fills the grid, always picking the slot with the fewest words that fit, looking
   patterns up in a letter tree. It never repeats an answer or uses two forms of one word, and it steers away from
   recent answers. The same seed always gives the same grid, which is how a daily is the same for everyone.
3. **Clues.** Claude, an AI model by Anthropic, writes a clue for each answer at the puzzle's difficulty, and a second
   pass reviews them. Only the answer words are sent. Each daily is written once and saved, so everyone gets the same
   clues.

The campaign's puzzles and the first weeks of dailies ship with the game, so most of it runs without any API calls.

## Running it

You need **Java 17 or newer** and **Maven**.

```bash
mvn spring-boot:run        # then open http://localhost:8080
mvn test                   # the test suite (the paid Claude checks only run with -Dlive=true)
node --test "src/test/js/**/*.test.mjs"   # the browser game's scoring and achievement tests (Node 20+)
```

New puzzles (dailies past the shipped ones) need an Anthropic API key. The server reads it from the
`ANTHROPIC_API_KEY` environment variable, or from `~/.schmoll-crossword/anthropic-api-key.txt`. Keep the key out of
the repository. Everything that ships with the game works without one.

## Hosting

The `Dockerfile` builds and runs the server on any host that runs Docker images. Give it a persistent disk at `/data`
so saved puzzles, the leaderboard and reports survive restarts, and set a spending limit on your API key.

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

### As two services on Render

`render.yaml` describes the other way to host it: the website as a static site (`node web-build/build.mjs` builds
`web/` into `dist/`), and the server as a Docker web service that the site passes `/api/*` and `/r/*` on to. In Render,
make a Blueprint from the repository and type in the values it asks for. `SITE_URL` is the website's public address,
used by share links. If the server gets a different address than `schmoll-crossword-api.onrender.com`, change the two
rewrite destinations.

## Project layout

```
src/main/java/com/crossword/     the server: the generator, clues, puzzles, campaign, leaderboard and API
web/                             the website: HTML, CSS, JavaScript, fonts and audio
web-build/                       builds the website for a static host
render.yaml                      the two services on Render
src/main/resources/
    campaign/, daily/            puzzles made ahead of time
    words.txt and *-words.txt    the answer list and its difficulty filters
src/test/java/com/crossword/     JUnit tests
src/test/js/                     tests for the game's own scripts (node --test)
```

## Credits and licenses

Made by Miles D'Antonio. The music composed for the game was composed by Claude, an AI model by Anthropic.

- **Code, art, animations, story and characters:** © 2026 Miles D'Antonio, all rights reserved. You're welcome to read the
  code and play the game, but not to republish it or build on it without permission: see [LICENSE](LICENSE). It's no longer under the MIT
  License; only copies that were published with that license keep it.
- **Word lists, puzzles and clues:** [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), because
  the answer list is adapted from [Spread the Word(list)](https://www.spreadthewordlist.com/) by Brooke Husic and
  Enrique Henestroza Anguiano. It is also built from [SCOWL](http://wordlist.aspell.net/) by Kevin Atkinson
  (`SCOWL-Copyright.txt`). Non-commercial use only, which is why the game stays free.
- **Music and sounds:** from [Kenney](https://kenney.nl/) and artists on [OpenGameArt](https://opengameart.org/).
  Almost all are public domain (CC0); some songs need credit (CC BY, CC BY-SA or OGA-BY). Every track and author is in
  `web/audio/CREDITS.txt` and on the game's Credits page.
- **Fonts:** SIL Open Font License, served from the site (`web/fonts/OFL/`).

[NOTICE.md](NOTICE.md) lists exactly which license covers which files.
