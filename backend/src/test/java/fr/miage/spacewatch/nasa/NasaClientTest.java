package fr.miage.spacewatch.nasa;

import fr.miage.spacewatch.asteroid.AsteroidNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.restclient.test.autoconfigure.RestClientTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withResourceNotFound;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

@RestClientTest(NasaClient.class)
class NasaClientTest {

    private static final LocalDate DAY = LocalDate.of(2026, 10, 22);

    @Autowired
    private NasaClient nasaClient;

    @Autowired
    private MockRestServiceServer server;

    @Test
    void getApodRetourneLaReponseNasa() {
        server.expect(requestTo("https://api.nasa.gov/planetary/apod?date=2026-10-22&api_key=DEMO_KEY"))
                .andRespond(withSuccess("""
                        {"date":"2026-10-22","title":"Nebuleuse","explanation":"...",
                         "url":"https://apod.nasa.gov/a.jpg","media_type":"image","service_version":"v1"}
                        """, MediaType.APPLICATION_JSON));

        NasaApod apod = nasaClient.getApod(DAY);

        assertThat(apod.title()).isEqualTo("Nebuleuse");
        assertThat(apod.mediaType()).isEqualTo("image");
        assertThat(apod.date()).isEqualTo(DAY);
    }

    @Test
    void getNeoFeedMappeLeSnakeCase() {
        server.expect(requestTo("https://api.nasa.gov/neo/rest/v1/feed?start_date=2026-10-22&end_date=2026-10-23&api_key=DEMO_KEY"))
                .andRespond(withSuccess("""
                        {"element_count":1,"near_earth_objects":{"2026-10-22":[{
                          "id":"3542519","name":"(2010 PK9)","nasa_jpl_url":"https://ssd.jpl.nasa.gov",
                          "absolute_magnitude_h":21.9,
                          "estimated_diameter":{"kilometers":{"estimated_diameter_min":0.1,"estimated_diameter_max":0.2}},
                          "is_potentially_hazardous_asteroid":true,
                          "close_approach_data":[{"close_approach_date":"2026-10-22",
                            "relative_velocity":{"kilometers_per_hour":"48024.3"},
                            "miss_distance":{"kilometers":"5000000.5"},"orbiting_body":"Earth"}]}]}}
                        """, MediaType.APPLICATION_JSON));

        NasaNeoFeed feed = nasaClient.getNeoFeed(DAY, DAY.plusDays(1));

        NasaNeo neo = feed.nearEarthObjects().get(DAY).getFirst();
        assertThat(feed.elementCount()).isEqualTo(1);
        assertThat(neo.potentiallyHazardous()).isTrue();
        assertThat(neo.estimatedDiameter().kilometers().max()).isEqualTo(0.2);
        assertThat(neo.closeApproachData().getFirst().missDistance().kilometers()).isEqualTo(5000000.5);
    }

    @Test
    void unePanneNasaLeveNasaUnavailable() {
        server.expect(requestTo("https://api.nasa.gov/planetary/apod?date=2026-10-22&api_key=DEMO_KEY"))
                .andRespond(withServerError());

        assertThatThrownBy(() -> nasaClient.getApod(DAY))
                .isInstanceOf(NasaUnavailableException.class);
    }

    @Test
    void unQuotaDepasseLeveNasaUnavailable() {
        server.expect(requestTo("https://api.nasa.gov/neo/rest/v1/neo/42?api_key=DEMO_KEY"))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));

        assertThatThrownBy(() -> nasaClient.getNeo("42"))
                .isInstanceOf(NasaUnavailableException.class);
    }

    @Test
    void unIdInconnuLeveAsteroidNotFound() {
        server.expect(requestTo("https://api.nasa.gov/neo/rest/v1/neo/42?api_key=DEMO_KEY"))
                .andRespond(withResourceNotFound());

        assertThatThrownBy(() -> nasaClient.getNeo("42"))
                .isInstanceOf(AsteroidNotFoundException.class);
    }
}
