// The screens around the game: Home, Settings, the top bar and its menus, switching screens (#daily, #stats...), the
// start-up intro and the update notice. Until the new app ships, web/js/app.js does the same: change both.
import { flashNoticeSeen } from "../core/flash-notice";
import { homeScreen } from "../features/home/Home";
import { leaderboardPage } from "../features/leaderboard/LeaderboardPage";
import { settingsPage } from "../features/settings/Settings";
import { saveNow } from "../features/account/cloud";
import { eraseCloudData, useAuth } from "../features/account/auth";
import { saveNote } from "../features/account/saving";
import * as freezes from "../game/freezes";
import { dayKey } from "../game/score";

/** Starts the page. Call once every old script has run. */
export function startApp() {
  const $ = U.$;
  const root = document.documentElement;
  // ---------------------------------------------------------------------------------------------
  // Offline: the service worker (sw.js) keeps the site and every puzzle you've opened. A notice says when you're
  // offline (new puzzles and the leaderboard wait for a connection), and today's dailies are kept in the background
  // once a day, so they can be played offline later
  // ---------------------------------------------------------------------------------------------
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
      addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(err => console.warn("offline support", err)));
  }
  const offlineEl = U.el("p", { class: "offline-note", role: "status", hidden: true },
      U.el("b", { text: "Offline" }), U.el("span", { text: "Puzzles you've opened still work. New ones and the leaderboard wait for a connection." }));
  offlineEl.addEventListener("click", () => { offlineEl.hidden = true; });       // (tap it away; it comes back the next time you go offline)
  document.body.appendChild(offlineEl);
  let wasOff: boolean | null = null;
  const syncOnline = () => { const off = navigator.onLine === false; if (off !== wasOff) offlineEl.hidden = !off; wasOff = off; root.classList.toggle("offline", off); if (!off) keepToday(); };
  addEventListener("online", syncOnline);
  addEventListener("offline", syncOnline);
  function keepToday() {
      if (navigator.onLine === false || !navigator.serviceWorker || !navigator.serviceWorker.controller) return;
      const d = dayKey(new Date()), date = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
      if (U.store.get("keptDay", "") === d) return;
      (window.requestIdleCallback || (f => setTimeout(f, 3000)))(() => {
          Promise.all(["easy", "medium", "hard", "challenge"].map(k => fetch(`/api/daily?difficulty=${k}&date=${date}`).then(r => r.ok)))
              .then(oks => { if (oks.every(Boolean)) U.store.set("keptDay", d); }).catch(() => {});
      }, { timeout: 10000 });
  }
  setTimeout(syncOnline, 4000);

  // Someone who followed a link came for that puzzle, page or friend: the start screen would only be in the way
  const linked = /[?&](play|puzzle|friend)=/.test(location.search) || location.hash.length > 1;

  // A shared link (/r/... -> /?play=daily&d=medium&date=2026-11-02): today's daily, or that day in the Archive
  (() => {
      const q = new URLSearchParams(location.search), play = q.get("play"), d = q.get("d") ?? "", date = q.get("date") ?? "", own = q.get("puzzle");
      if (own) {
          // a shared custom puzzle: /?puzzle=<id>
          history.replaceState(null, "", location.pathname + location.hash);
          if (/^[a-z2-9]{10}$/.test(own)) setTimeout(() => Game.playCustom(own), 300);
          return;
      }
      if (!play) return;
      const vs = q.get("vs");
      history.replaceState(null, "", location.pathname + location.hash);
      const today = dayKey(new Date()), iso = `${today.slice(0, 4)}-${today.slice(4, 6)}-${today.slice(6)}`;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
      setTimeout(() => {
          if (play === "boss") { location.hash = "#daily"; return; }
          if (!["easy", "medium", "hard", "challenge"].includes(d)) return;
          const dared = vs && date <= iso && Challenge.accept(date, d, vs);                // a friend's challenge: their result to beat
          if (date === iso) { Game.difficultyFor.daily = d; if (U.view() === "daily") Game.show("daily"); else location.hash = "#daily"; }
          else Game.playPast(date, d);
          if (dared) setTimeout(() => Challenge.opened(date, d), 900);
      }, 300);
  })();

  settingsPage.mount();                    // the Settings form (React), before anything looks for its elements
  const screens = { home: $("#home-view"), game: $("#game-view"), campaign: $("#campaign-view"), stats: $("#stats-view"), leaderboard: $("#leaderboard-view"), settings: $("#settings-view"), archive: $("#archive-view"), account: $("#account-view"), builder: $("#make-view") };

  // ---------------------------------------------------------------------------------------------
  // Switching worlds (with the new world's transition)
  // ---------------------------------------------------------------------------------------------
  let switching = false;
  async function switchWorld(id: string) {
      if (switching || id === Settings.get("design")) return;
      switching = true;
      const w = Worlds.byId[id]!;
      Sound.play("worldSwap", id);
      await FX.transition(w.transition, () => {
          Settings.set("design", id);
          refreshWorldUI();
      });
      switching = false;
      Mascot.react("hello", { mood: "wow" });
  }
  function refreshWorldUI() {
      const w = Worlds.current;
      $("#world-toggle .wt-icon").textContent = w.icon;
      $("#world-toggle").title = "World: " + w.name;
      const v = U.view();
      if (v === "home") drawHome();
      if (v === "settings") drawSettings();
      if (v === "stats") StatsPage.draw();
      if (v === "leaderboard") leaderboardPage.draw();
      document.querySelectorAll<HTMLElement>(".world-card, .world-classic-bar").forEach(c => c.classList.toggle("on", c.dataset.wid === w.id));
      root.classList.toggle("mode-locked", w.modes.length < 2);
  }

  const previewCache = new Map();                 // world|mode -> its preview picture
  // a card for each world, with a little live preview of its scene
  // The cards' pictures are files (web/img/previews, drawn by scripts/world-previews.mjs): drawing twenty scenes as
  // Settings opened froze the page for up to a second. A card only draws its scene live while it's pointed at.
  try { localStorage.removeItem("schmoll.previews"); } catch (err) { /* storage blocked: nothing was kept */ }

  // The world cards go in the order the worlds come in the campaign (Campaign.java's course): a secret world right
  // after the world whose page it takes, Neon Overdrive beside the Arcade it replaces
  const WORLD_ORDER = ["paper", "garden", "squirrel", "hollow", "candy", "ocean", "atlantis", "snow", "rain", "sky", "desert", "dunes",
      "carnival", "arcade", "overdrive", "library", "robot", "volcano", "cave", "space", "rift"];
  const place = (w: { id: string }) => { const i = WORLD_ORDER.indexOf(w.id); return i < 0 ? WORLD_ORDER.length : i; };
  Worlds.place = id => place({ id });                       // (the credits list the music in this order too)

  function worldCards(container: HTMLElement, { compact = false } = {}) {
      container.innerHTML = "";
      for (const w of [...Worlds.list].sort((a, b) => place(a) - place(b))) {
          if (w.plain) continue;                    // Classic isn't a card: it's the plain bar underneath
          if (w.secret && !Campaign.secretOpen(w.id)) continue;   // a secret world: only once it has been found
          const card = U.el("button", { type: "button", class: "world-card" + (w.id === Settings.get("design") ? " on" : "") + (compact ? " compact" : ""), "data-wid": w.id, "aria-label": "Switch to the " + w.name + " world" },
              U.el("canvas", { class: "wc-preview", width: 396, height: 222, "aria-hidden": "true" }),
              U.el("span", { class: "wc-label" }, U.el("b", {}, U.el("i", { text: w.icon }), " " + w.name), null));
          container.appendChild(card);
          card.addEventListener("click", () => switchWorld(w.id));
      }
      // the Classic world: a plain bar across the bottom
      const plain = Worlds.list.find(w => w.plain);
      if (plain) {
          const on = plain.id === Settings.get("design");
          const bar = U.el("button", { type: "button", class: "world-classic-bar" + (on ? " on" : ""), "data-wid": plain.id, "aria-label": "Switch to the plain Classic page" },
              U.el("b", { text: plain.name }));
          bar.addEventListener("click", () => switchWorld(plain.id));
          container.appendChild(bar);
      }
      // draw the previews once laid out, a few each frame so the page never stalls (each world and mode's picture is
      // kept, so they come back at once); one animates while it's hovered
      const cards = [...container.querySelectorAll<HTMLElement>(".world-card")], theme = Settings.get("theme");
      const paint = (card: HTMLElement) => {
          const cv = card.querySelector("canvas")!, key = `${card.dataset.wid}|${theme}`;
          let anim: { step(dt: number): void } | null = null, stopAnim: (() => void) | null = null, last = 0;
          // (a canvas given a new size, even the one it has, makes the page lay itself out again)
          const show = (pic: HTMLImageElement | HTMLCanvasElement) => { if (cv.width !== pic.width || cv.height !== pic.height) { cv.width = pic.width; cv.height = pic.height; } cv.getContext("2d")!.drawImage(pic, 0, 0); };
          const kept = previewCache.get(key);
          if (kept) show(kept);
          else {
              const id = card.dataset.wid!, world = Worlds.list.find(w => w.id === id)!;
              const img = new Image();
              img.onload = () => { previewCache.set(key, img); img.decode().catch(() => {}).then(() => { if (!anim) show(img); }); };
              // no picture for this world (a new one, say): draw its scene
              img.onerror = () => { try { anim = Worlds.preview(cv, id, theme); resume(); } catch (err) { console.error(err); } };
              img.src = `img/previews/${id}-${world.modes.includes(theme) ? theme : world.modes[0]}.webp`;
          }
          const loop = (now: number) => {
              if (document.hidden || U.motion() === "still" || !card.matches(":hover")) { stopAnim = null; return false; }
              const dt = U.clamp((now - last) / 1000, 0, 0.05); last = now;
              anim!.step(dt);
              return true;
          };
          const resume = () => {
              if (stopAnim || !anim || !card.matches(":hover") || document.hidden || U.motion() === "still") return;
              last = performance.now();
              stopAnim = U.frames.add(loop, U.TOP, 2, "world-preview");
          };
          // (building a scene takes a moment, so it starts once the pointer rests on the card, not as it passes over)
          let rest = 0;
          card.addEventListener("pointerenter", () => {
              clearTimeout(rest);
              if (U.touch()) return;                    // (a finger never rests on a card: it scrolls past or picks it)
              rest = window.setTimeout(() => {
                  if (stopAnim || U.motion() === "still" || !card.matches(":hover")) return;
                  if (!anim) try { anim = Worlds.preview(cv, card.dataset.wid!, theme); } catch (err) { return; }
                  resume();
              }, 140);
          });
          card.addEventListener("pointerleave", () => { clearTimeout(rest); if (stopAnim) stopAnim(); stopAnim = null; });
          document.addEventListener("visibilitychange", () => { if (document.hidden) { if (stopAnim) stopAnim(); stopAnim = null; } else resume(); });
          Settings.on(key => { if (key === "effects") { if (U.motion() === "still") { if (stopAnim) stopAnim(); stopAnim = null; } else resume(); } });
      };
      // only cards on (or near) the screen are painted, one per frame (a detailed scene takes a while to build)
      const queue: HTMLElement[] = [];
      let stopQueue: (() => void) | null = null;
      const next = () => {
          if (!container.isConnected || Settings.get("theme") !== theme) { stopQueue = null; return false; }
          const card = queue.shift();
          if (card) paint(card);
          if (queue.length) return true;
          stopQueue = null;
          return false;
      };
      const scheduleNext = () => {
          if (!stopQueue && queue.length) stopQueue = U.frames.add(next, 30, 2, "world-preview-build");
      };
      const seen = new IntersectionObserver(entries => {
          for (const e of entries) if (e.isIntersecting) { seen.unobserve(e.target); queue.push(e.target as HTMLElement); }
          scheduleNext();
      }, { rootMargin: "300px" });
      cards.forEach(card => seen.observe(card));
  }

  // ---------------------------------------------------------------------------------------------
  // Screens: the part of the URL after "#" picks one (so Back and bookmarks work)
  // ---------------------------------------------------------------------------------------------
  let firstShow = true, warmQueued = false;
  function showView() {
      // (before anything changes, while the page's layout is still the last frame's: scrolling after the new screen
      // is shown made the browser lay the whole page out on the spot)
      // an address that isn't a screen is a lost page, not Home
      const asked = location.hash.slice(1);
      if (asked && asked !== "home" && asked !== "make" && U.view() === "home") { location.replace("/error/404.html"); return; }
      scrollTo({ top: 0 });
      const view = U.view();
      const gameView = view === "daily" || view === "level" || view === "past" || view === "weekly" || view === "custom";
      if (!Campaign.onView(view)) return;          // campaign screens wear the campaign's worlds (and #level needs a level)
      // a level lights up Campaign, but the Daily Boss belongs to Daily; the Puzzle of the Week and a shared puzzle are
      // Home's, and Stats and the Archive (in the menu by your account) light its arrow
      const tab = view === "level" ? (Campaign.playing && Campaign.playing.special) || "campaign" : view === "weekly" || view === "custom" ? "home" : view === "past" ? "archive" : view;
      document.querySelectorAll<HTMLElement>(".modes a, .me-pop a").forEach(a => a.classList.toggle("active", a.dataset.view === tab));
      $("#me-more").classList.toggle("active", tab === "stats" || tab === "leaderboard" || tab === "archive");
      for (const [name, el] of Object.entries(screens)) {
          const on = name === view || (name === "game" && gameView);
          if (on && el.hidden) U.restart(el, "enter");
          el.hidden = !on;
      }
      Game.closeResults();
      root.dataset.view = gameView ? "game" : view;
      closePops();
      Mascot.away = mascotInTheWay();
      if (!firstShow) Sound.play("nav");
      firstShow = false;
      if (view === "home") drawHome();
      else if (view === "stats") StatsPage.draw();
      else if (view === "leaderboard") leaderboardPage.draw();
      else if (view === "settings") drawSettings();
      else if (view === "archive") Archive.show();
      else if (view === "account") Account.show();
      else if (view === "builder") Maker.show();
      // a campaign level needs the map first (which world it is, its difficulty); after a reload it isn't loaded yet
      else if (view === "level") Campaign.ready().then(() => { if (U.view() === "level") Game.show(view); }, () => Game.show(view));
      else if (view !== "campaign" && view !== "archive" && view !== "account" && view !== "builder") Game.show(view);
      if (!warmQueued && (view === "home" || view === "stats" || view === "leaderboard" || view === "settings")) {
          // once the page has settled, draw the campaign's stage and the play stage unseen so their first openings don't stall
          warmQueued = true;
          setTimeout(() => (window.requestIdleCallback || (f => setTimeout(f, 0)))(() => Campaign.warmStage().then(() => { if (!["daily", "level"].includes(U.view())) return Game.warmStage(); }).catch(err => console.error(err)), { timeout: 3000 }), 2500);
      }
  }

  // on a phone-sized game screen the mascot and its speech bubble would cover the board
  function mascotInTheWay() {
      const v = U.view();
      if (v === "builder") return innerWidth < 900;                 // (it would sit on the editor's boxes)
      return (v === "daily" || v === "level" || v === "past" || v === "weekly" || v === "custom") && innerWidth < 900 && (U.touch() || innerWidth < 780);
  }
  addEventListener("resize", U.debounce(() => { if (!root.classList.contains("intro-on")) Mascot.away = mascotInTheWay(); }, 200));

  // ---------------------------------------------------------------------------------------------
  // Home
  // ---------------------------------------------------------------------------------------------
  let homeDay = "";                  // the day Home was last drawn for
  function greeting() {
      const h = new Date().getHours();
      return h < 5 ? "Up Late" : h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : h < 22 ? "Good Evening" : "Night Owl Mode";
  }
  function drawHome() {
      homeDay = dayKey(new Date());
      homeScreen.line("greeting", greeting());
      homeScreen.line("today-date", new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }));
      const all = Game.scores(), today = dayKey(new Date());
      let solved = 0;
      document.querySelectorAll<HTMLElement>("#home-view .daily-chip").forEach((chip, i) => {
          const record = all[today + "-" + chip.dataset.difficulty];
          const state = chip.querySelector(".chip-state")!;
          chip.classList.toggle("done", !!record && !record.surrendered);
          chip.classList.toggle("given-up", !!record && !!record.surrendered);
          chip.style.setProperty("--i", String(i));
          if (!record) state.textContent = "Play";
          else if (record.surrendered) state.textContent = "Revealed";
          else { state.textContent = `✓ ${record.points} pts · ${U.fmtTime(record.seconds || 0)}`; solved++; }
      });
      if (all[today + "-boss"] && !all[today + "-boss"]!.surrendered) solved++;          // the Daily Boss is the 5th daily
      const total = document.querySelectorAll("#home-view .daily-chip").length + 1;
      homeScreen.line("daily-status", solved === total ? "All Done for Today" : solved ? `${solved} of ${total} Done Today` : "");
      // the title says what's left of today's puzzles
      const WORDS = ["None", "One", "Two", "Three", "Four", "Five"], left = total - solved;
      homeScreen.line("hello-fact", left <= 0 ? ". All Done for Today" : !solved ? `. ${WORDS[total] || total} Puzzles Today` : `. ${WORDS[left] || left} Left Today`);
      drawCountdown();
      Quests.draw($("#home-quests"));
      const streaks = freezes.streaks(all as Record<string, { surrendered?: boolean }>), ice = freezes.read();
      homeScreen.streak({ ...streaks, freezes: ice.n });
      // this week, Sunday to Saturday
      const now = new Date(), sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
      homeScreen.week(Array.from({ length: 7 }, (_, i) => {
          const d = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + i), key = dayKey(d);
          const n = ["easy", "medium", "hard", "challenge", "boss"].filter(x => all[key + "-" + x] && !all[key + "-" + x]!.surrendered).length + (all[key] && !all[key]!.surrendered ? 1 : 0);
          return { key, today: key === today, future: d > now, solved: Math.min(5, n), frozen: !n && ice.days.includes(key), title: d.toDateString() + (n ? ` · ${n} solved` : ice.days.includes(key) ? " · Streak Freeze" : ""), letter: d.toLocaleDateString(undefined, { weekday: "narrow" }) };
      }));
      const ach = Achievements.load(), got = Object.keys(ach.unlocked);
      // the latest three achievements won, or (before any) the next three to win
      const won = Achievements.LIST.filter(a => ach.unlocked[a.id]).sort((x, y) => String(ach.unlocked[y.id]).localeCompare(String(ach.unlocked[x.id])));
      const shown = won.length ? won.slice(0, 3) : Achievements.LIST.filter(a => !a.secret).slice(0, 3);
      homeScreen.achievements(won.length > 0, shown, `${got.length} of ${Achievements.LIST.length}`);
      Campaign.drawHomeCard();
      Leaderboard.drawHome($("#home-leaderboard"), $("#home-lb-count"));
  }
  function drawCountdown() {
      if (screens.home.hidden) return;
      const now = new Date(), midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const total = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
      const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
      homeScreen.countdown(`${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`);
      // the greeting follows the clock without a reload (Good Morning turns into Good Afternoon at noon), and a new
      // day redraws everything (checked by date: a tab in the background can miss the exact second of midnight)
      homeScreen.line("greeting", greeting());
      if (homeDay !== dayKey(now)) drawHome();
  }
  setInterval(drawCountdown, 1000);
  document.querySelectorAll<HTMLElement>("#home-view .daily-chip").forEach(chip => chip.addEventListener("click", () => { Game.difficultyFor.daily = chip.dataset.difficulty!; }));

  // ---------------------------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------------------------
  const form = $<HTMLFormElement>("#settings-form");
  const field = (name: string) => form.elements.namedItem(name) as unknown as HTMLInputElement & Iterable<HTMLInputElement>;
  function drawSettings() {
      worldCards($("#world-cards"));
      drawKeys();                           // (draws the whole form)
      syncSound();
  }
  // the choices and switches save themselves (Settings.tsx); a slider saves when it's let go, which React can't hear
  form.addEventListener("change", e => {
      const input = e.target as HTMLInputElement;
      if (input.name && input.type === "range") Settings.set(input.name, Number(input.value) / 100);
  });
  // About & credits: report a problem with the puzzle you're playing (or go play one first)
  $("#about-report").addEventListener("click", () => {
      if (Game.state.puzzle) Game.openReport();
      else location.hash = "#daily";
  });
  $("#replay-intro").addEventListener("click", () => intro(true));

  // Text size and "Still" motion are classes on the page; the styles are at the end of play.css
  function applyAccess() {
      const html = document.documentElement, root = html.classList, size = Settings.get("textSize"), motion = U.motion();
      root.toggle("read-big", size === "large" || size === "larger");
      root.toggle("read-bigger", size === "larger");
      html.dataset.motion = motion;
      root.toggle("motion-off", motion === "still");
  }
  Settings.on(key => { if (key === "textSize" || key === "effects") applyAccess(); });
  applyAccess();

  // Show Frame Rate: the frames drawn a second, over the last half second. It counts the frames the game asks for
  // anyway; while the game rests it asks for a few of its own each time, so it never keeps a resting page awake.
  let fpsEl: HTMLElement | null = null;
  function applyFps() {
      if (!Settings.get("showFps")) { fpsEl?.remove(); fpsEl = null; return; }
      if (fpsEl) return;
      const el = fpsEl = U.el("div", { class: "fps", "aria-hidden": "true", text: "– FPS" });
      document.body.append(el);
      let words = "";
      const show = (frames: number, ms: number) => {
          // (a frame drawn counts, so moving art held to a slower rate shows that rate)
          const text = `${Math.round(Math.min(frames * 1000 / ms, 1000 / U.frames.step))} FPS`;
          if (text !== words) el.textContent = words = text;
      };
      const probe = () => {
          let last = 0;
          const gaps: number[] = [];
          const count = (now: number) => {
              if (el !== fpsEl) return;
              if (last) gaps.push(now - last);
              last = now;
              // (the usual frame of the nine: with so few, one hitch would read as a crawl)
              if (gaps.length < 9) requestAnimationFrame(count); else show(1, gaps.sort((x, y) => x - y)[4]!);
          };
          requestAnimationFrame(count);
      };
      const read = () => {
          if (el !== fpsEl) { clearInterval(timer); return; }
          const { n, ms } = U.frames.tally();
          if (document.hidden) return;
          if (ms >= 200) show(n, ms); else probe();
      };
      U.frames.tally();
      const timer = setInterval(read, 500);
  }
  Settings.on(key => { if (key === "showFps") applyFps(); });
  // (Auto can change the detail while Settings is open: the Performance card shows what's drawn now)
  Settings.on(key => { if (key === "effects" && U.view() === "settings") settingsPage.draw(binding); });
  applyFps();

  // Keys: press a row's button, then the key it should use
  const keyHint = $("#key-hint"), KEY_HINT = keyHint.textContent;
  let binding: string | null = null;
  function drawKeys() {
      settingsPage.draw(binding);
  }
  function stopBinding() { binding = null; keyHint.textContent = KEY_HINT; drawKeys(); }
  $("#key-binds").addEventListener("click", e => {
      const b = (e.target as Element).closest<HTMLElement>(".key-bind");
      if (!b) return;
      binding = binding === b.dataset.action ? null : b.dataset.action!;
      keyHint.textContent = binding ? "Press the new key, or Escape to cancel." : KEY_HINT;
      drawKeys();
      $("#key-binds").querySelector<HTMLElement>(`[data-action="${b.dataset.action}"]`)!.focus();
  });
  addEventListener("keydown", e => {
      if (!binding) return;
      if (U.view() !== "settings") { binding = null; return; }
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === "Shift") return;
      if (e.key === "Tab") { stopBinding(); return; }
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") { stopBinding(); return; }
      if (!Game.bindable(e.key)) { keyHint.textContent = "Letters, numbers, arrows and erase keys are taken. Try another."; return; }
      const id = binding, keys = Game.keys();
      for (const other in keys) if (other !== id && keys[other] === e.key) keys[other] = keys[id]!;     // two never share a key: they swap
      keys[id] = e.key;
      Settings.set("keys", keys);
      stopBinding();
      $("#key-binds").querySelector<HTMLElement>(`[data-action="${id}"]`)!.focus();
  }, true);
  $("#keys-reset").addEventListener("click", () => { Settings.set("keys", { ...Game.DEFAULT_KEYS }); stopBinding(); });

  // Zoom. CSS zoom on #app (the top bar and the page): it lays the page out again smaller (more fits) or bigger (easier
  // to read), like the browser's own zoom. The world's background, the effects and pop-ups are outside #app and stay
  // full-screen. 60% to 140%, today's size (100%) in the middle of the slider.
  // Zooming in has a limit that depends on the screen: the layout picks its shape from the screen's real width (the
  // CSS breakpoints at 480, 780 and 980 px), so zoom can't squeeze the page narrower than the shape it's in needs;
  // and under 500 px the board's letters are sized from the screen width, which zoom would enlarge twice. Phones
  // zoom out only (their own pinch zoom still works). It's applied when the slider is let go (the generic form
  // handler saves it); while dragging only the number changes, so the slider doesn't move under you.
  const ZOOM_MIN = 0.6, ZOOM_MAX = 1.4;
  const roomNeeded = (w: number) => (w > 980 ? 981 : w > 780 ? 781 : w > 500 ? 500 : w);
  let zoomShown = 0;
  function applyZoom() {
      // (a phone or tablet widens its page to fit anything too wide, so there the screen's own width is the one to trust)
      const width = U.touch() ? Math.min(innerWidth, screen.width || innerWidth) : innerWidth;
      const max = Math.max(1, Math.min(ZOOM_MAX, width / roomNeeded(width)));
      const z = U.clamp(Settings.get("zoom") ?? 1, ZOOM_MIN, max);
      const range = field("zoom"), pct = Math.round(z * 100);
      if (document.activeElement !== range) range.value = String(Math.round((Settings.get("zoom") ?? 1) * 100));
      $("#zoom-out").textContent = pct + "%";
      $<HTMLButtonElement>("#zoom-reset").disabled = Math.round((Settings.get("zoom") ?? 1) * 100) === 100;
      if (z === zoomShown) return;
      zoomShown = z;
      $("#app").style.zoom = z === 1 ? "" : String(z);
      dispatchEvent(new Event("resize"));               // (canvases and layouts that measure the page measure it again)
  }
  // Your account card stays on the top row, at the right. Some worlds' letters are much wider than others', so the
  // bar measures itself and, while the card doesn't fit beside the logo, makes room to its left one step at a time
  // (app.css, "data-tight")
  const topBar = $(".top-bar"), meGroup = $(".me-group"), barLogo = $(".top-bar .logo");
  const TIGHT = 6;
  const barFits = () => Math.abs(meGroup.offsetTop + meGroup.offsetHeight / 2 - barLogo.offsetTop - barLogo.offsetHeight / 2) < 20 &&
      meGroup.offsetLeft + meGroup.offsetWidth <= topBar.clientWidth + 1;
  function fitBarNow() {
      // (the credits cover the page: measuring now would lay all of it out behind them)
      if (document.documentElement.classList.contains("credits-on")) { setTimeout(fitBar, 1000); return; }
      if (!topBar.offsetWidth) return;                              // hidden (a game is on)
      if (!topBar.hasAttribute("data-tight") && barFits()) return;  // (the usual case: nothing to change, so no restyle)
      const steps = [];
      topBar.removeAttribute("data-tight");
      while (!barFits() && steps.length < TIGHT) { steps.push(steps.length + 1); topBar.dataset.tight = steps.join(" "); }
  }
  // (the observers, the fonts and a resize can all ask at once: the bar measures itself once a frame)
  let fitQueued = false;
  function fitBar() { if (fitQueued) return; fitQueued = true; requestAnimationFrame(() => { fitQueued = false; fitBarNow(); }); }
  const barWatch = new ResizeObserver(fitBar);
  for (const el of [topBar, barLogo, meGroup, $(".bar-group .modes")]) barWatch.observe(el);
  new MutationObserver(fitBar).observe(document.documentElement, { attributes: true, attributeFilter: ["data-world"] });
  document.fonts.addEventListener("loadingdone", fitBar);
  addEventListener("resize", fitBar);

  field("zoom").addEventListener("input", e => { $("#zoom-out").textContent = (e.target as HTMLInputElement).value + "%"; });
  $("#zoom-reset").addEventListener("click", () => Settings.set("zoom", 1));
  addEventListener("resize", U.debounce(applyZoom, 250));        // (a phone turned sideways can zoom in further)
  Settings.on(key => { if (key === "zoom") applyZoom(); });
  $("#zoom-card").hidden = false;
  applyZoom();
  // Reset: everything, or just the leaderboard or the campaign
  function eraseAndReload(remove: () => void) {
      Game.stopSaving();
      try { remove(); } catch (err) { /* nothing saved */ }
      location.hash = "";
      location.reload();
  }
  // this browser's copy only: an account's copy stays, and comes back at the next sign-in
  $("#reset-local").addEventListener("click", async () => {
      const signedIn = !!U.store.get("auth", null);
      if (!(await U.ask({ title: "Erase Local Data?", yes: "Erase", no: "Cancel", text: "Everything saved in this browser: progress, scores, streaks, achievements, settings, your friends list and your Builder puzzles. " +
          (signedIn ? "You'll be signed out. What's saved to your account stays there and comes back when you sign in." : "This can't be undone.") }))) return;
      const kept = signedIn && await Promise.race([saveNow(false), U.wait(6000).then(() => "waiting")]) === "saved";
      if (signedIn && !kept &&
          !(await U.ask({ title: "Erase Without Saving?", yes: "Erase Anyway", no: "Cancel", text: "Your latest progress isn't in your account, so it would be lost for good." }))) return;
      // the puzzles made here come down too, unless the account has their delete keys: these are about to be erased
      try { if (!kept) await Maker.deleteAll(); }
      catch (err) { FX.toast({ icon: "⚠️", kicker: "BUILDER", title: "Not Erased", text: (err as Error).message, ms: 3600 }); return; }
      eraseAndReload(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("schmoll.")) localStorage.removeItem(k); });
  });
  // the account's copy only: this browser signs out, or it would be saved there again
  $("#reset-cloud").addEventListener("click", async () => {
      if (!useAuth.getState().user && !U.store.get("auth", null)) {
          FX.toast({ icon: "☁️", kicker: "ACCOUNT", title: "You're Not Signed In", text: "Sign in first to erase the progress saved to your account.", ms: 4200 });
          return;
      }
      if (!(await U.ask({ title: "Erase Cloud Data?", yes: "Erase", no: "Cancel", text: "The progress saved to your account is erased, and you'll be signed out so it isn't saved again. Progress in this browser stays. Signing in again saves it to your account. This can't be undone." }))) return;
      try {
          const done = await eraseCloudData();
          FX.toast(done ? { icon: "✓", kicker: "ACCOUNT", title: "Cloud Data Erased", text: "You're signed out. Your progress is still in this browser.", ms: 4200 }
              : { icon: "☁️", kicker: "ACCOUNT", title: "You're Not Signed In", text: "Sign in first to erase the progress saved to your account.", ms: 4200 });
      } catch (err) { FX.toast({ icon: "⚠️", kicker: "ACCOUNT", title: "Not Erased", text: (err as Error).message, ms: 5000 }); }
  });
  $("#reset-campaign").addEventListener("click", async () => {
      if (!(await U.ask({ title: "Erase Campaign Data?", text: "Your levels, stars, coins, items, abilities, hero and story. Daily scores, streaks and achievements stay. This can't be undone.", yes: "Erase", no: "Cancel" }))) return;
      eraseAndReload(() => {
          // today's Boss attempts are kept, so erasing can't hand out fresh attempts
          // (emptied, not removed: a missing part would come back from the account; a higher "resets" wins there)
          const old = U.store.get<{ specials?: unknown; resets?: number }>("campaign", {});
          U.store.set("campaign", { ...(old.specials ? { specials: old.specials } : {}), resets: (old.resets || 0) + 1 });
          U.store.set("companions", {});
          const progress = U.store.get<Record<string, unknown>>("progress", {});
          for (const slot of Object.keys(progress)) if (slot.startsWith("campaign-") || slot.startsWith("special-")) delete progress[slot];
          U.store.set("progress", progress);
      });
  });
  $("#reset-leaderboard").addEventListener("click", async () => {
      if (!(await U.ask({ title: "Erase Leaderboard Data?", text: "Your name and every score you've posted come off the World Leaderboard, on every day. Your own scores and stats stay on this device.", yes: "Erase", no: "Cancel" }))) return;
      try {
          await Leaderboard.eraseAll();
          FX.toast({ icon: "✓", kicker: "LEADERBOARD", title: "Leaderboard Data Erased", ms: 2600 });
      } catch (err) {
          FX.toast({ icon: "⚠️", kicker: "LEADERBOARD", title: "Not Erased", text: (err as Error).message, ms: 3200 });
      }
  });

  // ---------------------------------------------------------------------------------------------
  // Sound: every option. Built the same way in Settings > Sound and in the sound button's menu; both show
  // the same settings, so changing one moves the other (syncSound).
  // The layout: one Master Volume (with a mute button: the `sound` setting) for everything;
  // Music: Level Music (each campaign level's chill song) and Boss Music (the boss fights, the story, winning and
  // losing), sliders with no switches (0 = off; the same settings as the sliders in a level and in a boss fight);
  // Effects: All Effects and Boss Fight Effects (the bosses' moves and your abilities), plus the Typing Sounds and
  // Click Sounds switches. Sliders move in 1% steps and ignore the mouse wheel (it scrolls the page, as it should).
  // ---------------------------------------------------------------------------------------------
  const SOUND_GROUPS = [
      { key: "all", rows: [["master", "volume", "Master Volume"]] },
      { key: "music", head: "Music", rows: [["range", "levelMusicVolume", "Level Music"], ["range", "bossMusicVolume", "Boss Music"]] },
      { key: "fx", head: "Effects", rows: [["range", "fxVolume", "All Effects"], ["range", "bossFxVolume", "Boss Fight Effects"], ["switch", "typingSounds", "Typing Sounds"], ["switch", "clickSounds", "Click Sounds"]] }
  ];
  const SOUND_KEYS = new Set(["sound", ...SOUND_GROUPS.flatMap(g => g.rows.map(r => r[1]))]);
  const soundOn = (key: string) => Settings.get(key) !== false;              // the switches (older saves may not have the new ones)
  const level = (key: string) => Math.round(U.clamp(Settings.get(key) ?? 1, 0, 1) * 100);
  const SPEAKER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M4 9h4l5-4v14l-5-4H4z"/><path class="waves" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="x" d="M16 9l6 6M22 9l-6 6"/></svg>`;
  // a short sound at the new level when a slider is let go, so you hear what you picked
  const PREVIEW: Record<string, () => void> = {
      volume: () => Sound.play("word"),
      fxVolume: () => Sound.play("word"),
      bossFxVolume: () => Sound.custom(() => {
          Sound.tone({ f: 196, f2: 98, d: 0.35, v: 0.3, type: "sawtooth", filt: { f: 900 }, boss: true });
          Sound.tone({ t: 0.08, f: 392, f2: 784, d: 0.3, v: 0.12, type: "triangle", boss: true });
      })
  };
  function soundControls(box: HTMLElement) {
      box.innerHTML = "";
      for (const g of SOUND_GROUPS) {
          const group = U.el("div", { class: "snd-group", "data-group": g.key }, g.head ? U.el("h3", { class: "snd-head", text: g.head }) : null);
          for (const [kind, key, label] of g.rows) {
              if (kind === "switch") {
                  const input = U.el("input", { type: "checkbox", "data-skey": key }) as HTMLInputElement;
                  input.addEventListener("change", () => {
                      Settings.set(key, input.checked);
                      Sound.play("toggle", input.checked);
                  });
                  group.appendChild(U.el("label", { class: "switch snd-row" + (key === "sound" ? " snd-master" : "") }, input, U.el("span", { class: "track" }), label));
              } else {
                  const input = U.el("input", { type: "range", min: "0", max: "100", step: "1", "data-skey": key, "aria-label": label }) as HTMLInputElement;
                  const out = U.el("output", { "data-sout": key });
                  input.addEventListener("input", () => {
                      Settings.set(key, Number(input.value) / 100);
                      if (Number(input.value) > 0 && !Settings.get("sound")) Settings.set("sound", true);    // turning a volume up unmutes
                      syncSound();
                  });
                  input.addEventListener("change", () => { if (PREVIEW[key]) PREVIEW[key]!(); });
                  const line = U.el("div", { class: "snd-line" });
                  if (kind === "master") {                     // Master Volume's mute button: all sound off and on again
                      const mute = U.el("button", { type: "button", class: "snd-mute", "data-smute": "1", "aria-label": "Mute all sound" });
                      mute.innerHTML = SPEAKER;
                      mute.addEventListener("click", () => { Settings.set("sound", !Settings.get("sound")); if (Settings.get("sound")) Sound.play("toggle", true); syncSound(); });
                      line.appendChild(mute);
                  }
                  line.appendChild(input);
                  group.appendChild(U.el("div", { class: "range snd-row" + (kind === "master" ? " snd-master" : "") },
                      U.el("span", { class: "snd-label", text: label }), out, line));
              }
          }
          box.appendChild(group);
      }
      syncSound();
  }
  function syncSound() {
      for (const input of document.querySelectorAll<HTMLInputElement>("[data-skey]")) {
      const key = input.dataset.skey!;
          if (input.type === "checkbox") input.checked = soundOn(key);
          else if (document.activeElement !== input) input.value = String(level(key));
      }
      const on = !!Settings.get("sound");
      for (const out of document.querySelectorAll<HTMLElement>("[data-sout]")) { const v = level(out.dataset.sout!); out.textContent = v === 0 || (!on && out.dataset.sout === "volume") ? "Off" : v + "%"; }
      for (const b of document.querySelectorAll<HTMLElement>("[data-smute]")) { b.classList.toggle("off", !on); b.setAttribute("aria-pressed", String(!on)); b.title = on ? "Mute All Sound" : "Unmute"; }
      // muted: everything below Master is dimmed (still changeable); a slider at 0 dims its own row
      for (const g of document.querySelectorAll<HTMLElement>(".snd-group")) g.classList.toggle("dim", g.dataset.group !== "all" && !on);
      for (const r of document.querySelectorAll(".snd-row.range")) { const i = r.querySelector<HTMLElement>("[data-skey]"); r.classList.toggle("zero", !!i && level(i.dataset.skey!) === 0); }
  }
  soundControls($("#sound-controls"));
  soundControls($("#sound-pop-controls"));
  Settings.on(key => { if (SOUND_KEYS.has(key)) syncSound(); });

  // ---------------------------------------------------------------------------------------------
  // The top bar: How to Play (howto.js), the world menu and the sound menu, right after Settings
  // ---------------------------------------------------------------------------------------------
  function drawTools() {
      $("#sound-toggle").classList.toggle("off", !Settings.get("sound"));
      $("#sound-toggle").title = Settings.get("sound") ? "Sound" : "Sound: Off";
  }
  // a menu that opens under its button; only one is open at a time, and a click elsewhere or Escape closes it
  const pops: { set(open: boolean): void; pop: HTMLElement }[] = [];
  function closePops() { for (const p of pops) p.set(false); }
  function popMenu(btn: HTMLElement, pop: HTMLElement, onOpen?: () => void) {
      const set = (open: boolean) => { pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
      pops.push({ set, pop });
      btn.addEventListener("click", (e: Event) => {
        e.stopPropagation();
          const open = pop.hidden;
          closePops();
          set(open);
          if (open) { if (onOpen) onOpen(); Sound.play("select"); }
      });
      document.addEventListener("pointerdown", e => { if (!pop.hidden && !pop.contains(e.target as Node) && !btn.contains(e.target as Node)) set(false); });
      addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) { e.stopPropagation(); set(false); btn.focus({ preventScroll: true }); } }, true);
      return set;
  }
  const pop = $("#world-pop");
  popMenu($("#world-toggle"), pop, () => worldCards($("#world-pop-cards"), { compact: true }));
  popMenu($("#sound-toggle"), $("#sound-pop"), syncSound);
  popMenu($("#me-more"), $("#me-pop"));
  $("#me-pop").addEventListener("click", e => {
      if (!(e.target as Element).closest("a, button")) return;
      closePops();
      if ((e.target as Element).closest("#me-collection")) Collection.open("colour");
  });
  pop.addEventListener("click", e => { if ((e.target as Element).closest(".world-card")) closePops(); });
  // Light / dark, right in the world menu (the same setting as Settings > Mode)
  const drawPopMode = () => pop.querySelectorAll<HTMLElement>(".pop-mode button").forEach(b => {
      const on = b.dataset.mode === Settings.get("theme");
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
  });
  pop.querySelectorAll<HTMLElement>(".pop-mode button").forEach(b => b.addEventListener("click", () => {
      if (Settings.get("theme") === b.dataset.mode) return;
      Settings.set("theme", b.dataset.mode);
      Sound.play("toggle", b.dataset.mode === "dark");
      worldCards($("#world-pop-cards"), { compact: true });     // the previews show the new mode
  }));
  drawPopMode();
  Settings.on(key => { if (key === "theme") drawPopMode(); });
  Settings.on(key => {
      if (key === "sound") drawTools();
      if (key === "theme" || (key === "design" && !switching)) refreshWorldUI();
  });
  // every button and link gets a little "select" sound
  document.addEventListener("pointerdown", e => {
      const at = e.target as Element;
    if (!at.closest || at.closest("#board, .key, .m-face")) return;
      if (at.closest("button, a, label, .clues li")) Sound.play("select");
  }, true);

  // ---------------------------------------------------------------------------------------------
  // The start-up intro. It plays the very first time someone opens the game, in every world, Classic included; after
  // that only when the "Play Intro on Open" setting is on (off by default). "Reduce motion"
  // skips it, and Settings can replay it.
  //   1. PRESS START, over the live world scene: letter tiles float up past you, rays turn slowly and a ticker
  //      scrolls along the bottom.
  //   2. A shockwave, a crossword grid draws itself across the screen, and the logo builds itself out of tiles
  //      (each one landing with a puff), then a shine sweeps across it.
  //   3. The logo holds a moment, and the current world adds its own flourish before its screen transition
  //      takes you in.
  // ---------------------------------------------------------------------------------------------
  const LOGO: { ch: string; r: number; c: number }[] = [];
  [..."SCHMOLL"].forEach((ch, i) => LOGO.push({ ch, r: 0, c: i }));
  [..."ROSSWORD"].forEach((ch, i) => LOGO.push({ ch, r: i + 1, c: 1 }));      // CROSSWORD goes down from SCHMOLL's C
  const TICKER = ["Five New Puzzles Every Day", "15 Worlds to Explore", "15 Bosses to Race", "A Brand New Puzzle Every Time", "Streaks, Stats and Achievements", "Free. No Ads."];

  // floating tiles for the start screen: far ones small and blurry, near ones big and sharp
  function floatingTiles(n: number) {
      const letters = "SCHMOLLCROSSWORD";
      return Array.from({ length: n }, (_, i) => {
          const depth = Math.random(), s = Math.round(22 + depth * 46);
          return `<i class="it-tile" style="--x:${(Math.random() * 100).toFixed(1)}vw;--s:${s}px;--d:${(-Math.random() * 16).toFixed(1)}s;--t:${(15 - depth * 7).toFixed(1)}s;` +
              `--r:${(Math.random() * 80 - 40).toFixed(0)}deg;--b:${((1 - depth) * 2.6).toFixed(1)}px;--o:${(0.3 + depth * 0.55).toFixed(2)}">${letters[i % letters.length]}</i>`;
      }).join("");
  }
  // a crossword grid that draws itself out from the middle of the screen, with black squares popping in
  function sketchGrid() {
      const W = innerWidth, H = innerHeight, G = U.clamp(Math.min(W, H) / 8, 46, 92), cx = W / 2, cy = H / 2;
      const far = Math.hypot(cx, cy);
      let out = `<svg class="intro-grid" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">`;
      for (let x = cx % G; x < W; x += G) out += `<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="${H}" pathLength="1" style="animation-delay:${Math.round(Math.abs(x - cx) / far * 500)}ms"/>`;
      for (let y = cy % G; y < H; y += G) out += `<line x1="0" y1="${y.toFixed(1)}" x2="${W}" y2="${y.toFixed(1)}" pathLength="1" style="animation-delay:${Math.round(Math.abs(y - cy) / far * 500)}ms"/>`;
      for (let x = cx % G - G; x < W; x += G) for (let y = cy % G - G; y < H; y += G) {
          if (Math.random() > 0.09) continue;
          const d = Math.hypot(x + G / 2 - cx, y + G / 2 - cy);
          out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${G.toFixed(1)}" height="${G.toFixed(1)}" style="animation-delay:${Math.round(300 + d / far * 700)}ms"/>`;
      }
      return out + "</svg>";
  }
  // the start screen's backdrop, shared by the intro and the update notice: rays, rising tiles and a ticker, around
  // the middle part (`press`)
  function startScreen(press: string, ticker: string[]) {
      const items = ticker.map(t => `<span>&#9733; ${U.esc(t)}</span>`).join("");
      const tiles = ({ still: 0, lite: 12 } as Record<string, number>)[U.motion()] ?? 26;
      return `
          <div class="intro-rays" aria-hidden="true"></div>
          <div class="intro-tiles" aria-hidden="true">${floatingTiles(tiles)}</div>
          ${press}
          <div class="intro-ticker" aria-hidden="true"><div>${items}${items}</div></div>`;
  }
  const burstColors = () => { const css = getComputedStyle(root); return ["--accent", "--accent-2", "--ink"].map(v => css.getPropertyValue(v).trim() || "#ffffff"); };
  // pressing start: a shockwave and a burst of stars from the button
  function pressBurst(box: HTMLElement) {
      const colors = burstColors(), bp = U.center(box.querySelector(".intro-start")!);
      FX.ring({ x: bp.x, y: bp.y, color: colors[0], r1: Math.hypot(innerWidth, innerHeight) * 0.6, dur: 0.9, width: 16, glow: false });
      FX.burst({ x: bp.x, y: bp.y, n: 40, colors, shape: "star", speed: [200, 700], gravity: 300, drag: 1.2, life: [0.6, 1.1], size: [3, 7] });
      FX.shake(6, 260);
      box.classList.add("go");
  }

  // the start screen makes way for the page behind it
  async function leaveStart(box: HTMLElement) {
      await FX.transition(Worlds.current.transition, () => {
          box.hidden = true;
          box.innerHTML = "";
          box.classList.remove("go");
          root.classList.remove("intro-on");
          Mascot.away = mascotInTheWay();
      });
      Game.playTitleCard();
      Mascot.react("hello", { mood: "happy" });
  }

  // pressed: the update notice already showed the start screen and its button was pressed, so the logo comes next
  async function intro(force = false, pressed = false) {
      const box = $("#intro");
      // the very first visit always gets the intro; after that only with the "Play Intro on Open" setting (off by default)
      const firstVisit = !U.store.get("introSeen", false);
      if (!pressed && !force && (linked || (!firstVisit && !Settings.get("intro")) || U.motion() === "still")) { box.hidden = true; return false; }
      U.store.set("introSeen", true);
      root.classList.add("intro-on");
      box.hidden = false;
      Mascot.away = true;
      if (!pressed) {
          box.classList.remove("go");
          box.innerHTML = startScreen(`
              <div class="intro-press">
                  <div class="intro-mini" aria-hidden="true"><i>S</i><i>C</i><i class="b"></i><i>R</i></div>
                  <button type="button" class="intro-start">PRESS START</button>
                  ${firstVisit ? `<button type="button" class="btn intro-daily">Play Today's Puzzle</button>` : ""}
                  <div class="intro-flash">
                      <span>Contains Flashing Lights</span>
                      <button type="button" class="intro-calm"></button>
                  </div>
              </div>`, TICKER);
          const calmBtn = box.querySelector<HTMLElement>(".intro-calm")!;
          const drawCalm = () => {
              const on = !!Settings.get("lessFlash");
              calmBtn.textContent = on ? "Flashing Reduced" : "Reduce Flashing";
              calmBtn.setAttribute("aria-pressed", String(on));
          };
          drawCalm();
          calmBtn.addEventListener("click", () => { Settings.set("lessFlash", !Settings.get("lessFlash")); drawCalm(); });
          const daily = await new Promise<boolean>(resolve => {
              // any key or press starts, except on the flashing button and while moving between the buttons
              const go = (e: Event) => {
                  const on = (e.type === "keydown" ? document.activeElement : e.target) as Element | null, key = (e as KeyboardEvent).key;
                  if (e.type === "keydown" && ["Tab", "Shift", "Control", "Alt", "Meta"].includes(key)) return;
                  if (on?.closest(".intro-flash")) return;
                  removeEventListener("keydown", go, true);
                  box.removeEventListener("pointerdown", go);
                  resolve(!!on?.closest(".intro-daily"));
              };
              addEventListener("keydown", go, true);
              box.addEventListener("pointerdown", go);
          });
          flashNoticeSeen();
          Sound.init();
          Sound.play("introStart");
          pressBurst(box);
          if (daily) {
              location.hash = "#daily";
              await leaveStart(box);
              return true;
          }
      }
      const colors = burstColors();

      // the logo builds itself over a self-drawing grid
      box.querySelector(".intro-press")!.remove();
      box.querySelector(".intro-ticker")!.remove();
      box.insertAdjacentHTML("beforeend", sketchGrid() + `
          <div class="intro-stage">
              <div class="intro-logo" aria-label="Schmoll Crossword"></div>
          </div>`);
      const logo = box.querySelector(".intro-logo")!, stage = box.querySelector(".intro-stage")!;
      let skipped = false;
      const skip = () => { skipped = true; };
      box.addEventListener("pointerdown", skip);
      addEventListener("keydown", skip, true);
      const pause = async (ms: number) => { for (let t = 0; t < ms && !skipped; t += 50) await U.wait(50); };
      // the first time: what the saving icon means, before the logo (any press moves on)
      if (firstVisit) {
          const note = saveNote();
          note.classList.add("intro-save");
          box.append(note);
          await pause(3600);
          note.remove();
          skipped = false;
      }
      LOGO.forEach((t, i) => {
          const tile = U.el("span", { class: "logo-tile" + (t.r === 0 && t.c === 1 ? " cross" : ""), text: t.ch, style: { gridRow: t.r + 1, gridColumn: t.c + 1, "--i": i } });
          logo.appendChild(tile);
          const from = U.pick([[0, -320], [0, 320], [-320, 0], [320, 0]]);
          tile.animate([
              { transform: `translate(${from[0]}px, ${from[1]}px) rotate(${U.rand(-120, 120)}deg) scale(.3)`, opacity: 0 },
              { transform: "translate(0,0) rotate(0) scale(1.2)", opacity: 1, offset: 0.75 },
              { transform: "none", opacity: 1 }
          ], { duration: 520, delay: 450 + i * 75, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
          setTimeout(() => {
              if (skipped) return;
              Sound.play("introTile", i);
              const p = U.center(tile);
              FX.burst({ x: p.x, y: p.y, n: 7, colors, shape: "circle", speed: [60, 180], gravity: 120, drag: 2.5, life: [0.3, 0.6], size: [1.5, 3.5] });
          }, 450 + i * 75 + 390);
      });
      await pause(450 + LOGO.length * 75 + 450);
      if (!skipped) {
          stage.classList.add("landed");
          Sound.play("introTitle");
          await pause(1100);                          // just the logo
          if (!skipped) {
              const w = Worlds.current;
              if (w.introFlourish) { try { w.introFlourish(logo); } catch (err) { console.error(err); } }
              await pause(1600);
          }
      }
      box.removeEventListener("pointerdown", skip);
      removeEventListener("keydown", skip, true);
      await leaveStart(box);
      return true;
  }

  // ---------------------------------------------------------------------------------------------
  // The update notice. While the big update is being built, the site opens on this start screen with one button that
  // plays the current version (on a first visit, the intro's logo comes next). Once per visit: a reload skips it.
  // Set UPDATE_NOTICE to false to turn it off.
  // ---------------------------------------------------------------------------------------------
  const UPDATE_NOTICE = false;
  const NOTICE_TICKER = ["A New Look", "Four Secret Worlds", "A Daily Archive", "Weekly Quests", "A Puzzle of the Week", "Friend Challenges", "Build Your Own Puzzles"];
  const NOTICE_SEEN = "schmoll.noticeSeen";

  // resolves to false (not shown), "intro" (the intro's logo should follow) or "done" (the game is showing)
  async function updateNotice() {
      if (!UPDATE_NOTICE) return false;
      try { if (sessionStorage.getItem(NOTICE_SEEN)) return false; } catch (err) { /* storage blocked: show it */ }
      const box = $("#intro");
      root.classList.add("intro-on");
      box.hidden = false;
      box.classList.remove("go");
      box.classList.add("notice");
      box.innerHTML = startScreen(`
          <div class="intro-press notice-press" role="dialog" aria-modal="true" aria-labelledby="notice-title" aria-describedby="notice-text">
              <div class="intro-mini" aria-hidden="true"><i>S</i><i>C</i><i class="b"></i><i>R</i></div>
              <p class="notice-kicker">Under Development</p>
              <h1 class="notice-title" id="notice-title">A Big Update Is on the Way</h1>
              <p class="notice-text" id="notice-text">Schmoll Crossword is being rebuilt. Until the new version is ready, you can still play the current one.</p>
              <button type="button" class="intro-start notice-play">Play the Current Version</button>
          </div>`, NOTICE_TICKER);
      Mascot.away = true;
      const play = box.querySelector<HTMLElement>(".notice-play")!;
      play.focus({ preventScroll: true });
      await new Promise<void>(resolve => {
          // every key stays here (nothing types into the game behind); Enter or Space presses the button
          const keys = (e: KeyboardEvent) => {
        e.stopPropagation();
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); done(); }
              else if (e.key === "Tab") { e.preventDefault(); play.focus({ preventScroll: true }); }
          };
          const done = () => { removeEventListener("keydown", keys, true); play.removeEventListener("click", done); resolve(); };
          addEventListener("keydown", keys, true);
          play.addEventListener("click", done);
      });
      try { sessionStorage.setItem(NOTICE_SEEN, "1"); } catch (err) { /* it only shows again on the next reload */ }
      Sound.init();
      Sound.play("introStart");
      pressBurst(box);
      box.classList.remove("notice");
      const firstVisit = !U.store.get("introSeen", false);
      if ((firstVisit || Settings.get("intro")) && U.motion() !== "still") return "intro";
      await leaveStart(box);
      return "done";
  }

  // ---------------------------------------------------------------------------------------------
  // Start
  // ---------------------------------------------------------------------------------------------
  // a secret world picked while it was open for testing goes back to Classic until it's really unlocked
  { const d = Worlds.byId[Settings.get("design")], plain = Worlds.list.find(w => w.plain);
    if (d && d.secret && !Campaign.secretOpen(d.id) && plain) Settings.set("design", plain.id); }
  Worlds.use(Settings.get("design"));
  refreshWorldUI();
  drawTools();
  addEventListener("hashchange", showView);
  showView();
  updateNotice().then(shown => {
      if (shown === "done") return;
      intro(false, shown === "intro").then(played => {
          if (!played) setTimeout(() => Mascot.react("hello", { mood: "happy" }), 900);
          if (!shown) setTimeout(Changelog.offer, 600);       // not on a visit that opened on the update page
      });
  });

  // boot.js moved a damaged save aside: say which part started fresh
  if (window.SCHMOLL_DAMAGED) {
      const NAMES: Record<string, string> = { settings: "Your settings", progress: "Puzzles in progress", dailyScores: "Daily scores", achievements: "Achievements", weekly: "Puzzle of the Week results", maker: "The Builder's draft",
          campaign: "Campaign progress", companions: "Companion stories", leaderboard: "Your leaderboard name" };
      const parts = window.SCHMOLL_DAMAGED.map(k => NAMES[k] || k);
      setTimeout(() => FX.toast({ icon: "⚠️", kicker: "SAVING", title: "A Damaged Save Was Reset", ms: 9000,
          text: parts.join(", ") + (parts.length === 1 ? " couldn't be read, so it starts fresh." : " couldn't be read, so they start fresh.") }), 2500);
  }

  return { switchWorld, showView, intro };
}
