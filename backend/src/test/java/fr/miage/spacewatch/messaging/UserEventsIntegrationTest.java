package fr.miage.spacewatch.messaging;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import fr.miage.spacewatch.audit.AuditLogEntity;
import fr.miage.spacewatch.audit.AuditLogRepository;
import fr.miage.spacewatch.nasa.NasaApod;
import fr.miage.spacewatch.nasa.NasaClient;
import fr.miage.spacewatch.notification.NotificationEntity;
import fr.miage.spacewatch.notification.NotificationRepository;
import fr.miage.spacewatch.user.UserRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// SCRUM-33/34 bout en bout : POST /users -> événement JMS -> UserEventsListener -> AuditLog + Notification.
// NasaClient est mocké pour que l'enrichissement (SCRUM-32) ne fasse aucun vrai appel réseau.
@SpringBootTest
@AutoConfigureMockMvc
class UserEventsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @MockitoBean
    private NasaClient nasaClient;

    @Test
    void creerUnUtilisateur_ecritLAuditEtLaNotificationApresLaReponse201() throws Exception {
        when(nasaClient.getApod(any())).thenReturn(new NasaApod(
                java.time.LocalDate.now(), "Nebuleuse", "...", "https://apod.nasa.gov/a.jpg", null, "image", null));

        String email = "user-" + UUID.randomUUID() + "@example.com";
        String response = mockMvc.perform(post("/users").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Ada\",\"email\":\"" + email + "\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        // La réponse 201 est déjà en main : la ligne d'audit, elle, n'arrive qu'après (consumer asynchrone).
        Long userId = Long.valueOf(response.replaceAll(".*\"id\":(\\d+).*", "$1"));

        AuditLogEntity audit = attendre(() -> auditLogRepository.findAllByOrderByOccurredAtDesc().stream()
                .filter(a -> a.getUserId().equals(userId)).findFirst().orElse(null));
        assertThat(audit.getEventType()).isEqualTo("USER_CREATED");

        List<NotificationEntity> notifications = attendre(() -> {
            List<NotificationEntity> found = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
            return found.isEmpty() ? null : found;
        });
        assertThat(notifications.getFirst().getMessage()).contains("Bienvenue Ada", "Nebuleuse");

        userRepository.deleteById(userId);
    }

    private <T> T attendre(java.util.function.Supplier<T> lecture) throws InterruptedException {
        Duration timeout = Duration.ofSeconds(5);
        long deadline = System.nanoTime() + timeout.toNanos();
        while (System.nanoTime() < deadline) {
            T value = lecture.get();
            if (value != null) return value;
            Thread.sleep(50);
        }
        throw new AssertionError("Condition non atteinte après " + timeout);
    }
}
