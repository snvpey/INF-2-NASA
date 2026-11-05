package fr.miage.spacewatch.messaging;

import java.time.Duration;
import java.util.List;

import fr.miage.spacewatch.audit.AuditLogEntity;
import fr.miage.spacewatch.audit.AuditLogRepository;
import fr.miage.spacewatch.user.UserEntity;
import fr.miage.spacewatch.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

// Le @JmsListener de SCRUM-33 consomme désormais la queue user.events avant qu'on ait pu la lire
// nous-mêmes : on vérifie la publication via la ligne d'audit qu'il écrit, pas via la queue.
@SpringBootTest
class UserEventPublisherTest {

    @Autowired
    private UserEventPublisher publisher;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Test
    void mapper_copieLesDonneesDeLUtilisateur() {
        UserEntity user = userRepository.save(new UserEntity("Ada", "ada-mapper@test.fr"));

        UserCreatedEvent event = UserEventMapper.toCreatedEvent(user);

        assertThat(event.eventType()).isEqualTo("USER_CREATED");
        assertThat(event.userId()).isEqualTo(user.getId());
        assertThat(event.name()).isEqualTo("Ada");
        assertThat(event.email()).isEqualTo("ada-mapper@test.fr");
        assertThat(event.occurredAt()).isEqualTo(user.getCreatedAt());
        assertThat(event.apodTitle()).isNull();
    }

    @Test
    void publish_envoieLEvenementSurUserEvents() throws InterruptedException {
        UserEntity user = userRepository.save(new UserEntity("Grace", "grace-publish@test.fr"));
        UserCreatedEvent event = UserEventMapper.toCreatedEvent(user);

        publisher.publish(event);

        AuditLogEntity audit = attendreAuditDe(user.getId());
        assertThat(audit.getEventType()).isEqualTo("USER_CREATED");
    }

    private AuditLogEntity attendreAuditDe(Long userId) throws InterruptedException {
        Duration timeout = Duration.ofSeconds(5);
        long deadline = System.nanoTime() + timeout.toNanos();
        while (System.nanoTime() < deadline) {
            List<AuditLogEntity> trouve = auditLogRepository.findAllByOrderByOccurredAtDesc().stream()
                    .filter(a -> a.getUserId().equals(userId))
                    .toList();
            if (!trouve.isEmpty()) return trouve.getFirst();
            Thread.sleep(50);
        }
        throw new AssertionError("Aucune ligne d'audit pour userId=" + userId + " après " + timeout);
    }
}
