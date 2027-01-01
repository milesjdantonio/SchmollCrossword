package com.crossword;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import jakarta.annotation.PreDestroy;
import jakarta.servlet.http.HttpServletRequest;

/*
 * ===== Crashes =====
 *
 * When the game breaks in a player's browser, the page says what went wrong (frontend/src/features/crashes.ts):
 *
 *   POST /api/crash          { message, stack, view, browser }
 *   GET  /api/admin/crashes  the kinds of crash, the latest first (X-Admin-Key)
 *
 * The same crash from many players is one line with a count, so a bad day is a few lines, not thousands. They are also in
 * the daily email (HealthReport). Nothing says who it was: no names, IDs or IP addresses. What the browser sends is only
 * ever shown as text. Kept in crashes.tsv in the data folder, until KEEP_DAYS days after it was last seen.
 */
@RestController
public class CrashController {

    private static final Logger LOG = LoggerFactory.getLogger(CrashController.class);

    static final Path FILE = Path.of(System.getenv().getOrDefault("PUZZLE_DIR", "puzzles"), "crashes.tsv");
    static final int KEEP_DAYS = 30;
    static final int MAX_KINDS = 200;
    static final int MAX_MESSAGE = 300, MAX_STACK = 1500;
    private static final Pattern VIEW = Pattern.compile("^[a-z]{1,20}$");
    private static final Pattern BROWSER = Pattern.compile("^[A-Za-z0-9 .]{1,40}$");

    public record Sent(String message, String stack, String view, String browser) {}
    /** One kind of crash: when it was first and last seen, how often, and the latest one's details. */
    public record Crash(String first, String last, long count, String view, String browser, String message, String stack) {}

    private final Path file;
    private final String key;
    private final RateLimiter limiter = new RateLimiter(20, 5_000);      // per person per hour, everyone per day
    private final Map<String, Crash> kinds = new LinkedHashMap<>();
    private boolean loaded, changed;

    public CrashController() {
        this(FILE, AdminKey.configured());
    }

    // The tests use this one, with a temporary file and their own key
    CrashController(Path file, String key) {
        this.file = file;
        this.key = key;
    }

    @PostMapping(value = "/api/crash", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> crash(@RequestBody Sent sent, HttpServletRequest request) {
        return ResponseEntity.status(add(sent, request.getRemoteAddr(), System.currentTimeMillis())).build();
    }

    HttpStatus add(Sent sent, String person, long nowMillis) {
        String message = sent == null ? "" : line(sent.message(), MAX_MESSAGE);
        if (message.isEmpty()) return HttpStatus.BAD_REQUEST;
        if (!limiter.allow(person, nowMillis)) return HttpStatus.TOO_MANY_REQUESTS;
        String stack = line(sent.stack(), MAX_STACK), now = Instant.ofEpochMilli(nowMillis).toString();
        String view = sent.view() != null && VIEW.matcher(sent.view()).matches() ? sent.view() : "?";
        String browser = sent.browser() != null && BROWSER.matcher(sent.browser()).matches() ? sent.browser() : "?";
        synchronized (this) {
            load();
            String kind = kind(message, stack);
            Crash was = kinds.get(kind);
            if (was == null && kinds.size() >= MAX_KINDS)            // full: the one not seen for longest makes room
                kinds.entrySet().stream().min(Comparator.comparing(e -> Instant.parse(e.getValue().last()))).map(Map.Entry::getKey).ifPresent(kinds::remove);
            kinds.put(kind, new Crash(was == null ? now : was.first(), now, was == null ? 1 : was.count() + 1, view, browser, message, stack));
            changed = true;
        }
        return HttpStatus.NO_CONTENT;
    }

    // The same message from the same place is the same crash
    private static String kind(String message, String stack) {
        int end = stack.indexOf(" | ");
        return message + "\t" + (end < 0 ? stack : stack.substring(0, end));
    }

    // On one line, for the file: line breaks become " | " (clean takes out tabs and the rest)
    private static String line(String text, int max) {
        String s = ReportController.clean(text, max).replaceAll("\\s*\\n\\s*", " | ");
        return s.length() > max ? s.substring(0, max) : s;
    }

    @GetMapping(value = "/api/admin/crashes", produces = MediaType.APPLICATION_JSON_VALUE)
    public List<Crash> crashes(@RequestHeader(value = "X-Admin-Key", required = false) String given) {
        AdminKey.require(key, given);
        return latest();
    }

    synchronized List<Crash> latest() {
        load();
        return kinds.values().stream().sorted(Comparator.comparing((Crash c) -> Instant.parse(c.last())).reversed()).toList();
    }

    // The kinds seen on a day or later, the most frequent first
    List<Crash> since(LocalDate day) {
        Instant from = day.atStartOfDay(ZoneId.systemDefault()).toInstant();
        return latest().stream().filter(c -> !Instant.parse(c.last()).isBefore(from)).sorted(Comparator.comparingLong(Crash::count).reversed()).toList();
    }

    // Kept in memory and saved together, so a bad hour doesn't write a file for every crash
    @Scheduled(initialDelayString = "PT1M", fixedDelayString = "PT1M")
    @PreDestroy
    public void save() {
        save(System.currentTimeMillis());
    }

    synchronized void save(long nowMillis) {
        load();
        Instant oldest = Instant.ofEpochMilli(nowMillis).minus(Duration.ofDays(KEEP_DAYS));
        if (kinds.values().removeIf(c -> Instant.parse(c.last()).isBefore(oldest))) changed = true;
        if (!changed) return;
        List<String> out = new ArrayList<>();
        for (Crash c : kinds.values())
            out.add(String.join("\t", c.first(), c.last(), Long.toString(c.count()), c.view(), c.browser(), c.message(), c.stack()));
        try {
            PuzzleStore.replace(file, out.isEmpty() ? "" : String.join("\n", out) + "\n");
            changed = false;
        } catch (IOException e) {
            LOG.warn("Couldn't save the crashes ({})", e.getMessage());
        }
    }

    private void load() {
        if (loaded) return;
        loaded = true;
        if (!Files.exists(file)) return;
        try {
            for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                String[] p = line.split("\t", -1);
                if (p.length != 7) continue;
                try {
                    Crash c = new Crash(Instant.parse(p[0]).toString(), Instant.parse(p[1]).toString(), Long.parseLong(p[2]), p[3], p[4], p[5], p[6]);
                    kinds.put(kind(c.message(), c.stack()), c);
                } catch (RuntimeException e) { /* a damaged line: skipped */ }
            }
        } catch (IOException e) {
            LOG.warn("Couldn't read the crashes ({})", e.getMessage());
        }
    }
}
