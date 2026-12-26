package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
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
import org.springframework.web.server.ResponseStatusException;

import com.crossword.ContactController.Message;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

// The Contact form: checked, saved as one JSON line, emailed when a mail server is set, and deleted after a year
class ContactControllerTest {

    private static final long DAY = 86_400_000L;

    @TempDir
    Path folder;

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
        if (sender != null) factory.registerSingleton("mail", sender);
        return factory.getBeanProvider(JavaMailSender.class);
    }

    private ContactController controller(JavaMailSender sender) {
        return new ContactController(folder.resolve("messages.jsonl"), "secret", provider(sender), "me@example.com", "");
    }

    @Test
    void aMessageIsSavedAndOnlyReadWithTheKey() throws Exception {
        ContactController c = controller(null);
        c.save(new Message("idea", "Add \"cryptic\" clues\r\nplease", " ada@example.com "), "1.2.3.4", 0);
        c.save(new Message(null, "Hi <script>", null), "1.2.3.4", 1);
        List<String> lines = Files.readAllLines(folder.resolve("messages.jsonl"));
        assertEquals(2, lines.size());
        JsonNode first = new ObjectMapper().readTree(lines.get(0));
        assertEquals("idea", first.get("topic").asText());
        assertEquals("ada@example.com", first.get("email").asText());
        assertEquals("Add \"cryptic\" clues \nplease", first.get("message").asText());
        assertEquals("other", new ObjectMapper().readTree(lines.get(1)).get("topic").asText());
        assertFalse(String.join("", lines).contains("1.2.3.4"));
        assertTrue(c.messages("secret").contains("cryptic"));
        assertThrows(ResponseStatusException.class, () -> c.messages("wrong"));
    }

    @Test
    void badMessagesAreRejected() {
        ContactController c = controller(null);
        for (Message bad : List.of(new Message("idea", " ", null), new Message("spam", "hi", null), new Message("idea", "x".repeat(2001), null),
                new Message("idea", "hi", "not an address"), new Message("idea", "hi", "a@b"), new Message("idea", "hi", "a@b.com\nBcc: c@d.com"),
                new Message("idea", "hi", "a@b.com,c@d.com"), new Message("idea", "hi", "a".repeat(120) + "@b.com"))) {
            assertThrows(ResponseStatusException.class, () -> c.save(bad, "a", 0), String.valueOf(bad));
        }
    }

    @Test
    void fiveAnHourEach() throws Exception {
        ContactController c = controller(null);
        for (int i = 0; i < 5; i++) c.save(new Message("bug", "m" + i, null), "a", i);
        assertThrows(ResponseStatusException.class, () -> c.save(new Message("bug", "one more", null), "a", 6));
        c.save(new Message("bug", "someone else", null), "b", 7);
    }

    @Test
    void itsEmailedWithTheReplyAddress() {
        Recorder mail = new Recorder();
        ContactController c = controller(mail);
        c.send(new Message("privacy", "Delete me", "ada@example.com"));
        c.send(new Message("idea", "No reply needed", ""));
        assertEquals("ada@example.com", mail.sent.get(0).getReplyTo());
        assertTrue(mail.sent.get(0).getText().contains("Delete me"));
        assertEquals(null, mail.sent.get(1).getReplyTo());
        mail.fail = true;
        c.send(new Message("idea", "x", ""));               // a mail server that's down never reaches the player
        controller(null).send(new Message("idea", "x", ""));
    }

    @Test
    void messagesAreDeletedAfterAYear() throws Exception {
        ContactController c = controller(null);
        c.save(new Message("idea", "old", null), "a", 0);
        c.save(new Message("idea", "new", null), "a", 200 * DAY);
        assertEquals(0, c.forgetOld(365 * DAY));
        assertEquals(1, c.forgetOld(366 * DAY));
        assertEquals(1, Files.readAllLines(folder.resolve("messages.jsonl")).size());
        assertTrue(c.messages("secret").contains("\"new\""));
        assertEquals(0, new ContactController(folder.resolve("none.jsonl"), null, provider(null), "", "").forgetOld(0));
    }
}
