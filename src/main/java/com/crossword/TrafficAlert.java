package com.crossword;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Locale;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/*
 * Emails the developer when the month's downloads (Traffic) pass 50%, 80% and 100% of TRAFFIC_LIMIT_GB, and again at
 * every further 100%, because past the limit the host charges for each gigabyte. Each step is sent once a month; the
 * last one sent is kept next to the counts, so a restart doesn't send it again. A failed send is tried again next time.
 */
@Component
public class TrafficAlert {

    private static final Logger LOG = LoggerFactory.getLogger(TrafficAlert.class);

    private final Traffic traffic;
    private final ObjectProvider<JavaMailSender> mail;
    private final String to;
    private final String from;
    private final Path sentFile;

    @Autowired
    public TrafficAlert(Traffic traffic, ObjectProvider<JavaMailSender> mail, @Value("${schmoll.email.to:}") String to,
                        @Value("${schmoll.email.from:}") String from) {
        this(traffic, mail, to, from, Traffic.FILE.resolveSibling("traffic-warned.txt"));
    }

    TrafficAlert(Traffic traffic, ObjectProvider<JavaMailSender> mail, String to, String from, Path sentFile) {
        this.traffic = traffic;
        this.mail = mail;
        this.to = to == null ? "" : to.trim();
        this.from = from == null ? "" : from.trim();
        this.sentFile = sentFile;
    }

    // The highest step a percentage has passed: 0, 50, 80, 100, 200, 300...
    static int step(int percent) {
        if (percent >= 100) return percent / 100 * 100;
        return percent >= 80 ? 80 : percent >= 50 ? 50 : 0;
    }

    @Scheduled(initialDelayString = "PT4M", fixedDelayString = "PT15M")
    public void check() {
        check(LocalDate.now());
    }

    void check(LocalDate today) {
        JavaMailSender sender = mail.getIfAvailable();
        if (sender == null || to.isEmpty()) return;
        int percent = traffic.percent(today), step = step(percent);
        String month = YearMonth.from(today).toString();
        if (step == 0 || step <= sent(month)) return;
        try {
            SimpleMailMessage m = new SimpleMailMessage();
            m.setTo(to);
            if (!from.isEmpty()) m.setFrom(from);
            m.setSubject("Schmoll Crossword WARNING: about " + percent + "% of this month's traffic used");
            m.setText(text(today));
            sender.send(m);
            PuzzleStore.save(sentFile, month + " " + step);
            LOG.info("Traffic warning emailed ({}%)", percent);
        } catch (Exception e) {
            LOG.warn("Couldn't send the traffic warning ({})", e.getMessage());
        }
    }

    private int sent(String month) {
        try {
            String[] p = Files.exists(sentFile) ? Files.readString(sentFile).trim().split(" ") : new String[0];
            return p.length == 2 && p[0].equals(month) ? Integer.parseInt(p[1]) : 0;
        } catch (IOException | NumberFormatException e) {
            return 0;
        }
    }

    String text(LocalDate today) {
        double used = traffic.usedGb(today), limit = traffic.limitGb(), projected = traffic.projectedGb(today);
        Traffic.Day now = traffic.day(today), before = traffic.day(today.minusDays(1));
        StringBuilder b = new StringBuilder();
        b.append(String.format(Locale.US, "Players have downloaded about %.1f GB this month, out of the %.0f GB set as the limit.%n", used, limit));
        b.append(String.format(Locale.US, "At this week's pace the month ends at about %.1f GB.%n%n", projected));
        b.append("Visits: ").append(now.visits).append(" so far today, ").append(before.visits).append(" yesterday\n");
        Map<String, Long> from = traffic.sources(today, 7);
        if (!from.isEmpty()) b.append("From, last 7 days: ").append(list(from)).append("\n");
        b.append("\nWhat to do\n");
        b.append("1. Open the host's Billing page: it has the exact number and what more traffic costs. This email is an estimate.\n");
        b.append("2. With no payment method there, the host can switch the site off until next month once the included amount runs out.\n");
        b.append("3. If the plan includes a different amount, set TRAFFIC_LIMIT_GB on the server to match it.\n");
        return b.toString();
    }

    static String list(Map<String, Long> from) {
        StringBuilder b = new StringBuilder();
        from.forEach((k, v) -> b.append(b.isEmpty() ? "" : ", ").append(k).append(" ").append(v));
        return b.toString();
    }
}
