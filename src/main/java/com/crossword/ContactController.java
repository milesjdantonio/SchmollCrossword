package com.crossword;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpServletRequest;

/*
 * ===== Contact =====
 *
 * The Contact page's form (Settings > Help & Legal > Contact): a topic, a message and, only if the player wants an
 * answer, an email address. Each message becomes one line of JSON at the end of messages.jsonl, next to the reports,
 * and is shown on the admin page. If the host has set a mail server (see DailyEmail) it's emailed to the developer
 * too, with the player's address as the one a reply goes to.
 *
 * Messages are deleted after KEEP_DAYS days. No IP addresses are saved.
 */
@RestController
public class ContactController {

    private static final Logger LOG = LoggerFactory.getLogger(ContactController.class);

    static final Path MESSAGES_FILE = Path.of(System.getenv().getOrDefault("PUZZLE_DIR", "puzzles"), "messages.jsonl");
    static final int MAX_MESSAGE = 2000;          // characters
    static final int MAX_EMAIL = 120;
    static final int KEEP_DAYS = 365;
    static final List<String> TOPICS = List.of("question", "idea", "bug", "privacy", "copyright", "other");
    // One plain address and nothing else: no spaces, line breaks, commas or names, so it can't add anyone to an email
    static final Pattern EMAIL = Pattern.compile("^[A-Za-z0-9._%+\\-]+@[A-Za-z0-9\\-]+(\\.[A-Za-z0-9\\-]+)+$");
    private static final Pattern TIME = Pattern.compile("^\\{\"time\":\"([^\"]+)\"");

    public record Message(String topic, String message, String email) {}

    private final Path file;
    private final String key;
    private final ObjectProvider<JavaMailSender> mail;
    private final String to;
    private final String from;
    private final RateLimiter limiter = new RateLimiter(5, 300);     // per person per hour, everyone per day

    @Autowired
    public ContactController(ObjectProvider<JavaMailSender> mail, @Value("${schmoll.email.to:}") String to,
                             @Value("${schmoll.email.from:}") String from) {
        this(MESSAGES_FILE, AdminKey.configured(), mail, to, from);
    }

    // The tests use this one, with a temporary file, their own key and a pretend mail server
    ContactController(Path file, String key, ObjectProvider<JavaMailSender> mail, String to, String from) {
        this.file = file;
        this.key = key;
        this.mail = mail;
        this.to = to == null ? "" : to.trim();
        this.from = from == null ? "" : from.trim();
    }

    @PostMapping(value = "/api/contact", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public String contact(@RequestBody Message message, HttpServletRequest request) throws IOException {
        Message saved = save(message, request.getRemoteAddr(), System.currentTimeMillis());
        CompletableFuture.runAsync(() -> send(saved));      // the player doesn't wait for the mail server
        return "{\"saved\":true}";
    }

    // Checks and saves a message; gives back what was saved
    Message save(Message m, String person, long nowMillis) throws IOException {
        if (m == null || m.message() == null || m.message().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "a message is needed");
        }
        String topic = m.topic() == null || m.topic().isBlank() ? "other" : m.topic();
        if (!TOPICS.contains(topic)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "unknown topic");
        if (m.message().length() > MAX_MESSAGE) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "that message is too long");
        String email = m.email() == null ? "" : m.email().trim();
        if (!email.isEmpty() && (email.length() > MAX_EMAIL || !EMAIL.matcher(email).matches())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "that email address doesn't look right");
        }
        if (!limiter.allow(person, nowMillis)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "too many messages, try again later");
        }
        Message clean = new Message(topic, ReportController.clean(m.message(), MAX_MESSAGE), email);
        String line = "{\"time\":" + Puzzle.quote(Instant.ofEpochMilli(nowMillis).toString())
                + ",\"topic\":" + Puzzle.quote(clean.topic())
                + ",\"email\":" + Puzzle.quote(clean.email())
                + ",\"message\":" + Puzzle.quote(clean.message()) + "}\n";
        synchronized (this) {
            Files.createDirectories(file.toAbsolutePath().getParent());
            Files.writeString(file, line, StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        }
        return clean;
    }

    // Emails a saved message to the developer, if a mail server is set. A failed send is logged; the message stays saved.
    void send(Message m) {
        JavaMailSender sender = mail.getIfAvailable();
        if (sender == null || to.isEmpty()) return;
        try {
            SimpleMailMessage out = new SimpleMailMessage();
            out.setTo(to);
            if (!from.isEmpty()) out.setFrom(from);
            if (!m.email().isEmpty()) out.setReplyTo(m.email());
            out.setSubject("Schmoll Crossword: a message (" + m.topic() + ")");
            out.setText(m.message() + "\n\n--\n" + (m.email().isEmpty() ? "No reply address was given." : "Reply to: " + m.email()));
            sender.send(out);
        } catch (Exception e) {
            LOG.warn("Couldn't email a contact message ({})", e.getClass().getSimpleName());
        }
    }

    @Scheduled(initialDelayString = "PT3M", fixedDelayString = "PT24H")
    public void tidy() {
        try {
            forgetOld(System.currentTimeMillis());
        } catch (IOException e) {
            LOG.warn("Couldn't tidy the contact messages ({})", e.getMessage());
        }
    }

    // Deletes messages older than KEEP_DAYS; gives back how many went
    synchronized int forgetOld(long nowMillis) throws IOException {
        if (!Files.exists(file)) return 0;
        Instant oldest = Instant.ofEpochMilli(nowMillis).minus(Duration.ofDays(KEEP_DAYS));
        List<String> kept = new ArrayList<>();
        int gone = 0;
        for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
            if (line.isBlank()) continue;
            Matcher time = TIME.matcher(line);
            if (time.find() && Instant.parse(time.group(1)).isBefore(oldest)) gone++;
            else kept.add(line);
        }
        if (gone > 0) {
            Path next = file.resolveSibling(file.getFileName() + ".new");
            Files.writeString(next, kept.isEmpty() ? "" : String.join("\n", kept) + "\n", StandardCharsets.UTF_8);
            Files.move(next, file, StandardCopyOption.REPLACE_EXISTING);
        }
        return gone;
    }

    // Every message (one JSON object per line), only with the admin key
    @GetMapping(value = "/api/admin/messages", produces = MediaType.TEXT_PLAIN_VALUE)
    public String messages(@RequestHeader(value = "X-Admin-Key", required = false) String key) throws IOException {
        AdminKey.require(this.key, key);
        return Files.exists(file) ? Files.readString(file, StandardCharsets.UTF_8) : "";
    }
}
