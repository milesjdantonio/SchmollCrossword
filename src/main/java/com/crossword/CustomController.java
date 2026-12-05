package com.crossword;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.FileTime;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpServletRequest;

/*
 * Custom puzzles: a player draws a grid, writes the answers and clues, and gets a link to send.
 *
 *   POST /api/custom         { title, by, rows, across, down }  -> { id, key }
 *   GET  /api/custom/{id}                                       -> the puzzle, in the same shape as a daily
 *   POST /api/custom/delete  { id, key }                        -> the maker takes it down
 *   POST /api/admin/custom/off { id }                           -> moderation (X-Admin-Key): takes any puzzle down
 *
 * Nothing the browser says is trusted: the grid, every answer and every line of text are checked here. Answers
 * needn't be dictionary words, but nothing a family puzzle shouldn't show gets in (the same lists that guard the
 * game's own answers, clues and leaderboard names), and no links.
 *
 * Saved in $PUZZLE_DIR/custom/<id>.json, with <id>.key beside it (a hash of the maker's delete key, never sent to
 * anyone). A puzzle nobody has opened for KEEP_DAYS days is deleted.
 */
@RestController
public class CustomController {

    private static final Logger LOG = LoggerFactory.getLogger(CustomController.class);

    static final Path FOLDER = Path.of(System.getenv().getOrDefault("PUZZLE_DIR", "puzzles"), "custom");
    static final int MIN_SIZE = 3, MAX_SIZE = 11;
    static final int MAX_TITLE = 40, MAX_BY = 20, MAX_CLUE = 120;
    static final int MAX_PUZZLES = 5000;
    static final int KEEP_DAYS = 90;
    static final Pattern ID = Pattern.compile("^[a-z2-9]{10}$");
    static final Pattern BY = Pattern.compile("^\\p{L}[\\p{L} '.\\-]*$");
    static final Pattern LINK = Pattern.compile("(?i)https?://|www\\.|\\b[a-z0-9-]+\\.(com|net|org|io|gg|ly|co|me|tv|xyz|app)\\b");
    private static final String ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

    // What the website sends: rows like "CAT.." ('.' is a black square), and the clues in number order
    public record Draft(String title, String by, List<String> rows, List<String> across, List<String> down) {}
    public record Id(String id, String key) {}

    private final Path folder;
    private final String adminKey;
    private final SecureRandom random = new SecureRandom();
    private final RateLimiter limiter = new RateLimiter(10, 300);        // new puzzles: per person per hour, everyone per day
    private final RateLimiter deletes = new RateLimiter(30, 3_000);
    private Set<String> unfitAnswers, hateful;

    public CustomController() {
        this(FOLDER, AdminKey.configured());
    }

    // The tests use this one, with a temporary folder and their own key
    CustomController(Path folder, String adminKey) {
        this.folder = folder;
        this.adminKey = adminKey;
    }

    @PostMapping(value = "/api/custom", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, String> create(@RequestBody Draft draft, HttpServletRequest request) throws IOException {
        return create(draft, request.getRemoteAddr(), System.currentTimeMillis());
    }

    synchronized Map<String, String> create(Draft draft, String person, long nowMillis) throws IOException {
        long seed = random.nextLong() >>> 11;                           // below 2^53, so JavaScript keeps it exactly
        Puzzle puzzle = check(draft, seed);
        String title = line(draft.title(), MAX_TITLE), by = line(draft.by(), MAX_BY);
        Files.createDirectories(folder);
        try (var list = Files.list(folder)) {
            if (list.filter(f -> f.toString().endsWith(".json")).count() >= MAX_PUZZLES)
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "No room for more puzzles right now. Try again later.");
        }
        if (!limiter.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "You've made a lot of puzzles. Try again later.");
        String id;
        do id = newId(10);
        while (Files.exists(folder.resolve(id + ".json")) || Files.exists(folder.resolve(id + ".off")));
        String key = newId(24);
        String json = "{\"id\":\"" + id + "\",\"title\":" + Puzzle.quote(title) + ",\"by\":" + Puzzle.quote(by) + ","
                + puzzle.toJson().strip().substring(1);
        Files.writeString(folder.resolve(id + ".key"), hash(key), StandardCharsets.UTF_8);
        PuzzleStore.save(folder.resolve(id + ".json"), json);
        return Map.of("id", id, "key", key);
    }

    @GetMapping(value = "/api/custom/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    public String get(@PathVariable String id) throws IOException {
        return open(id, System.currentTimeMillis());
    }

    // A puzzle as saved; opening it keeps it for another KEEP_DAYS days
    synchronized String open(String id, long nowMillis) throws IOException {
        Path file = id != null && ID.matcher(id).matches() ? folder.resolve(id + ".json") : null;
        if (file == null || !Files.exists(file)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "That puzzle isn't here. It may have been taken down.");
        if (nowMillis - Files.getLastModifiedTime(file).toMillis() > 86_400_000L) Files.setLastModifiedTime(file, FileTime.fromMillis(nowMillis));
        return Files.readString(file, StandardCharsets.UTF_8);
    }

    @PostMapping(value = "/api/custom/delete", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Boolean> delete(@RequestBody Id body, HttpServletRequest request) throws IOException {
        return Map.of("removed", delete(body, request.getRemoteAddr(), System.currentTimeMillis()));
    }

    synchronized boolean delete(Id body, String person, long nowMillis) throws IOException {
        if (body == null || body.id() == null || !ID.matcher(body.id()).matches() || body.key() == null || body.key().length() > 64) throw bad("bad request");
        if (!deletes.allow(person, nowMillis)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many requests, try again later");
        Path keyFile = folder.resolve(body.id() + ".key");
        if (!Files.exists(keyFile)) return false;
        byte[] kept = Files.readString(keyFile, StandardCharsets.UTF_8).strip().getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(kept, hash(body.key()).getBytes(StandardCharsets.UTF_8))) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "that isn't this puzzle's key");
        return remove(body.id());
    }

    // Moderation: the puzzle stops being served (it's set aside as <id>.off, so it can be looked at)
    @PostMapping(value = "/api/admin/custom/off", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Boolean> off(@RequestBody Id body, @RequestHeader(value = "X-Admin-Key", required = false) String key) throws IOException {
        AdminKey.require(adminKey, key);
        return Map.of("disabled", switchOff(body == null ? null : body.id()));
    }

    synchronized boolean switchOff(String id) throws IOException {
        if (id == null || !ID.matcher(id).matches()) throw bad("a puzzle id is 10 letters and numbers");
        Path file = folder.resolve(id + ".json");
        if (!Files.exists(file)) return false;
        Files.move(file, folder.resolve(id + ".off"), StandardCopyOption.REPLACE_EXISTING);
        LOG.info("Moderation: switched off custom puzzle {}", id);
        return true;
    }

    private boolean remove(String id) throws IOException {
        Files.deleteIfExists(folder.resolve(id + ".key"));
        Files.deleteIfExists(folder.resolve(id + ".off"));
        return Files.deleteIfExists(folder.resolve(id + ".json"));
    }

    // Puzzles nobody has opened for KEEP_DAYS days are deleted every night (and once at start-up)
    @Scheduled(initialDelayString = "PT2M", fixedDelayString = "PT24H")
    public void cleanUp() {
        try {
            int removed = deleteUnopenedBefore(System.currentTimeMillis() - KEEP_DAYS * 86_400_000L);
            if (removed > 0) LOG.info("Deleted {} unopened custom puzzles", removed);
        } catch (IOException e) {
            LOG.warn("Couldn't clean up old custom puzzles ({})", e.getMessage());
        }
    }

    synchronized int deleteUnopenedBefore(long cutoffMillis) throws IOException {
        if (!Files.isDirectory(folder)) return 0;
        List<Path> old;
        try (var list = Files.list(folder)) {
            old = list.filter(f -> f.toString().endsWith(".json") || f.toString().endsWith(".off")).toList();
        }
        int removed = 0;
        for (Path f : old) {
            if (Files.getLastModifiedTime(f).toMillis() >= cutoffMillis) continue;
            String name = f.getFileName().toString();
            remove(name.substring(0, name.lastIndexOf('.')));
            removed++;
        }
        return removed;
    }

    // ---------------------------------------------------------------------------------------
    // Checking a draft
    // ---------------------------------------------------------------------------------------
    Puzzle check(Draft d, long seed) throws IOException {
        if (d == null || d.rows() == null || d.across() == null || d.down() == null) throw bad("The puzzle is missing something.");
        int size = d.rows().size();
        if (size < MIN_SIZE || size > MAX_SIZE) throw bad("The grid must be " + MIN_SIZE + " to " + MAX_SIZE + " squares wide.");
        boolean[][] black = new boolean[size][size];
        char[][] grid = new char[size][size];
        int white = 0;
        for (int r = 0; r < size; r++) {
            String row = d.rows().get(r) == null ? "" : d.rows().get(r).toUpperCase(Locale.ROOT);
            if (row.length() != size || !row.matches("[A-Z.]+")) throw bad("Every white square needs a letter from A to Z.");
            for (int c = 0; c < size; c++) {
                grid[r][c] = row.charAt(c);
                black[r][c] = row.charAt(c) == '.';
                if (!black[r][c]) white++;
            }
        }
        if (white == 0 || connected(black) != white) throw bad("All the white squares must connect.");
        for (int i = 0; i < size; i++) {
            if (hasPair(black, i, true) || hasPair(black, i, false)) throw bad("Every answer needs at least 3 letters.");
        }

        List<Slot> slots = Slot.findAllSlots(black);
        List<Slot> across = new ArrayList<>(slots.stream().filter(s -> s.isAcross).toList()), down = new ArrayList<>(slots.stream().filter(s -> !s.isAcross).toList());
        var byNumber = java.util.Comparator.<Slot>comparingInt(s -> s.startRow).thenComparingInt(s -> s.startCol);
        across.sort(byNumber);
        down.sort(byNumber);
        if (slots.size() < 2) throw bad("A puzzle needs at least two answers.");
        if (across.size() != d.across().size() || down.size() != d.down().size()) throw bad("Every answer needs its own clue.");

        List<ClueWriter.Clue> clues = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < slots.size(); i++) {
            boolean a = i < across.size();
            Slot slot = a ? across.get(i) : down.get(i - across.size());
            String answer = slot.getPattern(grid);
            if (!seen.add(answer)) throw bad(answer + " is in the grid twice.");
            if (unfitAnswer(answer)) throw bad("One of the answers isn't right for a puzzle anyone might open. Please change it.");
            String clue = line(a ? d.across().get(i) : d.down().get(i - across.size()), MAX_CLUE);
            if (clue.isEmpty()) throw bad("Every answer needs its own clue.");
            if (ClueWriter.givesAway(clue, answer)) throw bad("The clue for " + answer + " gives the answer away.");
            fit(clue, "A clue");
            clues.add(new ClueWriter.Clue(answer, clue));
        }
        String title = line(d.title(), MAX_TITLE), by = line(d.by(), MAX_BY);
        if (title.isEmpty()) throw bad("Give your puzzle a title.");
        fit(title, "The title");
        if (!by.isEmpty()) {
            if (!BY.matcher(by).matches()) throw bad("Your name can only have letters.");
            if (new LeaderboardController(folder).isBlocked(by.replace(" ", "").replace(".", ""), "")) throw bad("Please pick a different name.");
            fit(by, "Your name");
        }
        return Puzzle.create(black, grid, new ClueWriter.ClueSet(clues), "custom", seed, "custom");
    }

    // how many white squares can be reached from the first one
    private static int connected(boolean[][] black) {
        int n = black.length;
        boolean[][] seen = new boolean[n][n];
        Deque<int[]> next = new ArrayDeque<>();
        for (int r = 0; r < n && next.isEmpty(); r++)
            for (int c = 0; c < n && next.isEmpty(); c++)
                if (!black[r][c]) { seen[r][c] = true; next.add(new int[] { r, c }); }
        int count = 0;
        while (!next.isEmpty()) {
            int[] at = next.poll();
            count++;
            for (int[] step : new int[][] { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }) {
                int r = at[0] + step[0], c = at[1] + step[1];
                if (r >= 0 && r < n && c >= 0 && c < n && !black[r][c] && !seen[r][c]) { seen[r][c] = true; next.add(new int[] { r, c }); }
            }
        }
        return count;
    }

    // a run of exactly two white squares in a row (or column): too short to be an answer
    private static boolean hasPair(boolean[][] black, int i, boolean row) {
        int run = 0;
        for (int j = 0; j <= black.length; j++) {
            boolean open = j < black.length && !(row ? black[i][j] : black[j][i]);
            if (open) run++;
            else {
                if (run == 2) return true;
                run = 0;
            }
        }
        return false;
    }

    private void loadLists() throws IOException {
        if (unfitAnswers != null) return;
        Set<String> answers = new HashSet<>(), hate = new HashSet<>();
        for (String w : App.loadBlockedWords()) answers.add(w.toUpperCase(Locale.ROOT));
        for (String w : App.loadFamilyWords()) answers.add(w.toUpperCase(Locale.ROOT));
        for (String w : App.loadWordSet("name-blocklist.txt")) hate.add(w.toUpperCase(Locale.ROOT));
        answers.addAll(hate);
        hateful = hate;
        unfitAnswers = answers;
    }

    private boolean unfitAnswer(String answer) throws IOException {
        loadLists();
        return unfitAnswers.contains(answer) || LeaderboardController.ALWAYS.stream().anyMatch(w -> answer.contains(w.toUpperCase(Locale.ROOT)));
    }

    // a line of text anyone might read: no unfit words (however accented or spelled with look-alikes), no links
    private void fit(String text, String what) throws IOException {
        loadLists();
        if (LINK.matcher(text).find()) throw bad(what + " can't have a link in it.");
        boolean unfit = ClueWriter.unfitWord(text) != null;
        for (String word : text.split("[\\s\\p{Punct}]+")) {
            String plain = LeaderboardController.plain(word).toUpperCase(Locale.ROOT);
            if (plain.isEmpty()) continue;
            if (ClueWriter.unfitWord(plain) != null || hateful.contains(plain) || LeaderboardController.ALWAYS.contains(plain.toLowerCase(Locale.ROOT))) unfit = true;
        }
        if (unfit) throw bad(what + " has a word that isn't right for a puzzle anyone might open.");
    }

    // one line of a player's text: no control or invisible characters, single spaces; refused if it's too long
    static String line(String text, int max) {
        if (text == null) return "";
        String s = text.replaceAll("[\\p{Cc}\\p{Cf}\\p{Z}]+", " ").strip();
        if (s.length() > max) throw bad("That's too long: " + max + " characters at most.");
        return s;
    }

    private String newId(int length) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < length; i++) b.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        return b.toString();
    }

    private static String hash(String key) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(key.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    // A refused puzzle answers with its reason, so the editor can say what to fix
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, String>> refused(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("message", e.getReason() == null ? "" : e.getReason()));
    }

    private static ResponseStatusException bad(String why) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, why);
    }
}
