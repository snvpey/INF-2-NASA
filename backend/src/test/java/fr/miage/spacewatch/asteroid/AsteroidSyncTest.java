package fr.miage.spacewatch.asteroid;

import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;

import fr.miage.spacewatch.nasa.NasaClient;
import fr.miage.spacewatch.nasa.NasaNeoFeed;
import fr.miage.spacewatch.nasa.NasaUnavailableException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// NasaClient est remplacé par un mock : aucun vrai appel réseau.
// Le feed renvoyé vient de neo-feed.json (1 astéroïde, id 2465633).
@SpringBootTest
@AutoConfigureMockMvc
class AsteroidSyncTest {

    private static final LocalDate START = LocalDate.of(2023, 1, 1);

    @MockitoBean
    private NasaClient nasaClient;

    @Autowired
    private AsteroidSyncService asteroidSyncService;

    @Autowired
    private AsteroidRepository asteroidRepository;

    @Autowired
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() throws IOException {
        asteroidRepository.deleteAll();
        when(nasaClient.getNeoFeed(any(), any())).thenReturn(chargerFeed());
    }

    @Test
    void sync_deuxFois_neCreePasDeDoublon() {
        assertThat(asteroidSyncService.sync(START, START.plusDays(6))).isEqualTo(1);
        assertThat(asteroidSyncService.sync(START, START.plusDays(6))).isEqualTo(1);

        assertThat(asteroidRepository.count()).isEqualTo(1);
        assertThat(asteroidRepository.findById("2465633")).isPresent();
    }

    @Test
    void postSync_renvoieLeNombreImporte() throws Exception {
        mockMvc.perform(post("/asteroids/sync").param("start", "2023-01-01").param("end", "2023-01-07"))
                .andExpect(status().isOk())
                .andExpect(content().string("1"));
    }

    @Test
    void postSync_plusDe7Jours_renvoie400SansAppelerLaNasa() throws Exception {
        mockMvc.perform(post("/asteroids/sync").param("start", "2023-01-01").param("end", "2023-01-08"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        verify(nasaClient, never()).getNeoFeed(any(), any());
    }

    @Test
    void postSync_finAvantDebut_renvoie400() throws Exception {
        mockMvc.perform(post("/asteroids/sync").param("start", "2023-01-07").param("end", "2023-01-01"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void runner_tableVide_remplitLaTable() {
        new NasaImportRunner(asteroidRepository, asteroidSyncService).run();

        assertThat(asteroidRepository.count()).isEqualTo(1);
    }

    @Test
    void runner_tableDejaRemplie_nAppellePasLaNasa() {
        asteroidSyncService.sync(START, START);

        new NasaImportRunner(asteroidRepository, asteroidSyncService).run();

        verify(nasaClient, times(1)).getNeoFeed(any(), any());
    }

    @Test
    void runner_panneNasa_nePlantePas() {
        when(nasaClient.getNeoFeed(any(), any())).thenThrow(new NasaUnavailableException("panne"));

        new NasaImportRunner(asteroidRepository, asteroidSyncService).run();

        assertThat(asteroidRepository.count()).isZero();
    }

    private NasaNeoFeed chargerFeed() throws IOException {
        try (InputStream in = getClass().getResourceAsStream("/neo-feed.json")) {
            return new ObjectMapper().readValue(in, NasaNeoFeed.class);
        }
    }
}
