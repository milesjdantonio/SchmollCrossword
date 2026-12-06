package com.crossword;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import org.junit.jupiter.api.Test;

class ClueQualityTest {
    private static ClueWriter.ClueSet set(String... pairs) {
        java.util.ArrayList<ClueWriter.Clue> clues = new java.util.ArrayList<>();
        for (int i = 0; i < pairs.length; i += 2) clues.add(new ClueWriter.Clue(pairs[i], pairs[i + 1]));
        return new ClueWriter.ClueSet(clues);
    }

    @Test
    void measuresReadableClueShape() {
        var metrics = ClueQuality.analyze(set(
                "CAT", "Furry pet", "DOG", "Barks at strangers",
                "OWL", "Night bird", "FOX", "Clever animal"));
        assertEquals(4, metrics.entries());
        assertEquals(2.25, metrics.averageWords(), 0.001);
        assertEquals(0.0, metrics.oneWordRate(), 0.001);
        assertTrue(metrics.score() <= 100 && metrics.score() >= 0);
    }

    @Test
    void themedLessonDoesNotRequireThemedClues() {
        String focus = Lesson.clueFocus("space", 3);
        ClueWriter.ClueSet plain = set(
                "APE", "Tailless primate such as a gorilla",
                "LAB", "Place where scientists run experiments");
        assertTrue(ClueQuality.lessonProblems(plain, focus).isEmpty());
    }

    @Test
    void wordplayLessonRequiresRoughlyOneThirdQuestionClues() {
        String focus = Lesson.clueFocus("candy", 1);
        var valid = set("CAT", "Pet that says meow?", "DOG", "Best friend with a bark?",
                "OWL", "Bird of the night", "FOX", "Clever animal", "HEN", "Farm bird", "COW", "Milk maker");
        assertTrue(ClueQuality.lessonProblems(valid, focus).isEmpty());
        var invalid = set("CAT", "Pet that says meow", "DOG", "Best friend",
                "OWL", "Bird of the night", "FOX", "Clever animal");
        assertTrue(ClueQuality.lessonProblems(invalid, focus).stream().anyMatch(p -> p.contains("wordplay")));
    }

    @Test
    void blanksLessonRequiresAtLeastHalfBlankClues() {
        String focus = Lesson.clueFocus("paper", 2);
        var valid = set("CAKE", "Piece of ___", "TIME", "___ flies", "TREE", "Oak, for one", "BOOK", "Pages bound together");
        assertTrue(ClueQuality.lessonProblems(valid, focus).isEmpty());
        var invalid = set("CAKE", "Dessert with frosting", "TIME", "What a clock tells", "TREE", "Oak, for one", "BOOK", "Pages bound together");
        assertTrue(ClueQuality.lessonProblems(invalid, focus).stream().anyMatch(p -> p.contains("fill-in-the-blank")));
    }

    @Test
    void synonymLessonAllowsShortCluesAndRequiresMostToBeShort() {
        String focus = Lesson.clueFocus("garden", 1);
        var valid = set("BIG", "Huge", "FAST", "Quick", "GLAD", "Happy", "TINY", "Very small");
        assertTrue(ClueQuality.lessonProblems(valid, focus).isEmpty());
    }

    @Test
    void straightDefinitionLessonRejectsQuestionMarksAndBlanks() {
        String focus = Lesson.clueFocus("paper", 1);
        var invalid = set("CAT", "Pet that says meow?", "DOG", "Piece of ___");
        assertTrue(ClueQuality.lessonProblems(invalid, focus).stream().anyMatch(p -> p.contains("straight-definition")));
    }

    @Test
    void speedLessonKeepsAverageClueLengthShort() {
        String focus = Lesson.clueFocus("paper", 4);
        var invalid = set("CAT", "A furry household animal that often chases mice",
                "DOG", "A domesticated animal that is commonly kept as a companion");
        assertTrue(ClueQuality.lessonProblems(invalid, focus).stream().anyMatch(p -> p.contains("average clue length")));
    }

    @Test
    void bossReviewRequiresVisibleExamplesWithoutStackingFullLessonQuotas() {
        String focus = Lesson.clueFocus("candy", 5);
        var valid = set("CAKE", "Piece of ___", "DOG", "Best friend with a bark?",
                "OWL", "Bird of the night", "SAME", "\"Me too!\"", "TREE", "Oak, for one",
                "FAST", "Quick", "BOOK", "Pages bound together");
        assertTrue(ClueQuality.lessonProblems(valid, focus).isEmpty(),
                ClueQuality.lessonProblems(valid, focus).toString());

        var missing = set("CAKE", "Dessert with frosting", "DOG", "Friendly pet",
                "OWL", "Bird of the night", "SAME", "Agreement", "TREE", "Tall plant",
                "FAST", "Quick", "BOOK", "Pages bound together");
        var problems = ClueQuality.lessonProblems(missing, focus);
        assertTrue(problems.stream().anyMatch(p -> p.contains("fill-in-the-blank")));
        assertTrue(problems.stream().anyMatch(p -> p.contains("wordplay")));
    }

    @Test
    void categoryLessonLooksForExplicitCategoryFraming() {
        String focus = Lesson.clueFocus("garden", 3);
        var invalid = set("TREE", "A tall plant", "ROSE", "A flower", "OAK", "A woody plant", "PINE", "An evergreen plant");
        assertTrue(ClueQuality.lessonProblems(invalid, focus).stream().anyMatch(p -> p.contains("category framing")));
    }
}
