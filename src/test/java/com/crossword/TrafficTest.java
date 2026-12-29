package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

// Visits are counted as plain totals, and the developer is warned once at each step of the month's traffic.
class TrafficTest {

    private final LocalDate day = LocalDate.now().withDayOfMonth(10);
    private int person;

    private static class Recorder extends JavaMailSenderImpl {
        final List<SimpleMailMessage> sent = new ArrayList<>();
        boolean fail;

        @Override
        public void send(SimpleMailMessage... messages) {
            if (fail) throw new MailSendException("no");
            sent.addAll(List.of(messages));
        }
    }

    private static ObjectProvider<JavaMailSender> provider(JavaMailSender sender) {
        DefaultListableBeanFactory factory = new DefaultListableBeanFactory();
        factory.registerSingleton("mail", sender);
        return factory.getBeanProvider(JavaMailSender.class);
    }

    private void visit(Traffic t, LocalDate on, String from, boolean first, int kb) {
        assertTrue(t.count(new Traffic.Report(true, first, from, kb), "10.0.0." + (person++ % 250), on, 0));
    }

    @Test
    void countsVisitsAndWhereTheyCameFrom(@TempDir Path folder) throws IOException {
        Path file = folder.resolve("traffic.tsv");
        Traffic t = new Traffic(file, 5);
        visit(t, day, "reddit", true, 8000);
        visit(t, day, "reddit", false, 100);
        visit(t, day, null, false, 100);
        visit(t, day, "<script>alert(1)</script>", true, 100);
        t.count(new Traffic.Report(false, null, null, 500), "10.1.1.1", day, 0);
        assertEquals(4, t.day(day).visits, "more downloads aren't another visit");
        assertEquals(2, t.day(day).first);
        assertEquals(8800, t.day(day).kb);
        assertEquals(Map.of("reddit", 2L, "direct", 1L, "other", 1L), t.sources(day, 7));
        assertEquals("reddit", t.sources(day, 7).keySet().iterator().next(), "most first");
        t.save();
        String saved = Files.readString(file);
        assertFalse(saved.contains("10.0.0.") || saved.contains("script"), saved);
        Traffic again = new Traffic(file, 5);
        assertEquals(4, again.day(day).visits, "the counts survive a restart");
        assertEquals(8800, again.day(day).kb);
        assertEquals(2, again.sources(day, 7).get("reddit"));
    }

    @Test
    void oneReportCanOnlyAddSoMuchAndAFloodIsRefused(@TempDir Path folder) {
        Traffic t = new Traffic(folder.resolve("t.tsv"), 5);
        t.count(new Traffic.Report(null, null, null, Integer.MAX_VALUE), "1.1.1.1", day, 0);
        t.count(new Traffic.Report(null, null, null, -5000), "1.1.1.1", day, 0);
        assertEquals(Traffic.MAX_KB, t.day(day).kb);
        for (int i = 0; i < 298; i++) assertTrue(t.count(new Traffic.Report(true, null, null, 0), "1.1.1.1", day, 0));
        assertFalse(t.count(new Traffic.Report(true, null, null, 0), "1.1.1.1", day, 0));
        assertEquals(298, t.day(day).visits);
    }

    @Test
    void theMonthIsAddedUpOnItsOwn(@TempDir Path folder) {
        Traffic t = new Traffic(folder.resolve("t.tsv"), 1);
        visit(t, day.withDayOfMonth(1).minusDays(1), null, false, 20_000);
        for (int i = 0; i < 20; i++) visit(t, day, null, false, 20_000);
        assertEquals(0.5, t.usedGb(day), 1e-9, "0.4 GB and the margin, without last month's");
        assertEquals(50, t.percent(day));
        assertEquals(0.5 + 0.5 / 7 * (day.lengthOfMonth() - 10), t.projectedGb(day), 1e-9);
        assertEquals(0, new Traffic(folder.resolve("none.tsv"), 0).percent(day), "no limit set: never a warning");
    }

    @Test
    void eachStepIsEmailedOnceAMonth(@TempDir Path folder) {
        Traffic t = new Traffic(folder.resolve("t.tsv"), 1);
        Recorder mail = new Recorder();
        Path sent = folder.resolve("warned.txt");
        TrafficAlert alert = new TrafficAlert(t, provider(mail), "me@example.com", "", sent);
        alert.check(day);
        assertEquals(0, mail.sent.size(), "nothing used yet");
        for (int i = 0; i < 20; i++) visit(t, day, "hn", true, 20_000);
        mail.fail = true;
        alert.check(day);
        mail.fail = false;
        alert.check(day);
        alert.check(day);
        assertEquals(1, mail.sent.size(), "a failed send is tried again, a sent one isn't repeated");
        assertTrue(mail.sent.get(0).getSubject().contains("WARNING: about 50%"), mail.sent.get(0).getSubject());
        assertTrue(mail.sent.get(0).getText().contains("hn 20"));
        for (int i = 0; i < 20; i++) visit(t, day, "hn", true, 20_000);
        new TrafficAlert(t, provider(mail), "me@example.com", "", sent).check(day);
        assertEquals(2, mail.sent.size(), "straight to 100%, also after a restart");
        LocalDate next = day.plusMonths(1);
        for (int i = 0; i < 20; i++) visit(t, next, null, false, 20_000);
        alert.check(next);
        assertEquals(3, mail.sent.size(), "a new month starts again");
        new TrafficAlert(t, provider(mail), "", "", folder.resolve("x")).check(day);
        assertEquals(3, mail.sent.size(), "no address: nothing is sent");
    }

    @Test
    void theSteps() {
        int[][] want = { { 0, 0 }, { 49, 0 }, { 50, 50 }, { 79, 50 }, { 80, 80 }, { 99, 80 }, { 100, 100 }, { 199, 100 }, { 250, 200 } };
        for (int[] w : want) assertEquals(w[1], TrafficAlert.step(w[0]), w[0] + "%");
    }
}
