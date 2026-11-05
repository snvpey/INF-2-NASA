package fr.miage.spacewatch.asteroid;

import java.time.LocalDate;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// POST /asteroids/sync?start=2026-10-22&end=2026-10-28 -> nombre d'astéroïdes importés
// GET  /asteroids?hazardous=true|false   -> liste sans les passages
// GET  /asteroids/{id}                   -> détail avec les passages
@RestController
@RequestMapping("/asteroids")
public class AsteroidController {

    private final AsteroidSyncService asteroidSyncService;
    private final AsteroidService asteroidService;

    public AsteroidController(AsteroidSyncService asteroidSyncService,
                              AsteroidService asteroidService) {
        this.asteroidSyncService = asteroidSyncService;
        this.asteroidService = asteroidService;
    }

    @PostMapping("/sync")
    public int sync(@RequestParam LocalDate start, @RequestParam LocalDate end) {
        return asteroidSyncService.sync(start, end);
    }

    @GetMapping
    public List<AsteroidSummaryView> list(@RequestParam(required = false) Boolean hazardous) {
        return asteroidService.list(hazardous);
    }

    @GetMapping("/{id}")
    public AsteroidDetailView detail(@PathVariable String id) {
        return asteroidService.getDetail(id);
    }
}