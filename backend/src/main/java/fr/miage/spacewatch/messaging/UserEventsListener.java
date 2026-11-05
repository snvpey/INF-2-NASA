package fr.miage.spacewatch.messaging;

import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jms.annotation.JmsListener;
import org.springframework.stereotype.Service;

import fr.miage.spacewatch.audit.AuditLogEntity;
import fr.miage.spacewatch.audit.AuditLogRepository;
import fr.miage.spacewatch.notification.NotificationService;
import tools.jackson.databind.ObjectMapper;

/**
 * Consomme la queue {@code user.events} : journalise l'événement et crée la notification de bienvenue.
 *
 * <p>Pattern : Event-driven Consumer, avec un Message Filter (un {@code eventType} différent
 * de {@code USER_CREATED} est ignoré). Un délai configurable rend l'asynchronisme visible en démo
 * (la réponse 201 de POST /users arrive avant la notification).
 */
@Service
public class UserEventsListener {

    private static final Logger log = LoggerFactory.getLogger(UserEventsListener.class);

    private final AuditLogRepository auditLogRepository;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;
    private final long consumerDelayMs;

    public UserEventsListener(AuditLogRepository auditLogRepository, NotificationService notificationService,
                               ObjectMapper objectMapper,
                               @Value("${spacewatch.demo.consumer-delay-ms:2000}") long consumerDelayMs) {
        this.auditLogRepository = auditLogRepository;
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
        this.consumerDelayMs = consumerDelayMs;
    }

    @JmsListener(destination = JmsConfig.USER_EVENTS_QUEUE)
    public void onMessage(UserCreatedEvent event) {
        // Message Filter : seul USER_CREATED nous intéresse, un autre eventType est ignoré.
        if (!UserCreatedEvent.USER_CREATED.equals(event.eventType())) {
            log.info("[JMS] Message Filter : événement ignoré, eventType={}", event.eventType());
            return;
        }

        sleepForDemo();

        Instant processedAt = Instant.now();
        auditLogRepository.save(new AuditLogEntity(
                event.eventType(), objectMapper.writeValueAsString(event), event.userId(),
                event.occurredAt(), processedAt));

        String title = event.apodTitle() != null ? event.apodTitle() : "indisponible";
        notificationService.create(event.userId(), "Bienvenue " + event.name() + " ! Photo du jour : " + title);
    }

    private void sleepForDemo() {
        if (consumerDelayMs <= 0) return;
        try {
            Thread.sleep(consumerDelayMs);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }
}
