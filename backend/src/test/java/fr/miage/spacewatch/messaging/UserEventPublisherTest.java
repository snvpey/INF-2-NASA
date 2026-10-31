package fr.miage.spacewatch.messaging;

import java.util.concurrent.TimeUnit;

import fr.miage.spacewatch.user.UserEntity;
import fr.miage.spacewatch.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jms.core.JmsTemplate;

import static org.assertj.core.api.Assertions.assertThat;

// Pas encore de consumer (SCRUM-33) : on lit directement la queue user.events.
// shortcut: dès que le @JmsListener de SCRUM-33 existe, il consommera le message avant ce test -> vérifier via l'audit à la place.
@SpringBootTest
class UserEventPublisherTest {

    @Autowired
    private UserEventPublisher publisher;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JmsTemplate jmsTemplate;

    @Test
    void mapper_copieLesDonneesDeLUtilisateur() {
        UserEntity user = userRepository.save(new UserEntity("Ada", "ada-mapper@test.fr"));

        UserCreatedEvent event = UserEventMapper.toCreatedEvent(user);

        assertThat(event.eventType()).isEqualTo("USER_CREATED");
        assertThat(event.userId()).isEqualTo(user.getId());
        assertThat(event.name()).isEqualTo("Ada");
        assertThat(event.email()).isEqualTo("ada-mapper@test.fr");
        assertThat(event.occurredAt()).isEqualTo(user.getCreatedAt());
        assertThat(event.apodTitle()).isNull();
    }

    @Test
    void publish_envoieLEvenementSurUserEvents() {
        UserEntity user = userRepository.save(new UserEntity("Grace", "grace-publish@test.fr"));
        UserCreatedEvent event = UserEventMapper.toCreatedEvent(user);

        publisher.publish(event);

        jmsTemplate.setReceiveTimeout(TimeUnit.SECONDS.toMillis(5));
        assertThat(jmsTemplate.receiveAndConvert(JmsConfig.USER_EVENTS_QUEUE)).isEqualTo(event);
    }
}
