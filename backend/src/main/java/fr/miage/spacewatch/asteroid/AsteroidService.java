package fr.miage.spacewatch.asteroid;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AsteroidService {

    private final AsteroidRepository asteroidRepository;

    public AsteroidService(AsteroidRepository asteroidRepository) {
        this.asteroidRepository = asteroidRepository;
    }

    /** hazardous == null : tous les astéroïdes ; sinon filtre sur le drapeau. */
    @Transactional(readOnly = true)
    public List<AsteroidSummaryView> list(Boolean hazardous) {
        List<AsteroidEntity> asteroids;
        if (hazardous == null) {
            asteroids = asteroidRepository.findAll();
        } else if (hazardous) {
            asteroids = asteroidRepository.findByHazardousTrue();
        } else {
            asteroids = asteroidRepository.findByHazardousFalse();
        }
        return asteroids.stream().map(AsteroidSummaryView::from).toList();
    }

    /**
     * Le DTO est construit ICI, dans la transaction : avec open-in-view=false, la session
     * est fermée en sortie de méthode, et lire la collection lazy plus tard lèverait
     * une LazyInitializationException.
     */
    @Transactional(readOnly = true)
    public AsteroidDetailView getDetail(String id) {
        AsteroidEntity asteroid = asteroidRepository.findDetailById(id)
                .orElseThrow(() -> new AsteroidNotFoundException("Astéroïde introuvable : " + id));
        return AsteroidDetailView.from(asteroid);
    }
}