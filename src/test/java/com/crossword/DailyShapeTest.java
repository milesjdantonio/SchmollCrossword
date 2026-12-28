package com.crossword;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** The small dailies' grid shapes: every one is playable, and they change from day to day. */
class DailyShapeTest {

    @Test
    void everyShapeHasOnlyAnswersOfThreeLettersOrMore() {
        assertEquals(23, PuzzleStore.SHAPE_FAMILIES.size());
        for (List<String> family : PuzzleStore.SHAPE_FAMILIES) {
            for (String rows : family) {
                boolean[][] black = PuzzleStore.shape(rows);
                List<Slot> slots = Slot.findAllSlots(black);
                boolean[][] across = new boolean[5][5], down = new boolean[5][5];
                for (Slot slot : slots) {
                    assertTrue(slot.length >= 3, rows);
                    for (int[] cell : slot.getCells()) (slot.isAcross ? across : down)[cell[0]][cell[1]] = true;
                }
                for (int r = 0; r < 5; r++) {
                    for (int c = 0; c < 5; c++) assertTrue(black[r][c] || (across[r][c] && down[r][c]), "a square with only one answer in " + rows);
                }
            }
        }
    }

    @Test
    void aDaysThreePuzzlesHaveDifferentShapesAndSoDoDaysInARow() {
        LocalDate start = LocalDate.of(2027, 1, 5);
        Set<String> seen = new HashSet<>();
        for (int day = 0; day < 60; day++) {
            Set<String> today = new HashSet<>();
            for (String difficulty : List.of("easy", "medium", "hard")) {
                String shape = Arrays.deepToString(PuzzleStore.dailyShape(start.plusDays(day), difficulty, 0));
                today.add(shape);
                assertTrue(!shape.equals(Arrays.deepToString(PuzzleStore.dailyShape(start.plusDays(day + 1), difficulty, 0))), difficulty + " repeats its shape on day " + day);
            }
            assertEquals(3, today.size(), "day " + day);
            seen.addAll(today);
        }
        assertTrue(seen.size() > 40, "only " + seen.size() + " shapes in two months");
    }

    @Test
    void theWordsFillAWeekOfShapes() throws Exception {
        var words = App.loadWordsFor("hard");
        for (int day = 0; day < 7; day++) {
            char[][] grid = null;
            for (int attempt = 0; attempt < PuzzleStore.SHAPE_FAMILIES.size() && grid == null; attempt++) {
                grid = PuzzleStore.buildGrid(PuzzleStore.dailyShape(LocalDate.of(2027, 7, 1).plusDays(day), "hard", attempt), 1000 + day, words, Set.of(), "", 5);
            }
            assertNotNull(grid, "day " + day);
        }
    }
}
