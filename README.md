# SpaceWatch

Monorepo :

- `backend/` — API Spring Boot 4.1.1 (Java 25), H2, JPA, Artemis
- `frontend/` — client web (à venir)
- `docs/` — documentation

## Backend

```bash
cd backend
export NASA_API_KEY=xxxx   # optionnel, DEMO_KEY par défaut
./mvnw spring-boot:run     # http://localhost:8080
./mvnw test
```

La clé NASA est lue depuis la variable d'environnement `NASA_API_KEY` ; ne jamais la committer.
La base H2 est stockée dans `backend/data/` (ignoré par git).
