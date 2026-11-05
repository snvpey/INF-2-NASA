package fr.miage.spacewatch.favorite;

import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import fr.miage.spacewatch.nasa.NasaApod;
import fr.miage.spacewatch.nasa.NasaClient;
import fr.miage.spacewatch.user.UserEntity;
import fr.miage.spacewatch.user.UserRepository;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// SCRUM-27 : tests HTTP des favoris APOD avec MockMvc (comme WatchlistApiTest).
// NasaClient est remplacé par un mock : la création d'un favori passe par ApodService
// (SCRUM-21) réel, mais aucun vrai appel réseau n'est fait.
@SpringBootTest
@AutoConfigureMockMvc
class FavoriteApiTest {

    private static final LocalDate APOD_DATE = LocalDate.of(2026, 10, 22);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @MockitoBean
    private NasaClient nasaClient;

    private Long userId;

    @BeforeEach
    void setUp() {
        userId = userRepository.save(new UserEntity("Alice", uniqueEmail())).getId();
        when(nasaClient.getApod(any())).thenReturn(new NasaApod(
                APOD_DATE, "Nebuleuse", "Une nebuleuse",
                "https://apod.nasa.gov/a.jpg", "https://apod.nasa.gov/a_hd.jpg", "image", "Jane Doe"));
    }

    @AfterEach
    void tearDown() {
        userRepository.deleteById(userId);
    }

    @Test
    void create_enregistreLeFavoriAvecTitreEtUrl() throws Exception {
        mockMvc.perform(post("/users/{id}/favorites", userId).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"2026-10-22\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Nebuleuse"))
                .andExpect(jsonPath("$.imageUrl").value("https://apod.nasa.gov/a_hd.jpg"))
                .andExpect(jsonPath("$.mediaType").value("image"));
    }

    @Test
    void create_memeDatePourLeMemeUtilisateur_renvoie409() throws Exception {
        mockMvc.perform(post("/users/{id}/favorites", userId).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"2026-10-22\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/users/{id}/favorites", userId).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"2026-10-22\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void findByUser_renvoieLesFavorisEnregistres() throws Exception {
        mockMvc.perform(post("/users/{id}/favorites", userId).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"2026-10-22\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/users/{id}/favorites", userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].apodDate").value("2026-10-22"));
    }

    @Test
    void remove_renvoie204_etRetireLeFavori() throws Exception {
        String response = mockMvc.perform(post("/users/{id}/favorites", userId).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"2026-10-22\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        Long favoriteId = Long.valueOf(response.replaceAll(".*\"id\":(\\d+).*", "$1"));

        mockMvc.perform(delete("/users/{id}/favorites/{favoriteId}", userId, favoriteId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/users/{id}/favorites", userId))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void utilisateurInconnu_renvoie404() throws Exception {
        mockMvc.perform(get("/users/{id}/favorites", 999_999L))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/users/{id}/favorites", 999_999L).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"2026-10-22\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void favoriInconnu_renvoie404AuDelete() throws Exception {
        mockMvc.perform(delete("/users/{id}/favorites/{favoriteId}", userId, 999_999L))
                .andExpect(status().isNotFound());
    }

    private String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@example.com";
    }
}
