package fr.miage.spacewatch.asteroid;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AsteroidController.class)
class AsteroidControllerTest {

    @Autowired MockMvc mockMvc;

    @MockitoBean AsteroidService asteroidService;
    @MockitoBean AsteroidSyncService asteroidSyncService;

    private final AsteroidSummaryView resume =
            new AsteroidSummaryView("9000001", "Test dangereux", "https://example.org",
                    20.0, true, 0.1, 0.3);

    @Test
    void liste_avec_filtre_hazardous_true() throws Exception {
        when(asteroidService.list(true)).thenReturn(List.of(resume));

        mockMvc.perform(get("/asteroids").param("hazardous", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("9000001"))
                .andExpect(jsonPath("$[0].hazardous").value(true))
                .andExpect(jsonPath("$[0].closeApproaches").doesNotExist());   // pas de passages
    }

    @Test
    void liste_sans_parametre_ne_filtre_pas() throws Exception {
        when(asteroidService.list(null)).thenReturn(List.of(resume));

        mockMvc.perform(get("/asteroids"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void detail_renvoie_les_passages() throws Exception {
        AsteroidDetailView detail = new AsteroidDetailView("9000001", "Test dangereux",
                "https://example.org", 20.0, true, 0.1, 0.3,
                List.of(new CloseApproachView(LocalDate.of(2026, 11, 10), 5_000_000, 13.0,
                        25_000.0, "Earth")));
        when(asteroidService.getDetail("9000001")).thenReturn(detail);

        mockMvc.perform(get("/asteroids/9000001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.closeApproaches.length()").value(1))
                .andExpect(jsonPath("$.closeApproaches[0].orbitingBody").value("Earth"));
    }

    @Test
    void detail_d_un_id_inconnu_renvoie_404() throws Exception {
        when(asteroidService.getDetail("inconnu"))
                .thenThrow(new AsteroidNotFoundException("Astéroïde introuvable : inconnu"));

        mockMvc.perform(get("/asteroids/inconnu"))
                .andExpect(status().isNotFound());
    }

    @Test
    void hazardous_invalide_renvoie_400() throws Exception {
        mockMvc.perform(get("/asteroids").param("hazardous", "peut-etre"))
                .andExpect(status().isBadRequest());
    }
}