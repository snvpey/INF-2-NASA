package fr.miage.spacewatch.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import fr.miage.spacewatch.messaging.UserCreatedEvent;
import fr.miage.spacewatch.messaging.UserEventEnricher;
import fr.miage.spacewatch.messaging.UserEventPublisher;


@Service
public class UserRegistrationService {

    private static final Logger log = LoggerFactory.getLogger(UserRegistrationService.class);

    private final UserService userService;
    private final UserEventPublisher userEventPublisher;
    private final UserEventEnricher userEventEnricher;

    public UserRegistrationService(UserService userService, UserEventPublisher userEventPublisher,
                                    UserEventEnricher userEventEnricher) {
        this.userService = userService;
        this.userEventPublisher = userEventPublisher;
        this.userEventEnricher = userEventEnricher;
    }

    public UserView register(UserRequest request) {
        UserView created = userService.create(request);

        try {
            userEventPublisher.publish(userEventEnricher.enrich(toEvent(created)));
        } catch (RuntimeException ex) {
            // L'utilisateur existe déjà : on journalise au lieu de renvoyer une erreur au client
            log.error("Utilisateur {} créé, mais publication USER_CREATED en échec", created.id(), ex);
        }
        return created;
    }

    private UserCreatedEvent toEvent(UserView user) {
        return new UserCreatedEvent(UserCreatedEvent.USER_CREATED, user.id(), user.name(),
                user.email(), user.createdAt(), null);
    }
}