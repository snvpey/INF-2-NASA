package fr.miage.spacewatch.nasa;

import fr.miage.spacewatch.asteroid.AsteroidNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.LocalDate;
import java.util.function.Supplier;

@Service
public class NasaClient {

    private final RestClient restClient;
    private final String apiKey;

    public NasaClient(RestClient.Builder builder, @Value("${nasa.api-key}") String apiKey) {
        this.restClient = builder.baseUrl("https://api.nasa.gov").build();
        this.apiKey = apiKey;
    }

    public NasaApod getApod(LocalDate date) {
        return call(() -> restClient.get()
                .uri("/planetary/apod?date={date}&api_key={key}", date, apiKey)
                .retrieve()
                .body(NasaApod.class));
    }

    public NasaNeoFeed getNeoFeed(LocalDate start, LocalDate end) {
        return call(() -> restClient.get()
                .uri("/neo/rest/v1/feed?start_date={start}&end_date={end}&api_key={key}", start, end, apiKey)
                .retrieve()
                .body(NasaNeoFeed.class));
    }

    public NasaNeo getNeo(String id) {
        try {
            return call(() -> restClient.get()
                    .uri("/neo/rest/v1/neo/{id}?api_key={key}", id, apiKey)
                    .retrieve()
                    .body(NasaNeo.class));
        } catch (NasaUnavailableException ex) {
            // Un id inconnu n'est pas une panne : 404 plutôt que 503
            if (ex.getCause() instanceof HttpClientErrorException.NotFound) {
                throw new AsteroidNotFoundException("Astéroïde introuvable : " + id);
            }
            throw ex;
        }
    }

    // Toute erreur réseau/HTTP devient NasaUnavailableException (503), jamais un résultat vide
    private <T> T call(Supplier<T> request) {
        T body;
        try {
            body = request.get();
        } catch (RestClientException ex) {
            throw new NasaUnavailableException("API NASA indisponible", ex);
        }
        if (body == null) {
            throw new NasaUnavailableException("Réponse vide de l'API NASA");
        }
        return body;
    }
}
