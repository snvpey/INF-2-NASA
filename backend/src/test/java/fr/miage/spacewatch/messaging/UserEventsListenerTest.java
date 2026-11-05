package fr.miage.spacewatch.messaging;

import java.time.Instant;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import fr.miage.spacewatch.audit.AuditLogEntity;
import fr.miage.spacewatch.audit.AuditLogRepository;
import fr.miage.spacewatch.notification.NotificationService;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

// SCRUM-33 : test unitaire du consumer (pas de contexte Spring, pas de vraie queue JMS).
class UserEventsListenerTest {

    private final AuditLogRepository auditLogRepository = mock(AuditLogRepository.class);
    private final NotificationService notificationService = mock(NotificationService.class);
    private final UserEventsListener listener = new UserEventsListener(
            auditLogRepository, notificationService, new ObjectMapper(), 0);

    @Test
    void eventTypeDifferentDeUserCreated_estIgnore() {
        UserCreatedEvent autre = new UserCreatedEvent("AUTRE_EVENT", 1L, "Ada", "ada@test.fr", Instant.now(), null);

        listener.onMessage(autre);

        verifyNoInteractions(auditLogRepository, notificationService);
    }

    @Test
    void userCreated_ecritLAuditEtCreeLaNotification() {
        Instant occurredAt = Instant.parse("2026-11-05T10:00:00Z");
        UserCreatedEvent event = new UserCreatedEvent(
                UserCreatedEvent.USER_CREATED, 42L, "Ada", "ada@test.fr", occurredAt, "Nebuleuse");

        listener.onMessage(event);

        ArgumentCaptor<AuditLogEntity> auditCaptor = ArgumentCaptor.forClass(AuditLogEntity.class);
        verify(auditLogRepository).save(auditCaptor.capture());
        AuditLogEntity audit = auditCaptor.getValue();
        assertThat(audit.getEventType()).isEqualTo("USER_CREATED");
        assertThat(audit.getUserId()).isEqualTo(42L);
        assertThat(audit.getOccurredAt()).isEqualTo(occurredAt);
        assertThat(audit.getPayload()).contains("Ada", "USER_CREATED");

        verify(notificationService).create(42L, "Bienvenue Ada ! Photo du jour : Nebuleuse");
    }

    @Test
    void apodTitleNull_donneUnMessageAvecIndisponible() {
        UserCreatedEvent event = new UserCreatedEvent(
                UserCreatedEvent.USER_CREATED, 7L, "Bob", "bob@test.fr", Instant.now(), null);

        listener.onMessage(event);

        verify(notificationService).create(7L, "Bienvenue Bob ! Photo du jour : indisponible");
    }
}
