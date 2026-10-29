package fr.miage.spacewatch.asteroid;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

// POST /asteroids/sync?start=2026-10-22&end=2026-10-28 -> nombre d'astéroïdes importés
@RestController
@RequestMapping("/asteroids")
public class AsteroidController {

    private final AsteroidSyncService asteroidSyncService;

    public AsteroidController(AsteroidSyncService asteroidSyncService) {
        this.asteroidSyncService = asteroidSyncService;
    }

    @PostMapping("/sync")
    public int sync(@RequestParam LocalDate start, @RequestParam LocalDate end) {
        return asteroidSyncService.sync(start, end);
    }
}
