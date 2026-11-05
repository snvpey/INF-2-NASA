package fr.miage.spacewatch.asteroid;

import static org.assertj.core.api.Assertions.*;

import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;

import fr.miage.spacewatch.nasa.NasaNeo;
import fr.miage.spacewatch.nasa.NasaNeoFeed;
import tools.jackson.databind.ObjectMapper;

class NeoMapperTest {

    @Test
    void toEntity_remplitTousLesChampsDepuisUnEchantillonReel() throws IOException {
        NasaNeo neo = chargerPremierNeo();

        AsteroidEntity entity = NeoMapper.toEntity(neo);

        assertThat(entity.getId()).isEqualTo("2465633");
        assertThat(entity.getName()).isEqualTo("465633 (2009 BD)");
        assertThat(entity.getNasaJplUrl()).isEqualTo("https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2465633");
        assertThat(entity.getAbsoluteMagnitude()).isEqualTo(21.85);
        assertThat(entity.getEstimatedDiameter().getMinKm()).isEqualTo(0.1634946459);
        assertThat(entity.getEstimatedDiameter().getMaxKm()).isEqualTo(0.3656768916);
        assertThat(entity.isHazardous()).isFalse();

        assertThat(entity.getCloseApproaches()).hasSize(1);
        CloseApproach approach = entity.getCloseApproaches().getFirst();
        assertThat(approach.getApproachDate()).isEqualTo(LocalDate.of(2023, 1, 1));
        assertThat(approach.getVelocityKmh()).isEqualTo(27314.5073711477);
        assertThat(approach.getMissDistance().getKm()).isEqualTo(54318307.715);
        assertThat(approach.getMissDistance().getLunar()).isPositive();
        assertThat(approach.getOrbitingBody()).isEqualTo("Earth");

        // La relation bidirectionnelle doit être posée par addCloseApproach
        assertThat(approach.getAsteroid()).isSameAs(entity);
    }

    private NasaNeo chargerPremierNeo() throws IOException {
        try (InputStream in = getClass().getResourceAsStream("/neo-feed.json")) {
            NasaNeoFeed feed = new ObjectMapper().readValue(in, NasaNeoFeed.class);
            return feed.nearEarthObjects().get(LocalDate.of(2023, 1, 1)).getFirst();
        }
    }
}