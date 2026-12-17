package com.crossword;

import java.io.IOException;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/*
 * Makes a Puzzle of the Week once the shipped ones run out. The black squares are copied from a shipped week (each
 * of those patterns is known to fill), the words are chosen by the solver, and Claude writes the clues.
 */
final class WeeklyMaker {

    static final int SIZE = 11;
    static final int WEEKS_AVOIDED = 8;           // no answer from the last eight weeks, if a fill without them is found
    static final int SOLVE_BUDGET = 40_000;       // solve() calls per try (a pattern usually fills on the first or second)
    static final int TRIES_PER_PATTERN = 6;
    // goes to the clue writer
    static final String FOCUS = "Every clue must be at least two words long: no single-word clues.";

    // a filled board: its black squares and letters
    record Board(boolean[][] black, char[][] grid) {}

    private WeeklyMaker() {}

    // COSTS MONEY (one API call, plus the clue writer's review).
    static String make(LocalDate sunday) throws IOException {
        Board board = board(sunday, App.loadWordsFor("medium"), App.loadWordsFor("hard"), recentAnswers(sunday));
        List<String> answers = new ArrayList<>();
        for (Slot slot : Slot.findAllSlots(board.black())) answers.add(slot.getPattern(board.grid()));
        ClueWriter.ClueSet clues = ClueWriter.writeClues(answers, "medium", FOCUS, true);
        return Puzzle.create(board.black(), board.grid(), clues, "weekly", seed(sunday), "weekly").toJson();
    }

    static long seed(LocalDate sunday) {
        return sunday.getYear() * 10_000L + sunday.getMonthValue() * 100 + sunday.getDayOfMonth();
    }

    // the answers of the weeks just before, shipped or made
    static Set<String> recentAnswers(LocalDate sunday) throws IOException {
        Set<String> answers = new HashSet<>();
        for (int back = 1; back <= WEEKS_AVOIDED; back++) {
            String json = WeeklyController.saved(sunday.minusWeeks(back));
            if (json != null) answers.addAll(PuzzleStore.answersIn(json));
        }
        return answers;
    }

    // The black squares of the shipped week `back` weeks before the last one
    static boolean[][] pattern(int back) throws IOException {
        String json = WeeklyController.shipped(WeeklyController.LAST_SHIPPED.minusWeeks(back));
        if (json == null) return null;
        JsonNode solution = new ObjectMapper().readTree(json).get("solution");
        boolean[][] black = new boolean[SIZE][SIZE];
        for (int r = 0; r < SIZE; r++) {
            JsonNode row = solution.get(r);
            for (int c = 0; c < SIZE; c++) {
                String square = row.isArray() ? (row.get(c).isNull() ? "" : row.get(c).asText()) : row.asText().substring(c, c + 1);
                black[r][c] = square.isEmpty() || square.equals(".") || square.equals("#");
            }
        }
        return black;
    }

    // how many shipped weeks there are to borrow a pattern from
    static int patterns() throws IOException {
        int count = 0;
        while (WeeklyController.shipped(WeeklyController.LAST_SHIPPED.minusWeeks(count)) != null) count++;
        return count;
    }

    // synchronized with PuzzleStore's builders: the solver shares App's caches
    static Board board(LocalDate sunday, Map<Integer, List<String>> medium, Map<Integer, List<String>> hard,
                       Set<String> avoid) throws IOException {
        int count = patterns();
        long week = ChronoUnit.WEEKS.between(WeeklyController.LAST_SHIPPED, sunday);
        synchronized (PuzzleStore.class) {
            for (int p = 0; p < count; p++) {
                // patterns come back in the order they shipped
                boolean[][] black = pattern(count - 1 - (int) Math.floorMod(week - 1 + p, (long) count));
                for (int attempt = 0; attempt < TRIES_PER_PATTERN; attempt++) {
                    char[][] grid = new char[SIZE][SIZE];
                    for (char[] row : grid) Arrays.fill(row, '.');
                    // the first tries stay away from recent answers; the later ones just need a fill
                    Set<String> used = new HashSet<>(attempt < 3 ? avoid : Set.of());
                    Map<Integer, List<String>> words = attempt % 3 < 2 ? medium : hard;
                    App.solveBudget = SOLVE_BUDGET;
                    try {
                        if (App.solve(new ArrayList<>(Slot.findAllSlots(black)), grid, words, used,
                                new Random(seed(sunday) * 31 + p * 100L + attempt))) {
                            return new Board(black, grid);
                        }
                    } finally {
                        App.solveBudget = Long.MAX_VALUE;
                    }
                }
            }
        }
        throw new IllegalStateException("no weekly grid could be filled for " + sunday);
    }
}
