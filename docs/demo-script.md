# Script de la vidéo de démonstration (SCRUM-46)

Durée visée : 6 min. Écran partagé : le front à gauche, le terminal du back à droite (logs visibles).

## Préparation

- Back : `cd backend && ./mvnw spring-boot:run` (avec `NASA_API_KEY` si possible). `spring.jpa.show-sql=true` affiche le SQL dans le terminal.
- Front : `cd frontend && npm start`, puis http://localhost:4200.
- Partir d'une base vide (supprimer `backend/data/`) et synchroniser les astéroïdes une fois avant l'enregistrement.
- Garder un email déjà utilisé sous la main pour l'étape 3.

## Déroulé

| Temps | Étape | À montrer | À dire |
|---|---|---|---|
| 0:00 | 1. Présentation | Page Astéroïdes, menu latéral | SpaceWatch : Spring Boot 4.1.1 / Java 25, H2 + JPA, Artemis embarqué, front Angular 22. |
| 0:40 | 2. Création d'un utilisateur | Utilisateurs → « Nouveau compte » → Créer. Le front bascule sur Notifications. | Dans le terminal : `[JMS] Événement publié : USER_CREATED userId=…`. La réponse 201 arrive tout de suite ; la notification « Bienvenue … ! Photo du jour : … » apparaît environ 2 s plus tard (polling toutes les 2 s). C'est l'asynchronisme exigé par le sujet. |
| 1:40 | 2 bis. Audit | Journal d'audit | La ligne USER_CREATED avec l'heure d'émission, l'heure de traitement et le délai (≈ 2000 ms). |
| 2:10 | 3. Email dupliqué | Recréer un compte avec le même email | Message 409 sous le champ email. Dans le terminal : aucune ligne `[JMS] Événement publié`, rien n'est envoyé dans la queue. |
| 2:40 | 4. APOD et favoris | Photo du jour → changer de date → « Ajouter aux favoris » → page Favoris | Le back appelle l'API NASA avec RestClient ; le favori est lié à l'utilisateur courant. |
| 3:30 | 5. Astéroïdes | Filtre « dangereux », tri, puis ouvrir une fiche | Dans le terminal : la liste ne fait qu'un `select` sur `asteroid`, sans les passages (`@OneToMany(fetch = LAZY)`). La fiche fait un seul `select … left join close_approach` (`join fetch` dans `findDetailById`), construit le DTO dans la transaction et évite la `LazyInitializationException` (open-in-view=false). |
| 4:30 | 6. Watchlist | Sur la fiche : « Ajouter à la watchlist » → page Watchlist → retirer | Relation `@ManyToMany` entre utilisateur et astéroïde. |
| 5:10 | 7. Tests | `cd backend && ./mvnw test` | Montrer le résultat vert (`BUILD SUCCESS`). |
| 5:40 | 8. Serveur MCP (bonus) | À ajouter quand SCRUM-47 est livré | Un client MCP découvre et appelle `findHazardousAsteroids`, `getApod`, `listUsers`. |
| 6:20 | Fin | Page Astéroïdes | Récapitulatif en une phrase. |

## Points d'attention

- L'API APOD de la NASA renvoie actuellement le logo NASA au lieu de la photo (vérifié le 05/11/2026, même pour des dates anciennes). Revérifier avant l'enregistrement.
- Avec `DEMO_KEY`, la NASA limite le nombre d'appels par heure : éviter de multiplier les essais juste avant.
