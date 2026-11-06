package fr.miage.spacewatch.nasa;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.function.Supplier;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import fr.miage.spacewatch.asteroid.AsteroidNotFoundException;
@Service
public class NasaClient {
    private static final Logger log = LoggerFactory.getLogger(NasaClient.class);
    private final RestClient restClient;
    private final String apiKey;
    private static final DateTimeFormatter APOD_CODE = DateTimeFormatter.ofPattern("yyMMdd");

    public NasaClient(RestClient.Builder builder, @Value("${nasa.api-key}") String apiKey) {
        this.restClient = builder.baseUrl("https://api.nasa.gov").build();
        this.apiKey = apiKey;
    }

    public NasaApod getApod(LocalDate date) {
    NasaApod[] results = call(() -> restClient.get()
            .uri("https://science.nasa.gov/wp-json/wp/v2/apod-basic/?date={date}", date)
            .retrieve()
            .body(NasaApod[].class));

    if (results == null || results.length == 0) {
        throw new NasaUnavailableException("Réponse vide de l'API NASA");
    }

    NasaApod apod = results[0];

    // Dans le nouveau service, "url" est la page de l'article ; l'image est dans "hdurl"
    String image = apod.hdurl() != null ? apod.hdurl() : apod.url();

    String cleanExplanation = apod.explanation() != null
        ? apod.explanation().replaceAll("<[^>]*>", "").replace("&nbsp;", " ").trim()
        : null;

    return new NasaApod(
        apod.date(),
        apod.title(),
        cleanExplanation,
        image,
        apod.hdurl(),
        apod.mediaType(),
        apod.copyright()
    );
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
            log.warn("Appel NASA en échec : {}", ex.getMessage(), ex);
            throw new NasaUnavailableException("API NASA indisponible", ex);
        }
        if (body == null) {
            throw new NasaUnavailableException("Réponse vide de l'API NASA");
        }
        return body;
    }
}
