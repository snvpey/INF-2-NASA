package fr.miage.spacewatch.watchlist;

import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import fr.miage.spacewatch.asteroid.AsteroidEntity;
import fr.miage.spacewatch.asteroid.AsteroidRepository;
import fr.miage.spacewatch.asteroid.EstimatedDiameter;
import fr.miage.spacewatch.user.UserEntity;
import fr.miage.spacewatch.user.UserRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// SCRUM-26 : tests HTTP de la watchlist avec MockMvc (comme UserApiTest).
// Les données (utilisateur et astéroïdes) sont créées directement avec les repositories,
// sans appel à la NASA. Ids d'astéroïdes en 9026xxx pour ne pas croiser les autres tests.
@SpringBootTest
@AutoConfigureMockMvc
class WatchlistApiTest {

    private static final String CERES = "9026001";
    private static final String VESTA = "9026002";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AsteroidRepository asteroidRepository;

    private Long userId;

    @BeforeEach
    void setUp() {
        asteroidRepository.save(asteroide(CERES, "Test Ceres"));
        asteroidRepository.save(asteroide(VESTA, "Test Vesta"));
        userId = userRepository.save(new UserEntity("Alice", uniqueEmail())).getId();
    }

    // On supprime l'utilisateur AVANT les astéroïdes : ses lignes de user_watchlist partent avec lui,
    // sinon la clé étrangère empêcherait de supprimer les astéroïdes (et AsteroidSyncTest.deleteAll()).
    // deleteById ne fait rien si la ligne a déjà été supprimée par le test.
    @AfterEach
    void tearDown() {
        userRepository.deleteById(userId);
        asteroidRepository.deleteById(CERES);
        asteroidRepository.deleteById(VESTA);
    }

    @Test
    void watchlist_nouvelUtilisateur_estVide() throws Exception {
        mockMvc.perform(get("/users/{id}/watchlist", userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void add_premiereFois201_puis200_sansDoublon() throws Exception {
        mockMvc.perform(post("/users/{id}/watchlist/{asteroidId}", userId, CERES))
                .andExpect(status().isCreated());

        // Deuxième ajout du même astéroïde : 200, et toujours un seul élément dans la liste
        mockMvc.perform(post("/users/{id}/watchlist/{asteroidId}", userId, CERES))
                .andExpect(status().isOk());

        mockMvc.perform(get("/users/{id}/watchlist", userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(CERES))
                .andExpect(jsonPath("$[0].name").value("Test Ceres"))
                .andExpect(jsonPath("$[0].closeApproaches").doesNotExist());   // vue résumée
    }

    @Test
    void watchlist_estTrieeParNom() throws Exception {
        // Ajout dans le désordre (Vesta puis Ceres) : la réponse est quand même triée par nom
        mockMvc.perform(post("/users/{id}/watchlist/{asteroidId}", userId, VESTA))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/users/{id}/watchlist/{asteroidId}", userId, CERES))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/users/{id}/watchlist", userId))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(CERES))
                .andExpect(jsonPath("$[1].id").value(VESTA));
    }

    @Test
    void remove_renvoie204_etRetireLAsteroide() throws Exception {
        mockMvc.perform(post("/users/{id}/watchlist/{asteroidId}", userId, CERES))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/users/{id}/watchlist/{asteroidId}", userId, CERES))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/users/{id}/watchlist", userId))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void utilisateurInconnu_renvoie404() throws Exception {
        mockMvc.perform(get("/users/{id}/watchlist", 999_999L))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/users/{id}/watchlist/{asteroidId}", 999_999L, CERES))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/users/{id}/watchlist/{asteroidId}", 999_999L, CERES))
                .andExpect(status().isNotFound());
    }

    @Test
    void asteroideInconnu_renvoie404() throws Exception {
        mockMvc.perform(post("/users/{id}/watchlist/{asteroidId}", userId, "inconnu"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
        mockMvc.perform(delete("/users/{id}/watchlist/{asteroidId}", userId, "inconnu"))
                .andExpect(status().isNotFound());
    }

    // Critère d'acceptation : supprimer un utilisateur nettoie aussi sa watchlist
    @Test
    void supprimerUtilisateur_nettoieSaWatchlist() throws Exception {
        mockMvc.perform(post("/users/{id}/watchlist/{asteroidId}", userId, CERES))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/users/{id}", userId))
                .andExpect(status().isNoContent());

        // L'astéroïde reste en base (il n'appartient pas à l'utilisateur)...
        assertThat(asteroidRepository.existsById(CERES)).isTrue();
        // ... et on peut le supprimer : s'il restait une ligne dans user_watchlist qui le référence,
        // la clé étrangère ferait échouer cette suppression
        assertThatCode(() -> asteroidRepository.deleteById(CERES)).doesNotThrowAnyException();
    }

    private AsteroidEntity asteroide(String id, String nom) {
        return new AsteroidEntity(id, nom, "https://example.org/" + id, 20.0,
                false, new EstimatedDiameter(0.1, 0.3));
    }

    private String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@example.com";
    }
}
