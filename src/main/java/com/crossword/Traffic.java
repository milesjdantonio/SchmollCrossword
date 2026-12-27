package com.crossword;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import jakarta.annotation.PreDestroy;
import jakarta.servlet.http.HttpServletRequest;

/*
 * ===== Visits and Traffic =====
 *
 * Counts how many times the site was opened, roughly where people came from, and how much was downloaded, as one line
 * of totals a day (traffic.tsv in the data folder). There are no cookies, IDs or IP addresses in it: a visit is a
 * number going up by one, so two visits can't be told apart or linked to a person.
 *
 * The host charges for downloads past a monthly amount, so the month's total is compared with TRAFFIC_LIMIT_GB and
 * TrafficAlert emails the developer as it fills up. The total is an ESTIMATE: browsers report what they downloaded,
 * and blockers, crawlers and closed tabs aren't seen, so MARGIN is added. The host's own billing page is the exact one.
 */
@RestController
public class Traffic {

    private static final Logger LOG = LoggerFactory.getLogger(Traffic.class);

    static final Path FILE = Path.of(System.getenv().getOrDefault("PUZZLE_DIR", "puzzles"), "traffic.tsv");
    // Where a visit may say it came from (?from=reddit in a link, or a site the browser recognised). Anything else is "other".
    static final Set<String> SOURCES = Set.of("direct", "search", "share", "reddit", "hn", "itch", "producthunt", "github", "instagram",
            "tiktok", "youtube", "twitter", "bluesky", "facebook", "linkedin", "campus", "flyer", "friends", "class", "news", "email", "other");
    static final int MAX_KB = 20_000;             // the most one report can add
    static final int KEEP_DAYS = 400;
    static final double MARGIN = 1.25;
    static final double KB_PER_GB = 1_000_000;    // hosts count in decimal gigabytes

    public record Report(Boolean visit, Boolean first, String from, Integer kb) {}

    /** One day's totals. "first" is visits from a browser that hadn't opened the game before. */
    static final class Day {
        long visits, first, kb;
        final Map<String, Long> from = new TreeMap<>();
    }

    private final Path file;
    private final double limitGb;
    private final RateLimiter limiter = new RateLimiter(60, 200_000);      // per person per hour, everyone per day
    private final Map<String, Day> days = new TreeMap<>();
    private boolean loaded, changed;

    @Autowired
    public Traffic(@Value("${schmoll.traffic.limit-gb:5}") double limitGb) {
        this(FILE, limitGb);
    }

    Traffic(Path file, double limitGb) {
        this.file = file;
        this.limitGb = limitGb;
    }

    @PostMapping(value = "/api/visit", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> visit(@RequestBody Report r, HttpServletRequest request) {
        HttpStatus answer = count(r, request.getRemoteAddr(), LocalDate.now(), System.currentTimeMillis()) ? HttpStatus.NO_CONTENT : HttpStatus.TOO_MANY_REQUESTS;
        return ResponseEntity.status(answer).build();
    }

    // Adds one report to the day's totals; false if this address has sent too many
    boolean count(Report r, String person, LocalDate today, long nowMillis) {
        if (!limiter.allow(person, nowMillis)) return false;
        synchronized (this) {
            load();
            Day d = days.computeIfAbsent(today.toString(), k -> new Day());
            if (r.kb() != null) d.kb += Math.max(0, Math.min(MAX_KB, r.kb()));
            if (Boolean.TRUE.equals(r.visit())) {
                d.visits++;
                if (Boolean.TRUE.equals(r.first())) d.first++;
                String from = r.from() == null ? "direct" : r.from().toLowerCase(Locale.ROOT);
                d.from.merge(SOURCES.contains(from) ? from : "other", 1L, Long::sum);
            }
            changed = true;
        }
        return true;
    }

    double limitGb() {
        return limitGb;
    }

    // Estimated gigabytes downloaded this calendar month, up to and including today
    synchronized double usedGb(LocalDate today) {
        load();
        String month = YearMonth.from(today).toString();
        long kb = 0;
        for (Map.Entry<String, Day> e : days.entrySet()) if (e.getKey().startsWith(month)) kb += e.getValue().kb;
        return kb / KB_PER_GB * MARGIN;
    }

    int percent(LocalDate today) {
        return limitGb <= 0 ? 0 : (int) Math.floor(usedGb(today) / limitGb * 100);
    }

    // What the whole month comes to if the last week's pace carries on
    synchronized double projectedGb(LocalDate today) {
        load();
        long kb = 0;
        int counted = Math.min(7, today.getDayOfMonth());
        for (int i = 0; i < counted; i++) {
            Day d = days.get(today.minusDays(i).toString());
            if (d != null) kb += d.kb;
        }
        int left = today.lengthOfMonth() - today.getDayOfMonth();
        return usedGb(today) + kb / KB_PER_GB * MARGIN / counted * left;
    }

    synchronized Day day(LocalDate date) {
        load();
        Day d = days.get(date.toString());
        return d == null ? new Day() : d;
    }

    // Where the last `span` days of visits came from, most first
    synchronized Map<String, Long> sources(LocalDate today, int span) {
        load();
        Map<String, Long> all = new TreeMap<>();
        for (int i = 0; i < span; i++) {
            Day d = days.get(today.minusDays(i).toString());
            if (d != null) d.from.forEach((k, v) -> all.merge(k, v, Long::sum));
        }
        Map<String, Long> sorted = new LinkedHashMap<>();
        all.entrySet().stream().sorted(Map.Entry.<String, Long>comparingByValue().reversed()).forEach(e -> sorted.put(e.getKey(), e.getValue()));
        return sorted;
    }

    // For the admin page
    Map<String, Object> status(LocalDate today) {
        Map<String, Object> m = new LinkedHashMap<>();
        Day now = day(today), before = day(today.minusDays(1));
        m.put("visitsToday", now.visits);
        m.put("visitsYesterday", before.visits);
        m.put("firstToday", now.first);
        m.put("firstYesterday", before.first);
        m.put("sources", sources(today, 7));
        m.put("usedGb", Math.round(usedGb(today) * 100) / 100.0);
        m.put("projectedGb", Math.round(projectedGb(today) * 100) / 100.0);
        m.put("limitGb", limitGb);
        m.put("percent", percent(today));
        return m;
    }

    // Counts are kept in memory and saved together, so a busy hour doesn't write a file for every visit
    @Scheduled(initialDelayString = "PT1M", fixedDelayString = "PT1M")
    @PreDestroy
    public synchronized void save() {
        if (!changed) return;
        List<String> out = new ArrayList<>();
        String oldest = LocalDate.now().minusDays(KEEP_DAYS).toString();
        days.keySet().removeIf(d -> d.compareTo(oldest) < 0);
        for (Map.Entry<String, Day> e : days.entrySet()) {
            Day d = e.getValue();
            List<String> from = new ArrayList<>();
            d.from.forEach((k, v) -> from.add(k + "=" + v));
            out.add(e.getKey() + "\t" + d.visits + "\t" + d.first + "\t" + d.kb + "\t" + String.join(",", from));
        }
        try {
            PuzzleStore.save(file, String.join("\n", out) + "\n");
            changed = false;
        } catch (IOException e) {
            LOG.warn("Couldn't save the visit counts ({})", e.getMessage());
        }
    }

    private void load() {
        if (loaded) return;
        loaded = true;
        if (!Files.exists(file)) return;
        try {
            for (String line : Files.readAllLines(file)) {
                String[] p = line.split("\t", -1);
                if (p.length != 5) continue;
                try {
                    Day d = new Day();
                    d.visits = Long.parseLong(p[1]);
                    d.first = Long.parseLong(p[2]);
                    d.kb = Long.parseLong(p[3]);
                    for (String s : p[4].split(",")) {
                        int eq = s.indexOf('=');
                        if (eq > 0) d.from.put(s.substring(0, eq), Long.parseLong(s.substring(eq + 1)));
                    }
                    days.put(LocalDate.parse(p[0]).toString(), d);
                } catch (RuntimeException e) { /* a damaged line: skipped */ }
            }
        } catch (IOException e) {
            LOG.warn("Couldn't read the visit counts ({})", e.getMessage());
        }
    }
}
