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
    static final Path HARD = Path.of("src", "main", "resources", "campaign-hard");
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
        for (Path folder : List.of(CAMPAIGN, HARD, DAILY, WEEKLY)) {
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
        all.addAll(files(HARD));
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

    // Hardcore: no two puzzles a player plays share a board, in different levels or the same one (a boss's own board may repeat)
    @Test
    void hardcoreBoardsAreUnique() throws IOException {
        Map<String, String> boards = new HashMap<>();
        List<String> found = new ArrayList<>();
        for (Path f : files(HARD)) {
            String name = f.getFileName().toString();
            if (name.contains("-boss-v")) continue;
            String twin = boards.putIfAbsent(JSON.readTree(f.toFile()).get("solution").toString(), name);
            if (twin != null) found.add(twin + " = " + name);
        }
        assertTrue(found.isEmpty(), "Hardcore puzzles sharing a board: " + found);
        assertTrue(boards.size() > 800, "Hardcore keeps its pool: " + boards.size());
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

    // Making a puzzle costs money, so nothing a visitor can ask the campaign for may be missing from the pool
    @Test
    void everyCampaignRequestIsAnsweredFromThePool() throws IOException {
        List<String> missing = new ArrayList<>();
        for (Campaign.Section s : Campaign.ALL) {
            List<String> names = new ArrayList<>();
            for (int level = 1; level <= Campaign.LEVELS; level++) if (Campaign.hasLevel(s, level)) names.add(PuzzleStore.poolName(s, level, false));
            names.add(PuzzleStore.poolName(s, Campaign.LEVELS, true));
            for (int phase = 2; phase <= Campaign.phases(s); phase++) names.add(PuzzleStore.poolPhaseName(s, phase));
            for (String name : names) for (int v = 0; v < Campaign.VARIANTS; v++) if (PuzzleStore.poolPuzzleOrNext(name, v) == null) missing.add(name + " v" + v);
        }
        assertTrue(missing.isEmpty(), "would be made (and paid for) when asked: " + missing);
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
            JsonNode solution = JSON.readTree(json).get("solution");
            // a grid with its rows and columns swapped is the same board to a player, so it counts as a repeat too (any dates apart)
            String mirror = transposed(solution);
            String mirrored = boards.get(mirror);
            if (mirrored != null) found.add(mirrored + " is " + name + " with rows and columns swapped");
            String twin = boards.putIfAbsent(solution.toString(), name);
            if (twin != null) found.add(twin + " = " + name);
            for (Map.Entry<String, Set<String>> e : seen.entrySet()) {
                // (the same kind of daily stays clear of its answers for PuzzleStore.DAYS_BACK days; different kinds, which
                // draw on overlapping word lists, for two weeks; dailies months apart may share words)
                long apart = Math.abs(java.time.LocalDate.parse(e.getKey().substring(0, 10)).toEpochDay() - java.time.LocalDate.parse(name.substring(0, 10)).toEpochDay());
                boolean sameKind = e.getKey().substring(10).equals(name.substring(10));
                if (apart > (sameKind ? PuzzleStore.DAYS_BACK : 14)) continue;
                long shared = answers.stream().filter(e.getValue()::contains).count();
                if (shared > 4) found.add(e.getKey() + " and " + name + " share " + shared);
            }
            seen.put(name, answers);
        }
        assertTrue(found.isEmpty(), "repeating dailies: " + found);
    }

    // The grid's rows and columns swapped, written the way JsonNode.toString() writes a solution (["ROW","ROW",...]).
    private static String transposed(JsonNode solution) {
        int size = solution.size();
        StringBuilder out = new StringBuilder("[");
        for (int c = 0; c < size; c++) {
            StringBuilder column = new StringBuilder();
            for (int r = 0; r < size; r++) column.append(solution.get(r).asText().charAt(c));
            out.append(c == 0 ? "" : ",").append('"').append(column).append('"');
        }
        return out.append(']').toString();
    }

    // A clue must not reveal the answer as the beginning of a longer word (e.g. EMO in "emotionally").
    @Test
    void cluesDoNotGiveAwayAnswersAsWordRoots() throws IOException {
        List<String> found = new ArrayList<>();
        List<Path> pools = new ArrayList<>(files(CAMPAIGN));
        pools.addAll(files(HARD));
        for (Path f : pools) {
            JsonNode puzzle = JSON.readTree(f.toFile());
            for (String dir : List.of("across", "down")) {
                for (JsonNode entry : puzzle.path(dir)) {
                    String answer = entry.path("answer").asText().toLowerCase();
                    if (answer.length() < 3) continue;
                    String clue = entry.path("clue").asText().toLowerCase();
                    for (String word : clue.split("[^a-z]+")) {
                        if (word.length() > answer.length() && word.startsWith(answer)) {
                            found.add(f.getFileName() + ": " + answer.toUpperCase() + " = " + clue);
                        }
                    }
                }
            }
        }
        assertTrue(found.isEmpty(), "clues reveal answers as word roots: " + found);
    }

    // Exact world/answer/clue combinations reviewed and removed from saved campaign boards.
    // Keep these out of future shipped content; a world theme is never a reason to make a clue vague or false.
    @Test
    void misleadingWorldThemeCluesAreNotShipped() throws IOException {
        Set<String> retired = Set.of(
            "atlantis|SEA|Ocean's smaller cousin",
            "carnival|AGE|What a carnival guesser tries to name",
            "carnival|ALIEN|Green prize on a midway shelf",
            "carnival|ANT|Flea circus cousin",
            "carnival|APE|Circus chimp's cousin",
            "cave|EMO|Moody rock subgenre",
            "garden|PEST|Annoying bug",
            "ocean|ANIMALS|Sea life",
            "ocean|BASS|Striped fish",
            "ocean|EEL|Slippery fish",
            "ocean|EVERY|Each wave that hits the shore",
            "ocean|SAD|How a stranded whale might look",
            "ocean|SHIN|Leg part scraped on coral",
            "ocean|SHINY|Like a fish's scales",
            "ocean|THIRSTY|How you feel after salt water",
            "ocean|TUNA|Sushi fish",
            "ocean|TUNAS|Sushi fish",
            "rift|DIVA|Temperamental star",
            "robot|URN|Coffee machine at the office",
            "sky|ATE|Had an in-flight meal",
            "sky|AUDIO|Headphone plug-in on a flight",
            "sky|BED|River ___ seen from a plane window",
            "sky|EAST|Way a plane flies to catch the sunrise",
            "sky|EATEN|Like in-flight peanuts",
            "sky|EXPRESS|Kind of flight with no stops",
            "sky|FILE|Flight plan paperwork, so to speak",
            "sky|MUG|Coffee for the night pilot",
            "sky|PAN|Camera move across a sky full of jets",
            "sky|PRO|Ace pilot, say",
            "sky|TARDY|Late, like a delayed flight",
            "sky|TEA|In-flight drink order",
            "sky|TOY|Paper airplane, for one",
            "sky|UGH|Groan at a flight delay",
            "sky|USUAL|Like a regular commute flight",
            "sky|WRAP|In-flight sandwich, maybe",
            "sky|YEP|Pilot's casual \"affirmative\"",
            "space|ACE|Top astronaut, say",
            "space|ACRE|Plot of moon land, as sold in novelty deeds",
            "space|AGE|Space ___",
            "space|APE|Space chimp's cousin",
            "space|ERA|Space ___",
            "space|FOIL|Space blanket material",
            "space|LAB|Space ___",
            "space|LAW|Kepler's ___ of planetary motion",
            "space|MAR|Scar, as craters do a moon",
            "space|PEA|Tiny planet, in a scale model",
            "space|RAY|Cosmic ___",
            "space|TEA|Astronaut's drink in a pouch",
            "volcano|EMO|Moody rock style",
            "volcano|EMO|Moody rock subgenre"
        );
        List<String> found = new ArrayList<>();
        for (Path f : files(CAMPAIGN)) {
            String world = f.getFileName().toString().split("-")[0];
            JsonNode puzzle = JSON.readTree(f.toFile());
            for (String dir : List.of("across", "down")) {
                for (JsonNode entry : puzzle.path(dir)) {
                    String key = world + "|" + entry.path("answer").asText() + "|" + entry.path("clue").asText();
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
