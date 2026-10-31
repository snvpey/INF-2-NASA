package fr.miage.spacewatch.messaging;

import java.time.Instant;

/**
 * Événement publié sur la queue {@code user.events} après la création d'un utilisateur.
 *
 * <p>Pattern : Event Message. Le message annonce un fait passé (« un utilisateur a été créé »)
 * sans attendre de réponse : l'émetteur ne connaît pas les consommateurs.
 *
 * @param apodTitle titre de l'APOD du jour, ajouté par le Content Enricher (null tant qu'il n'est pas enrichi)
 */
public record UserCreatedEvent(
        String eventType,
        Long userId,
        String name,
        String email,
        Instant occurredAt,
        String apodTitle) {

    public static final String USER_CREATED = "USER_CREATED";
}
