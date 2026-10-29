package fr.miage.spacewatch.asteroid;

import fr.miage.spacewatch.nasa.NasaUnavailableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

// Au démarrage, si la table est vide, importe les astéroïdes de J à J+6.
// Désactivé dans les tests (nasa.import-on-startup=false) pour ne pas appeler la vraie NASA.
@Component
@ConditionalOnProperty(name = "nasa.import-on-startup", havingValue = "true", matchIfMissing = true)
public class NasaImportRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(NasaImportRunner.class);

    private final AsteroidRepository asteroidRepository;
    private final AsteroidSyncService asteroidSyncService;

    public NasaImportRunner(AsteroidRepository asteroidRepository, AsteroidSyncService asteroidSyncService) {
        this.asteroidRepository = asteroidRepository;
        this.asteroidSyncService = asteroidSyncService;
    }

    @Override
    public void run(String... args) {
        if (asteroidRepository.count() > 0) {
            return;
        }
        LocalDate today = LocalDate.now();
        try {
            int imported = asteroidSyncService.sync(today, today.plusDays(AsteroidSyncService.MAX_DAYS - 1));
            log.info("Import NASA au démarrage : {} astéroïdes importés", imported);
        } catch (NasaUnavailableException ex) {
            // Une panne NASA ne doit pas empêcher l'application de démarrer
            log.warn("Import NASA au démarrage impossible : {}", ex.getMessage());
        } catch (RuntimeException ex) {
            // Import best effort : ex. un POST /asteroids/sync concurrent insère les mêmes ids
            log.error("Import NASA au démarrage en échec", ex);
        }
    }
}
