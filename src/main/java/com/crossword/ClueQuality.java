package com.crossword;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Deterministic, explainable clue-shape metrics. These are guardrails and diagnostics,
 * not a claim that text statistics can determine human solving difficulty.
 */
final class ClueQuality {
    private ClueQuality() {}

    private static final Pattern WORD = Pattern.compile("[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*");
    private static final Set<String> CATEGORY_MARKERS = Set.of("e.g", "eg", "for one", "kind of", "one of", "type of");

    record Metrics(int entries, double averageWords, double oneWordRate, double shortRate,
                   double questionRate, double quoteRate, double blankRate, double score) {}

    static Metrics analyze(ClueWriter.ClueSet set) {
        if (set == null || set.clues() == null || set.clues().isEmpty())
            return new Metrics(0, 0, 0, 0, 0, 0, 0, 0);
        int totalWords = 0, one = 0, shortClues = 0, questions = 0, quotes = 0, blanks = 0;
        int count = 0;
        for (ClueWriter.Clue clue : set.clues()) {
            if (clue == null || clue.clue() == null) continue;
            String text = clue.clue().trim();
            int words = wordCount(text);
            count++;
            totalWords += words;
            if (words == 1) one++;
            if (words <= 2) shortClues++;
            if (text.contains("?")) questions++;
            if (text.contains("\"") || text.contains("“") || text.contains("”")) quotes++;
            if (text.contains("___")) blanks++;
        }
        if (count == 0) return new Metrics(0, 0, 0, 0, 0, 0, 0, 0);
        double avg = (double) totalWords / count;
        double oneRate = (double) one / count, shortRate = (double) shortClues / count;
        double questionRate = (double) questions / count, quoteRate = (double) quotes / count;
        double blankRate = (double) blanks / count;
        // A transparent 0-100 diagnostic score. It rewards readable clue length and penalizes excessive
        // one-word clues, while leaving lesson-specific styles to their own checks.
        double score = 100;
        score -= Math.max(0, avg - 6) * 5;
        score -= Math.max(0, oneRate - 0.25) * 60;
        score -= Math.max(0, avg - 10) * 10;
        score = Math.max(0, Math.min(100, score));
        return new Metrics(count, avg, oneRate, shortRate, questionRate, quoteRate, blankRate, score);
    }

    static int wordCount(String text) {
        var matcher = WORD.matcher(text == null ? "" : text);
        int count = 0;
        while (matcher.find()) count++;
        return count;
    }

    /** Deterministic checks for lesson requirements that can be measured from clue text alone. */
    static List<String> lessonProblems(ClueWriter.ClueSet set, String focus) {
        List<String> problems = new ArrayList<>();
        if (focus == null || focus.isBlank() || set == null || set.clues() == null || set.clues().isEmpty()) return problems;
        String f = focus.toLowerCase(Locale.ROOT);
        // A boss reviews four skills at once; applying every lesson's numeric quota to the whole
        // board would incorrectly require mutually incompatible styles on every entry.
        if (f.startsWith("this is a review of four skills")) return problems;
        Metrics m = analyze(set);
        if (f.contains("at least half of the clues are fill-in-the-blanks")) {
            if (m.blankRate() < 0.50) problems.add(String.format(Locale.ROOT,
                    "lesson requirement: fill-in-the-blank clues are %.0f%%; at least 50%% are required", m.blankRate() * 100));
        }
        if (f.contains("about a third of the clues are puns or wordplay")) {
            if (m.questionRate() < 0.25 || m.questionRate() > 0.40) problems.add(String.format(Locale.ROOT,
                    "lesson requirement: '?' wordplay clues are %.0f%%; target is 25-40%%", m.questionRate() * 100));
        }
        if (f.contains("every clue is a straight, exact definition")) {
            if (m.questionRate() > 0 || m.blankRate() > 0)
                problems.add("lesson requirement: straight-definition clues cannot use '?' wordplay or fill-in-the-blanks");
        }
        if (f.contains("most clues are one or two words long")) {
            if (m.shortRate() < 0.60) problems.add(String.format(Locale.ROOT,
                    "lesson requirement: only %.0f%% of clues are 1-2 words; at least 60%% are required", m.shortRate() * 100));
        }
        if (f.contains("keep every clue direct and quick to read")) {
            if (m.averageWords() > 4.0) problems.add(String.format(Locale.ROOT,
                    "lesson requirement: average clue length is %.1f words; target is 4 or fewer", m.averageWords()));
        }
        if (f.contains("inside quotation marks")) {
            if (m.quoteRate() < 0.40) problems.add(String.format(Locale.ROOT,
                    "lesson requirement: only %.0f%% of clues use quotation marks; target is at least 40%%", m.quoteRate() * 100));
        }
        if (f.contains("many example and category clues")) {
            int marked = 0;
            for (ClueWriter.Clue clue : set.clues()) {
                if (clue == null || clue.clue() == null) continue;
                String c = clue.clue().toLowerCase(Locale.ROOT);
                if (c.contains("e.g.") || c.contains("for one") || c.startsWith("kind of ")
                        || c.startsWith("one of ") || c.startsWith("type of ")) marked++;
            }
            if ((double) marked / m.entries() < 0.25) problems.add(String.format(Locale.ROOT,
                    "lesson requirement: only %.0f%% of clues use recognizable example/category framing; target is at least 25%%",
                    100.0 * marked / m.entries()));
        }
        return problems;
    }

    static String summary(Metrics m) {
        return String.format(Locale.ROOT,
                "clue profile: score %.0f/100, avg %.1f words, one-word %.0f%%, 1-2 words %.0f%%, '?' %.0f%%, quotes %.0f%%, blanks %.0f%%",
                m.score(), m.averageWords(), m.oneWordRate() * 100, m.shortRate() * 100,
                m.questionRate() * 100, m.quoteRate() * 100, m.blankRate() * 100);
    }
}
