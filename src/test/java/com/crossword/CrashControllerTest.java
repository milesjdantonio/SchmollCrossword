package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

// The same crash is one line with a count, nothing a browser sends can break the file, and only the developer can read it.
class CrashControllerTest {

    private static final long NOW = 1_800_000_000_000L, DAY = 86_400_000L;

    private static CrashController.Sent sent(String message, String stack) {
        return new CrashController.Sent(message, stack, "campaign", "Chrome 143 Android");
    }

    @Test
    void countsTheSameCrashOnce(@TempDir Path folder) {
        CrashController c = new CrashController(folder.resolve("crashes.tsv"), "k");
        assertEquals(HttpStatus.NO_CONTENT, c.add(sent("TypeError: x", "at a (islands.js:1:2)\nat b"), "1.1.1.1", NOW));
        assertEquals(HttpStatus.NO_CONTENT, c.add(sent("TypeError: x", "at a (islands.js:1:2)\nat other"), "1.1.1.2", NOW + 1000));
        c.add(sent("TypeError: x", "at elsewhere (islands.js:9:9)"), "1.1.1.3", NOW + 2000);
        List<CrashController.Crash> all = c.latest();
        assertEquals(2, all.size());
        assertEquals(1, all.get(0).count());
        assertEquals(2, all.get(1).count());
    }

    @Test
    void survivesARestartAndOddText(@TempDir Path folder) throws IOException {
        Path file = folder.resolve("crashes.tsv");
        CrashController c = new CrashController(file, "k");
        c.add(new CrashController.Sent("bad\tthing\r\nhere", "one\ntwo\tthree", "<b>", "<script>"), "1.1.1.1", NOW);
        c.save(NOW);
        assertEquals(1, Files.readAllLines(file).size(), "one crash is one line");
        CrashController.Crash back = new CrashController(file, "k").latest().get(0);
        assertFalse(back.message().contains("\t"));
        assertEquals("one | two three", back.stack());
        assertEquals("?", back.view());
        assertEquals("?", back.browser());
    }

    @Test
    void forgetsOldOnesAndHasALimit(@TempDir Path folder) {
        CrashController c = new CrashController(folder.resolve("crashes.tsv"), "k");
        for (int i = 0; i < CrashController.MAX_KINDS + 5; i++) c.add(sent("crash " + i, ""), "10.0." + i + ".1", NOW + i);
        assertEquals(CrashController.MAX_KINDS, c.latest().size());
        assertTrue(c.latest().stream().noneMatch(k -> k.message().equals("crash 0")), "the oldest made room");
        c.save(NOW + 31 * DAY);
        assertEquals(0, c.latest().size());
    }

    @Test
    void refusesEmptyOnesAndFloods(@TempDir Path folder) {
        CrashController c = new CrashController(folder.resolve("crashes.tsv"), "k");
        assertEquals(HttpStatus.BAD_REQUEST, c.add(null, "1.1.1.1", NOW));
        assertEquals(HttpStatus.BAD_REQUEST, c.add(sent(" ", "x"), "1.1.1.1", NOW));
        for (int i = 0; i < 20; i++) assertEquals(HttpStatus.NO_CONTENT, c.add(sent("a", "b"), "1.1.1.1", NOW));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, c.add(sent("a", "b"), "1.1.1.1", NOW));
    }

    @Test
    void onlyTheDeveloperReadsThem(@TempDir Path folder) {
        CrashController c = new CrashController(folder.resolve("crashes.tsv"), "k");
        assertThrows(ResponseStatusException.class, () -> c.crashes(null));
        assertThrows(ResponseStatusException.class, () -> c.crashes("wrong"));
        assertEquals(0, c.crashes("k").size());
    }

    @Test
    void picksOutTheRecentOnes(@TempDir Path folder) {
        CrashController c = new CrashController(folder.resolve("crashes.tsv"), "k");
        long now = System.currentTimeMillis();
        c.add(sent("old", ""), "1.1.1.1", now - 5 * DAY);
        c.add(sent("new", ""), "1.1.1.1", now);
        assertEquals(List.of("new"), c.since(LocalDate.now().minusDays(1)).stream().map(CrashController.Crash::message).toList());
    }

    // A rewritten file is swapped in whole: a reader never finds half of it, and nothing is left beside it
    @Test
    void replacesAFileWhole(@TempDir Path folder) throws IOException {
        Path file = folder.resolve("day.tsv");
        PuzzleStore.replace(file, "one\n");
        PuzzleStore.replace(file, "two\n");
        assertEquals("two\n", Files.readString(file));
        try (var all = Files.list(folder)) { assertEquals(1, all.count()); }
    }
}
