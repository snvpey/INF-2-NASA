package fr.miage.spacewatch.apod;

import fr.miage.spacewatch.nasa.NasaClient;
import fr.miage.spacewatch.nasa.NasaUnavailableException;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

// Logique métier de l'APOD (Astronomy Picture of the Day).
// Le controller passe par ce service, et c'est ce service qui appelle NasaClient (SCRUM-20).
@Service
public class ApodService {

    // Date de la toute première APOD publiée par la NASA : il n'existe aucune image avant
    static final LocalDate FIRST_APOD_DATE = LocalDate.of(1995, 6, 16);

    private final NasaClient nasaClient;

    public ApodService(NasaClient nasaClient) {
        this.nasaClient = nasaClient;
    }

    // Renvoie l'APOD de la date demandée, ou celle du jour si date est null.
    // On contrôle la date AVANT d'appeler la NASA : une date impossible est une erreur du client (400).
    // Sans ce contrôle, la NASA répondrait une erreur que NasaClient transformerait en 503 (panne),
    // ce qui serait faux, et on consommerait un appel de notre quota pour rien.
    public ApodView getApod(LocalDate date) {
        LocalDate today = LocalDate.now();
        LocalDate day = (date == null) ? today : date;

        if (day.isAfter(today)) {
            throw new InvalidApodDateException("La date ne peut pas être dans le futur : " + day);
        }
        if (day.isBefore(FIRST_APOD_DATE)) {
            throw new InvalidApodDateException("Aucune APOD avant le 16/06/1995 : " + day);
        }

        // Si la NASA ne répond pas, NasaClient lève NasaUnavailableException,
        // que GlobalExceptionHandler transforme en 503 Service Unavailable
        return ApodView.from(nasaClient.getApod(day));
    }

    // Titre de l'APOD du jour, ou null si la NASA ne répond pas.
    // Sert au Content Enricher (E6, SCRUM-32) qui ajoute ce titre à l'événement USER_CREATED :
    // une panne NASA ne doit pas faire échouer l'inscription d'un utilisateur,
    // c'est pour ça qu'on renvoie null au lieu de laisser remonter l'exception.
    public String todayTitleOrNull() {
        try {
            return nasaClient.getApod(LocalDate.now()).title();
        } catch (NasaUnavailableException ex) {
            return null;
        }
    }
}
