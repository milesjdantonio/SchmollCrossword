package com.crossword;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/*
 * The Puzzle of the Week: one big (11x11) grid a week, the same for everyone, from Sunday to Saturday. Puzzles made
 * ahead ship with the app (resources/weekly/<sunday>.json), so serving one of those never costs anything. After the
 * last of them, each week is made once (WeeklyMaker: one paid clue call) and saved in $PUZZLE_DIR/weekly. Where the
 * server makes dailies ahead (MAKE_DAILIES_AHEAD), it makes this week's and next week's ahead too.
 *
 *   GET /api/weekly?date=2026-12-04     the puzzle for that day's week (date: the player's own day)
 */
@RestController
public class WeeklyController {

    private static final Logger LOG = LoggerFactory.getLogger(WeeklyController.class);

    // the last week that ships with the app; later ones are made
    static final LocalDate LAST_SHIPPED = LocalDate.of(2027, 6, 20);
    static final Path FOLDER = Path.of(System.getenv().getOrDefault("PUZZLE_DIR", "puzzles"), "weekly");

    // makes one week's puzzle as JSON; the tests hand in a pretend one
    interface Maker {
        String make(LocalDate sunday) throws Exception;
    }

    private final Path folder;
    private final Maker maker;

    private boolean makeAhead;

    @Autowired
    public WeeklyController(@Value("${schmoll.dailies.days-ahead}") int daysAhead) {
        this(FOLDER, WeeklyMaker::make);
        this.makeAhead = daysAhead > 0;
    }

    @Scheduled(initialDelayString = "${schmoll.dailies.first-check}", fixedDelayString = "${schmoll.dailies.check-every}")
    public void run() {
        if (makeAhead) makeAhead(LocalDate.now());
    }

    // this week's and next week's, if they're after the shipped ones and still missing
    void makeAhead(LocalDate today) {
        for (LocalDate sunday : new LocalDate[] { sundayOf(today), sundayOf(today).plusWeeks(1) }) {
            try {
                savedOrMade(sunday);
            } catch (Exception e) {
                LOG.warn("Couldn't make the Puzzle of the Week for {} ({})", sunday, e.getMessage());
            }
        }
    }

    WeeklyController(Path folder, Maker maker) {
        this.folder = folder;
        this.maker = maker;
    }

    // the Sunday a day's week starts on
    static LocalDate sundayOf(LocalDate day) {
        return day.with(TemporalAdjusters.previousOrSame(DayOfWeek.SUNDAY));
    }

    // a week's puzzle as shipped or already made, or null (this never makes one)
    static String saved(LocalDate sunday) throws IOException {
        return saved(FOLDER, sunday);
    }

    static String saved(Path folder, LocalDate sunday) throws IOException {
        String shipped = shipped(sunday);
        return shipped != null ? shipped : PuzzleStore.readSaved(file(folder, sunday));
    }

    static String shipped(LocalDate sunday) throws IOException {
        ClassPathResource file = new ClassPathResource("weekly/" + sunday + ".json");
        if (!file.exists()) return null;
        try (InputStream in = file.getInputStream()) { return new String(in.readAllBytes(), StandardCharsets.UTF_8); }
    }

    static Path file(Path folder, LocalDate sunday) {
        return folder.resolve(sunday + ".json");
    }

    // the week's puzzle, made now if it's after the shipped ones and nobody has asked for it yet
    String savedOrMade(LocalDate sunday) throws IOException {
        String json = saved(folder, sunday);
        if (json != null || !sunday.isAfter(LAST_SHIPPED)) return json;
        return PuzzleStore.generateOnce(file(folder, sunday), () -> maker.make(sunday));
    }

    // its size and number of white squares (for the leaderboard's points); null if there's no puzzle that week
    static int[] shape(LocalDate sunday) throws IOException {
        String json = saved(sunday);
        return json == null ? null : PuzzleStore.shapeOf(json);
    }

    @GetMapping(value = "/api/weekly", produces = MediaType.APPLICATION_JSON_VALUE)
    public String weekly(@RequestParam(required = false) String date) throws IOException {
        return weekly(date, LocalDate.now());
    }

    String weekly(String date, LocalDate serverToday) throws IOException {
        LocalDate sunday = sundayOf(PuzzleController.dailyDate(date, serverToday));
        String json = savedOrMade(sunday);
        if (json == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "no puzzle for this week yet");
        return "{\"week\":\"" + sunday + "\"," + json.strip().substring(1);
    }
}
