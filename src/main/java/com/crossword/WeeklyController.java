package com.crossword;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/*
 * The Puzzle of the Week: one big (11x11) grid a week, the same for everyone, from Sunday to Saturday. The puzzles
 * are made ahead and ship with the app (resources/weekly/<sunday>.json), so serving one never costs anything.
 *
 *   GET /api/weekly?date=2026-12-04     the puzzle for that day's week (date: the player's own day)
 */
@RestController
public class WeeklyController {

    // the Sunday a day's week starts on
    static LocalDate sundayOf(LocalDate day) {
        return day.with(TemporalAdjusters.previousOrSame(DayOfWeek.SUNDAY));
    }

    // a week's puzzle as saved, or null if none was made for it
    static String saved(LocalDate sunday) throws IOException {
        ClassPathResource file = new ClassPathResource("weekly/" + sunday + ".json");
        if (!file.exists()) return null;
        try (InputStream in = file.getInputStream()) { return new String(in.readAllBytes(), StandardCharsets.UTF_8); }
    }

    // its size and number of white squares (for the leaderboard's points); null if there's no puzzle that week
    static int[] shape(LocalDate sunday) throws IOException {
        String json = saved(sunday);
        return json == null ? null : PuzzleStore.shapeOf(json);
    }

    @GetMapping(value = "/api/weekly", produces = MediaType.APPLICATION_JSON_VALUE)
    public String weekly(@RequestParam(required = false) String date) throws IOException {
        return weekly(date, LocalDate.now());
    }

    String weekly(String date, LocalDate serverToday) throws IOException {
        LocalDate sunday = sundayOf(PuzzleController.dailyDate(date, serverToday));
        String json = saved(sunday);
        if (json == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "no puzzle for this week yet");
        return "{\"week\":\"" + sunday + "\"," + json.strip().substring(1);
    }
}
