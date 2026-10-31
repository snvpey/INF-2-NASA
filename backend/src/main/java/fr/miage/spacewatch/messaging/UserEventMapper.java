package fr.miage.spacewatch.messaging;

import fr.miage.spacewatch.user.UserEntity;

/**
 * Traduit l'entité JPA {@link UserEntity} en message {@link UserCreatedEvent}.
 *
 * <p>Pattern : Message Translator. Le message ne transporte que des données simples
 * (pas l'entité JPA) : le consommateur ne dépend pas de notre modèle de persistance.
 */
public final class UserEventMapper {

    private UserEventMapper() {}

    public static UserCreatedEvent toCreatedEvent(UserEntity user) {
        return new UserCreatedEvent(
                UserCreatedEvent.USER_CREATED,
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getCreatedAt(),
                null);
    }
}
