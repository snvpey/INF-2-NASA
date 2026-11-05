package fr.miage.spacewatch.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import fr.miage.spacewatch.apod.ApodService;

/**
 * Ajoute le titre de l'APOD du jour à l'événement {@link UserCreatedEvent} avant sa publication.
 *
 * <p>Pattern : Content Enricher. L'événement créé à partir de l'utilisateur est incomplet :
 * il ne contient que les données de l'utilisateur. Le consommateur (SCRUM-33) a besoin du titre
 * de la photo du jour pour personnaliser la carte de bienvenue (« Bienvenue Ada ! Photo du jour : ... »).
 * Plutôt que de faire appeler la NASA par le consommateur, cet enricher va chercher l'information
 * manquante auprès d'une source externe (l'API APOD) et l'ajoute au message en transit.
 * Ni l'émetteur (UserService) ni le consommateur n'ont à connaître l'API NASA.
 *
 * <p>Utilisation (SCRUM-31), entre la traduction et la publication :
 * {@code publisher.publish(enricher.enrich(UserEventMapper.toCreatedEvent(user)))}
 */
@Service
public class UserEventEnricher {

    private static final Logger log = LoggerFactory.getLogger(UserEventEnricher.class);

    private final ApodService apodService;

    public UserEventEnricher(ApodService apodService) {
        this.apodService = apodService;
    }

    // Les 3 étapes du Content Enricher : on reçoit l'événement, on interroge la source externe,
    // puis on fusionne la donnée obtenue dans le message.
    public UserCreatedEvent enrich(UserCreatedEvent event) {
        // Requête externe : todayTitleOrNull() renvoie null si la NASA ne répond pas (SCRUM-21).
        // C'est la principale limite du pattern (on dépend de la disponibilité du service externe) :
        // une panne NASA ne doit pas empêcher la publication, donc l'inscription de l'utilisateur.
        String apodTitle = apodService.todayTitleOrNull();
        if (apodTitle == null) {
            log.warn("[JMS] NASA indisponible : événement userId={} publié sans titre APOD", event.userId());
        }

        // Un record est immuable : on ne modifie pas l'événement reçu, on en crée une copie
        // avec les mêmes données et le champ apodTitle rempli
        return new UserCreatedEvent(
                event.eventType(),
                event.userId(),
                event.name(),
                event.email(),
                event.occurredAt(),
                apodTitle);
    }
}
