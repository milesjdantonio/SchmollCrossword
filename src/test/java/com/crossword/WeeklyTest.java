package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.web.server.ResponseStatusException;

// The Puzzle of the Week after the shipped ones run out. A pretend maker stands in for Claude.
class WeeklyTest {

    private static final LocalDate LAST = WeeklyController.LAST_SHIPPED;

    @Test
    void theLastShippedWeekIsTheLastFile() throws IOException {
        assertNotNull(WeeklyController.shipped(LAST));
        assertNull(WeeklyController.shipped(LAST.plusWeeks(1)), "move LAST_SHIPPED when more weeks are added");
    }

    @Test
    void aWeekAfterTheShippedOnesIsMadeOnce(@TempDir Path folder) throws IOException {
        List<LocalDate> made = new ArrayList<>();
        WeeklyController weekly = new WeeklyController(folder, sunday -> { made.add(sunday); return PuzzleStoreTest.PUZZLE; });
        LocalDate sunday = LAST.plusWeeks(1), wednesday = sunday.plusDays(3);
        String first = weekly.weekly(wednesday.toString(), wednesday);
        assertTrue(first.startsWith("{\"week\":\"" + sunday + "\","));
        assertEquals(first, weekly.weekly(sunday.plusDays(5).toString(), sunday.plusDays(5)));
        assertEquals(List.of(sunday), made);
        assertNotNull(WeeklyController.saved(folder, sunday), "and the leaderboard can read it");
    }

    @Test
    void shippedWeeksAndWeeksBeforeThemNeverCallTheMaker(@TempDir Path folder) throws IOException {
        WeeklyController weekly = new WeeklyController(folder, sunday -> { throw new AssertionError("paid for " + sunday); });
        assertNotNull(weekly.weekly(LAST.toString(), LAST));
        LocalDate longAgo = LocalDate.of(2020, 1, 5);
        assertThrows(ResponseStatusException.class, () -> weekly.weekly(longAgo.toString(), longAgo));
    }

    @Test
    void theWeeksAroundTodayAreMadeAhead(@TempDir Path folder) {
        List<LocalDate> made = new ArrayList<>();
        WeeklyController weekly = new WeeklyController(folder, sunday -> { made.add(sunday); return PuzzleStoreTest.PUZZLE; });
        weekly.makeAhead(LAST.minusDays(3));
        assertEquals(List.of(), made, "both of those weeks ship with the app");
        weekly.makeAhead(LAST.plusDays(2));
        weekly.makeAhead(LAST.plusDays(3));
        assertEquals(List.of(LAST.plusWeeks(1)), made, "next week only: this one ships");
    }

    @Test
    void aFailureAnswersLaterInsteadOfPayingAgain(@TempDir Path folder) {
        int[] calls = {0};
        WeeklyController weekly = new WeeklyController(folder, sunday -> { calls[0]++; throw new IOException("Claude is down"); });
        LocalDate day = LAST.plusWeeks(2);
        assertThrows(PuzzleStore.Unavailable.class, () -> weekly.weekly(day.toString(), day));
        assertThrows(PuzzleStore.Unavailable.class, () -> weekly.weekly(day.toString(), day));
        assertEquals(1, calls[0]);
    }

    @Test
    void theNextTwoMonthsOfGridsFillAndDiffer() throws IOException {
        var medium = App.loadWordsFor("medium");
        var hard = App.loadWordsFor("hard");
        assertTrue(WeeklyMaker.patterns() >= 30);
        Set<String> boards = new HashSet<>();
        for (int week = 1; week <= 8; week++) {
            LocalDate sunday = LAST.plusWeeks(week);
            WeeklyMaker.Board board = WeeklyMaker.board(sunday, medium, hard, WeeklyMaker.recentAnswers(sunday));
            List<Slot> slots = Slot.findAllSlots(board.black());
            List<String> answers = slots.stream().map(s -> s.getPattern(board.grid())).toList();
            assertEquals(answers.size(), new HashSet<>(answers).size(), "no word twice");
            for (String answer : answers) assertTrue(answer.length() >= 3 && !answer.contains("."), answer);
            boards.add(String.join(",", answers));
        }
        assertEquals(8, boards.size());
        assertNotEquals(WeeklyMaker.seed(LAST), WeeklyMaker.seed(LAST.plusWeeks(1)));
    }
}
