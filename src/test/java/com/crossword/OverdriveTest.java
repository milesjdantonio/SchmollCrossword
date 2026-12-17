package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

// Neon Overdrive, the Neon Arcade made over: it takes the Arcade's place, has 5 levels and a one-phase boss, and
// isn't one of the Everbook's 15 worlds or in the Daily Boss rotation.
class OverdriveTest {

    static final ObjectMapper JSON = new ObjectMapper();
    static Campaign.Section over() { return Campaign.section("overdrive"); }

    @Test
    void itTakesTheArcadesPlace() {
        assertNotNull(over());
        assertFalse(Campaign.SECTIONS.contains(over()));
        assertEquals("arcade", Campaign.REMIX.get("overdrive"));
        assertTrue(Campaign.mapJson().contains("\"world\":\"overdrive\",\"remix\":\"arcade\",\"levelList\":[1,2,3,4,5]"));
        for (int day = 0; day < 60; day++) assertFalse(PuzzleStore.dailyBossSection(java.time.LocalDate.of(2026, 10, 1).plusDays(day)) == over());
    }

    @Test
    void theBossHasOnePhase() {
        assertEquals(1, Campaign.phases(over()));
        assertEquals(7, Campaign.size(over(), 5));
        assertTrue(Lesson.json("overdrive", 5).contains("\"review\""));
    }

    @Test
    void thePoolIsComplete() throws IOException {
        int own = 0;
        for (int v = 0; v < Campaign.VARIANTS; v++) {
            for (int level : Campaign.levels(over())) {
                String name = PuzzleStore.poolName(over(), level, false);
                String json = PuzzleStore.poolPuzzleOrNext(name, v);
                assertNotNull(json, name + " v" + v);
                JsonNode p = JSON.readTree(json);
                assertEquals(7, p.get("size").asInt());
                for (JsonNode e : p.get("across")) assertFalse(e.get("clue").asText().isBlank());
                if (PuzzleStore.poolPuzzle(name, v) != null) own++;
            }
            String board = PuzzleStore.poolName(over(), 5, true);
            assertNotNull(PuzzleStore.poolPuzzleOrNext(board, v), "the boss's board v" + v);
            if (PuzzleStore.poolPuzzle(board, v) != null) own++;
        }
        assertTrue(own >= 140, own + " of 150 puzzles");
    }
}
