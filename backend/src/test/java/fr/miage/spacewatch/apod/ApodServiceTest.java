package fr.miage.spacewatch.apod;

import fr.miage.spacewatch.nasa.NasaClient;
import fr.miage.spacewatch.nasa.NasaUnavailableException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.restclient.test.autoconfigure.RestClientTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

// Même principe que NasaClientTest : MockRestServiceServer joue le rôle de l'API NASA,
// aucun vrai appel réseau. On charge en plus ApodService pour tester sa logique.
// Si le service appelait la NASA alors qu'on n'a rien prévu avec server.expect(...), le test échouerait.
@RestClientTest({NasaClient.class, ApodService.class})
class ApodServiceTest {

    private static final LocalDate DAY = LocalDate.of(2026, 10, 22);

    @Autowired
    private ApodService apodService;

    @Autowired
    private MockRestServiceServer server;

    @Test
    void getApodRenvoieLImageDeLaDateDemandee() {
        server.expect(requestTo(nasaUrl(DAY)))
                .andRespond(withSuccess("""
                        {"date":"2026-10-22","title":"Nebuleuse","explanation":"Une nebuleuse",
                         "url":"https://apod.nasa.gov/a.jpg","hdurl":"https://apod.nasa.gov/a_hd.jpg",
                         "media_type":"image","copyright":"\\nJane Doe\\n","service_version":"v1"}
                        """, MediaType.APPLICATION_JSON));

        ApodView apod = apodService.getApod(DAY);

        assertThat(apod.date()).isEqualTo(DAY);
        assertThat(apod.title()).isEqualTo("Nebuleuse");
        assertThat(apod.mediaType()).isEqualTo("image");
        assertThat(apod.hdUrl()).isEqualTo("https://apod.nasa.gov/a_hd.jpg");
        assertThat(apod.copyright()).isEqualTo("Jane Doe");   // retours à la ligne supprimés
    }

    @Test
    void sansDateGetApodDemandeLaDateDuJour() {
        LocalDate today = LocalDate.now();
        server.expect(requestTo(nasaUrl(today)))
                .andRespond(withSuccess(imageJson(today), MediaType.APPLICATION_JSON));

        ApodView apod = apodService.getApod(null);

        assertThat(apod.date()).isEqualTo(today);
    }

    @Test
    void uneVideoEstRenvoyeeSansHdUrl() {
        // Pour une vidéo la NASA renvoie un lien YouTube dans "url" et pas de "hdurl"
        server.expect(requestTo(nasaUrl(DAY)))
                .andRespond(withSuccess("""
                        {"date":"2026-10-22","title":"Eclipse","explanation":"Une video",
                         "url":"https://www.youtube.com/embed/abc123","media_type":"video","service_version":"v1"}
                        """, MediaType.APPLICATION_JSON));

        ApodView apod = apodService.getApod(DAY);

        assertThat(apod.mediaType()).isEqualTo("video");
        assertThat(apod.url()).isEqualTo("https://www.youtube.com/embed/abc123");
        assertThat(apod.hdUrl()).isNull();
        assertThat(apod.copyright()).isNull();
    }

    @Test
    void laPremiereApodDu16Juin1995EstAcceptee() {
        LocalDate first = LocalDate.of(1995, 6, 16);
        server.expect(requestTo(nasaUrl(first)))
                .andRespond(withSuccess(imageJson(first), MediaType.APPLICATION_JSON));

        assertThat(apodService.getApod(first).date()).isEqualTo(first);
    }

    @Test
    void uneDateFutureEstRefuseeSansAppelerLaNasa() {
        assertThatThrownBy(() -> apodService.getApod(LocalDate.now().plusDays(1)))
                .isInstanceOf(InvalidApodDateException.class);
    }

    @Test
    void uneDateAvantLaPremiereApodEstRefuseeSansAppelerLaNasa() {
        assertThatThrownBy(() -> apodService.getApod(LocalDate.of(1995, 6, 15)))
                .isInstanceOf(InvalidApodDateException.class);
    }

    @Test
    void unePanneNasaLeveNasaUnavailable() {
        server.expect(requestTo(nasaUrl(DAY)))
                .andRespond(withServerError());

        // NasaUnavailableException = 503 côté API (GlobalExceptionHandler)
        assertThatThrownBy(() -> apodService.getApod(DAY))
                .isInstanceOf(NasaUnavailableException.class);
    }

    @Test
    void todayTitleOrNullRenvoieLeTitreDuJour() {
        LocalDate today = LocalDate.now();
        server.expect(requestTo(nasaUrl(today)))
                .andRespond(withSuccess(imageJson(today), MediaType.APPLICATION_JSON));

        assertThat(apodService.todayTitleOrNull()).isEqualTo("Nebuleuse");
    }

    @Test
    void todayTitleOrNullRenvoieNullSiLaNasaEstEnPanne() {
        server.expect(requestTo(nasaUrl(LocalDate.now())))
                .andRespond(withServerError());

        assertThat(apodService.todayTitleOrNull()).isNull();
    }

    private String nasaUrl(LocalDate date) {
        return "https://api.nasa.gov/planetary/apod?date=" + date + "&api_key=DEMO_KEY";
    }

    private String imageJson(LocalDate date) {
        return """
                {"date":"%s","title":"Nebuleuse","explanation":"...",
                 "url":"https://apod.nasa.gov/a.jpg","media_type":"image","service_version":"v1"}
                """.formatted(date);
    }
}
