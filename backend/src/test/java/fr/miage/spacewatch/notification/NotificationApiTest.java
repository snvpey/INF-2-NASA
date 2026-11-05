package fr.miage.spacewatch.notification;

import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import fr.miage.spacewatch.user.UserEntity;
import fr.miage.spacewatch.user.UserNotFoundException;
import fr.miage.spacewatch.user.UserRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// SCRUM-28 : tests des notifications avec MockMvc (comme UserApiTest).
// Il n'y a pas d'endpoint de création : les notifications sont créées avec NotificationService.create,
// exactement comme le fera le consumer JMS (SCRUM-33).
@SpringBootTest
@AutoConfigureMockMvc
class NotificationApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    private Long userId;

    @BeforeEach
    void setUp() {
        userId = userRepository.save(new UserEntity("Alice", uniqueEmail())).getId();
    }

    // Supprimer l'utilisateur supprime aussi ses notifications (cascade).
    // deleteById ne fait rien si le test l'a déjà supprimé.
    @AfterEach
    void tearDown() {
        userRepository.deleteById(userId);
    }

    @Test
    void create_puisListe_renvoieLaNotificationNonLue() throws Exception {
        notificationService.create(userId, "Bienvenue Alice !");

        mockMvc.perform(get("/users/{id}/notifications", userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].message").value("Bienvenue Alice !"))
                .andExpect(jsonPath("$[0].read").value(false))
                .andExpect(jsonPath("$[0].createdAt").exists());
    }

    @Test
    void liste_estTrieeDuPlusRecentAuPlusAncien() throws Exception {
        notificationService.create(userId, "Ancienne");
        Thread.sleep(10);   // petite pause pour que les deux createdAt soient différents
        notificationService.create(userId, "Recente");

        mockMvc.perform(get("/users/{id}/notifications", userId))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].message").value("Recente"))
                .andExpect(jsonPath("$[1].message").value("Ancienne"));
    }

    @Test
    void liste_neContientQueLesNotificationsDeLUtilisateur() throws Exception {
        Long autreId = userRepository.save(new UserEntity("Bob", uniqueEmail())).getId();
        notificationService.create(autreId, "Pour Bob");

        mockMvc.perform(get("/users/{id}/notifications", userId))
                .andExpect(jsonPath("$.length()").value(0));

        userRepository.deleteById(autreId);
    }

    @Test
    void markAsRead_renvoie200_etLaNotificationEstLue() throws Exception {
        Long notificationId = notificationService.create(userId, "A lire").id();

        mockMvc.perform(patch("/notifications/{id}/read", notificationId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(notificationId))
                .andExpect(jsonPath("$.read").value(true));

        // La modification est bien enregistrée en base (relecture par la liste)
        mockMvc.perform(get("/users/{id}/notifications", userId))
                .andExpect(jsonPath("$[0].read").value(true));
    }

    @Test
    void markAsRead_notificationInconnue_renvoie404() throws Exception {
        mockMvc.perform(patch("/notifications/{id}/read", 999_999L))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void liste_utilisateurInconnu_renvoie404() throws Exception {
        mockMvc.perform(get("/users/{id}/notifications", 999_999L))
                .andExpect(status().isNotFound());
    }

    @Test
    void create_utilisateurInconnu_leveUserNotFound() {
        assertThatThrownBy(() -> notificationService.create(999_999L, "Personne"))
                .isInstanceOf(UserNotFoundException.class);
    }

    // Sans la cascade dans UserEntity, la clé étrangère user_id ferait échouer
    // la suppression d'un utilisateur qui a des notifications (erreur 500)
    @Test
    void supprimerUtilisateur_supprimeSesNotifications() throws Exception {
        Long notificationId = notificationService.create(userId, "Bienvenue").id();

        mockMvc.perform(delete("/users/{id}", userId))
                .andExpect(status().isNoContent());

        assertThat(notificationRepository.existsById(notificationId)).isFalse();
    }

    private String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@example.com";
    }
}
