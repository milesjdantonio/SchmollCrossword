package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

// The developer's daily email: it sends once the host sets a mail server and an address, and does nothing otherwise.
class DailyEmailTest {

    /** a mail sender that records what it was asked to send */
    private static class Recorder extends JavaMailSenderImpl {
        final List<SimpleMailMessage> sent = new ArrayList<>();
        boolean fail;

        @Override
        public void send(SimpleMailMessage... messages) {
            if (fail) throw new MailSendException("the mail server said no");
            sent.addAll(List.of(messages));
        }
    }

    private static ObjectProvider<JavaMailSender> provider(JavaMailSender sender) {
        DefaultListableBeanFactory factory = new DefaultListableBeanFactory();
        if (sender != null) factory.registerSingleton("mail", sender);
        return factory.getBeanProvider(JavaMailSender.class);
    }

    private static HealthReport health(Path folder) {
        DailyMaker maker = new DailyMaker(folder.resolve("daily"), 2, 10, (date, kind) -> {});
        return new HealthReport(maker, new ReportController(folder.resolve("reports.jsonl"), "a-long-test-key"),
                new LeaderboardController(folder.resolve("leaderboard"), "a-long-test-key"), new Traffic(folder.resolve("traffic.tsv"), 5),
                folder.resolve("player-history.tsv"));
    }

    @Test
    void saysWhatBrokeInPlayersBrowsers(@TempDir Path folder) {
        HealthReport health = health(folder);
        CrashController crashes = new CrashController(folder.resolve("crashes.tsv"), null);
        crashes.add(new CrashController.Sent("TypeError: x", "at a.js:1:1", "daily", "Chrome 143 Android"), "1.1.1.1", System.currentTimeMillis());
        health.watch(crashes);
        assertTrue(health.text(java.time.LocalDate.now()).contains("1x TypeError: x (daily, Chrome 143 Android)"));
    }

    @Test
    void warnsBeforeTheDailiesRunOut() {
        assertEquals("", HealthReport.stockWarning(21, false));
        assertEquals("WARNING, 20 days of dailies left: ", HealthReport.stockWarning(20, false));
        assertEquals("WARNING, 1 day of dailies left: ", HealthReport.stockWarning(1, false));
        // making its own, a week ahead is normal
        assertEquals("", HealthReport.stockWarning(8, true));
        assertEquals("WARNING, 2 days of dailies left: ", HealthReport.stockWarning(2, true));
    }

    @Test
    void sendsTheSummaryToTheAddress(@TempDir Path folder) {
        Recorder mail = new Recorder();
        new DailyEmail(provider(mail), health(folder), " me@example.com ", "game@example.com").send();
        assertEquals(1, mail.sent.size());
        SimpleMailMessage m = mail.sent.get(0);
        assertEquals("me@example.com", m.getTo()[0], "the address is trimmed");
        assertEquals("game@example.com", m.getFrom());
        assertTrue(m.getSubject().startsWith("Schmoll Crossword: ") && m.getSubject().contains("daily summary for "), m.getSubject());      // (a warning may come first)
        assertTrue(m.getText() != null && !m.getText().isBlank());
    }

    @Test
    void doesNothingWithoutAnAddressOrAMailServer(@TempDir Path folder) {
        Recorder mail = new Recorder();
        new DailyEmail(provider(mail), health(folder), "", "").send();
        new DailyEmail(provider(mail), health(folder), null, null).send();
        assertTrue(mail.sent.isEmpty(), "no address: nothing is sent");
        new DailyEmail(provider(null), health(folder), "me@example.com", "").send();
    }

    @Test
    void aFailedSendNeverThrows(@TempDir Path folder) {
        Recorder mail = new Recorder();
        mail.fail = true;
        new DailyEmail(provider(mail), health(folder), "me@example.com", "").send();
        assertTrue(mail.sent.isEmpty());
    }
}
