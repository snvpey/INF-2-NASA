package fr.miage.spacewatch.messaging;

import java.io.IOException;
import java.time.Instant;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.restclient.test.autoconfigure.RestClientTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;

import fr.miage.spacewatch.apod.ApodService;
import fr.miage.spacewatch.nasa.NasaClient;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

// SCRUM-32 : même principe que ApodServiceTest. MockRestServiceServer joue le rôle de l'API NASA,
// aucun vrai appel réseau. On charge la vraie chaîne UserEventEnricher -> ApodService -> NasaClient.
@RestClientTest({NasaClient.class, ApodService.class, UserEventEnricher.class})
class UserEventEnricherTest {

    private static final Instant CREATED_AT = Instant.parse("2026-11-05T10:00:00Z");

    @Autowired
    private UserEventEnricher enricher;

    @Autowired
    private MockRestServiceServer server;

    @Test
    void enrich_ajouteLeTitreDeLApodDuJour() {
        server.expect(requestTo(apodDuJourUrl()))
                .andRespond(withSuccess("""
                        {"date":"%s","title":"Nebuleuse de la Tarentule","explanation":"...",
                         "url":"https://apod.nasa.gov/a.jpg","media_type":"image","service_version":"v1"}
                        """.formatted(LocalDate.now()), MediaType.APPLICATION_JSON));

        UserCreatedEvent enrichi = enricher.enrich(evenementDAda());

        assertThat(enrichi.apodTitle()).isEqualTo("Nebuleuse de la Tarentule");
        // Le reste du message est recopié tel quel
        assertThat(enrichi.eventType()).isEqualTo(UserCreatedEvent.USER_CREATED);
        assertThat(enrichi.userId()).isEqualTo(42L);
        assertThat(enrichi.name()).isEqualTo("Ada");
        assertThat(enrichi.email()).isEqualTo("ada@test.fr");
        assertThat(enrichi.occurredAt()).isEqualTo(CREATED_AT);
    }

    @Test
    void enrich_neModifiePasLEvenementRecu() {
        server.expect(requestTo(apodDuJourUrl()))
                .andRespond(withSuccess("""
                        {"date":"%s","title":"Eclipse","explanation":"...",
                         "url":"https://apod.nasa.gov/b.jpg","media_type":"image","service_version":"v1"}
                        """.formatted(LocalDate.now()), MediaType.APPLICATION_JSON));
        UserCreatedEvent original = evenementDAda();

        enricher.enrich(original);

        // Record immuable : l'enricher renvoie une copie, l'original reste sans titre
        assertThat(original.apodTitle()).isNull();
    }

    @Test
    void enrich_nasaEnPanne_titreNullSansException() {
        server.expect(requestTo(apodDuJourUrl()))
                .andRespond(withServerError());   // la NASA répond 500

        UserCreatedEvent enrichi = enricher.enrich(evenementDAda());

        // Pas d'exception : l'événement pourra quand même être publié, sans titre
        assertThat(enrichi.apodTitle()).isNull();
        assertThat(enrichi.userId()).isEqualTo(42L);
    }

    // Critère d'acceptation : la création d'un utilisateur reste possible sans connexion à la NASA
    @Test
    void enrich_sansConnexionALaNasa_titreNullSansException() {
        server.expect(requestTo(apodDuJourUrl()))
                .andRespond(withException(new IOException("Pas de réseau")));   // connexion impossible

        UserCreatedEvent enrichi = enricher.enrich(evenementDAda());

        assertThat(enrichi.apodTitle()).isNull();
        assertThat(enrichi.name()).isEqualTo("Ada");
    }

    // Événement tel que le produit UserEventMapper : apodTitle encore null
    private UserCreatedEvent evenementDAda() {
        return new UserCreatedEvent(UserCreatedEvent.USER_CREATED, 42L, "Ada", "ada@test.fr", CREATED_AT, null);
    }

    private String apodDuJourUrl() {
        return "https://api.nasa.gov/planetary/apod?date=" + LocalDate.now() + "&api_key=DEMO_KEY";
    }
}
