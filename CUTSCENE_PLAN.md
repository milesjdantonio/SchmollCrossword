# Cutscene Audit and Plan

Scope: the arrival scenes (`frontend/src/art/travel.ts`, 21 scenes, `web/css/travel.css`) and the secret-world reveals
(`frontend/src/art/heist.ts`, 5 scenes). Status: audit from reading the code only. Nothing here has been seen in a
browser; every item marked (check) needs one.

## What the rest of the game does

- **Boss intros** (`Bosses.intro`, `boss-intro.css`): a staged piece with a fixed lettering pair (Cinzel + Nunito), the
  boss's own colours as CSS variables, a `still` variant for reduced motion, and a hold that waits for the song's
  downbeat (`until(lead)`).
- **Ultimates** (`frontend/src/ultimate/`): GSAP timelines, one shared drawing layer, a view that is torn down on exit.
- **Story** (`story.ts`): its own composed score, skippable, and each scene waits for the music.
- **Reveals and arrivals have composed music only for two cases**: the Rift (`scene/reveal-rift`) and the heists
  (`reveal-*.mp3`). The other 20 arrivals share one pitched chime.

## Gaps

1. **Sound.** 20 of 21 arrivals have no soundtrack of their own, which is the biggest difference from the boss intros,
   story and heists. Beats (shake, flash, bursts) are tied to a generic tone.
2. **Engine.** One bespoke clock and camera (`frame(t)`, `s.cam`) with hand-timed keyframes. Everything newer uses GSAP.
   The scenes work, but they cannot be paused, scrubbed or sped up for tests except by the fake-clock trick used for
   the trailers, and each scene's timing is tangled into its drawing code.
3. **Chrome copy.** "Click to skip" and the sentence-style caption break the copy rule (short Title Case, no filler).
4. **Reduced motion and keyboard.** Boss intros have a `still` mode. Not confirmed for arrivals: check whether Escape,
   Enter and Space skip, and what reduced motion shows (check).
5. **Lettering.** The title card uses `travel.css` fonts instead of the intro pair, so it reads as a different game
   (check).
6. **Hero visibility.** The hero is drawn in each scene's own style; check it matches the hero maker's look at 1280 and
   at phone width (check).
7. **Performance.** The canvas particle system is capped per CLAUDE.md rules but has not been measured at 200% scaling
   on the newest scenes (check).
8. **Rift reveal.** It has no heist scene; its 16.8 s arrival is the reveal. The "1 s at 5:14" in `cutscenes.mp4` is
   probably the recorder having nothing to film, not a cut-short scene (check by watching the video).

## Plan, in order (one scene or one change per commit, so each can be reverted)

1. **Chrome first, all scenes at once, small:** caption and skip copy to Title Case, the intro lettering pair, one
   skip behaviour (click, Escape, Enter, Space), reduced motion shows one still frame with the card.
2. **Sound:** a short composed cue for each arrival, rendered like the reveal cues
   (`boss-music/drafts/composed-*/reveals.py`), tied to the scene's existing beat times. Start with the six most-seen
   worlds (the first campaign ones).
3. **Hero and stage pass:** hero art and shadow match the maker; nothing important sits where the title card lands.
4. **Timing extraction:** move each scene's beat times into a small table so sound and drawing read the same numbers
   (a precondition for step 2 staying in sync). No GSAP migration unless the user asks: it is a rewrite of about 2,300
   lines for no visible change.
5. **Browser pass, one session, only with the user's OK, only through `tools/browser-test/cdp.mjs`:** frame grabs of
   each scene at 1280x720 and 390x667, skip by each key, reduced motion, frame times at 200% scaling.

## Questions for the user

- Which scenes bother them most: arrivals, reveals, or both? Any specific world?
- Feature freeze (12/10/26): this is polish of existing scenes, not a new feature, but step 2 adds audio assets. Do
  they want it before launch, or only steps 1 and 3?
- OK for one browser session for step 5?
