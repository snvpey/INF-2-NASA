package fr.miage.spacewatch.messaging;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jms.support.converter.JacksonJsonMessageConverter;
import org.springframework.jms.support.converter.MessageConverter;
import org.springframework.jms.support.converter.MessageType;

// Les messages JMS voyagent en JSON (TextMessage) au lieu de simples String.
// Spring Boot branche ce bean sur le JmsTemplate et sur les @JmsListener.
// JacksonJsonMessageConverter = l'équivalent Jackson 3 de MappingJackson2MessageConverter
// (le projet est en Jackson 3, qui gère java.time sans module à ajouter).
@Configuration
public class JmsConfig {

    public static final String USER_EVENTS_QUEUE = "user.events";

    @Bean
    public MessageConverter jacksonJmsMessageConverter() {
        JacksonJsonMessageConverter converter = new JacksonJsonMessageConverter();
        converter.setTargetType(MessageType.TEXT);
        // Nom de la classe Java transmis dans une propriété du message pour pouvoir la désérialiser
        converter.setTypeIdPropertyName("_type");
        return converter;
    }
}
