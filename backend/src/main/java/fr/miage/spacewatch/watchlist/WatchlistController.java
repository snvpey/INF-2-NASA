package fr.miage.spacewatch.watchlist;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import fr.miage.spacewatch.asteroid.AsteroidSummaryView;

// SCRUM-26 : endpoints de la watchlist (utilisés par la page /watchlist du front, SCRUM-40)
//   GET    /users/{userId}/watchlist              -> astéroïdes suivis (sans les passages)
//   POST   /users/{userId}/watchlist/{asteroidId} -> 201 si ajouté, 200 s'il était déjà suivi
//   DELETE /users/{userId}/watchlist/{asteroidId} -> 204
// 404 si l'utilisateur ou l'astéroïde n'existe pas (exceptions levées par WatchlistService).
@RestController
@RequestMapping("/users/{userId}/watchlist")
public class WatchlistController {

    private final WatchlistService watchlistService;

    public WatchlistController(WatchlistService watchlistService) {
        this.watchlistService = watchlistService;
    }

    @GetMapping
    public List<AsteroidSummaryView> findByUser(@PathVariable Long userId) {
        return watchlistService.findByUser(userId);
    }

    // POST idempotent : le rejouer ne change rien en base, seul le code HTTP indique
    // si l'astéroïde vient d'être ajouté (201 Created) ou s'il était déjà là (200 OK).
    @PostMapping("/{asteroidId}")
    public ResponseEntity<Void> add(@PathVariable Long userId, @PathVariable String asteroidId) {
        boolean added = watchlistService.add(userId, asteroidId);
        if (added) {
            return ResponseEntity.status(HttpStatus.CREATED).build();   // 201
        }
        return ResponseEntity.ok().build();   // 200
    }

    @DeleteMapping("/{asteroidId}")
    public ResponseEntity<Void> remove(@PathVariable Long userId, @PathVariable String asteroidId) {
        watchlistService.remove(userId, asteroidId);
        return ResponseEntity.noContent().build();   // 204
    }
}
