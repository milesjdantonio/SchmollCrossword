package com.crossword;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/*
 * How the game is doing, for the developer: dailies in stock and the last made-ahead run, what Claude has cost
 * since the server started, how many reports there are, and how many people played. The admin status page shows
 * it as JSON (AdminController) and the daily email as text (DailyEmail). Nothing private is in it: no names,
 * IP addresses or keys.
 */
@Component
public class HealthReport {

    private final DailyMaker maker;
    private final ReportController reports;
    private final LeaderboardController leaderboard;
    private final Traffic traffic;
    private final Instant started = Instant.now();
    private final Path historyFile;
    private CrashController crashes;        // (set by Spring; the tests that don't need it leave it out)

    @Autowired
    public HealthReport(DailyMaker maker, ReportController reports, LeaderboardController leaderboard, Traffic traffic) {
        this(maker, reports, leaderboard, traffic, PuzzleStore.DAILY_FOLDER.toAbsolutePath().getParent().resolve("player-history.tsv"));
    }

    HealthReport(DailyMaker maker, ReportController reports, LeaderboardController leaderboard, Traffic traffic, Path historyFile) {
        this.maker = maker;
        this.reports = reports;
        this.leaderboard = leaderboard;
        this.traffic = traffic;
        this.historyFile = historyFile;
    }

    @Autowired
    void watch(CrashController crashes) {
        this.crashes = crashes;
    }

    /*
     * Players over time. The leaderboard keeps a month of days; every finished day's counts are also kept here, as numbers
     * only (date, players, solves, points, solves of each kind), so the chart reaches back further than the leaderboard does.
     * "Players" are the people who posted a daily score that day.
     */
    List<LeaderboardController.DayCount> history(LocalDate today, int days) throws IOException {
        Map<String, LeaderboardController.DayCount> byDate = new TreeMap<>();
        if (Files.exists(historyFile)) {
            for (String line : Files.readAllLines(historyFile, StandardCharsets.UTF_8)) {
                String[] p = line.split("\t", -1);
                if (p.length != 4 + LeaderboardController.DAILIES.size()) continue;
                try {
                    Map<String, Integer> kinds = new LinkedHashMap<>();
                    for (int i = 0; i < LeaderboardController.DAILIES.size(); i++) kinds.put(LeaderboardController.DAILIES.get(i), Integer.parseInt(p[4 + i]));
                    byDate.put(p[0], new LeaderboardController.DayCount(p[0], Integer.parseInt(p[1]), Integer.parseInt(p[2]), Integer.parseInt(p[3]), kinds));
                } catch (NumberFormatException e) { /* a damaged line: skipped */ }
            }
        }
        boolean changed = false;
        for (LeaderboardController.DayCount d : leaderboard.history()) {
            LeaderboardController.DayCount was = byDate.put(d.date(), d);
            if (d.date().compareTo(today.toString()) < 0 && !d.equals(was)) changed = true;
        }
        if (changed) {
            List<String> out = new ArrayList<>();
            for (LeaderboardController.DayCount d : byDate.values()) {
                if (d.date().compareTo(today.toString()) >= 0) continue;
                StringBuilder b = new StringBuilder(d.date()).append('\t').append(d.players()).append('\t').append(d.solves()).append('\t').append(d.points());
                for (String k : LeaderboardController.DAILIES) b.append('\t').append(d.kinds().getOrDefault(k, 0));
                out.add(b.toString());
            }
            try {
                PuzzleStore.replace(historyFile, String.join("\n", out) + "\n");
            } catch (IOException e) { /* the chart still works from what the leaderboard has */ }
        }
        // one entry for every day in the range, 0 where nobody played
        List<LeaderboardController.DayCount> out = new ArrayList<>();
        for (LocalDate d = today.minusDays(Math.max(1, days) - 1L); !d.isAfter(today); d = d.plusDays(1)) {
            LeaderboardController.DayCount c = byDate.get(d.toString());
            if (c == null) {
                Map<String, Integer> kinds = new LinkedHashMap<>();
                for (String k : LeaderboardController.DAILIES) kinds.put(k, 0);
                c = new LeaderboardController.DayCount(d.toString(), 0, 0, 0, kinds);
            }
            out.add(c);
        }
        return out;
    }

    Map<String, Object> status(LocalDate today) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("serverDate", today.toString());
        m.put("upMinutes", Duration.between(started, Instant.now()).toMinutes());
        m.put("apiKeySet", ClueWriter.hasApiKey());
        m.put("dataFolderWritable", writable(PuzzleStore.DAILY_FOLDER.toAbsolutePath().getParent()));

        Map<String, Object> dailies = new LinkedHashMap<>();
        dailies.put("makeAheadDays", maker.daysAhead());
        dailies.put("daysInStock", maker.daysInStock(today));
        dailies.put("lastRun", maker.lastRun == null ? null : maker.lastRun.toString());
        dailies.put("lastMade", maker.lastMade);
        dailies.put("lastFailed", maker.lastFailed);
        dailies.put("lastError", maker.lastError);
        m.put("dailies", dailies);

        Runtime rt = Runtime.getRuntime();
        Map<String, Object> server = new LinkedHashMap<>();
        server.put("heapUsedMb", (rt.totalMemory() - rt.freeMemory()) / (1024 * 1024));
        server.put("heapMaxMb", rt.maxMemory() / (1024 * 1024));
        server.put("processors", rt.availableProcessors());
        server.put("threads", Thread.activeCount());
        server.put("java", System.getProperty("java.version"));
        m.put("server", server);

        Map<String, Object> claude = new LinkedHashMap<>();
        claude.put("calls", ClueWriter.CALLS.get());
        claude.put("inputTokens", ClueWriter.INPUT_TOKENS.get());
        claude.put("outputTokens", ClueWriter.OUTPUT_TOKENS.get());
        claude.put("estimatedCostUsd", Math.round(ClueWriter.estimatedCost() * 1000) / 1000.0);
        Map<String, Object> byModel = new LinkedHashMap<>();
        for (Map.Entry<String, AtomicLong[]> e : ClueWriter.USAGE.entrySet()) {
            byModel.put(e.getKey(), Map.of("calls", e.getValue()[0].get(), "inputTokens", e.getValue()[1].get(), "outputTokens", e.getValue()[2].get()));
        }
        claude.put("byModel", byModel);
        m.put("claudeSinceStart", claude);
        m.put("traffic", traffic.status(today));

        try {
            m.put("reports", reports.count());
            m.put("playersToday", leaderboard.standings(today.toString(), null).players());
            m.put("playersYesterday", leaderboard.standings(today.minusDays(1).toString(), null).players());
        } catch (IOException e) {
            m.put("error", "couldn't read reports or the leaderboard: " + e.getMessage());
        }
        return m;
    }

    // Can the app save puzzles, reports and the leaderboard? (Tries a small file; a read-only disk says no.)
    static boolean writable(Path folder) {
        try {
            Files.createDirectories(folder);
            Path probe = Files.createTempFile(folder, ".write-check", ".tmp");
            Files.delete(probe);
            return true;
        } catch (IOException | SecurityException e) {
            return false;
        }
    }

    static final int LOW_STOCK = 21;       // days of dailies left, when nothing is making more: time to make some by hand

    // Starts the daily email's subject when the month's traffic is nearly used up or over, or the dailies are running out
    String warning(LocalDate today) {
        int percent = traffic.percent(today);
        return (percent >= 80 ? "WARNING, traffic at " + percent + "%: " : "")
                + stockWarning(maker.daysInStock(today), maker.daysAhead() > 0 && ClueWriter.hasApiKey());
    }

    // With the server making its own it keeps a week or so ahead, so only a few days left means that has stopped working
    static String stockWarning(int days, boolean makingMore) {
        return days < (makingMore ? 3 : LOW_STOCK) ? "WARNING, " + days + (days == 1 ? " day" : " days") + " of dailies left: " : "";
    }

    // The same as plain text, for the email
    String text(LocalDate today) {
        Map<String, Object> s = status(today);
        @SuppressWarnings("unchecked") Map<String, Object> d = (Map<String, Object>) s.get("dailies");
        @SuppressWarnings("unchecked") Map<String, Object> c = (Map<String, Object>) s.get("claudeSinceStart");
        StringBuilder b = new StringBuilder();
        b.append("Schmoll Crossword, ").append(today).append("\n\n");
        b.append("Dailies ready: ").append(d.get("daysInStock")).append(" days ahead (keeping ").append(d.get("makeAheadDays")).append(")\n");
        b.append("Last made-ahead run: ").append(d.get("lastMade")).append(" made, ").append(d.get("lastFailed")).append(" failed");
        if (!String.valueOf(d.get("lastError")).isEmpty()) b.append(" (").append(d.get("lastError")).append(")");
        b.append("\n");
        b.append("Claude since the server started: ").append(c.get("calls")).append(" calls, about $").append(c.get("estimatedCostUsd")).append("\n");
        b.append("API key set: ").append(Boolean.TRUE.equals(s.get("apiKeySet")) ? "yes" : "NO").append("\n");
        b.append("Data folder writable: ").append(Boolean.TRUE.equals(s.get("dataFolderWritable")) ? "yes" : "NO").append("\n");
        b.append("Players: ").append(s.get("playersYesterday")).append(" yesterday, ").append(s.get("playersToday")).append(" so far today\n");
        Traffic.Day seen = traffic.day(today.minusDays(1));
        b.append("Visits: ").append(seen.visits).append(" yesterday (").append(seen.first).append(" new)");
        Map<String, Long> from = traffic.sources(today, 7);
        if (!from.isEmpty()) b.append("; last 7 days from ").append(TrafficAlert.list(from));
        b.append("\n");
        b.append(String.format(Locale.US, "Traffic this month: about %.1f of %.0f GB (%d%%), heading for %.1f%n",
                traffic.usedGb(today), traffic.limitGb(), traffic.percent(today), traffic.projectedGb(today)));
        b.append("Reports (all time): ").append(s.get("reports")).append("\n");
        if (crashes != null) {
            List<CrashController.Crash> broke = crashes.since(today.minusDays(1));
            b.append("Kinds of crash in players' browsers since yesterday: ").append(broke.size()).append("\n");
            for (CrashController.Crash one : broke.subList(0, Math.min(5, broke.size())))
                b.append("  ").append(one.count()).append("x ").append(one.message()).append(" (").append(one.view()).append(", ").append(one.browser()).append(")\n");
        }
        if (s.containsKey("error")) b.append("Problem: ").append(s.get("error")).append("\n");
        b.append("Server up for ").append(s.get("upMinutes")).append(" minutes\n");
        return b.toString();
    }
}
