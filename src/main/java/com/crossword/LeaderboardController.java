package com.crossword;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpServletRequest;

/*
 * ===== The World Leaderboard =====
 *
 * Every day's dailies (Easy, Medium, Hard, Challenge and the Daily Boss) can be posted to a leaderboard for that
 * day, under the name the player sets on their account page. A player's points for the day are added up across the
 * dailies they posted, and the board ranks everyone by that total.
 *
 *   POST /api/leaderboard/start  { date, difficulty }   -> { ticket }: when a daily starts (see "solve times" below)
 *   POST /api/leaderboard   { player, name, date, difficulty, seconds, checked, revealed, stars, attempts, ticket,
 *                             icon, banner }
 *   POST /api/leaderboard/name  { player, name }: a new name, put on every score this player has up
 *   POST /api/leaderboard/look  { player, date, icon, banner }: a player changed how they look on that day's board
 *   GET  /api/leaderboard?date=2026-10-09              -> the top 50, how many played, and (X-Player header) your own place
 *   GET  /api/leaderboard/week?date=...                -> the same for the week so far (it starts on Sunday)
 *   POST /api/admin/leaderboard/hide { date, name }     -> moderation (X-Admin-Key): takes a name off a day's board
 *                                                          (date "w-2026-11-29" for a week's Puzzle of the Week)
 *
 * Friends: every player has a friend code. Adding a code shows that player's name, look and posted scores. The list
 * of codes is kept in the browser that added them; the server stores nothing about who follows whom.
 *   POST /api/friends        { player, date, codes }        -> your own code, and each friend's posted stats
 *   POST /api/friends/new-code { player }                  -> a new code for you; friends who already have an old one keep seeing you,
 *                                                            but nobody can add you with it any more
 *   POST /api/friends/board  { player, date, codes, span }  -> a board of just you and them ("today", "week", "puzzle")
 * A code is a signature of the player id made with the server's secret, so it can be shared safely: it can't be
 * turned back into the id (which is what posts, renames and removes scores). Its last letter is a check letter, so a
 * mistyped code is refused.
 *
 * The Puzzle of the Week has its own board for each week (Sunday to Saturday), saved as w-<sunday>.tsv:
 *   POST /api/weekly/start  { date: the week's Sunday }  -> { ticket }
 *   POST /api/weekly/board  the same fields as a daily's post, with date the week's Sunday
 *   GET  /api/weekly/board?date=...                      -> the week's top 50 and your own place
 * Its points are 10 a white square, the time bonus (its bands are longer for the bigger grid) and the same
 * penalties; the rest of the rules (tickets, names, one entry a player) are the dailies'.
 *
 * Safety (nothing a player types can ever run as code):
 *   - the name is only letters, with an apostrophe or hyphen inside a word ("O'Neil", "Anne-Marie"), single spaces
 *     between words and a full stop after one ("Miles D."), at most 16; anything else is refused. Names with a
 *     blocked word in them are refused too, after accents are taken off and look-alike letters from other alphabets
 *     are read as Latin ones.
 *   - an icon or banner is only an id ("icon-...", "banner-..."): anything else is dropped, and the website draws
 *     only the ids it knows
 *   - the server works the points out itself from the daily's own grid, the time, Checks, Reveals and stars (the
 *     same rules as score.js); a "points" number sent by the browser is never trusted
 *   - solve times: when a daily starts, the browser asks for a start ticket (POST /api/leaderboard/start), signed
 *     by the server with the time it was given. A post that brings it back can't claim more time than has passed
 *     since then; a post without a valid ticket still counts, but gets no speed bonus. A time faster than anyone
 *     could type the letters counts as that fastest time.
 *   - one entry per player, daily and day (the first one counts, like the dailies themselves); the Daily Boss keeps
 *     your BEST score of the day, since every attempt is scored (a rematch can improve it)
 *   - "player" is a random id the browser makes once; it's never shown to anyone
 *   - a rate limit per person, and the website shows names with textContent only (never as HTML)
 *
 * Saved as one tab-separated line per entry in $PUZZLE_DIR/leaderboard/<date>.tsv (puzzles/ on your computer):
 * time, player, name, initial (empty; older lines kept a last initial there), daily (or "weekly"), points, seconds,
 * icon, banner (older lines stop after seconds).
 * Tabs are safe there because names can only contain letters, spaces, full stops, ' and -, and icons and banners only a-z, 0-9 and -. Days older than KEEP_DAYS are deleted.
 */
@RestController
public class LeaderboardController {

    private static final Logger LOG = LoggerFactory.getLogger(LeaderboardController.class);

    static final Path FOLDER = Path.of(System.getenv().getOrDefault("PUZZLE_DIR", "puzzles"), "leaderboard");
    static final int TOP = 50;
    static final int KEEP_DAYS = 30;
    static final int KEPT_DAYS = 45;            // days held in memory: friends' stats look back over every kept day
    static final List<String> DAILIES = List.of("easy", "medium", "hard", "challenge", "boss");
    static final int NAME_MAX = 16;
    private static final String NAME_WORD = "\\p{L}(?:\\p{L}|['\\-](?=\\p{L}))*\\.?";
    static final Pattern NAME = Pattern.compile("^" + NAME_WORD + "(?: " + NAME_WORD + ")*$");
    static final Pattern PLAYER = Pattern.compile("^[a-zA-Z0-9-]{16,64}$");
    static final Pattern ICON = Pattern.compile("^icon-[a-z0-9-]{1,40}$");
    static final Pattern BANNER = Pattern.compile("^banner-[a-z0-9-]{1,40}$");
    static final int COLUMNS = 9;

    // What the website sends (Spring turns the JSON body into this record; unknown fields are ignored)
    public record Entry(String player, String name, String date, String difficulty,
                        Integer seconds, Integer checked, Integer revealed, Integer stars, Integer attempts, String ticket,
                        String icon, String banner) {
        Entry(String player, String name, String date, String difficulty,
              Integer seconds, Integer checked, Integer revealed, Integer stars, Integer attempts, String ticket) {
            this(player, name, date, difficulty, seconds, checked, revealed, stars, attempts, ticket, null, null);
        }
        Entry(String player, String name, String date, String difficulty,
              Integer seconds, Integer checked, Integer revealed, Integer stars, Integer attempts) {
            this(player, name, date, difficulty, seconds, checked, revealed, stars, attempts, null);
        }
    }
    // What the board shows: no ids, just names and points
    public record Row(int rank, String name, int points, List<String> dailies, String icon, String banner) {}
    public record Board(String date, int players, List<Row> top, Row you) {}

    private final Path folder;
    private final String adminKey;
    // per address per hour, everyone per day: roomy, because a school or a phone company can put many players behind one address
    private final RateLimiter limiter = new RateLimiter(120, 3_600_000L, 100_000);
    private final Map<String, List<String[]>> days = new HashMap<>();               // date -> its lines
    private final Map<String, Long> stamps = new HashMap<>();                       // date -> when its file last changed
    private final Map<String, Ranking> rankings = new HashMap<>();                  // date -> its board, worked out once per change
    private Set<String> blocked;

    public LeaderboardController() {
        this(FOLDER, AdminKey.configured());
    }

    // The tests use this one, with a temporary folder and their own key
    LeaderboardController(Path folder) {
        this(folder, null);
    }
    LeaderboardController(Path folder, String adminKey) {
        this.folder = folder;
        this.adminKey = adminKey;
    }

    @PostMapping(value = "/api/leaderboard", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Board post(@RequestBody Entry entry, HttpServletRequest request) throws IOException {
        return post(entry, request.getRemoteAddr(), LocalDate.now(), System.currentTimeMillis());
    }

    @GetMapping(value = "/api/leaderboard", produces = MediaType.APPLICATION_JSON_VALUE)
    public Board board(@RequestParam(required = false) String date, @RequestHeader(value = "X-Player", required = false) String player) throws IOException {
        LocalDate day = PuzzleController.dailyDate(date, LocalDate.now());
        return standings(day.toString(), known(player));
    }

    @GetMapping(value = "/api/leaderboard/week", produces = MediaType.APPLICATION_JSON_VALUE)
    public Board week(@RequestParam(required = false) String date, @RequestHeader(value = "X-Player", required = false) String player) throws IOException {
        LocalDate day = PuzzleController.dailyDate(date, LocalDate.now());
        return weekStandings(day, known(player));
    }
    // The player id comes in a header, never in the address, which logs keep
    private static String known(String player) {
        return player != null && PLAYER.matcher(player).matches() ? player : null;
    }

    // "Remove My Name": every line this player posted, on every day, is deleted.
    // Only the browser that posted knows its random player id, so knowing it is what proves it's you.
    public record Forget(String player) {}
    @PostMapping(value = "/api/leaderboard/forget", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Integer> forget(@RequestBody Forget f, HttpServletRequest request) throws IOException {
        return Map.of("removed", forget(f == null ? null : f.player(), request.getRemoteAddr(), System.currentTimeMillis()));
    }
    synchronized int forget(String player, String person, long nowMillis) throws IOException {
        if (player == null || !PLAYER.matcher(player).matches()) throw bad("bad player id");
        if (!limiter.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many requests, try again later");
        if (!Files.isDirectory(folder)) return 0;
        for (String own : everyCode(player)) dropRemovals(own);   // the removals they made or got go too
        if (turns().containsKey(player)) {                 // their count of new codes goes too
            Map<String, Integer> next = new LinkedHashMap<>(turns());
            next.remove(player);
            saveTurns(next);
            codes.remove(player);
            everyCode.remove(player);
        }
        int removed = 0;
        List<Path> files;
        try (var list = Files.list(folder)) { files = list.filter(f -> f.getFileName().toString().endsWith(".tsv")).toList(); }
        for (Path f : files) {
            List<String> all = Files.readAllLines(f, StandardCharsets.UTF_8);
            List<String> keep = all.stream().filter(l -> { String[] c = l.split("\t", -1); return c.length < 2 || !c[1].equals(player); }).toList();
            if (keep.size() == all.size()) continue;
            removed += all.size() - keep.size();
            Files.writeString(f, keep.isEmpty() ? "" : String.join("\n", keep) + "\n", StandardCharsets.UTF_8);
            changed(f.getFileName().toString().replace(".tsv", ""));
        }
        return removed;
    }

    // Moderation: takes every entry under a name off one day's board. The name is the one the board shows
    // ("Miles D." or "Miles").
    public record Hide(String date, String name) {}
    @PostMapping(value = "/api/admin/leaderboard/hide", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Integer> hide(@RequestBody Hide h, @RequestHeader(value = "X-Admin-Key", required = false) String key) throws IOException {
        AdminKey.require(adminKey, key);
        return Map.of("removed", hide(h == null ? null : h.date(), h == null ? null : h.name()));
    }
    synchronized int hide(String date, String name) throws IOException {
        if (date == null || name == null || name.isBlank()) throw bad("date and name, please");
        try {
            LocalDate.parse(date.startsWith(WEEK_FILE) ? date.substring(WEEK_FILE.length()) : date);
        } catch (DateTimeParseException e) {
            throw bad("date must look like 2026-10-08");
        }
        Path f = folder.resolve(date + ".tsv");
        if (!Files.exists(f)) return 0;
        List<String> all = Files.readAllLines(f, StandardCharsets.UTF_8);
        List<String> keep = all.stream().filter(l -> {
            String[] c = l.split("\t", -1);
            return c.length < 4 || !displayName(c[2], c[3]).equalsIgnoreCase(name.strip());
        }).toList();
        if (keep.size() != all.size()) {
            Files.writeString(f, keep.isEmpty() ? "" : String.join("\n", keep) + "\n", StandardCharsets.UTF_8);
            changed(date);
            LOG.info("Moderation: took {} entries under '{}' off {}'s leaderboard", all.size() - keep.size(), name.strip(), date);
        }
        return all.size() - keep.size();
    }

    // Days older than KEEP_DAYS are deleted every night (and once at start-up)
    @Scheduled(initialDelayString = "PT1M", fixedDelayString = "PT24H")
    public void cleanUp() {
        try {
            int removed = deleteDaysBefore(LocalDate.now().minusDays(KEEP_DAYS));
            if (removed > 0) LOG.info("Deleted {} old leaderboard days", removed);
        } catch (IOException e) {
            LOG.warn("Couldn't clean up old leaderboard days ({})", e.getMessage());
        }
    }
    synchronized int deleteDaysBefore(LocalDate cutoff) throws IOException {
        if (!Files.isDirectory(folder)) return 0;
        int removed = 0;
        List<Path> files;
        try (var list = Files.list(folder)) { files = list.filter(f -> f.getFileName().toString().endsWith(".tsv")).toList(); }
        for (Path f : files) {
            String date = f.getFileName().toString().replace(".tsv", "");
            try {
                if (LocalDate.parse(date.startsWith(WEEK_FILE) ? date.substring(WEEK_FILE.length()) : date).isBefore(cutoff)) {
                    Files.delete(f);
                    changed(date);
                    removed++;
                }
            } catch (DateTimeParseException e) {
                // not a day's board: leave it alone
            }
        }
        return removed;
    }

    // Check an entry, work out its points, and save it (separate so the tests can call it without a web request)
    synchronized Board post(Entry e, String person, LocalDate serverToday, long nowMillis) throws IOException {
        if (e == null) throw bad("missing entry");
        if (e.player() == null || !PLAYER.matcher(e.player()).matches()) throw bad("bad player id");
        String name = allowedName(e.name());
        LocalDate day = PuzzleController.dailyDate(e.date(), serverToday);
        String difficulty = e.difficulty() == null ? "" : e.difficulty().toLowerCase(Locale.ROOT);
        if (!DAILIES.contains(difficulty)) throw bad("unknown daily");
        int seconds = range(e.seconds(), 1, UNTIMED, "seconds");
        int checked = range(e.checked(), 0, 400, "checked");
        int revealed = range(e.revealed(), 0, 400, "revealed");
        int stars = difficulty.equals("boss") ? range(e.stars(), 1, 3, "stars") : 0;
        int attempts = difficulty.equals("boss") && e.attempts() != null ? range(e.attempts(), 1, 99, "attempts") : 1;
        if (!difficulty.equals("boss")) {                  // (the Daily Boss's points don't depend on time)
            long elapsed = secondsSinceStart(e.ticket(), day, difficulty, nowMillis);
            if (elapsed >= 0 && seconds > elapsed + TICKET_SLACK) throw bad("That time doesn't match when the puzzle was started.");
            seconds = elapsed < 0 ? UNTIMED : Math.max(seconds, FASTEST.get(difficulty));
        }
        if (!limiter.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many posts, try again later");

        List<String[]> lines = lines(day.toString());
        int[] shape = shapes.of(day, difficulty);
        if (shape == null) shape = usualShape(difficulty);
        int points = points(difficulty, shape[0], shape[1], seconds, checked, revealed, stars, attempts);
        int best = lines.stream().filter(l -> l[1].equals(e.player()) && l[4].equals(difficulty)).mapToInt(l -> Integer.parseInt(l[5])).max().orElse(-1);
        boolean already = best >= 0 && !(difficulty.equals("boss") && points > best);
        if (!already) {
            String[] line = { Long.toString(nowMillis), e.player(), name, "", difficulty, Integer.toString(points), Integer.toString(seconds),
                    only(ICON, e.icon()), only(BANNER, e.banner()) };
            Files.createDirectories(folder);
            Files.writeString(folder.resolve(day + ".tsv"), String.join("\t", line) + "\n", StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            changed(day.toString());
        }
        return standings(day.toString(), e.player());
    }

    // A player's icon or banner changed: their lines on one day's board take the new look
    public record Look(String player, String date, String icon, String banner) {}
    private final RateLimiter looks = new RateLimiter(30, 3_600_000L, 100_000);
    @PostMapping(value = "/api/leaderboard/look", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Board look(@RequestBody Look l, HttpServletRequest request) throws IOException {
        return look(l, request.getRemoteAddr(), LocalDate.now(), System.currentTimeMillis());
    }
    synchronized Board look(Look l, String person, LocalDate serverToday, long nowMillis) throws IOException {
        if (l == null || l.player() == null || !PLAYER.matcher(l.player()).matches()) throw bad("bad player id");
        LocalDate day = PuzzleController.dailyDate(l.date(), serverToday);
        if (!looks.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many requests, try again later");
        String icon = only(ICON, l.icon()), banner = only(BANNER, l.banner());
        boolean differs = false;
        List<String> out = new ArrayList<>();
        for (String[] c : lines(day.toString())) {
            if (c[1].equals(l.player()) && !(c[7].equals(icon) && c[8].equals(banner))) {
                c = c.clone();
                c[7] = icon;
                c[8] = banner;
                differs = true;
            }
            out.add(String.join("\t", c));
        }
        if (differs) {
            Files.writeString(folder.resolve(day + ".tsv"), String.join("\n", out) + "\n", StandardCharsets.UTF_8);
            changed(day.toString());
        }
        return standings(day.toString(), l.player());
    }
    // A new name (set on the account page): every score this player still has up, on every board, takes it
    public record Rename(String player, String name) {}
    @PostMapping(value = "/api/leaderboard/name", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> rename(@RequestBody Rename r, HttpServletRequest request) throws IOException {
        return rename(r, request.getRemoteAddr(), System.currentTimeMillis());
    }
    synchronized Map<String, Object> rename(Rename r, String person, long nowMillis) throws IOException {
        if (r == null || r.player() == null || !PLAYER.matcher(r.player()).matches()) throw bad("bad player id");
        String name = allowedName(r.name());
        if (!looks.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many requests, try again later");
        int renamed = 0;
        if (Files.isDirectory(folder)) {
            List<Path> files;
            try (var list = Files.list(folder)) { files = list.filter(f -> f.getFileName().toString().endsWith(".tsv")).toList(); }
            for (Path f : files) {
                List<String> out = new ArrayList<>();
                int here = 0;
                for (String line : Files.readAllLines(f, StandardCharsets.UTF_8)) {
                    String[] c = line.split("\t", -1);
                    if (c.length >= 4 && c[1].equals(r.player()) && !(c[2].equals(name) && c[3].isEmpty())) {
                        c[2] = name;
                        c[3] = "";
                        line = String.join("\t", c);
                        here++;
                    }
                    out.add(line);
                }
                if (here == 0) continue;
                renamed += here;
                Files.writeString(f, String.join("\n", out) + "\n", StandardCharsets.UTF_8);
                changed(f.getFileName().toString().replace(".tsv", ""));
            }
        }
        return Map.of("name", name, "renamed", renamed);
    }
    private static String only(Pattern shape, String id) {
        return id != null && shape.matcher(id).matches() ? id : "";
    }

    // ---------------------------------------------------------------------------------------
    // Start tickets: "<start millis>.<date>.<daily>.<signature>". The signature is an HMAC with a secret only the
    // server knows (kept in the leaderboard folder so tickets survive a restart), so a ticket can't be made up or
    // moved to another start time. It holds nothing about the player.
    // ---------------------------------------------------------------------------------------
    static final int UNTIMED = 86_400;                 // the time used without a ticket: no speed bonus
    static final long TICKET_SLACK = 120;              // seconds of leeway between the browser's clock and ours
    static final Map<String, Integer> FASTEST = Map.of("easy", 6, "medium", 6, "hard", 6, "challenge", 12);
    private final RateLimiter starts = new RateLimiter(300, 3_600_000L, 1_000_000);
    private byte[] secret;

    public record Start(String date, String difficulty) {}
    @PostMapping(value = "/api/leaderboard/start", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, String> start(@RequestBody Start s, HttpServletRequest request) {
        return Map.of("ticket", ticket(s, request.getRemoteAddr(), LocalDate.now(), System.currentTimeMillis()));
    }
    String ticket(Start s, String person, LocalDate serverToday, long nowMillis) {
        if (s == null) throw bad("missing start");
        LocalDate day = PuzzleController.dailyDate(s.date(), serverToday);
        String difficulty = s.difficulty() == null ? "" : s.difficulty().toLowerCase(Locale.ROOT);
        if (!FASTEST.containsKey(difficulty)) throw bad("unknown daily");
        if (!starts.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many requests, try again later");
        String body = nowMillis + "." + day + "." + difficulty;
        return body + "." + sign(body);
    }
    // Seconds since a ticket's start, or -1 if it isn't a real ticket for this day and daily
    long secondsSinceStart(String ticket, LocalDate day, String difficulty, long nowMillis) {
        if (ticket == null || ticket.length() > 200) return -1;
        String[] p = ticket.split("\\.");
        if (p.length != 4 || !p[1].equals(day.toString()) || !p[2].equals(difficulty)) return -1;
        String body = p[0] + "." + p[1] + "." + p[2];
        if (!MessageDigest.isEqual(sign(body).getBytes(StandardCharsets.UTF_8), p[3].getBytes(StandardCharsets.UTF_8))) return -1;
        try {
            long start = Long.parseLong(p[0]);
            return start > nowMillis + 5_000 ? -1 : Math.max(0, (nowMillis - start) / 1000);
        } catch (NumberFormatException e) {
            return -1;
        }
    }
    private synchronized String sign(String body) {
        try {
            if (secret == null) secret = loadSecret();
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
    // The signing secret: read from the leaderboard folder, or made (32 random bytes) and saved there. If it can't
    // be saved, a new one is used until the server restarts (tickets from before then just lose their bonus).
    private byte[] loadSecret() {
        Path file = folder.resolve("ticket-secret.txt");
        try {
            if (Files.exists(file)) {
                String hex = Files.readString(file, StandardCharsets.UTF_8).strip();
                if (hex.matches("[0-9a-f]{64}")) return HexFormat.of().parseHex(hex);
            }
        } catch (IOException e) {
            LOG.warn("Couldn't read the ticket secret ({})", e.getMessage());
        }
        byte[] made = new byte[32];
        new SecureRandom().nextBytes(made);
        try {
            Files.createDirectories(folder);
            Files.writeString(file, HexFormat.of().formatHex(made) + "\n", StandardCharsets.UTF_8);
        } catch (IOException e) {
            LOG.warn("Couldn't save the ticket secret ({}); tickets last until the server restarts", e.getMessage());
        }
        return made;
    }

    // ---------------------------------------------------------------------------------------
    // The Puzzle of the Week's own board: one per week
    // ---------------------------------------------------------------------------------------
    static final int WEEKLY_FASTEST = 60;
    static final String WEEK_FILE = "w-";

    // the week a request names (its Sunday), if that week is on now somewhere in the world
    static LocalDate openWeek(String date, LocalDate serverToday) {
        LocalDate sunday;
        try {
            sunday = LocalDate.parse(date == null ? "" : date);
        } catch (DateTimeParseException e) {
            throw bad("date must look like 2026-11-29");
        }
        for (int off = -1; off <= 1; off++)
            if (WeeklyController.sundayOf(serverToday.plusDays(off)).equals(sunday)) return sunday;
        throw bad("That week's board has closed.");
    }

    @PostMapping(value = "/api/weekly/start", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, String> weeklyStart(@RequestBody Start s, HttpServletRequest request) {
        return Map.of("ticket", weeklyTicket(s == null ? null : s.date(), request.getRemoteAddr(), LocalDate.now(), System.currentTimeMillis()));
    }
    String weeklyTicket(String date, String person, LocalDate serverToday, long nowMillis) {
        LocalDate sunday = openWeek(date, serverToday);
        if (!starts.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many requests, try again later");
        String body = nowMillis + "." + sunday + ".weekly";
        return body + "." + sign(body);
    }

    @PostMapping(value = "/api/weekly/board", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Board weeklyPost(@RequestBody Entry entry, HttpServletRequest request) throws IOException {
        return weeklyPost(entry, request.getRemoteAddr(), LocalDate.now(), System.currentTimeMillis());
    }
    synchronized Board weeklyPost(Entry e, String person, LocalDate serverToday, long nowMillis) throws IOException {
        if (e == null) throw bad("missing entry");
        if (e.player() == null || !PLAYER.matcher(e.player()).matches()) throw bad("bad player id");
        String name = allowedName(e.name());
        LocalDate sunday = openWeek(e.date(), serverToday);
        int[] shape = weeks.of(sunday);
        if (shape == null) throw bad("there's no puzzle that week");
        int seconds = range(e.seconds(), 1, UNTIMED, "seconds");
        int checked = range(e.checked(), 0, 400, "checked");
        int revealed = range(e.revealed(), 0, 400, "revealed");
        long elapsed = secondsSinceStart(e.ticket(), sunday, "weekly", nowMillis);
        if (elapsed >= 0 && seconds > elapsed + TICKET_SLACK) throw bad("That time doesn't match when the puzzle was started.");
        seconds = elapsed < 0 ? UNTIMED : Math.max(seconds, WEEKLY_FASTEST);
        if (!limiter.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many posts, try again later");

        String key = WEEK_FILE + sunday;
        if (lines(key).stream().noneMatch(l -> l[1].equals(e.player()))) {           // the first solve counts
            int points = points("weekly", shape[0], shape[1], seconds, checked, revealed, 0, 1);
            String[] line = { Long.toString(nowMillis), e.player(), name, "", "weekly", Integer.toString(points), Integer.toString(seconds),
                    only(ICON, e.icon()), only(BANNER, e.banner()) };
            Files.createDirectories(folder);
            Files.writeString(folder.resolve(key + ".tsv"), String.join("\t", line) + "\n", StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            changed(key);
        }
        return weekBoard(sunday, e.player());
    }

    @GetMapping(value = "/api/weekly/board", produces = MediaType.APPLICATION_JSON_VALUE)
    public Board weeklyBoard(@RequestParam(required = false) String date, @RequestHeader(value = "X-Player", required = false) String player) throws IOException {
        LocalDate sunday = WeeklyController.sundayOf(PuzzleController.dailyDate(date, LocalDate.now()));
        return weekBoard(sunday, known(player));
    }
    synchronized Board weekBoard(LocalDate sunday, String player) throws IOException {
        Board b = standings(WEEK_FILE + sunday, player);
        return new Board(sunday.toString(), b.players(), b.top(), b.you());
    }

    // Each week's grid size and white squares; the tests hand in their own
    interface Weeks { int[] of(LocalDate sunday) throws IOException; }
    Weeks weeks = WeeklyController::shape;

    // A day's board worked out once (until its file changes): every player in order, and where each one is
    private record Ranking(long stamp, List<Row> rows, Map<String, Row> byPlayer) {}

    // The day's board: each player's dailies added up, best first (ties: whoever posted first)
    synchronized Board standings(String date, String player) throws IOException {
        Ranking r = ranking(date);
        return new Board(date, r.rows().size(), r.rows().subList(0, Math.min(TOP, r.rows().size())), player == null ? null : r.byPlayer().get(player));
    }
    private Ranking ranking(String date) throws IOException {
        List<String[]> lines = lines(date);
        long stamp = stamps.getOrDefault(date, -1L);
        Ranking r = rankings.get(date);
        if (r == null || r.stamp() != stamp) {
            r = rank(lines, stamp);
            if (rankings.size() > KEPT_DAYS) rankings.clear();
            rankings.put(date, r);
        }
        return r;
    }

    // One day's counts for the admin charts: how many players posted, how many dailies they solved between them, their
    // points added up, and the solves of each kind of daily. Numbers only: no names or ids.
    public record DayCount(String date, int players, int solves, int points, Map<String, Integer> kinds) {}

    // Every day with a file, oldest first
    synchronized List<DayCount> history() throws IOException {
        List<String> dates = new ArrayList<>();
        if (Files.isDirectory(folder)) {
            try (var list = Files.list(folder)) {
                list.map(f -> f.getFileName().toString()).filter(n -> n.matches("\\d{4}-\\d{2}-\\d{2}\\.tsv"))
                        .map(n -> n.replace(".tsv", "")).sorted().forEach(dates::add);
            }
        }
        List<DayCount> out = new ArrayList<>();
        for (String date : dates) {
            List<Row> rows = ranking(date).rows();
            Map<String, Integer> kinds = new LinkedHashMap<>();
            for (String k : DAILIES) kinds.put(k, 0);
            int solves = 0, points = 0;
            for (Row r : rows) {
                points += r.points();
                for (String k : r.dailies()) { solves++; kinds.merge(k, 1, Integer::sum); }
            }
            out.add(new DayCount(date, rows.size(), solves, points, kinds));
        }
        return out;
    }

    // The week so far, Sunday to the given day: each player's day totals added up (ties: whoever played first).
    // A row's "dailies" lists every daily they posted that week; names and looks are their latest.
    // The board's date is the week's Sunday.
    synchronized Board weekStandings(LocalDate day, String player) throws IOException {
        LocalDate sunday = day.minusDays(day.getDayOfWeek().getValue() % 7);
        Map<String, Row> all = weekRows(day);
        return new Board(sunday.toString(), all.size(), all.values().stream().limit(TOP).toList(), player == null ? null : all.get(player));
    }
    // every player's row for the week so far, by id, in the board's order
    private Map<String, Row> weekRows(LocalDate day) throws IOException {
        LocalDate sunday = day.minusDays(day.getDayOfWeek().getValue() % 7);
        Map<String, Row> sum = new LinkedHashMap<>();
        for (LocalDate d = sunday; !d.isAfter(day); d = d.plusDays(1)) {
            for (Map.Entry<String, Row> e : ranking(d.toString()).byPlayer().entrySet().stream()
                    .sorted((a, b) -> a.getValue().rank() - b.getValue().rank()).toList()) {
                Row now = e.getValue(), was = sum.get(e.getKey());
                List<String> dailies = new ArrayList<>(was == null ? List.of() : was.dailies());
                dailies.addAll(now.dailies());
                sum.put(e.getKey(), new Row(0, now.name(), now.points() + (was == null ? 0 : was.points()), dailies, now.icon(), now.banner()));
            }
        }
        List<String> ranked = new ArrayList<>(sum.keySet());
        ranked.sort((a, b) -> sum.get(b).points() - sum.get(a).points());          // a stable sort keeps ties in order
        Map<String, Row> placed = new LinkedHashMap<>();
        for (int i = 0; i < ranked.size(); i++) {
            Row r = sum.get(ranked.get(i));
            placed.put(ranked.get(i), new Row(i + 1, r.name(), r.points(), r.dailies(), r.icon(), r.banner()));
        }
        return placed;
    }

    // ---------------------------------------------------------------------------------------
    // Friends
    // ---------------------------------------------------------------------------------------
    static final int FRIENDS_MAX = 50;
    static final String CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";      // 31 of them: no I, L, O, 0 or 1
    static final int CODE_LENGTH = 8;                                          // seven from the signature and a check letter
    private final RateLimiter friendLooks = new RateLimiter(120, 3_600_000L, 100_000);
    private final Map<String, String> codes = new HashMap<>();                  // player id -> friend code
    private final Map<String, Set<String>> everyCode = new HashMap<>();         // player id -> every code they have had, the current one included

    // What the website asks: who you are (optional), your date, your friends' codes, and for a board which one
    public record Ask(String player, String date, List<String> codes, String span) {}
    // a friend as their posted scores show them: today, the week so far, the days posted on and the run of days
    public record Friend(String code, String name, String icon, String banner, int today, int week, int days, int streak, boolean retired) {}
    // gone: the codes of people who have removed you since you last asked (your browser drops them from its list too)
    public record Friends(String code, List<Friend> friends, List<String> gone) {}

    @PostMapping(value = "/api/friends", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Friends friends(@RequestBody Ask ask, HttpServletRequest request) throws IOException {
        return friends(ask, request.getRemoteAddr(), LocalDate.now(), System.currentTimeMillis());
    }
    synchronized Friends friends(Ask ask, String person, LocalDate serverToday, long nowMillis) throws IOException {
        List<String> wanted = wanted(ask);
        LocalDate today = PuzzleController.dailyDate(ask.date(), serverToday);
        if (!friendLooks.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many requests, try again later");
        String mine = self(ask);
        Map<String, Row> latest = new HashMap<>();                              // code -> their newest row
        Map<String, Integer> todays = new HashMap<>(), weeks = new HashMap<>();
        Map<String, Set<Integer>> posted = new HashMap<>();                  // code -> how many days back they posted
        Set<String> want = new HashSet<>(wanted);
        Set<String> retired = new HashSet<>();                                   // asked for by a code its owner has since replaced
        LocalDate sunday = today.minusDays(today.getDayOfWeek().getValue() % 7);
        if (!want.isEmpty()) for (int back = 0; back <= KEEP_DAYS; back++) {
            LocalDate d = today.minusDays(back);
            for (Map.Entry<String, Row> e : ranking(d.toString()).byPlayer().entrySet()) {
                for (String code : hits(e.getKey(), want)) {
                    if (!code.equals(friendCode(e.getKey()))) retired.add(code);
                    Row r = e.getValue();
                    latest.putIfAbsent(code, r);
                    if (back == 0) todays.put(code, r.points());
                    if (!d.isBefore(sunday)) weeks.merge(code, r.points(), Integer::sum);
                    posted.computeIfAbsent(code, k -> new HashSet<>()).add(back);
                }
            }
        }
        // someone who has only posted the Puzzle of the Week still has a name
        if (!want.isEmpty()) for (int week = 0; week * 7 <= KEEP_DAYS; week++)
            for (Map.Entry<String, Row> e : ranking(WEEK_FILE + sunday.minusWeeks(week)).byPlayer().entrySet())
                for (String code : hits(e.getKey(), want)) {
                    if (!code.equals(friendCode(e.getKey()))) retired.add(code);
                    latest.putIfAbsent(code, e.getValue());
                }
        List<Friend> list = new ArrayList<>();
        for (String code : wanted) {
            Row r = latest.get(code);
            list.add(new Friend(code, r == null ? "" : r.name(), r == null ? "" : r.icon(), r == null ? "" : r.banner(),
                    todays.getOrDefault(code, 0), weeks.getOrDefault(code, 0),
                    posted.getOrDefault(code, Set.of()).size(), run(posted.getOrDefault(code, Set.of())), retired.contains(code)));
        }
        List<String> gone = new ArrayList<>();
        if (mine != null) for (String own : everyCode(mine)) for (String g : settleRemovals(own, wanted)) if (!gone.contains(g)) gone.add(g);
        return new Friends(mine == null ? "" : friendCode(mine), list, gone);
    }

    @PostMapping(value = "/api/friends/board", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Board friendsBoard(@RequestBody Ask ask, HttpServletRequest request) throws IOException {
        return friendsBoard(ask, request.getRemoteAddr(), LocalDate.now(), System.currentTimeMillis());
    }
    // the same boards as the world's, with only you and your friends on them, placed among yourselves
    synchronized Board friendsBoard(Ask ask, String person, LocalDate serverToday, long nowMillis) throws IOException {
        Set<String> want = new HashSet<>(wanted(ask));
        LocalDate today = PuzzleController.dailyDate(ask.date(), serverToday);
        String span = ask.span() == null ? "today" : ask.span();
        if (!List.of("today", "week", "puzzle").contains(span)) throw bad("unknown board");
        if (!friendLooks.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many requests, try again later");
        String mine = self(ask);
        LocalDate sunday = today.minusDays(today.getDayOfWeek().getValue() % 7);
        Map<String, Row> all = span.equals("week") ? weekRows(today)
                : ranking(span.equals("puzzle") ? WEEK_FILE + sunday : today.toString()).byPlayer();
        List<Map.Entry<String, Row>> ours = all.entrySet().stream()
                .filter(e -> e.getKey().equals(mine) || !hits(e.getKey(), want).isEmpty())
                .sorted((a, b) -> a.getValue().rank() - b.getValue().rank()).toList();
        List<Row> rows = new ArrayList<>();
        Row you = null;
        for (int i = 0; i < ours.size(); i++) {
            Row r = ours.get(i).getValue();
            Row placed = new Row(i + 1, r.name(), r.points(), r.dailies(), r.icon(), r.banner());
            rows.add(placed);
            if (ours.get(i).getKey().equals(mine)) you = placed;
        }
        return new Board(span.equals("today") ? today.toString() : sunday.toString(), rows.size(), rows, you);
    }

    // the days in a row they've posted, counting back from today (or from yesterday, if today isn't played yet)
    private static int run(Set<Integer> back) {
        int from = back.contains(0) ? 0 : 1, n = 0;
        while (back.contains(from + n)) n++;
        return n;
    }
    private static String self(Ask ask) {
        return ask.player() != null && PLAYER.matcher(ask.player()).matches() ? ask.player() : null;
    }
    // the codes a request names, tidied; any that isn't a friend code refuses the whole request
    private static List<String> wanted(Ask ask) {
        if (ask == null) throw bad("missing request");
        List<String> given = ask.codes() == null ? List.of() : ask.codes();
        if (given.size() > FRIENDS_MAX) throw bad("You can add up to " + FRIENDS_MAX + " friends.");
        List<String> out = new ArrayList<>();
        for (String c : given) {
            String code = tidyCode(c);
            if (code == null) throw bad("That isn't a friend code. Check the letters and try again.");
            if (!out.contains(code)) out.add(code);
        }
        return out;
    }
    // "abcd-efgh" -> "ABCDEFGH", or null if it isn't a code (wrong length, letters or check letter)
    static String tidyCode(String typed) {
        if (typed == null || typed.length() > 20) return null;
        String s = typed.replaceAll("[\\s-]", "").toUpperCase(Locale.ROOT);
        if (s.length() != CODE_LENGTH || !s.chars().allMatch(c -> CODE_LETTERS.indexOf(c) >= 0)) return null;
        return s.charAt(CODE_LENGTH - 1) == checkLetter(s) ? s : null;
    }
    // the weighted sum of the first seven letters: any one wrong letter, or two swapped, changes it
    private static char checkLetter(CharSequence s) {
        int sum = 0;
        for (int i = 0; i < CODE_LENGTH - 1; i++) sum += (i + 1) * CODE_LETTERS.indexOf(s.charAt(i));
        return CODE_LETTERS.charAt(sum % CODE_LETTERS.length());
    }
    synchronized String friendCode(String player) {
        String code = codes.get(player);
        if (code != null) return code;
        code = codeAt(player, turns().getOrDefault(player, 0));
        if (codes.size() > 20_000) codes.clear();
        codes.put(player, code);
        return code;
    }
    private String codeAt(String player, int turn) {
        String hex = sign("friend." + player + (turn == 0 ? "" : "." + turn));
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < CODE_LENGTH - 1; i++) b.append(CODE_LETTERS.charAt(Integer.parseInt(hex.substring(i * 4, i * 4 + 4), 16) % CODE_LETTERS.length()));
        return b.append(checkLetter(b)).toString();
    }
    // every code this player has had: friends who already added an older one keep seeing them (a new code only stops new adds)
    synchronized Set<String> everyCode(String player) {
        Set<String> all = everyCode.get(player);
        if (all != null) return all;
        all = new LinkedHashSet<>();
        for (int turn = 0; turn <= turns().getOrDefault(player, 0); turn++) all.add(codeAt(player, turn));
        if (everyCode.size() > 20_000) everyCode.clear();
        everyCode.put(player, all);
        return all;
    }
    // which of the wanted codes belong to this player (a current code, or one they have replaced)
    private List<String> hits(String player, Set<String> want) {
        List<String> out = new ArrayList<>();
        for (String code : everyCode(player)) if (want.contains(code)) out.add(code);
        return out;
    }

    // ---- a new code ----
    public record NewCode(String player) {}
    @PostMapping(value = "/api/friends/new-code", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, String> newCode(@RequestBody NewCode n, HttpServletRequest request) throws IOException {
        return Map.of("code", newCode(n == null ? null : n.player(), request.getRemoteAddr(), System.currentTimeMillis()));
    }
    // retires a player's friend code and gives the next one
    synchronized String newCode(String player, String person, long nowMillis) throws IOException {
        if (player == null || !PLAYER.matcher(player).matches()) throw bad("bad player id");
        if (!limiter.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many requests, try again later");
        Map<String, Integer> next = new LinkedHashMap<>(turns());
        if (next.size() >= TURNS_MAX && !next.containsKey(player)) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "try again later");
        next.merge(player, 1, Integer::sum);
        saveTurns(next);
        codes.remove(player);
        everyCode.remove(player);
        return friendCode(player);
    }

    // How many times each player has changed their code, one "player<tab>times" line each (not a .tsv: those are
    // the boards). Read once; a file that can't be read is an error, so that a retired code never comes back.
    static final int TURNS_MAX = 50_000;
    private static final String TURNS_FILE = "friend-codes.txt";
    private Map<String, Integer> turns;

    private Map<String, Integer> turns() {
        if (turns != null) return turns;
        Path file = folder.resolve(TURNS_FILE);
        Map<String, Integer> read = new LinkedHashMap<>();
        try {
            if (Files.exists(file)) for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                String[] parts = line.split("\t");
                if (parts.length == 2 && parts[1].matches("[0-9]{1,6}")) read.put(parts[0], Integer.parseInt(parts[1]));
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return turns = read;
    }

    private void saveTurns(Map<String, Integer> next) throws IOException {
        StringBuilder text = new StringBuilder();
        next.forEach((player, times) -> text.append(player).append('\t').append(times).append('\n'));
        Files.createDirectories(folder);
        PuzzleStore.save(folder.resolve(TURNS_FILE), text.toString());
        turns = next;
    }

    // ---- removing a friend removes both sides ----
    // Removing someone leaves a record "they were removed by you" (both as friend codes) until their browser has been told, so
    // that they come off each other's lists. The list itself stays in each browser. A record goes when the removed one asks
    // (it is handed over once), when the remover adds them again, and when either one erases their leaderboard data.
    public record Removal(String player, String code) {}
    static final int REMOVALS_MAX = 50_000;
    private static final String REMOVALS_FILE = "friend-removals.txt";
    private Map<String, Set<String>> removals;                                   // removed code -> codes of those who removed them

    @PostMapping(value = "/api/friends/remove", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Boolean> removeFriend(@RequestBody Removal r, HttpServletRequest request) throws IOException {
        removeFriend(r == null ? null : r.player(), r == null ? null : r.code(), request.getRemoteAddr(), System.currentTimeMillis());
        return Map.of("ok", true);
    }
    synchronized void removeFriend(String player, String code, String person, long nowMillis) throws IOException {
        if (player == null || !PLAYER.matcher(player).matches()) throw bad("bad player id");
        String other = tidyCode(code);
        if (other == null) throw bad("That isn't a friend code. Check the letters and try again.");
        if (!limiter.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many requests, try again later");
        String mine = friendCode(player);
        if (everyCode(player).contains(other)) return;
        Map<String, Set<String>> next = copyRemovals();
        if (!next.computeIfAbsent(other, k -> new LinkedHashSet<>()).add(mine)) return;
        if (next.values().stream().mapToInt(Set::size).sum() > REMOVALS_MAX) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "try again later");
        saveRemovals(next);
    }
    // Asked by `mine` with the codes it still lists: someone it has listed again is no longer removed by it; whoever removed
    // it is returned once and forgotten.
    private List<String> settleRemovals(String mine, List<String> listed) throws IOException {
        Map<String, Set<String>> next = copyRemovals();
        boolean changed = false;
        for (String code : listed) {
            Set<String> by = next.get(code);
            if (by != null && by.remove(mine)) { changed = true; if (by.isEmpty()) next.remove(code); }
        }
        Set<String> gone = next.remove(mine);
        if (gone != null) changed = true;
        if (changed) saveRemovals(next);
        return gone == null ? List.of() : new ArrayList<>(gone);
    }
    private void dropRemovals(String code) throws IOException {
        Map<String, Set<String>> next = copyRemovals();
        boolean changed = next.remove(code) != null;
        for (var it = next.values().iterator(); it.hasNext(); ) { Set<String> by = it.next(); if (by.remove(code)) { changed = true; if (by.isEmpty()) it.remove(); } }
        if (changed) saveRemovals(next);
    }
    private Map<String, Set<String>> copyRemovals() {
        Map<String, Set<String>> copy = new LinkedHashMap<>();
        removals().forEach((k, v) -> copy.put(k, new LinkedHashSet<>(v)));
        return copy;
    }
    // one "removed<tab>remover" line each; a file that can't be read is an error, so that a removal is never lost quietly
    private Map<String, Set<String>> removals() {
        if (removals != null) return removals;
        Path file = folder.resolve(REMOVALS_FILE);
        Map<String, Set<String>> read = new LinkedHashMap<>();
        try {
            if (Files.exists(file)) for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                String[] parts = line.split("\t");
                if (parts.length == 2 && tidyCode(parts[0]) != null && tidyCode(parts[1]) != null) read.computeIfAbsent(parts[0], k -> new LinkedHashSet<>()).add(parts[1]);
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return removals = read;
    }
    private void saveRemovals(Map<String, Set<String>> next) throws IOException {
        StringBuilder text = new StringBuilder();
        next.forEach((removed, by) -> by.forEach(remover -> text.append(removed).append('\t').append(remover).append('\n')));
        Files.createDirectories(folder);
        PuzzleStore.save(folder.resolve(REMOVALS_FILE), text.toString());
        removals = next;
    }

    private static Ranking rank(List<String[]> lines, long stamp) {
        Map<String, int[]> total = new LinkedHashMap<>();          // player -> { points, first post order }
        Map<String, String> names = new HashMap<>();
        Map<String, String[]> worn = new HashMap<>();              // player -> { icon, banner }, from their latest line
        Map<String, List<String>> done = new HashMap<>();
        int order = 0;
        Map<String, Integer> bestOf = new HashMap<>();              // player + daily -> its best points (the boss can be posted again)
        for (String[] l : lines) {
            int[] t = total.computeIfAbsent(l[1], k -> new int[2]);
            if (t[0] == 0 && !done.containsKey(l[1])) t[1] = order++;
            String k = l[1] + "\t" + l[4];
            int p = Integer.parseInt(l[5]), was = bestOf.getOrDefault(k, -1);
            if (p > was) { t[0] += p - Math.max(0, was); bestOf.put(k, p); }
            names.put(l[1], displayName(l[2], l[3]));              // the latest name a player used
            worn.put(l[1], new String[] { only(ICON, l[7]), only(BANNER, l[8]) });
            if (was < 0) done.computeIfAbsent(l[1], k2 -> new ArrayList<>()).add(l[4]);
        }
        List<String> ranked = new ArrayList<>(total.keySet());
        ranked.sort((a, b) -> total.get(b)[0] != total.get(a)[0] ? total.get(b)[0] - total.get(a)[0] : total.get(a)[1] - total.get(b)[1]);
        List<Row> rows = new ArrayList<>();
        Map<String, Row> byPlayer = new HashMap<>();
        for (int i = 0; i < ranked.size(); i++) {
            String id = ranked.get(i);
            List<String> dailies = DAILIES.stream().filter(done.get(id)::contains).toList();
            Row row = new Row(i + 1, names.get(id), total.get(id)[0], dailies, worn.get(id)[0], worn.get(id)[1]);
            rows.add(row);
            byPlayer.put(id, row);
        }
        return new Ranking(stamp, rows, byPlayer);
    }

    // "Miles" with an initial is "Miles D."; without one, just "Miles"
    static String displayName(String first, String initial) {
        return initial == null || initial.isEmpty() ? first : first + " " + initial + ".";
    }

    /*
     * Points, worked out here with the same rules as score.js (the browser's own number is never trusted):
     *   white squares x points a square (Easy 5, Medium 8, Hard 10, Challenge 8, Boss 8, Puzzle of the Week 10)
     *   + a time bonus: 90, then 10 less per time band (a minute on a 5x5 grid, longer in proportion to the area)
     *   - 1 per square checked, - 5 per square revealed
     *   The Daily Boss: + 50 a star instead of the time bonus, - 50 per attempt lost before the win.
     */
    static final Map<String, Integer> PER_SQUARE = Map.of("easy", 5, "medium", 8, "hard", 10, "challenge", 8, "boss", 8, "weekly", 10);
    static int band(int size) {
        return Math.round(60f * size * size / 25);
    }
    static int timeBonus(int size, int seconds) {
        return Math.max(0, 90 - (seconds / band(size)) * 10);
    }
    static int points(String difficulty, int size, int squares, int seconds, int checked, int revealed, int stars, int attempts) {
        int base = squares * PER_SQUARE.getOrDefault(difficulty, 0), penalties = checked + revealed * 5;
        if (difficulty.equals("boss")) return Math.max(0, base + 50 * stars - penalties - 50 * (attempts - 1));
        return Math.max(0, base + timeBonus(size, seconds) - penalties);
    }

    // Each daily's grid size and white squares, read from the daily itself; the tests hand in their own
    interface Shapes { int[] of(LocalDate day, String kind) throws IOException; }
    Shapes shapes = (day, kind) -> PuzzleStore.dailyShape(PuzzleStore.DAILY_FOLDER, day, kind);
    // (if the daily can't be found: the most common shape)
    static int[] usualShape(String kind) {
        return kind.equals("challenge") ? new int[] { 7, 38 } : new int[] { 5, 21 };
    }

    // "miles d." -> "Miles d."; refused unless it's words of letters (with ' or - between letters, a full stop after)
    // with single spaces between them, NAME_MAX characters at most
    static String cleanName(String name) {
        String s = name == null ? "" : name.strip();
        if (s.length() > NAME_MAX || !NAME.matcher(s).matches()) throw bad("Your name can only have letters and spaces (up to " + NAME_MAX + ").");
        return s.substring(0, 1).toUpperCase(Locale.ROOT) + s.substring(1);
    }
    // a name that can go on the board
    private String allowedName(String name) throws IOException {
        String clean = cleanName(name);
        if (isBlocked(clean)) throw bad("Please pick a different name.");
        return clean;
    }
    // A name made of a word on the game's lists (offensive words, family words, and names of hate figures and
    // symbols) is refused, and so is one with a longer listed word inside it. Short words only count on their own,
    // so real names that happen to contain them still work (Cassie, Dickens); a few explicit ones are refused anywhere.
    static final Set<String> ALWAYS = Set.of("fuck", "shit", "cunt", "slut");
    boolean isBlocked(String name) throws IOException {
        if (blocked == null) {
            Set<String> all = new HashSet<>();
            for (String w : App.loadBlockedWords()) all.add(w.toLowerCase(Locale.ROOT));
            for (String w : App.loadFamilyWords()) all.add(w.toLowerCase(Locale.ROOT));
            for (String w : App.loadWordSet("name-blocklist.txt")) all.add(w.toLowerCase(Locale.ROOT));
            blocked = all;
        }
        List<String> words = Arrays.stream(name.split("[ .]+")).map(LeaderboardController::plain).toList();
        String whole = plain(name);                        // (all run together, so spacing a word out doesn't hide it)
        return blocked.stream().anyMatch(w ->
                words.contains(w) || whole.equals(w) || (w.length() >= 5 && whole.contains(w)) || (ALWAYS.contains(w) && whole.contains(w)));
    }

    // A name as plain Latin letters: lowercase, accents taken off, and look-alike letters from other alphabets read
    // as the Latin letters they copy, so "Hítlér" or a Cyrillic "а" can't slip past the lists
    static String plain(String name) {
        String n = Normalizer.normalize(name, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
        StringBuilder b = new StringBuilder();
        for (char c : n.toCharArray()) {
            int i = LOOKALIKES.indexOf(c);
            b.append(i >= 0 ? LATIN.charAt(i) : c);
        }
        return b.toString().replaceAll("[^a-z]", "");
    }
    // Cyrillic and Greek letters that look like Latin ones, each above the Latin letter it copies
    static final String LOOKALIKES = "\u0430\u0435\u043e\u0440\u0441\u0443\u0445\u0456\u0458\u0455\u04cf\u03b1\u03b5\u03b9\u03ba\u03bd\u03bf\u03c1\u03c4\u03c5\u03c7";
    static final String LATIN      = "aeopcyxijslaeikvoptux";

    // This server just changed a day's file: read it again and rank it again next time
    private void changed(String date) {
        days.remove(date);
        stamps.remove(date);
        rankings.remove(date);
    }

    // A day's lines, read again whenever its file changes (so deleting a line by hand, to remove a name, works at once)
    private List<String[]> lines(String date) throws IOException {
        Path file = folder.resolve(date + ".tsv");
        // when the file last changed, and its size (a day's file stays far under a million bytes, so two different
        // versions can't give the same number)
        long stamp = Files.exists(file) ? Files.getLastModifiedTime(file).toMillis() * 1_000_003L + Files.size(file) : -1;
        List<String[]> list = days.get(date);
        if (list != null && stamps.getOrDefault(date, -2L) == stamp) return list;
        list = new ArrayList<>();
        if (Files.exists(file)) {
            for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                String[] parts = line.split("\t", -1);
                if (parts.length != 7 && parts.length != COLUMNS) continue;
                if (parts.length == 7) {                       // saved before icons and banners
                    parts = Arrays.copyOf(parts, COLUMNS);
                    parts[7] = "";
                    parts[8] = "";
                }
                list.add(parts);
            }
        }
        if (days.size() > KEPT_DAYS) { days.clear(); stamps.clear(); rankings.clear(); }      // keep only a few days in memory
        days.put(date, list);
        stamps.put(date, stamp);
        return list;
    }

    // A refused entry answers with its reason, so the website can say what to fix (only this controller's own
    // messages: nothing else from the server is ever shown)
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, String>> refused(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("message", e.getReason() == null ? "" : e.getReason()));
    }

    private static int range(Integer value, int min, int max, String what) {
        if (value == null || value < min || value > max) throw bad(what + " out of range");
        return value;
    }
    private static ResponseStatusException bad(String why) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, why);
    }
}
