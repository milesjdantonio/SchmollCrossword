package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

class CustomControllerTest {

    @TempDir Path folder;


    static CustomController.Draft draft() {
        return new CustomController.Draft("My  First", "Ann", List.of("cat", "a.o", "bow"), List.of("Pet that purrs", "Ribbon on a present"), List.of("Taxi", "Pull behind a truck"));
    }

    static String why(CustomController c, CustomController.Draft d) {
        return assertThrows(ResponseStatusException.class, () -> c.check(d, 1)).getReason();
    }

    @Test
    void aPuzzleIsSavedServedAndTakenDownByItsMaker() throws IOException {
        CustomController c = new CustomController(folder, "admin");
        var made = c.create(draft(), "1.1.1.1", 1_000);
        String id = made.get("id");
        assertTrue(CustomController.ID.matcher(id).matches());
        JsonNode p = new ObjectMapper().readTree(c.open(id, 2_000));
        assertEquals("My First", p.path("title").asText());
        assertEquals("custom", p.path("mode").asText());
        assertEquals("CAT", p.path("across").get(0).path("answer").asText());
        assertEquals("TOW", p.path("down").get(1).path("answer").asText());
        assertFalse(c.open(id, 2_000).contains(made.get("key")));
        assertThrows(ResponseStatusException.class, () -> c.delete(new CustomController.Id(id, "wrong"), "1", 3_000));
        assertTrue(c.delete(new CustomController.Id(id, made.get("key")), "1", 3_000));
        assertThrows(ResponseStatusException.class, () -> c.open(id, 4_000));
        assertEquals(0, folder.toFile().list().length);
    }

    @Test
    void moderationAndAgeTakePuzzlesDown() throws IOException {
        CustomController c = new CustomController(folder, "admin");
        String off = c.create(draft(), "1", 1).get("id"), old = c.create(draft(), "1", 2).get("id");
        assertThrows(ResponseStatusException.class, () -> c.off(new CustomController.Id(off, null), "guess"));
        assertTrue(c.switchOff(off));
        assertThrows(ResponseStatusException.class, () -> c.open(off, 5));
        assertThrows(ResponseStatusException.class, () -> c.open("../secrets", 5));
        assertEquals(0, c.deleteUnopenedBefore(System.currentTimeMillis() - 60_000));
        assertEquals(2, c.deleteUnopenedBefore(System.currentTimeMillis() + 60_000));
        assertThrows(ResponseStatusException.class, () -> c.open(old, 5));
        assertEquals(0, folder.toFile().list().length);
    }

    @Test
    void theServerChecksTheGridAndEveryWord() {
        CustomController c = new CustomController(folder, null);
        var d = draft();
        List<String> a = d.across(), n = d.down();
        assertTrue(why(c, new CustomController.Draft("T", "", List.of("ca", "at"), a, n)).contains("3 to 11"));
        assertTrue(why(c, new CustomController.Draft("T", "", List.of("cat", "a.o", "bo "), a, n)).contains("A to Z"));
        assertTrue(why(c, new CustomController.Draft("T", "", List.of("cat", "...", "bow"), a, n)).contains("connect"));
        assertTrue(why(c, new CustomController.Draft("T", "", List.of("cat", "a.o", "bo."), a, n)).contains("at least 3"));
        assertTrue(why(c, new CustomController.Draft("T", "", d.rows(), List.of("x"), n)).contains("clue"));
        assertTrue(why(c, new CustomController.Draft("T", "", d.rows(), List.of("A cat", "Ribbon"), n)).contains("gives the answer away"));
        assertTrue(why(c, new CustomController.Draft("T", "", d.rows(), List.of("See www.example.com", "Ribbon"), n)).contains("link"));
        assertTrue(why(c, new CustomController.Draft("T", "", d.rows(), List.of("Pet, you shit", "Ribbon"), n)).contains("isn't right"));
        assertTrue(why(c, new CustomController.Draft("", "", d.rows(), a, n)).contains("title"));
        assertTrue(why(c, new CustomController.Draft("x".repeat(41), "", d.rows(), a, n)).contains("too long"));
        assertTrue(why(c, new CustomController.Draft("T", "<b>", d.rows(), a, n)).contains("letters"));
        assertTrue(why(c, new CustomController.Draft("T", "", List.of("sex", "a.o", "bow"), a, n)).contains("answers"));
        assertTrue(why(c, new CustomController.Draft("T", "", List.of("cat", "a.a", "tat"), a, n)).contains("twice"));
    }

    @Test
    void onePersonCanOnlyMakeSoMany() throws IOException {
        CustomController c = new CustomController(folder, null);
        for (int i = 0; i < 10; i++) c.create(draft(), "9.9.9.9", 1000 + i);
        assertThrows(ResponseStatusException.class, () -> c.create(draft(), "9.9.9.9", 2000));
        assertEquals(20, Files.list(folder).count());
    }
}
