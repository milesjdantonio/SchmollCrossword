package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.mail.autoconfigure.MailSenderAutoConfiguration;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

class MailPortTest {

    private final ApplicationContextRunner app = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer())
            .withConfiguration(AutoConfigurations.of(MailSenderAutoConfiguration.class));

    @Test
    void mailGoesOutOnPort587UnlessTheHostSaysOtherwise() {
        app.withPropertyValues("spring.mail.host=smtp.example.com").run(c ->
                assertEquals(587, ((JavaMailSenderImpl) c.getBean(JavaMailSender.class)).getPort()));
        app.withPropertyValues("spring.mail.host=smtp.example.com", "spring.mail.port=2525").run(c ->
                assertEquals(2525, ((JavaMailSenderImpl) c.getBean(JavaMailSender.class)).getPort()));
    }

    @Test
    void noMailServerMeansNoSender() {
        app.run(c -> assertEquals(0, c.getBeanNamesForType(JavaMailSender.class).length));
    }
}
