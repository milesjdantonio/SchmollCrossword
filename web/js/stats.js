// The Stats screen: a player card (your hero, streak, points and rank) over six tabs: Overview, Times, Campaign,
// World Leaderboard, Achievements and History. Everything comes from what this browser has saved; only the
// leaderboard asks the server, and only when its tab is opened. Charts are drawn with percentages, so nothing here
// asks the browser for sizes while it draws.
//
//   StatsPage.draw()       (re)draws the screen
//   StatsPage.want(tab)    the tab to open the next time the screen is drawn

const StatsPage = (() => {
    const DIFFS = ["easy", "medium", "hard", "challenge", "boss"];
    const NAME = { easy: "Easy", medium: "Medium", hard: "Hard", challenge: "Challenge", boss: "Boss" };
    const TABS = [["overview", "Overview"], ["times", "Times"], ["campaign", "Campaign"], ["leaderboard", "World Leaderboard"], ["friends", "Friends Leaderboard"], ["achievements", "Achievements"], ["history", "History"]];
    // ranks, by all the daily points you've earned
    const RANKS = [[0, "Newcomer"], [500, "Solver"], [1500, "Regular"], [4000, "Sharpshooter"], [9000, "Expert"], [20000, "Master"], [40000, "Grandmaster"]];

    let tab = "overview", timesOf = "easy", shownDays = 14, data = null;
    const root = () => document.getElementById("stats-view");
    const el = (...a) => U.el(...a);

    const dayOf = key => key.slice(0, 8);
    const keyDate = key => new Date(Number(key.slice(0, 4)), Number(key.slice(4, 6)) - 1, Number(key.slice(6, 8)));
    const shortDate = key => keyDate(key).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const longDate = key => keyDate(key).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    const time = s => U.fmtTime(Math.round(s));
    const num = n => Math.round(n).toLocaleString();
    const plural = (n, one, many) => (n === 1 ? one : many);
    const average = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

    // everything the tabs read, worked out once per draw
    function gather() {
        const all = Game.scores(), keys = Object.keys(all).sort().reverse();
        const solved = keys.filter(k => !all[k].surrendered);
        const puzzles = solved.filter(k => all[k].difficulty !== "boss");
        const timesFor = d => solved.filter(k => all[k].difficulty === d && typeof all[k].seconds === "number").reverse();   // oldest first
        const points = solved.reduce((a, k) => a + (all[k].points || 0), 0);
        return { all, keys, solved, puzzles, timesFor, points, streaks: calculateStreaks(all), today: dayKey(new Date()), ach: Achievements.load() };
    }

    function count(node, value, fmt, delay = 0) {
        node.textContent = fmt(0);
        setTimeout(() => FX.countUp(node, value, { dur: 800, fmt }), delay);
        return node;
    }
    const panel = (title, note, ...kids) => el("article", { class: "card st-panel" }, el("header", { class: "card-head" }, el("h2", { text: title }), note ? el("span", { class: "kicker", text: note }) : null), ...kids);
    const figure = (value, label, sub) => el("div", { class: "st-figure" }, el("small", { text: label }), el("b", { text: value }), sub ? el("span", { text: sub }) : null);
    const empty = text => el("p", { class: "empty-note", text });

    // a ring that fills to a share (0..1), with its text in the middle
    function ring(share, big, small, cls = "") {
        const s = Math.max(0, Math.min(1, share || 0));
        return el("div", { class: "st-ring " + cls, role: "img", "aria-label": `${small}: ${big}` },
            el("span", { class: "st-ring-art", html: `<svg viewBox="0 0 44 44" aria-hidden="true"><circle class="st-ring-bg" cx="22" cy="22" r="18"/><circle class="st-ring-fg" cx="22" cy="22" r="18" pathLength="100" style="--to:${(s * 100).toFixed(1)}"${s ? "" : ' visibility="hidden"'}/></svg>` }),
            el("b", { text: big }), el("small", { text: small }));
    }

    // ---- the player card ----
    function playerCard(d) {
        const look = Campaign.hero(), name = Leaderboard.myName() || (look && look.name) || "Your Record";
        let i = RANKS.length - 1;
        while (RANKS[i][0] > d.points) i--;
        const next = RANKS[i + 1], from = RANKS[i][0];
        const share = next ? (d.points - from) / (next[0] - from) : 1;
        const week = [];
        const now = new Date(), done = new Set(d.solved.map(dayOf));
        for (let w = 0; w < 7; w++) {
            const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + w), k = dayKey(day);
            week.push(el("i", { class: "st-day" + (done.has(k) ? " done" : "") + (k === d.today ? " today" : "") + (day > now ? " future" : ""), title: day.toLocaleDateString(undefined, { weekday: "long" }) + (done.has(k) ? ": solved" : "") },
                el("span", { text: day.toLocaleDateString(undefined, { weekday: "narrow" }) })));
        }
        const total = el("b", { class: "st-points" });
        count(total, d.points, num, 120);
        const streak = el("b", { class: "st-flame-n" });
        count(streak, d.streaks.current, num, 60);
        // your icon beside your name, on your banner (collection.js)
        const mine = Collection.look();
        // the banner is its own strip along the top, so nothing sits on its art
        return el("article", { class: "card st-hero" + (mine.banner ? " has-banner" : "") },
            mine.banner ? el("div", { class: "st-banner" }, Cosmetics.banner(mine.banner, { live: true })) : null,
            el("div", { class: "st-who" },
                el("div", { class: "st-face", html: look ? Hero.svg(look) : `<span class="st-face-logo">${["S", "C", "", "R"].map(c => `<i>${c}</i>`).join("")}</span>` }),
                el("div", { class: "st-id" }, el("div", { class: "st-name" }, mine.icon ? Cosmetics.icon(mine.icon, { live: true }) : null, el("h2", { text: name })), el("span", { class: "st-rank", text: RANKS[i][1] }))),
            el("div", { class: "st-streak" },
                el("div", { class: "st-flame" + (d.streaks.current ? " lit" : "") + (d.streaks.current > 99 ? " long" : "") }, el("i", { class: "st-fire", "aria-hidden": "true" }), streak),
                el("div", {}, el("small", { text: `Day Streak · Best ${d.streaks.best}` }), el("div", { class: "st-week" }, ...week))),
            el("div", { class: "st-score" },
                el("small", { text: "Total Points" }), total,
                el("div", { class: "st-bar", role: "img", "aria-label": next ? `${num(next[0] - d.points)} points to ${next[1]}` : "Top rank" }, el("i", { style: { "--w": (share * 100).toFixed(1) + "%" } })),
                el("span", { class: "st-next", text: next ? `${num(next[0] - d.points)} to ${next[1]}` : "Top Rank Reached" })));
    }

    // ---- Overview ----
    function overview(d) {
        const todays = DIFFS.map(k => {
            const r = d.all[d.today + "-" + k], ok = r && !r.surrendered;
            return el("a", { class: "st-slot" + (ok ? " done" : r ? " gave" : ""), href: "#daily" },
                el("b", { text: NAME[k][0] }), el("small", { text: NAME[k] }),
                el("span", { text: ok ? (typeof r.seconds === "number" ? time(r.seconds) : "Solved") : r ? "Revealed" : "Not Yet" }));
        });
        const doneToday = DIFFS.filter(k => d.all[d.today + "-" + k] && !d.all[d.today + "-" + k].surrendered).length;
        const times = d.solved.map(k => d.all[k].seconds).filter(s => typeof s === "number");
        const rec = [];
        for (const k of ["easy", "medium", "hard", "challenge"]) {
            const best = d.timesFor(k).sort((a, b) => d.all[a].seconds - d.all[b].seconds)[0];
            rec.push([`Fastest ${NAME[k]}`, best ? time(d.all[best].seconds) : "–", best ? longDate(best) : "Not solved yet"]);
        }
        const boss = d.solved.filter(k => d.all[k].difficulty === "boss").sort((a, b) => (d.all[b].points || 0) - (d.all[a].points || 0))[0];
        rec.push(["Best Boss", boss ? `${d.all[boss].points} pts` : "–", boss ? longDate(boss) : "Not beaten yet"]);
        const perDay = {};
        for (const k of d.solved) perDay[dayOf(k)] = (perDay[dayOf(k)] || 0) + (d.all[k].points || 0);
        const bestDay = Object.entries(perDay).sort((a, b) => b[1] - a[1])[0];
        rec.push(["Best Day", bestDay ? `${bestDay[1]} pts` : "–", bestDay ? longDate(bestDay[0]) : "Not yet"]);
        const next = Achievements.LIST.filter(a => !a.secret && !d.ach.unlocked[a.id]).slice(0, 3);
        return [
            panel("Today", `${doneToday} of 5`, el("div", { class: "st-today" }, ...todays)),
            el("div", { class: "st-figures" },
                figure(num(d.solved.length), plural(d.solved.length, "Daily Solved", "Dailies Solved")),
                figure(times.length ? time(Math.min(...times)) : "–", "Best Time"),
                figure(times.length ? time(average(times)) : "–", "Average Time"),
                figure(num(Object.keys(d.ach.unlocked).length), "Achievements", `of ${Achievements.LIST.length}`)),
            heatPanel(d),
            el("div", { class: "st-two" },
                panel("Records", null, el("div", { class: "st-records" }, ...rec.map(([label, value, sub]) => figure(value, label, sub)))),
                panel("Up Next", "Achievements", next.length ? el("div", { class: "st-badges one" }, ...next.map(a => badge(a, null))) : empty("Every achievement is yours.")))
        ];
    }

    // a year of days drawn like a crossword: darker squares are days with more dailies solved
    let heat = null, heatWidth = 0, watcher = null;
    const weeksFor = w => U.clamp(Math.floor((w || 700) / 22), 12, 53);
    function heatPanel(d) {
        const per = {};
        for (const k of d.solved) per[dayOf(k)] = (per[dayOf(k)] || 0) + 1;
        const title = el("h2", {}), grid = el("div", { class: "st-heat" }), tip = el("p", { class: "st-heat-tip", "aria-live": "polite" });
        const key = el("span", { class: "kicker st-heat-key" }, ...[0, 1, 2, 3, 4, 5].map(n => el("i", { "data-n": n })), " 0–5 Solved");
        const fill = () => {
            const weeks = weeksFor(heatWidth), now = new Date();
            const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - (weeks - 1) * 7);
            title.textContent = weeks >= 52 ? "Your Year" : `Last ${weeks} Weeks`;
            grid.style.setProperty("--weeks", weeks);
            const cols = [];
            let month = -1;
            for (let w = 0; w < weeks; w++) {
                const first = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7);
                const after = new Date(first.getFullYear(), first.getMonth(), first.getDate() + 7);
                const label = first.getMonth() !== month && (w > 0 || after.getMonth() === first.getMonth());
                month = first.getMonth();
                const col = el("div", { class: "st-heat-col" }, el("span", { class: "st-heat-month", text: label ? first.toLocaleDateString(undefined, { month: "short" }) : "" }));
                for (let i = 0; i < 7; i++) {
                    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + i), k = dayKey(day), n = Math.min(5, per[k] || 0);
                    col.appendChild(el("i", { class: "st-heat-cell" + (day > now ? " future" : "") + (k === d.today ? " today" : ""), "data-n": n, "data-tip": `${longDate(k)}: ${n} solved` }));
                }
                cols.push(col);
            }
            grid.replaceChildren(...cols);
        };
        grid.addEventListener("pointerover", e => { const t = e.target.dataset && e.target.dataset.tip; if (t) tip.textContent = t; });
        grid.addEventListener("pointerleave", () => { tip.textContent = hint; });
        const hint = U.touch() ? "Tap a square to see its day." : "Point at a square to see its day.";
        tip.textContent = hint;
        fill();
        heat = fill;
        // as many weeks as fit: the width arrives after the browser's own layout
        if (window.ResizeObserver) {
            if (watcher) watcher.disconnect();
            watcher = new ResizeObserver(([e]) => {
                const w = Math.round(e.contentRect.width);
                if (!w) return;
                const before = weeksFor(heatWidth);
                heatWidth = w;
                if (weeksFor(w) !== before && heat) heat();
            });
            watcher.observe(grid);
        }
        return el("article", { class: "card st-panel" }, el("header", { class: "card-head" }, title, key), grid, tip);
    }

    // ---- Times ----
    function times(d) {
        const chart = el("div", {});
        const picker = el("div", { class: "st-pick", role: "group", "aria-label": "Puzzle kind" }, ...DIFFS.map(k =>
            el("button", { type: "button", text: NAME[k], "aria-pressed": String(k === timesOf), onclick: e => {
                timesOf = k;
                for (const b of picker.children) b.setAttribute("aria-pressed", String(b === e.currentTarget));
                chart.replaceChildren(...trend(d, k));
                Sound.play("select");
            } })));
        chart.replaceChildren(...trend(d, timesOf));
        const rows = DIFFS.map(k => {
            const t = d.timesFor(k).map(x => d.all[x].seconds);
            return { k, n: t.length, best: t.length ? Math.min(...t) : 0, avg: average(t) };
        });
        const max = Math.max(60, ...rows.map(r => r.avg));
        const compare = el("div", { class: "st-compare" }, ...rows.map(r => el("div", { class: "st-cmp" },
            el("b", { text: NAME[r.k] }),
            el("div", { class: "st-cmp-bar" }, el("i", { class: "avg", style: { "--w": (r.avg / max * 100).toFixed(1) + "%" } }), el("i", { class: "best", style: { "--w": (r.best / max * 100).toFixed(1) + "%" } })),
            el("span", { text: r.n ? `Best ${time(r.best)} · Average ${time(r.avg)}` : "No solves yet" }))));
        return [
            panel("Your Times", "Last 40 Solves", picker, chart),
            panel("Best and Average", null, compare),
            el("div", { class: "st-two" }, habits(d), hardest(d))
        ];
    }
    // one difficulty's solve times, oldest to newest: a line, its average, and your best marked
    function trend(d, kind) {
        const keys = d.timesFor(kind).slice(-40);
        if (!keys.length) return [empty(`No ${NAME[kind]} solves yet.`)];
        const t = keys.map(k => d.all[k].seconds), avg = average(t), best = Math.min(...t);
        const step = Math.max(...t) > 600 ? 300 : Math.max(...t) > 240 ? 120 : Math.max(...t) > 90 ? 60 : 30;
        const top = Math.ceil(Math.max(...t) * 1.08 / step) * step;
        const x = i => (t.length === 1 ? 50 : i / (t.length - 1) * 100), y = v => 100 - v / top * 100;
        const line = t.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join(" ");
        const plot = el("div", { class: "st-plot" });
        for (let v = 0; v <= top; v += step) if (top / step <= 5 || v % (step * 2) === 0) plot.appendChild(el("i", { class: "st-grid", style: { top: y(v) + "%" } }, el("span", { text: time(v) })));
        const art = el("span", { class: "st-line", html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${t.length > 1 ? `<path class="st-area" d="${line} L100 100 L0 100 Z"/><path class="st-stroke" d="${line}" vector-effect="non-scaling-stroke"/>` : ""}</svg>` });
        plot.appendChild(art);
        plot.appendChild(el("i", { class: "st-avg", style: { top: y(avg) + "%" } }, el("span", { text: `Average ${time(avg)}` })));
        const tip = el("div", { class: "st-tip", hidden: true });
        const bestAt = t.lastIndexOf(best);
        t.forEach((v, i) => plot.appendChild(el("i", { class: "st-dot" + (i === bestAt ? " best" : ""), style: { left: x(i) + "%", top: y(v) + "%" } })));
        const hit = el("div", { class: "st-hit" });
        const point = e => {
            const r = hit.getBoundingClientRect(), i = Math.round(U.clamp((e.clientX - r.left) / r.width, 0, 1) * (t.length - 1));
            tip.hidden = false;
            tip.replaceChildren(el("b", { text: time(t[i]) }), el("span", { text: longDate(keys[i]) }));
            tip.style.left = x(i) + "%";
            tip.style.top = y(t[i]) + "%";
            tip.classList.toggle("flip", x(i) > 70);
        };
        hit.addEventListener("pointermove", point);
        hit.addEventListener("pointerdown", point);
        hit.addEventListener("pointerleave", () => { tip.hidden = true; });
        plot.append(hit, tip);
        return [
            el("div", { class: "st-figures small" }, figure(time(best), "Best", longDate(keys[bestAt])), figure(time(avg), "Average"), figure(time(t[t.length - 1]), "Latest", longDate(keys[keys.length - 1])), figure(String(t.length), plural(t.length, "Solve", "Solves"), "Shown")),
            el("div", { class: "st-chart", role: "img", "aria-label": `${NAME[kind]} times, oldest to newest. Best ${time(best)}, average ${time(avg)}.` }, plot),
            el("div", { class: "st-axis" }, el("span", { text: shortDate(keys[0]) }), el("span", { text: shortDate(keys[keys.length - 1]) }))
        ];
    }
    function habits(d) {
        const days = [...new Set(d.keys.map(dayOf))].sort(), first = days[0];
        const since = first ? Math.round((keyDate(d.today) - keyDate(first)) / 864e5) + 1 : 0;
        const full = days.filter(day => DIFFS.every(k => d.all[day + "-" + k] && !d.all[day + "-" + k].surrendered)).length;
        const noHint = d.puzzles.filter(k => !d.all[k].checked && !d.all[k].revealed).length;
        const sum = f => d.keys.reduce((a, k) => a + (d.all[k][f] || 0), 0);
        const counted = d.keys.filter(k => typeof d.all[k].mistakes === "number");
        const practice = Object.values(Game.archiveRecords()).filter(r => !r.surrendered).length;
        const pct = (a, b) => (b ? Math.round(a / b * 100) + "%" : "–");
        const rows = [
            ["All Five in a Day", String(full)], ["Squares Checked", String(sum("checked"))], ["Squares Revealed", String(sum("revealed"))],
            ["Mistakes per Puzzle", counted.length ? (counted.reduce((a, k) => a + d.all[k].mistakes, 0) / counted.length).toFixed(1) : "–"],
            ["Given Up", String(d.keys.filter(k => d.all[k].surrendered).length)], ["Archive Practice", String(practice)]
        ];
        return panel("How You Solve", "Saved in This Browser",
            el("div", { class: "st-rings" },
                ring(since ? days.length / since : 0, pct(days.length, since), "Days Played"),
                ring(d.puzzles.length ? noHint / d.puzzles.length : 0, pct(noHint, d.puzzles.length), "No-Hint Solves"),
                ring(d.keys.length ? d.solved.length / d.keys.length : 0, pct(d.solved.length, d.keys.length), "Finished")),
            el("dl", { class: "st-list" }, ...rows.flatMap(([a, b]) => [el("dt", { text: a }), el("dd", { text: b })])));
    }
    // the solves furthest over your own average at their difficulty (each can be replayed from the Archive)
    function hardest(d) {
        const avg = {};
        for (const k of ["easy", "medium", "hard", "challenge"]) {
            const t = d.timesFor(k).map(x => d.all[x].seconds);
            if (t.length > 1) avg[k] = average(t);
        }
        const hard = d.puzzles.filter(k => avg[d.all[k].difficulty] && d.all[k].seconds - avg[d.all[k].difficulty] >= 5)
            .sort((a, b) => d.all[b].seconds / avg[d.all[b].difficulty] - d.all[a].seconds / avg[d.all[a].difficulty]).slice(0, 5);
        return panel("Hardest for You", "Next to Your Average", hard.length ? el("ol", { class: "st-hardest" }, ...hard.map(k => {
            const r = d.all[k], day = keyDate(k), date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
            return el("li", {},
                el("span", {}, el("b", { text: `${NAME[r.difficulty]} · ${longDate(k)}` }), el("small", { text: `${time(r.seconds)}, ${time(r.seconds - avg[r.difficulty])} over your average` })),
                dayOf(k) < d.today ? el("button", { type: "button", class: "btn small", text: "Replay", onclick: () => Game.playPast(date, r.difficulty) }) : null);
        })) : empty("Solve a few at the same difficulty to see which ones gave you the most trouble."));
    }

    // ---- Campaign ----
    function campaign() {
        const box = el("div", { class: "st-campaign" }, empty("Loading…"));
        Campaign.statsRecord().then(c => {
            const open = c.worlds.filter(w => !w.locked);
            const levels = open.flatMap(w => w.levels), done = levels.filter(l => l.done);
            const stars = levels.reduce((a, l) => a + l.stars, 0), bosses = open.filter(w => w.beaten).length;
            const grid = el("div", { class: "st-worlds" }, ...c.worlds.map(w => {
                if (w.locked) return el("div", { class: "st-world unseen secret" }, el("div", { class: "st-boss st-unknown", "aria-hidden": "true", text: "?" }),
                    el("div", { class: "st-world-text" }, el("b", { text: "<Secret>" })));
                const got = w.levels.reduce((a, l) => a + l.stars, 0), cleared = w.levels.filter(l => l.done).length;
                return el("div", { class: "st-world" + (w.beaten ? " beaten" : cleared ? " going" : " unseen") + (w.glitched ? " glitched-world" : ""), style: { "--wc": w.color } },
                    el("div", { class: "st-boss", html: Campaign.bossSvg(w.world) }),
                    el("div", { class: "st-world-text" },
                        el("b", { text: w.name }), el("small", { text: w.beaten ? `${w.boss} Beaten` : w.boss }),
                        el("div", { class: "st-pips", role: "img", "aria-label": `${cleared} of ${w.levels.length} levels cleared, ${got} stars` }, ...w.levels.map(l =>
                            el("i", { "data-s": l.done ? l.stars : "", title: `${l.level === 5 ? "Boss" : "Level " + l.level}: ${l.done ? l.stars + " of 3 stars" : "not cleared"}` }))),
                        el("span", { text: `${got} of ${w.levels.length * 3} Stars` })));
            }));
            box.classList.toggle("glitched-counts", !!c.glitched);
            box.replaceChildren(
                panel("The Campaign", null, el("div", { class: "st-rings" },
                    ring(done.length / (levels.length || 1), `${done.length}/${levels.length}`, "Levels Cleared"),
                    ring(stars / (levels.length * 3 || 1), `${stars}/${levels.length * 3}`, "Stars"),
                    ring(bosses / (open.length || 1), `${bosses}/${open.length}`, "Bosses Beaten")),
                    el("div", { class: "st-camp-foot" }, el("span", { text: `${num(c.coins)} Coins` }), el("a", { class: "btn primary", href: "#campaign", text: "Open the Campaign" }))),
                panel("Worlds", null, grid));
        }).catch(() => box.replaceChildren(empty("The campaign couldn't be loaded. Check your connection.")));
        return [box];
    }

    // ---- World Leaderboard ----
    function leaderboard() {
        const card = el("article", { class: "card leaderboard-card st-panel", id: "stats-leaderboard" });
        Leaderboard.drawFull(card);
        return [card];
    }
    function friends() {
        const card = el("article", { class: "card leaderboard-card st-panel", id: "stats-friends" });
        Leaderboard.drawFull(card, { friends: true });
        return [card];
    }

    // ---- Achievements ----
    const GROUPS = [["Dailies", a => !a.campaign && !a.id.startsWith("t-")], ["Time", a => a.id.startsWith("t-")], ["Campaign", a => a.campaign && !a.secret], ["Secrets", a => a.secret]];
    function badge(a, when) {
        const hidden = a.secret && !when;                         // a secret one stays a secret until it's yours
        return el("div", { class: "st-badge" + (when ? " got" : "") },
            el("span", { class: "st-medal", "aria-hidden": "true", text: when ? a.icon : "?" }),
            el("span", {}, el("b", { text: hidden ? "Secret" : a.name }), el("small", { text: hidden ? "Keep playing to find it." : a.desc }), when ? el("em", { text: `Unlocked ${longDate(when.replace(/-/g, ""))}` }) : null));
    }
    function achievements(d) {
        const un = d.ach.unlocked, total = Achievements.LIST.length, got = Achievements.LIST.filter(a => un[a.id]).length;
        const groups = GROUPS.map(([name, test]) => ({ name, list: Achievements.LIST.filter(test) })).map(g => ({ ...g, got: g.list.filter(a => un[a.id]).length }));
        const latest = Achievements.LIST.filter(a => un[a.id]).sort((a, b) => un[b.id].localeCompare(un[a.id])).slice(0, 4);
        return [
            panel("Your Collection", `${got} of ${total}`, el("div", { class: "st-rings four" }, ...groups.map(g => ring(g.got / (g.list.length || 1), `${g.got}/${g.list.length}`, g.name)))),
            latest.length ? panel("Latest", null, el("div", { class: "st-badges" }, ...latest.map(a => badge(a, un[a.id])))) : null,
            ...groups.map(g => panel(g.name, `${g.got} of ${g.list.length}`, el("div", { class: "st-badges" },
                ...[...g.list].sort((a, b) => !!un[b.id] - !!un[a.id]).map(a => badge(a, un[a.id])))))
        ].filter(Boolean);
    }

    // ---- History ----
    function pastDays(d) {
        if (!d.keys.length) return [panel("History", null, el("p", { class: "empty-note", id: "no-history", text: "No dailies solved yet. Today's puzzles are ready when you are." }))];
        const days = [...new Set(d.keys.map(dayOf))];
        const list = el("div", { class: "st-days" });
        const more = el("button", { type: "button", class: "btn st-more", text: "Show Older" });
        const fill = () => {
            list.replaceChildren(...days.slice(0, shownDays).map(day => {
                const sum = DIFFS.reduce((a, k) => { const r = d.all[day + "-" + k]; return a + (r && !r.surrendered ? r.points || 0 : 0); }, 0);
                return el("div", { class: "st-past" },
                    el("div", { class: "st-past-day" }, el("b", { text: keyDate(day).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) }), el("small", { text: String(keyDate(day).getFullYear()) })),
                    el("div", { class: "st-past-row" }, ...DIFFS.map(k => {
                        const r = d.all[day + "-" + k];
                        return el("span", { class: "st-past-cell" + (r ? r.surrendered ? " gave" : " done" : ""), title: NAME[k] },
                            el("small", { text: NAME[k] }), el("b", { text: !r ? "–" : r.surrendered ? "Revealed" : typeof r.seconds === "number" ? time(r.seconds) : "Solved" }),
                            el("em", { text: r && !r.surrendered ? `${r.points || 0} pts` : "" }));
                    })),
                    el("b", { class: "st-past-sum", text: `${num(sum)} pts` }));
            }));
            more.hidden = days.length <= shownDays;
        };
        more.addEventListener("click", () => { shownDays += 30; fill(); });
        fill();
        return [panel("History", `${days.length} ${plural(days.length, "Day", "Days")}`, list, more)];
    }

    const PAGES = { overview, times, campaign, leaderboard, friends, achievements, history: pastDays };
    function show(id, focus) {
        tab = PAGES[id] ? id : "overview";
        const view = root(), bar = view.querySelector(".st-tabs"), body = view.querySelector(".st-body");
        for (const b of bar.children) {
            const on = b.dataset.tab === tab;
            b.setAttribute("aria-selected", String(on));
            b.tabIndex = on ? 0 : -1;
            if (on && focus) b.focus();
        }
        heat = null;
        body.setAttribute("aria-labelledby", "st-tab-" + tab);
        body.replaceChildren(...PAGES[tab](data));
        U.restart(body, "turn");
    }

    function draw() {
        data = gather();
        shownDays = 14;
        const solvedToday = data.solved.filter(k => dayOf(k) === data.today).length;
        const sub = !data.solved.length ? "No dailies solved yet. Today's are ready."
            : data.streaks.current > 0 && !solvedToday ? `Solve one today to keep your ${data.streaks.current}-day streak.`
            : solvedToday ? `${solvedToday} solved today, ${data.solved.length} in all.`
            : `${data.solved.length} ${plural(data.solved.length, "daily", "dailies")} solved in all.`;
        const tabs = el("div", { class: "st-tabs", role: "tablist", "aria-label": "Stats pages" }, ...TABS.map(([id, name]) =>
            el("button", { type: "button", role: "tab", id: "st-tab-" + id, "data-tab": id, "aria-controls": "st-body", text: name, onclick: () => { if (id !== tab) { Sound.play("select"); show(id); } } })));
        tabs.addEventListener("keydown", e => {
            const move = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!move) return;
            e.preventDefault();
            show(TABS[(TABS.findIndex(t => t[0] === tab) + move + TABS.length) % TABS.length][0], true);
        });
        root().replaceChildren(
            el("header", { class: "page-head" }, el("h1", { text: "Your Stats" }), el("p", { class: "page-sub", text: sub })),
            playerCard(data), tabs,
            el("div", { class: "st-body", id: "st-body", role: "tabpanel" }));
        show(tab);
    }

    return { draw, want: id => { tab = id; } };
})();
