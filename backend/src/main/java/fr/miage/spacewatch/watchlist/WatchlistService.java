package fr.miage.spacewatch.watchlist;

import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import fr.miage.spacewatch.asteroid.AsteroidEntity;
import fr.miage.spacewatch.asteroid.AsteroidNotFoundException;
import fr.miage.spacewatch.asteroid.AsteroidRepository;
import fr.miage.spacewatch.asteroid.AsteroidSummaryView;
import fr.miage.spacewatch.user.UserEntity;
import fr.miage.spacewatch.user.UserNotFoundException;
import fr.miage.spacewatch.user.UserRepository;

// SCRUM-26 : logique métier de la watchlist (astéroïdes suivis par un utilisateur).
// Il n'y a pas de WatchlistRepository : la watchlist est la collection UserEntity.watchlist,
// stockée dans la table de jointure user_watchlist. Ajouter ou retirer un élément de cette
// collection pendant la transaction suffit, Hibernate fait l'INSERT / DELETE dans user_watchlist.
@Service
public class WatchlistService {

    private final UserRepository userRepository;
    private final AsteroidRepository asteroidRepository;

    public WatchlistService(UserRepository userRepository, AsteroidRepository asteroidRepository) {
        this.userRepository = userRepository;
        this.asteroidRepository = asteroidRepository;
    }

    // Astéroïdes suivis, triés par nom (un Set n'a pas d'ordre : sans tri, l'ordre changerait
    // d'un appel à l'autre côté front).
    // Les DTO sont construits DANS la transaction : la watchlist est LAZY, la lire après
    // la fermeture de la session lèverait une LazyInitializationException (voir AsteroidService).
    @Transactional(readOnly = true)
    public List<AsteroidSummaryView> findByUser(Long userId) {
        return getUserOrThrow(userId).getWatchlist().stream()
                .sorted(Comparator.comparing(AsteroidEntity::getName))
                .map(AsteroidSummaryView::from)
                .toList();
    }

    // Ajout idempotent : ajouter deux fois le même astéroïde ne crée pas de doublon.
    // Renvoie true s'il vient d'être ajouté, false s'il était déjà suivi :
    // le controller s'en sert pour répondre 201 la première fois, 200 ensuite.
    @Transactional
    public boolean add(Long userId, String asteroidId) {
        UserEntity user = getUserOrThrow(userId);
        AsteroidEntity asteroid = getAsteroidOrThrow(asteroidId);
        return user.addToWatchlist(asteroid);
    }

    // Retrait : ne fait rien si l'astéroïde n'était pas suivi (le résultat est le même : il n'est plus suivi).
    @Transactional
    public void remove(Long userId, String asteroidId) {
        UserEntity user = getUserOrThrow(userId);
        AsteroidEntity asteroid = getAsteroidOrThrow(asteroidId);
        user.removeFromWatchlist(asteroid);
    }

    // Utilisateur ou astéroïde inconnu -> exception que GlobalExceptionHandler transforme en 404
    private UserEntity getUserOrThrow(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("Utilisateur introuvable : " + userId));
    }

    private AsteroidEntity getAsteroidOrThrow(String asteroidId) {
        return asteroidRepository.findById(asteroidId)
                .orElseThrow(() -> new AsteroidNotFoundException("Astéroïde introuvable : " + asteroidId));
    }
}
