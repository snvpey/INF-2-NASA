package fr.miage.spacewatch.favorite;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

// SCRUM-27 : endpoints des favoris APOD (utilisés par les pages /apod et /favorites du front)
//   GET    /users/{userId}/favorites               -> favoris, du plus récent au plus ancien
//   POST   /users/{userId}/favorites                -> 201 + le favori créé, 409 si doublon
//   DELETE /users/{userId}/favorites/{favoriteId}  -> 204
@RestController
@RequestMapping("/users/{userId}/favorites")
public class FavoriteController {

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    public List<FavoriteView> findByUser(@PathVariable Long userId) {
        return favoriteService.findByUser(userId);
    }

    @PostMapping
    public ResponseEntity<FavoriteView> create(@PathVariable Long userId, @Valid @RequestBody FavoriteRequest request) {
        FavoriteView created = favoriteService.create(userId, request.date());
        return ResponseEntity.status(201).body(created);
    }

    @DeleteMapping("/{favoriteId}")
    public ResponseEntity<Void> remove(@PathVariable Long userId, @PathVariable Long favoriteId) {
        favoriteService.remove(userId, favoriteId);
        return ResponseEntity.noContent().build();
    }
}
