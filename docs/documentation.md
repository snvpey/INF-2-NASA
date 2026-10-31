# SpaceWatch — Documentation

## Choix hors cours

### Messages JMS en JSON (SCRUM-29)

Le cours n'envoie que des `String` sur les queues JMS. Ici, les événements (`UserCreatedEvent`, …) sont des records Java : `JmsConfig` déclare un `JacksonJsonMessageConverter` qui les sérialise en JSON dans un `TextMessage`.

- `setTargetType(MessageType.TEXT)` : le message reste lisible (JSON en clair dans les logs et la console Artemis).
- `setTypeIdPropertyName("_type")` : le nom de la classe voyage dans une propriété du message, ce qui permet au `@JmsListener` de recevoir directement le record désérialisé.
- `JacksonJsonMessageConverter` est la version Jackson 3 de `MappingJackson2MessageConverter` (Spring Boot 4 utilise Jackson 3, qui gère `java.time` sans module supplémentaire).

La queue `user.events` est créée au démarrage par Artemis embarqué (`spring.artemis.embedded.queues=user.events`).
