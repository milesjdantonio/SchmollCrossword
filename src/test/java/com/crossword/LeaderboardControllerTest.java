package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.server.ResponseStatusException;

// The World Leaderboard: names are checked, points are worked out by the server, one entry per daily, ranked totals
class LeaderboardControllerTest {

    @TempDir
    Path folder;

    static final LocalDate DAY = LocalDate.of(2026, 10, 9);
    static final String A = "aaaaaaaa-1111-2222-3333-444444444444", B = "bbbbbbbb-1111-2222-3333-444444444444";

    static LeaderboardController.Entry entry(String player, String first, String initial, String difficulty, int seconds, int checked, int revealed, Integer stars) {
        return new LeaderboardController.Entry(player, LeaderboardController.displayName(first, initial), "2026-10-09", difficulty, seconds, checked, revealed, stars, null);
    }
    // a leaderboard whose dailies are all 5x5 with 21 white squares (Challenge 7x7 with 40), whatever is on disk
    static LeaderboardController make(Path folder) {
        LeaderboardController lb = new LeaderboardController(folder);
        lb.shapes = (day, kind) -> kind.equals("challenge") ? new int[] { 7, 40 } : new int[] { 5, 21 };
        return lb;
    }
    // the same entry with a start ticket from long ago, so its time counts
    static LeaderboardController.Entry timed(LeaderboardController lb, LeaderboardController.Entry e) {
        String t = lb.ticket(new LeaderboardController.Start(e.date(), e.difficulty()), "ticket", DAY, -10_000_000L);
        return new LeaderboardController.Entry(e.player(), e.name(), e.date(), e.difficulty(), e.seconds(), e.checked(), e.revealed(), e.stars(), e.attempts(), t);
    }

    @Test
    void aPlayerCanRemoveTheirName() throws Exception {
        LeaderboardController lb = make(folder);
        lb.post(entry(A, "Miles", "D", "easy", 90, 0, 0, null), "1.1.1.1", DAY, 0);
        lb.post(entry(A, "Miles", "D", "hard", 90, 0, 0, null), "1.1.1.1", DAY, 1);
        lb.post(entry(B, "Ann", "B", "easy", 90, 0, 0, null), "2.2.2.2", DAY, 2);
        assertEquals(2, lb.forget(A, "1.1.1.1", 3));
        var board = lb.standings("2026-10-09", A);
        assertEquals(1, board.players());
        assertEquals("Ann B.", board.top().get(0).name());
        assertEquals(null, board.you());
        assertEquals(0, lb.forget(A, "1.1.1.1", 4));                      // nothing left to remove
        assertThrows(ResponseStatusException.class, () -> lb.forget("short", "1.1.1.1", 5));
    }

    @Test
    void namesAreOnlyLettersAndSpaces() {
        assertEquals("Miles", LeaderboardController.cleanName("miles"));
        assertEquals("O'neil", LeaderboardController.cleanName(" o'neil "));
        assertEquals("Anne-Marie", LeaderboardController.cleanName("Anne-Marie"));
        assertEquals("José", LeaderboardController.cleanName("José"));
        assertEquals("Miles D.", LeaderboardController.cleanName("Miles D."));
        assertEquals("Mary Jo van Dyke", LeaderboardController.cleanName("Mary Jo van Dyke"));        // 16
        for (String bad : List.of("", "<script>", "<b>x</b>", "Miles1", "Mi  les", "Mi\tles", "Mi\nles", "'quote", "dash-", "a\"b", "abcdefghijklmnopq", ".Miles", "Miles ..", "x;y", "&amp;")) {
            assertThrows(ResponseStatusException.class, () -> LeaderboardController.cleanName(bad), bad);
        }
        assertThrows(ResponseStatusException.class, () -> LeaderboardController.cleanName(null));
        assertEquals("Miles D.", LeaderboardController.displayName("Miles", "D"));       // (lines saved with an initial)
        assertEquals("Miles", LeaderboardController.displayName("Miles", ""));
    }

    static LeaderboardController.Ask ask(String player, String span, String... codes) {
        return new LeaderboardController.Ask(player, "2026-10-09", List.of(codes), span);
    }

    // A friend code is steady (the secret is saved), never contains the player id, and a mistyped one is refused
    @Test
    void friendCodes() throws Exception {
        LeaderboardController lb = make(folder);
        String code = lb.friendCode(A);
        assertEquals(code, make(folder).friendCode(A));                                     // after a restart too
        assertFalse(code.equals(lb.friendCode(B)));
        assertEquals(code, LeaderboardController.tidyCode(code.substring(0, 4).toLowerCase() + "-" + code.substring(4)));
        for (int i = 0; i < code.length(); i++) {                                           // any one wrong letter
            for (char c : LeaderboardController.CODE_LETTERS.toCharArray()) {
                if (c != code.charAt(i)) assertNull(LeaderboardController.tidyCode(code.substring(0, i) + c + code.substring(i + 1)));
            }
        }
        for (String bad : new String[] { null, "", "ABC", "ABCDEFG!", "OOOOOOOO", A }) assertNull(LeaderboardController.tidyCode(bad), bad);
        assertThrows(ResponseStatusException.class, () -> lb.friends(ask(A, null, "nonsense"), "1.1.1.1", DAY, 0));
        assertThrows(ResponseStatusException.class, () -> lb.friendsBoard(ask(A, "month", code), "1.1.1.1", DAY, 0));
        String[] tooMany = new String[LeaderboardController.FRIENDS_MAX + 1];
        java.util.Arrays.fill(tooMany, code);
        assertThrows(ResponseStatusException.class, () -> lb.friends(ask(A, null, tooMany), "1.1.1.1", DAY, 0));
    }

    // A new code replaces the old one for good, and Erase Leaderboard Data drops the count of changes
    @Test
    void newFriendCode() throws Exception {
        LeaderboardController lb = make(folder);
        String first = lb.friendCode(A);
        String second = lb.newCode(A, "1.1.1.1", 0);
        assertFalse(first.equals(second));
        assertEquals(second, LeaderboardController.tidyCode(second));
        assertEquals(second, lb.friendCode(A));
        assertEquals(second, make(folder).friendCode(A));                                   // after a restart too
        String third = lb.newCode(A, "1.1.1.1", 0);
        assertFalse(third.equals(first) || third.equals(second));
        assertEquals(lb.friendCode(B), make(folder).friendCode(B));                          // others keep theirs
        assertThrows(ResponseStatusException.class, () -> lb.newCode("not an id", "1.1.1.1", 0));
        lb.forget(A, "1.1.1.1", 0);
        assertEquals(first, make(folder).friendCode(A));
        assertFalse(java.nio.file.Files.readString(folder.resolve("friend-codes.txt")).contains(A));
    }

    // Removing a friend takes both people off each other's lists: the other one is told once, and it survives a restart
    @Test
    void removingAFriendRemovesBothSides() throws Exception {
        LeaderboardController lb = make(folder);
        String a = lb.friendCode(A), b = lb.friendCode(B);
        assertTrue(lb.friends(ask(B, null, a), "1.1.1.1", DAY, 0).gone().isEmpty());          // nothing removed yet
        lb.removeFriend(A, b, "1.1.1.1", 0);                                                    // A removes B
        lb.removeFriend(A, b, "1.1.1.1", 0);                                                    // (again: still one record)
        LeaderboardController restarted = make(folder);
        assertEquals(java.util.List.of(a), restarted.friends(ask(B, null, a), "1.1.1.1", DAY, 0).gone());   // B hears of it after a restart
        assertTrue(restarted.friends(ask(B, null, a), "1.1.1.1", DAY, 0).gone().isEmpty());                   // and only once
        // adding again before the other one has asked cancels the removal
        restarted.removeFriend(A, b, "1.1.1.1", 0);
        assertTrue(restarted.friends(ask(A, null, b), "1.1.1.1", DAY, 0).gone().isEmpty());
        assertTrue(restarted.friends(ask(B, null, a), "1.1.1.1", DAY, 0).gone().isEmpty());
        // a request with no player id, bad ids and bad codes
        assertTrue(restarted.friends(ask(null, null, a), "1.1.1.1", DAY, 0).gone().isEmpty());
        assertThrows(ResponseStatusException.class, () -> restarted.removeFriend("not an id", b, "1.1.1.1", 0));
        assertThrows(ResponseStatusException.class, () -> restarted.removeFriend(A, "nonsense", "1.1.1.1", 0));
        restarted.removeFriend(A, a, "1.1.1.1", 0);                                              // yourself: nothing to record
        assertFalse(java.nio.file.Files.readString(folder.resolve("friend-removals.txt")).contains(a + "\t" + a));
        // Erase Leaderboard Data drops the records the player made or got
        restarted.removeFriend(A, b, "1.1.1.1", 0);
        restarted.forget(A, "1.1.1.1", 0);
        assertTrue(restarted.friends(ask(B, null, a), "1.1.1.1", DAY, 0).gone().isEmpty());
    }

    // A new code only stops new adds: friends who already have an older one keep seeing the scores
    @Test
    void aNewCodeKeepsExistingFriends() throws Exception {
        Files.createDirectories(folder);
        Files.writeString(folder.resolve("2026-10-09.tsv"), "1\t" + B + "\tAnn\t\thard\t300\t90\n");
        LeaderboardController lb = make(folder);
        String old = lb.friendCode(B);
        String fresh = lb.newCode(B, "1.1.1.1", 0);
        var seen = lb.friends(ask(A, null, old, fresh), "1.1.1.1", DAY, 0).friends();
        assertEquals(300, seen.get(0).today());                                            // the old code still shows them
        assertTrue(seen.get(0).retired());                                                 // but it can't be used to add them
        assertEquals(300, seen.get(1).today());
        assertFalse(seen.get(1).retired());
        assertEquals(1, lb.friendsBoard(ask(A, "today", old), "1.1.1.1", DAY, 0).top().stream().filter(r -> r.name().equals("Ann")).count());
        assertEquals(300, make(folder).friends(ask(A, null, old), "1.1.1.1", DAY, 0).friends().get(0).today());   // after a restart too
    }

    // A friend shows their posted scores, and the friends board places just you and them among yourselves
    @Test
    void friendsAndTheirBoard() throws Exception {
        String c = "cccccccc-1111-2222-3333-444444444444";
        Files.createDirectories(folder);
        Files.writeString(folder.resolve("2026-10-07.tsv"), "1\t" + B + "\tAnn\t\teasy\t100\t90\n");
        Files.writeString(folder.resolve("2026-10-08.tsv"), "2\t" + B + "\tAnn\t\teasy\t120\t90\n");
        Files.writeString(folder.resolve("2026-10-09.tsv"), "3\t" + c + "\tStranger\t\teasy\t900\t9\n4\t" + B + "\tAnn\t\thard\t300\t90\n5\t" + A + "\tMe\t\teasy\t200\t90\n");
        LeaderboardController lb = make(folder);
        String ann = lb.friendCode(B), quiet = lb.friendCode("dddddddd-1111-2222-3333-444444444444");
        var f = lb.friends(ask(A, null, ann, quiet, ann), "1.1.1.1", DAY, 0);
        assertEquals(lb.friendCode(A), f.code());
        assertEquals(2, f.friends().size());                                               // the repeat is one friend
        var a = f.friends().get(0);
        assertEquals("Ann", a.name());
        assertEquals(300, a.today());
        assertEquals(520, a.week());                                                       // Sunday the 4th to the 9th
        assertEquals(3, a.days());
        assertEquals(3, a.streak());
        assertEquals("", f.friends().get(1).name());                                       // nothing posted yet
        assertEquals(0, f.friends().get(1).days());
        assertEquals("", lb.friends(ask(null, null), "1.1.1.1", DAY, 0).code());

        var today = lb.friendsBoard(ask(A, "today", ann), "1.1.1.1", DAY, 0);
        assertEquals(List.of("Ann", "Me"), today.top().stream().map(LeaderboardController.Row::name).toList());
        assertEquals(2, today.you().rank());                                               // third in the world
        assertEquals(List.of(1, 2), today.top().stream().map(LeaderboardController.Row::rank).toList());
        var week = lb.friendsBoard(ask(A, "week", ann), "1.1.1.1", DAY, 0);
        assertEquals(520, week.top().get(0).points());
        assertEquals(0, lb.friendsBoard(ask(A, "puzzle", ann), "1.1.1.1", DAY, 0).players());
        assertFalse(f.toString().contains(B) || today.toString().contains(B));             // ids are never sent
    }

    // yesterday's run still counts before today's is played
    @Test
    void aFriendsStreakWaitsForToday() throws Exception {
        Files.createDirectories(folder);
        Files.writeString(folder.resolve("2026-10-08.tsv"), "1\t" + B + "\tAnn\t\teasy\t120\t90\n");
        Files.writeString(folder.resolve("2026-10-07.tsv"), "2\t" + B + "\tAnn\t\teasy\t120\t90\n");
        Files.writeString(folder.resolve("2026-10-05.tsv"), "3\t" + B + "\tAnn\t\teasy\t120\t90\n");
        LeaderboardController lb = make(folder);
        var a = lb.friends(ask(A, null, lb.friendCode(B)), "1.1.1.1", DAY, 0).friends().get(0);
        assertEquals(2, a.streak());
        assertEquals(3, a.days());
        assertEquals(0, a.today());
    }

    // A new name goes on every score the player still has up, and nobody else's
    @Test
    void aNewNameGoesOnEveryScore() throws Exception {
        Files.createDirectories(folder);
        Files.writeString(folder.resolve("2026-10-08.tsv"), "1\t" + A + "\tMiles\tD\teasy\t100\t90\n2\t" + B + "\tAnn\tB\teasy\t150\t90\n");
        LeaderboardController lb = make(folder);
        lb.post(entry(A, "Miles", "D", "easy", 90, 0, 0, null), "1.1.1.1", DAY, 0);
        assertEquals(2, lb.rename(new LeaderboardController.Rename(A, "schmoll king"), "1.1.1.1", 1).get("renamed"));
        assertEquals("Schmoll king", lb.standings("2026-10-09", A).you().name());
        assertEquals("Schmoll king", lb.standings("2026-10-08", A).you().name());
        assertEquals("Ann B.", lb.standings("2026-10-08", B).you().name());
        assertEquals(0, lb.rename(new LeaderboardController.Rename(A, "Schmoll king"), "1.1.1.1", 2).get("renamed"));
        for (String bad : List.of("Shitty", "<b>", "Hit ler"))
            assertThrows(ResponseStatusException.class, () -> lb.rename(new LeaderboardController.Rename(A, bad), "1.1.1.1", 3), bad);
        assertThrows(ResponseStatusException.class, () -> lb.rename(new LeaderboardController.Rename("short", "Ann"), "1.1.1.1", 4));
    }

    // Hate figures, family-list words and look-alike spellings are refused; real names still work
    @Test
    void theNameFilterSeesThroughAccentsAndLookAlikes() throws Exception {
        LeaderboardController lb = make(folder);
        for (String bad : List.of("Hitler", "Hítlér", "Nаzi", "Moron", "Sexy", "Big Moron", "H itler", "F u c k")) {   // (an accented i and e; a Cyrillic a)
            assertTrue(lb.isBlocked(LeaderboardController.cleanName(bad)), bad);
        }
        for (String fine : List.of("Annalise", "Peter", "Nazira", "Cassie", "Mary Jane", "Dickens W.")) {
            assertFalse(lb.isBlocked(LeaderboardController.cleanName(fine)), fine);
        }
        assertEquals("hitler", LeaderboardController.plain("Hítlér"));
    }

    // Moderation needs the admin key and takes one name off one day's board
    @Test
    void anAdminCanHideAName() throws Exception {
        LeaderboardController lb = new LeaderboardController(folder, "s3cret-key");
        lb.post(entry(A, "Ann", "B", "easy", 90, 0, 0, null), "1.1.1.1", DAY, 0);
        lb.post(entry(B, "Bea", "", "easy", 90, 0, 0, null), "1.1.1.2", DAY, 1);
        assertThrows(ResponseStatusException.class, () -> lb.hide(new LeaderboardController.Hide("2026-10-09", "Ann B."), "wrong"));
        assertEquals(java.util.Map.of("removed", 1), lb.hide(new LeaderboardController.Hide("2026-10-09", "Ann B."), "s3cret-key"));
        var board = lb.standings("2026-10-09", null);
        assertEquals(1, board.players());
        assertEquals("Bea", board.top().get(0).name(), "no initial: just the name");
    }

    // A day's board is deleted once it's older than KEEP_DAYS
    @Test
    void iconsAndBannersShowAndOldLinesStillRead() throws Exception {
        Files.createDirectories(folder);
        Files.writeString(folder.resolve("2026-10-09.tsv"), "1\t" + B + "\tAnn\tB\teasy\t100\t90\n");     // saved before looks
        LeaderboardController lb = make(folder);
        lb.post(new LeaderboardController.Entry(A, "Miles D.", "2026-10-09", "medium", 90, 0, 0, null, null, null, "icon-gold-star", "<script>"), "1.1.1.1", DAY, 5);
        var board = lb.standings("2026-10-09", A);
        assertEquals(2, board.players());
        assertEquals("icon-gold-star", board.you().icon());
        assertEquals("", board.you().banner());
        assertEquals("", board.top().stream().filter(r -> r.name().equals("Ann B.")).findFirst().orElseThrow().icon());
        // changing your look rewrites only your own lines
        board = lb.look(new LeaderboardController.Look(A, "2026-10-09", "banner-lagoon-fade", "banner-boss-ocean"), "1.1.1.1", DAY, 6);
        assertEquals("", board.you().icon());                                        // an icon has to be an icon's id
        assertEquals("banner-boss-ocean", board.you().banner());
        assertTrue(Files.readString(folder.resolve("2026-10-09.tsv")).startsWith("1\t" + B + "\tAnn\tB\teasy\t100\t90"));
        assertEquals(1, lb.forget(A, "1.1.1.1", 7));
        assertEquals(1, lb.standings("2026-10-09", A).players());
    }

    @Test
    void theWeekAddsUpFromSunday() throws Exception {
        Files.createDirectories(folder);
        // 2026-10-04 is a Sunday; the Saturday before belongs to the week before
        Files.writeString(folder.resolve("2026-10-03.tsv"), "1\t" + A + "\tMiles\tD\teasy\t900\t90\n");
        Files.writeString(folder.resolve("2026-10-04.tsv"), "1\t" + A + "\tMiles\tD\teasy\t100\t90\n2\t" + B + "\tAnn\tB\teasy\t150\t90\n");
        Files.writeString(folder.resolve("2026-10-09.tsv"), "3\t" + A + "\tMiles\tD\thard\t120\t90\t\tbanner-lagoon-fade\n");
        LeaderboardController lb = make(folder);
        var week = lb.weekStandings(DAY, A);
        assertEquals("2026-10-04", week.date());
        assertEquals(2, week.players());
        assertEquals(220, week.you().points());
        assertEquals(1, week.you().rank());
        assertEquals(List.of("easy", "hard"), week.you().dailies());
        assertEquals("banner-lagoon-fade", week.you().banner());
    }

    @Test
    void oldDaysAreDeleted() throws Exception {
        LeaderboardController lb = make(folder);
        lb.post(entry(A, "Ann", "B", "easy", 90, 0, 0, null), "1.1.1.1", DAY, 0);
        assertEquals(0, lb.deleteDaysBefore(DAY));
        assertEquals(1, lb.deleteDaysBefore(DAY.plusDays(1)));
        assertEquals(0, lb.standings("2026-10-09", null).players());
    }

    @Test
    void offensiveNamesAreRefusedButRealNamesAreNot() throws Exception {
        LeaderboardController lb = make(folder);
        assertThrows(ResponseStatusException.class, () -> lb.post(entry(A, "Shitty", "Q", "easy", 90, 0, 0, null), "1.1.1.1", DAY, 0));
        lb.post(entry(A, "Cassie", "D", "easy", 90, 0, 0, null), "1.1.1.1", DAY, 0);              // contains a short blocked word: fine
        lb.post(entry(B, "Dickens", "W", "easy", 90, 0, 0, null), "1.1.1.1", DAY, 0);
        assertEquals(2, lb.standings("2026-10-09", null).players());
    }

    @Test
    void theServerWorksOutThePointsLikeScoreJs() {
        assertEquals(60, LeaderboardController.band(5));
        assertEquals(118, LeaderboardController.band(7), "a 7x7 band: 60 s x 49/25");
        assertEquals(194, LeaderboardController.band(9));
        assertEquals(21 * 5 + 90, LeaderboardController.points("easy", 5, 21, 59, 0, 0, 0, 1));
        assertEquals(21 * 8 + 80 - 2 - 5, LeaderboardController.points("medium", 5, 21, 61, 2, 1, 0, 1));
        assertEquals(21 * 10 + 50, LeaderboardController.points("hard", 5, 21, 4 * 60 + 59, 0, 0, 0, 1), "4-5 minutes: +50");
        assertEquals(21 * 10 + 10, LeaderboardController.points("hard", 5, 21, 8 * 60 + 59, 0, 0, 0, 1), "8-9 minutes: +10");
        assertEquals(21 * 10, LeaderboardController.points("hard", 5, 21, 9 * 60, 0, 0, 0, 1), "9 minutes and up: no bonus");
        assertEquals(40 * 8 + 90, LeaderboardController.points("challenge", 7, 40, 117, 0, 0, 0, 1));
        assertEquals(40 * 8 + 80, LeaderboardController.points("challenge", 7, 40, 118, 0, 0, 0, 1));
        assertEquals(21 * 8 + 150, LeaderboardController.points("boss", 5, 21, 999, 0, 0, 3, 1), "no time bonus for the boss");
        assertEquals(21 * 8 + 150 - 100, LeaderboardController.points("boss", 5, 21, 999, 0, 0, 3, 3), "two lost attempts first");
        assertEquals(0, LeaderboardController.points("easy", 5, 21, 5000, 100, 100, 0, 1), "never below 0");
    }

    @Test
    void theServerReadsTheGridOfTheRealDaily() throws Exception {
        assertEquals(List.of(5, 3), java.util.Arrays.stream(PuzzleStore.shapeOf("{\"size\":5,\"solution\":[\"AB.\",\".C.\"]}")).boxed().toList());
        // the first shipped daily: a 5x5 with some black squares
        int[] shape = PuzzleStore.dailyShape(folder, LocalDate.of(2026, 11, 8), "easy");
        if (shape != null) {
            assertEquals(5, shape[0]);
            assertTrue(shape[1] > 15 && shape[1] <= 25, "white squares: " + shape[1]);
        }
        assertNull(PuzzleStore.dailyShape(folder, LocalDate.of(2031, 1, 1), "easy"), "never makes a daily");
    }

    @Test
    void totalsAreRankedAndEachDailyCountsOnce() throws Exception {
        LeaderboardController lb = make(folder);
        lb.post(timed(lb, entry(A, "Miles", "D", "easy", 50, 0, 0, null)), "1.1.1.1", DAY, 0);        // 105 + 90 = 195
        lb.post(timed(lb, entry(A, "Miles", "D", "easy", 10, 0, 0, null)), "1.1.1.1", DAY, 1);        // a second Easy: ignored
        lb.post(timed(lb, entry(B, "Ana", "R", "hard", 50, 0, 0, null)), "2.2.2.2", DAY, 2);          // 210 + 90 = 300
        LeaderboardController.Board board = lb.post(entry(A, "Miles", "D", "boss", 400, 0, 0, 2), "1.1.1.1", DAY, 3);   // 195 + 168 + 100
        assertEquals(2, board.players());
        assertEquals("Miles D.", board.top().get(0).name());
        assertEquals(463, board.top().get(0).points());
        assertEquals(List.of("easy", "boss"), board.top().get(0).dailies());
        assertEquals(1, board.you().rank());
        assertEquals(2, lb.standings("2026-10-09", B).you().rank());
        assertNull(lb.standings("2026-10-09", "cccccccc-1111-2222-3333-444444444444").you());
        // saved to disk: a fresh controller (a server restart) sees the same board
        assertEquals(463, new LeaderboardController(folder).standings("2026-10-09", null).top().get(0).points());
    }

    @Test
    void removingANameFromTheFileTakesEffectAtOnce() throws Exception {
        LeaderboardController lb = make(folder);
        lb.post(entry(A, "Miles", "D", "easy", 50, 0, 0, null), "1.1.1.1", DAY, 0);
        lb.post(entry(B, "Ana", "R", "easy", 50, 0, 0, null), "2.2.2.2", DAY, 1);
        assertEquals(2, lb.standings("2026-10-09", null).players());
        Path file = folder.resolve("2026-10-09.tsv");
        java.nio.file.Files.write(file, java.nio.file.Files.readAllLines(file).subList(0, 1));     // a moderator deletes Ana's line
        assertEquals(1, lb.standings("2026-10-09", null).players());
        java.nio.file.Files.delete(file);
        assertEquals(0, lb.standings("2026-10-09", null).players());
    }

    @Test
    void theDailyBossKeepsYourBestAttempt() throws Exception {
        LeaderboardController lb = make(folder);
        lb.post(new LeaderboardController.Entry(A, "Miles D.", "2026-10-09", "boss", 200, 0, 0, 1, 2), "1.1.1.1", DAY, 0);    // 168 + 50 - 50 = 168
        lb.post(new LeaderboardController.Entry(A, "Miles D.", "2026-10-09", "boss", 200, 0, 0, 1, 3), "1.1.1.1", DAY, 1);    // 168 + 50 - 100 = 118: lower, ignored
        assertEquals(168, lb.standings("2026-10-09", A).you().points());
        lb.post(new LeaderboardController.Entry(A, "Miles D.", "2026-10-09", "boss", 200, 0, 0, 3, 3), "1.1.1.1", DAY, 2);    // 168 + 150 - 100 = 218: better
        LeaderboardController.Board b = lb.standings("2026-10-09", A);
        assertEquals(218, b.you().points());
        assertEquals(List.of("boss"), b.you().dailies());
        lb.post(timed(lb, entry(A, "Miles", "D", "easy", 50, 0, 0, null)), "1.1.1.1", DAY, 3);                                  // + 195
        assertEquals(413, lb.standings("2026-10-09", A).you().points());
    }

    @Test
    void solveTimesAreCheckedAgainstTheStartTicket() throws Exception {
        LeaderboardController lb = make(folder);
        long started = 1_000_000_000L;
        String ticket = lb.ticket(new LeaderboardController.Start("2026-10-09", "easy"), "1.1.1.1", DAY, started);
        assertTrue(lb.secondsSinceStart(ticket, DAY, "easy", started + 30_000) == 30);
        assertEquals(-1, lb.secondsSinceStart(ticket, DAY, "medium", started), "a ticket is for one daily");
        assertEquals(-1, lb.secondsSinceStart(ticket, DAY.plusDays(1), "easy", started), "and one day");
        assertEquals(-1, lb.secondsSinceStart(ticket.replace(Long.toString(started), Long.toString(started - 600_000)), DAY, "easy", started), "a moved start time breaks the signature");
        assertEquals(-1, lb.secondsSinceStart("1.2026-10-09.easy.00", DAY, "easy", started), "a made-up ticket");
        assertEquals(-1, lb.secondsSinceStart(null, DAY, "easy", started));
        // a server restart keeps the secret, so the ticket still works
        assertEquals(30, new LeaderboardController(folder).secondsSinceStart(ticket, DAY, "easy", started + 30_000));

        // 3 minutes after the start, claiming 10 minutes is impossible
        LeaderboardController.Entry slow = new LeaderboardController.Entry(A, "Miles D.", "2026-10-09", "easy", 600, 0, 0, null, null, ticket);
        assertThrows(ResponseStatusException.class, () -> lb.post(slow, "1.1.1.1", DAY, started + 180_000));
        // claiming 50 s after 3 minutes is fine (the clock stops while the page is hidden): full speed bonus
        LeaderboardController.Entry ok = new LeaderboardController.Entry(A, "Miles D.", "2026-10-09", "easy", 50, 0, 0, null, null, ticket);
        assertEquals(105 + 90, lb.post(ok, "1.1.1.1", DAY, started + 180_000).you().points());
        // no ticket: it counts, without the time bonus
        assertEquals(105, lb.post(entry(B, "Ann", "", "easy", 50, 0, 0, null), "2.2.2.2", DAY, started + 1000).you().points());
        assertThrows(ResponseStatusException.class, () -> lb.ticket(new LeaderboardController.Start("2026-10-09", "boss"), "1.1.1.1", DAY, started), "the Daily Boss needs no ticket");
    }

    @Test
    void badEntriesAreRefused() {
        LeaderboardController lb = make(folder);
        assertThrows(ResponseStatusException.class, () -> lb.post(entry("short", "Miles", "D", "easy", 50, 0, 0, null), "1", DAY, 0));
        assertThrows(ResponseStatusException.class, () -> lb.post(entry(A, "Miles", "D", "expert", 50, 0, 0, null), "1", DAY, 0));
        assertThrows(ResponseStatusException.class, () -> lb.post(entry(A, "Miles", "D", "easy", 0, 0, 0, null), "1", DAY, 0));
        assertThrows(ResponseStatusException.class, () -> lb.post(entry(A, "Miles", "D", "easy", 50, -1, 0, null), "1", DAY, 0));
        assertThrows(ResponseStatusException.class, () -> lb.post(entry(A, "Miles", "D", "boss", 50, 0, 0, 4), "1", DAY, 0));
        assertThrows(ResponseStatusException.class, () -> lb.post(new LeaderboardController.Entry(A, "Miles D.", "2026-10-20", "easy", 50, 0, 0, null, null), "1", DAY, 0));
    }

    @Test
    void onePersonCanOnlyPostSoOften() throws Exception {
        LeaderboardController lb = make(folder);
        for (int i = 0; i < 120; i++) lb.post(entry("player-" + "x".repeat(10) + i, "Miles", "D", "easy", 50, 0, 0, null), "9.9.9.9", DAY, i);
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> lb.post(entry(B, "Miles", "D", "easy", 50, 0, 0, null), "9.9.9.9", DAY, 30));
        assertEquals(429, e.getStatusCode().value());
    }

    @Test
    void everyResponseGetsTheSecurityHeadersAndBigPostsAreRefused() throws Exception {
        SecurityHeaders filter = new SecurityHeaders();
        MockHttpServletResponse page = new MockHttpServletResponse();
        filter.doFilter(new MockHttpServletRequest("GET", "/"), page, new MockFilterChain());
        assertTrue(page.getHeader("Content-Security-Policy").contains("script-src 'self'"));
        assertFalse(page.getHeader("Content-Security-Policy").contains("'unsafe-eval'"));      // (only WebAssembly may compile: 'wasm-unsafe-eval')
        assertEquals("nosniff", page.getHeader("X-Content-Type-Options"));
        assertEquals("DENY", page.getHeader("X-Frame-Options"));

        MockHttpServletRequest big = new MockHttpServletRequest("POST", "/api/report");
        big.setContent(new byte[SecurityHeaders.MAX_POST_BYTES + 1]);
        MockHttpServletResponse refused = new MockHttpServletResponse();
        filter.doFilter(big, refused, new MockFilterChain());
        assertEquals(413, refused.getStatus());

        MockHttpServletRequest small = new MockHttpServletRequest("POST", "/api/report");
        small.setContent("{}".getBytes());
        MockHttpServletResponse ok = new MockHttpServletResponse();
        filter.doFilter(small, ok, new MockFilterChain());
        assertEquals(200, ok.getStatus());
    }

    @Test
    void thePuzzleOfTheWeekHasItsOwnBoardEachWeek() throws java.io.IOException {
        LeaderboardController lb = new LeaderboardController(folder);
        lb.weeks = sunday -> new int[] { 11, 90 };
        LocalDate friday = LocalDate.of(2026, 10, 9);
        String sunday = "2026-10-04";
        long start = 1_000_000_000_000L;
        String ticket = lb.weeklyTicket(sunday, "1.1.1.1", friday, start);
        var entry = new LeaderboardController.Entry(A, "Miles D.", sunday, "weekly", 600, 2, 1, null, null, ticket);
        LeaderboardController.Board b = lb.weeklyPost(entry, "1.1.1.1", friday, start + 700_000);
        assertEquals(sunday, b.date());
        assertEquals(90 * 10 + 70 - 2 - 5, b.you().points());
        // the first solve counts, and the daily board is untouched
        lb.weeklyPost(new LeaderboardController.Entry(A, "Miles D.", sunday, "weekly", 61, 0, 0, null, null, ticket), "1.1.1.1", friday, start + 800_000);
        assertEquals(963, lb.weekBoard(LocalDate.parse(sunday), A).you().points());
        assertEquals(0, lb.standings("2026-10-09", A).players());
        // no ticket: no speed bonus; a time longer than the ticket's age is refused; a closed week is refused
        assertEquals(900, lb.weeklyPost(new LeaderboardController.Entry("bbbbbbbbbbbbbbbb", "Ann", sunday, "weekly", 600, 0, 0, null, null), "2", friday, start).you().points());
        assertThrows(ResponseStatusException.class, () -> lb.weeklyPost(new LeaderboardController.Entry("cccccccccccccccc", "Bo", sunday, "weekly", 9000, 0, 0, null, null, ticket), "3", friday, start + 700_000));
        assertThrows(ResponseStatusException.class, () -> lb.weeklyPost(new LeaderboardController.Entry(A, "Miles D.", "2026-09-27", "weekly", 600, 0, 0, null, null), "1", friday, start));
        // moderation, removal and clean-up reach the weekly files too
        assertEquals(1, lb.hide("w-" + sunday, "Ann"));
        assertEquals(1, lb.forget(A, "1.1.1.1", start));
        lb.weeklyPost(new LeaderboardController.Entry("bbbbbbbbbbbbbbbb", "Ann", sunday, "weekly", 600, 0, 0, null, null), "2", friday, start);
        assertEquals(1, lb.deleteDaysBefore(LocalDate.of(2026, 10, 5)));
        assertEquals(0, lb.weekBoard(LocalDate.parse(sunday), A).players());
    }

    @Test
    void everyShippedWeekHasAPuzzleOnASunday() throws java.io.IOException {
        for (LocalDate day = LocalDate.of(2026, 11, 29); !day.isAfter(LocalDate.of(2027, 6, 20)); day = day.plusDays(7)) {
            assertEquals(java.time.DayOfWeek.SUNDAY, day.getDayOfWeek());
            int[] shape = WeeklyController.shape(day);
            assertTrue(shape != null && shape[0] == 11 && shape[1] > 70, "no weekly puzzle for " + day);
        }
        String served = new WeeklyController(0).weekly("2026-12-04", LocalDate.of(2026, 12, 4));
        assertTrue(served.startsWith("{\"week\":\"2026-11-29\",") && served.contains("\"across\""));
    }
}
