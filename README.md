# SpaceWatch

Monorepo :

- `backend/` — API Spring Boot 4.1.1 (Java 25), H2, JPA, Artemis
- `frontend/` — client web Angular 22
- `docs/` — documentation

## Prérequis

- Java 25 et Maven 3.9+ (ou le wrapper Maven fourni dans `backend/`)
- Node.js 22.22.3+, 24.15+ ou 26, et Angular CLI 22 (`npm install -g @angular/cli`)

## Backend

Linux / macOS :

```bash
cd backend
export NASA_API_KEY=xxxx   # optionnel, DEMO_KEY par défaut
./mvnw spring-boot:run     # http://localhost:8080
./mvnw test
```

Windows (PowerShell) :

```powershell
cd backend
$env:NASA_API_KEY="xxxx"     # optionnel, DEMO_KEY par défaut
.\mvnw.cmd spring-boot:run   # http://localhost:8080
.\mvnw.cmd test
```

La clé NASA est lue depuis la variable d'environnement `NASA_API_KEY` ; ne jamais la committer.
La base H2 est stockée dans `backend/data/` (ignoré par git).

## Frontend

```bash
cd frontend
npm install                  # première fois uniquement
npm start                    # ng serve → http://localhost:4200
npm test -- --watch=false    # tests unitaires
npm run build                # build de production dans frontend/dist/
```

L'URL de l'API est définie dans `frontend/src/environments/environment.ts` et `environment.development.ts` (`apiUrl`, par défaut `http://localhost:8080`).
