package fr.miage.spacewatch.messaging;

import java.time.Instant;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.jms.annotation.JmsListener;
import org.springframework.jms.core.JmsTemplate;

import static org.assertj.core.api.Assertions.assertThat;

// Un record envoyé sur la queue revient désérialisé dans un listener de test.
@SpringBootTest
@Import(JmsConfigTest.TestListener.class)
class JmsConfigTest {

    private static final String TEST_QUEUE = "test.jms-config";

    record Ping(String message, Instant sentAt) {}

    @TestConfiguration
    static class TestListener {
        static final BlockingQueue<Ping> received = new LinkedBlockingQueue<>();

        @JmsListener(destination = TEST_QUEUE)
        void onPing(Ping ping) {
            received.add(ping);
        }
    }

    @Autowired
    private JmsTemplate jmsTemplate;

    @Test
    void recordEnvoye_estRecuDeserialise() throws InterruptedException {
        Ping sent = new Ping("bonjour", Instant.parse("2026-10-31T12:00:00Z"));

        jmsTemplate.convertAndSend(TEST_QUEUE, sent);

        assertThat(TestListener.received.poll(5, TimeUnit.SECONDS)).isEqualTo(sent);
    }
}
