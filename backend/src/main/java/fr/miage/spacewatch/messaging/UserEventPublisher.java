package fr.miage.spacewatch.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jms.core.JmsTemplate;
import org.springframework.stereotype.Service;

/**
 * Publie les événements utilisateur sur la queue {@code user.events} (envoi asynchrone, JSON via {@link JmsConfig}).
 *
 * <p>Pattern : Event Message (côté émetteur).
 */
@Service
public class UserEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(UserEventPublisher.class);

    private final JmsTemplate jmsTemplate;

    public UserEventPublisher(JmsTemplate jmsTemplate) {
        this.jmsTemplate = jmsTemplate;
    }

    public void publish(UserCreatedEvent event) {
        jmsTemplate.convertAndSend(JmsConfig.USER_EVENTS_QUEUE, event);
        log.info("[JMS] Événement publié : {} userId={}", event.eventType(), event.userId());
    }
}
