package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

// The developer's tools: the key, the status report and switching a daily off. Nothing here calls Claude.
class AdminControllerTest {

    private static final String KEY = "a-long-test-key";
    private final LocalDate day = LocalDate.of(2031, 3, 10);

    @AfterEach
    void putBack() {
        PuzzleStore.disabledFile = PuzzleStore.DISABLED_FILE;
        PuzzleStore.resetForTests();
    }

    private HealthReport health(Path folder) {
        DailyMaker maker = new DailyMaker(folder.resolve("daily"), 2, 10, (date, kind) -> {});
        return new HealthReport(maker, new ReportController(folder.resolve("reports.jsonl"), KEY),
                new LeaderboardController(folder.resolve("leaderboard"), KEY), new Traffic(folder.resolve("traffic.tsv"), 5), folder.resolve("player-history.tsv"));
    }

    @Test
    void theKeyHasToMatch() {
        assertTrue(AdminKey.matches(KEY, KEY));
        assertTrue(AdminKey.matches(KEY, " " + KEY + " "));
        assertFalse(AdminKey.matches(KEY, "a-long-test-kez"));
        assertFalse(AdminKey.matches(KEY, null));
        assertFalse(AdminKey.matches(null, KEY), "no key set: nobody gets in");
        assertFalse(AdminKey.matches("", ""));
    }

    @Test
    void withoutTheKeyTheAdminPagesDontExist(@TempDir Path folder) {
        AdminController admin = new AdminController(KEY, health(folder));
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> admin.status("wrong"));
        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
        assertThrows(ResponseStatusException.class, () -> admin.status(null));
        assertThrows(ResponseStatusException.class, () -> new AdminController(null, health(folder)).status(KEY));
        assertThrows(ResponseStatusException.class, () -> admin.disable(new AdminController.Disable("2031-03-10", "easy"), null));
        assertEquals("{\"ok\":true}", admin.healthCheck(), "the health check needs no key");
    }

    @Test
    void theStatusSaysWhatsGoingOnWithoutAnythingPrivate(@TempDir Path folder) throws IOException {
        AdminController admin = new AdminController(KEY, health(folder));
        Map<String, Object> s = admin.status(KEY);
        assertTrue(s.containsKey("dailies"));
        assertTrue(s.containsKey("claudeSinceStart"));
        assertEquals(0L, s.get("reports"));
        assertEquals(0, s.get("playersToday"));
        String text = health(folder).text(day);
        assertTrue(text.contains("Dailies ready"), text);
        assertTrue(text.contains("API key set"), text);
        assertFalse(text.contains(KEY), "never the admin key");
    }

    @Test
    void playersOverTimeAreCountedAndKeptAsNumbers(@TempDir Path folder) throws IOException {
        Path board = folder.resolve("leaderboard");
        Files.createDirectories(board);
        String a = "aaaaaaaaaaaaaaaa", b = "bbbbbbbbbbbbbbbb";
        Files.writeString(board.resolve("2031-03-08.tsv"),
                "1\t" + a + "\tAda L.\t\teasy\t200\t90\t\t\n" + "2\t" + a + "\tAda L.\t\tmedium\t250\t120\t\t\n" + "3\t" + b + "\tBo K.\t\teasy\t180\t80\t\t\n");
        AdminController admin = new AdminController(KEY, health(folder));
        @SuppressWarnings("unchecked") List<LeaderboardController.DayCount> days = (List<LeaderboardController.DayCount>) health(folder).history(day, 4);
        assertEquals(4, days.size(), "every day in the range, even with nobody");
        LeaderboardController.DayCount d = days.get(1);
        assertEquals("2031-03-08", d.date());
        assertEquals(2, d.players());
        assertEquals(3, d.solves());
        assertEquals(630, d.points());
        assertEquals(2, d.kinds().get("easy"));
        assertEquals(1, d.kinds().get("medium"));
        assertEquals(0, days.get(3).players());
        // the finished day is saved, so it outlives the leaderboard's own files
        Files.delete(board.resolve("2031-03-08.tsv"));
        assertEquals(2, health(folder).history(day, 4).get(1).players());
        assertThrows(ResponseStatusException.class, () -> admin.history(null, 30));
        assertEquals(30, ((List<?>) admin.history(KEY, 30).get("days")).size());
        String saved = Files.readString(folder.resolve("player-history.tsv"));
        assertFalse(saved.contains("Ada") || saved.contains(a), "numbers only: no names or ids");
    }

    @Test
    void aBadDisableRequestIsRefused(@TempDir Path folder) {
        AdminController admin = new AdminController(KEY, health(folder));
        assertThrows(ResponseStatusException.class, () -> admin.disable(new AdminController.Disable("2031-03-10", "unlimited"), KEY));
        assertThrows(ResponseStatusException.class, () -> admin.disable(new AdminController.Disable("tomorrow", "easy"), KEY));
        assertThrows(ResponseStatusException.class, () -> admin.disable(new AdminController.Disable(null, "easy"), KEY));
    }

    @Test
    void aSwitchedOffDailyIsMovedAsideAndMadeAgain(@TempDir Path folder) throws IOException {
        PuzzleStore.disabledFile = folder.resolve("disabled.txt");
        PuzzleStore.resetForTests();
        Path daily = folder.resolve("daily");
        Path file = PuzzleStore.dailyFile(daily, day, "easy");
        PuzzleStore.save(file, PuzzleStoreTest.PUZZLE);

        assertTrue(PuzzleStore.disableDaily(daily, day, "easy"));
        assertFalse(Files.exists(file), "the bad one is moved aside");
        assertTrue(Files.exists(file.resolveSibling(file.getFileName() + ".disabled")));
        assertTrue(Files.readString(PuzzleStore.disabledFile).contains(file.getFileName().toString()));
        assertTrue(PuzzleStore.isDisabled(PuzzleStoreTest.PUZZLE));
        assertFalse(PuzzleStore.disableDaily(daily, day, "medium"), "nothing to switch off");

        List<String> made = new ArrayList<>();
        DailyMaker maker = new DailyMaker(daily, 0, 100, (date, kind) -> made.add(date + " " + kind));
        maker.makeAhead(day);
        assertTrue(made.contains(day + " easy"), "the made-ahead job makes a new one");
    }

    @Test
    void aSwitchedOffShippedDailyIsSkipped(@TempDir Path folder) throws IOException {
        LocalDate shippedDay = LocalDate.of(2026, 11, 8);     // one of the dailies shipped with the app
        if (PuzzleStore.shippedDaily(shippedDay + "-easy.json") == null) return;
        PuzzleStore.disabledFile = folder.resolve("disabled.txt");
        PuzzleStore.resetForTests();
        DailyMaker maker = new DailyMaker(folder.resolve("daily"), 0, 100, (date, kind) -> {});
        assertTrue(maker.exists(shippedDay, "easy"));
        assertTrue(PuzzleStore.disableDaily(folder.resolve("daily"), shippedDay, "easy"));
        assertFalse(maker.exists(shippedDay, "easy"), "a switched-off shipped daily counts as missing");
        assertNotEquals("", Files.readString(PuzzleStore.disabledFile));
    }

    @Test
    void theClientCheckShowsWhoTheLimitsSeeAndNeedsTheKey(@TempDir Path folder) {
        AdminController admin = new AdminController(KEY, health(folder));
        org.springframework.mock.web.MockHttpServletRequest request = new org.springframework.mock.web.MockHttpServletRequest("GET", "/api/admin/client");
        request.setRemoteAddr("203.0.113.9");
        request.addHeader("X-Forwarded-For", "198.51.100.4");
        Map<String, Object> seen = admin.client(KEY, request);
        assertEquals("203.0.113.9", seen.get("address"));
        assertEquals("203.0.113.9", seen.get("person"));
        assertEquals("198.51.100.4", seen.get("forwardedFor"));
        request.setRemoteAddr("2001:db8:1:2:3:4:5:6");
        assertEquals("2001:db8:1:2::/64", admin.client(KEY, request).get("person"));
        assertThrows(ResponseStatusException.class, () -> admin.client("wrong", request));
        assertThrows(ResponseStatusException.class, () -> admin.client(null, request));
    }
}
