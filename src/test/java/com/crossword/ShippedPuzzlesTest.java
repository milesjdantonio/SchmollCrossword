package com.crossword;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

// Checks on the puzzles that ship with the game (src/main/resources/campaign and daily):
//   - no clue uses a word from the blocked list, and no campaign answer is on the family list
//   - each level has at least 20 puzzles of its own (25 variant numbers), with boards no other level has
//   - every daily a player solves has all its clues
class ShippedPuzzlesTest {

    static final Path CAMPAIGN = Path.of("src", "main", "resources", "campaign");
    static final Path DAILY = Path.of("src", "main", "resources", "daily");
    static final Path WEEKLY = Path.of("src", "main", "resources", "weekly");
    static final ObjectMapper JSON = new ObjectMapper();

    static List<Path> files(Path folder) throws IOException {
        try (Stream<Path> s = Files.list(folder)) {
            return s.filter(p -> p.toString().endsWith(".json")).sorted().toList();
        }
    }

    @Test
    void noClueUsesABlockedWord() throws IOException {
        Set<String> blocked = App.loadBlockedWords();
        List<String> found = new ArrayList<>();
        for (Path folder : List.of(CAMPAIGN, DAILY, WEEKLY)) {
            for (Path f : files(folder)) {
                JsonNode p = JSON.readTree(f.toFile());
                for (String dir : List.of("across", "down")) {
                    for (JsonNode e : p.path(dir)) {
                        String clue = e.path("clue").asText();
                        // every word in the clue on its own (so "Moby-Dick" counts as MOBY and DICK)
                        for (String word : clue.toLowerCase().split("[^a-z]+")) {
                            if (blocked.contains(word)) found.add(f.getFileName() + ": " + clue);
                        }
                    }
                }
            }
        }
        assertTrue(found.isEmpty(), "clues with a blocked word: " + found);
    }

    // No answer in the campaign's pool or the weekly puzzles is on the family list (family-words.txt)
    @Test
    void noCampaignAnswerIsOnTheFamilyList() throws IOException {
        Set<String> family = App.loadFamilyWords();
        List<String> found = new ArrayList<>();
        List<Path> all = new ArrayList<>(files(CAMPAIGN));
        all.addAll(files(WEEKLY));
        for (Path f : all) {
            JsonNode p = JSON.readTree(f.toFile());
            for (String dir : List.of("across", "down")) {
                for (JsonNode e : p.path(dir)) {
                    if (family.contains(e.path("answer").asText())) found.add(f.getFileName() + ": " + e.path("answer").asText());
                }
            }
        }
        assertTrue(found.isEmpty(), "family-list answers: " + found);
    }

    // Each level keeps most of its 25 puzzles (a few were taken out of the pool), and every variant number still
    // finds one
    @Test
    void everyLevelHasPlentyOfPuzzles() throws IOException {
        Map<String, Integer> count = new HashMap<>();
        for (Path f : files(CAMPAIGN)) count.merge(f.getFileName().toString().replaceAll("-v\\d+\\.json$", ""), 1, Integer::sum);
        for (Map.Entry<String, Integer> e : count.entrySet()) {
            assertTrue(e.getValue() >= 20, e.getKey() + " has only " + e.getValue() + " puzzles");
            for (int v = 0; v < Campaign.VARIANTS; v++) assertNotNull(PuzzleStore.poolPuzzleOrNext(e.getKey(), v), e.getKey() + " v" + v);
        }
    }

    // Every shipped daily a player solves has a clue for each answer (the boss's own board has none, by design)
    @Test
    void everyDailyHasEveryClue() throws IOException {
        List<String> missing = new ArrayList<>();
        for (Path f : files(DAILY)) {
            if (f.getFileName().toString().endsWith("-boss-board.json")) continue;
            JsonNode p = JSON.readTree(f.toFile());
            for (String dir : List.of("across", "down")) {
                for (JsonNode e : p.path(dir)) {
                    if (e.path("clue").asText().isBlank()) missing.add(f.getFileName() + " " + e.path("answer").asText());
                }
            }
        }
        assertTrue(missing.isEmpty(), "answers with no clue: " + missing);
    }

    // No two shipped dailies are the same grid, or share more than four answers
    @Test
    void dailiesDontRepeat() throws IOException {
        Map<String, Set<String>> seen = new java.util.LinkedHashMap<>();
        Map<String, String> boards = new HashMap<>();
        List<String> found = new ArrayList<>();
        for (Path f : files(DAILY)) {
            String name = f.getFileName().toString();
            if (name.endsWith("-boss-board.json")) continue;
            String json = Files.readString(f);
            Set<String> answers = new java.util.HashSet<>(PuzzleStore.answersIn(json));
            String twin = boards.putIfAbsent(JSON.readTree(json).get("solution").toString(), name);
            if (twin != null) found.add(twin + " = " + name);
            for (Map.Entry<String, Set<String>> e : seen.entrySet()) {
                long shared = answers.stream().filter(e.getValue()::contains).count();
                if (shared > 4) found.add(e.getKey() + " and " + name + " share " + shared);
            }
            seen.put(name, answers);
        }
        assertTrue(found.isEmpty(), "repeating dailies: " + found);
    }

    // Exact world/answer/clue combinations reviewed and removed from saved campaign boards.
    // Keep these out of future shipped content; a world theme is never a reason to make a clue vague or false.
    @Test
    void misleadingWorldThemeCluesAreNotShipped() throws IOException {
        Set<String> retired = Set.of(
            "ACE|Top astronaut, say",
            "ACRE|Plot of moon land, as sold in novelty deeds",
            "AGE|Space ___",
            "AGE|What a carnival guesser tries to name",
            "ALIEN|Green prize on a midway shelf",
            "ANIMALS|Sea life",
            "ANT|Flea circus cousin",
            "APE|Circus chimp's cousin",
            "APE|Space chimp's cousin",
            "ATE|Had an in-flight meal",
            "AUDIO|Headphone plug-in on a flight",
            "BASS|Striped fish",
            "BED|River ___ seen from a plane window",
            "DIVA|Temperamental star",
            "EAST|Way a plane flies to catch the sunrise",
            "EATEN|Like in-flight peanuts",
            "EEL|Slippery fish",
            "EMO|Moody rock style",
            "EMO|Moody rock subgenre",
            "ERA|Space ___",
            "EVERY|Each wave that hits the shore",
            "EXPRESS|Kind of flight with no stops",
            "FILE|Flight plan paperwork, so to speak",
            "FOIL|Space blanket material",
            "GEMS|Rock stars?",
            "GEM|Rock star?",
            "LAB|Space ___",
            "LAVA|Hot rock band?",
            "LAW|Kepler's ___ of planetary motion",
            "MAR|Scar, as craters do a moon",
            "MUG|Coffee for the night pilot",
            "ORE|Rock you can bank on?",
            "PAN|Camera move across a sky full of jets",
            "PEA|Tiny planet, in a scale model",
            "PEST|Annoying bug",
            "PRO|Ace pilot, say",
            "RAY|Cosmic ___",
            "SAD|How a stranded whale might look",
            "SEA|Ocean's smaller cousin",
            "SHINY|Like a fish's scales",
            "SHIN|Leg part scraped on coral",
            "TARDY|Late, like a delayed flight",
            "TEA|Astronaut's drink in a pouch",
            "TEA|In-flight drink order",
            "THIRSTY|How you feel after salt water",
            "TOY|Paper airplane, for one",
            "TUNAS|Sushi fish",
            "TUNA|Sushi fish",
            "UGH|Groan at a flight delay",
            "URN|Coffee machine at the office",
            "USUAL|Like a regular commute flight",
            "WRAP|In-flight sandwich, maybe",
            "YEP|Pilot's casual \"affirmative\""
        );;
        List<String> found = new ArrayList<>();
        for (Path f : files(CAMPAIGN)) {
            String world = f.getFileName().toString().split("-")[0];
            JsonNode puzzle = JSON.readTree(f.toFile());
            for (String dir : List.of("across", "down")) {
                for (JsonNode entry : puzzle.path(dir)) {
                    String key = entry.path("answer").asText() + "|" + entry.path("clue").asText();
                    if (retired.contains(key)) found.add(f.getFileName() + ": " + key);
                }
            }
        }
        assertTrue(found.isEmpty(), "misleading world-themed clues returned: " + found);
    }

    @Test
    void noTwoCampaignLevelsShareAPuzzle() throws IOException {
        Map<String, String> levelOf = new HashMap<>();
        List<String> shared = new ArrayList<>();
        for (Path f : files(CAMPAIGN)) {
            String name = f.getFileName().toString();
            // only the puzzles a player solves must be unique; a boss's own board (the bot's, "-boss-v") can be any
            // board, even one a player has
            if (name.contains("-boss-v")) continue;
            String level = name.replaceAll("-v\\d+\\.json$", "");
            StringBuilder grid = new StringBuilder();
            for (JsonNode row : JSON.readTree(f.toFile()).get("solution")) grid.append(row.asText()).append('/');
            String before = levelOf.putIfAbsent(grid.toString(), name);
            if (before != null) shared.add(before + " = " + name + (before.startsWith(level + "-v") ? "" : " (different levels)"));
        }
        assertTrue(shared.isEmpty(), shared.size() + " puzzles used twice, e.g. " + shared.subList(0, Math.min(5, shared.size())));
    }
}
