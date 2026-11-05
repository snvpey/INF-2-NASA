package fr.miage.spacewatch.favorite;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import fr.miage.spacewatch.apod.ApodService;
import fr.miage.spacewatch.apod.ApodView;
import fr.miage.spacewatch.user.UserEntity;
import fr.miage.spacewatch.user.UserNotFoundException;
import fr.miage.spacewatch.user.UserRepository;

// SCRUM-27 : logique métier des favoris APOD.
@Service
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final UserRepository userRepository;
    private final ApodService apodService;

    public FavoriteService(FavoriteRepository favoriteRepository, UserRepository userRepository,
                            ApodService apodService) {
        this.favoriteRepository = favoriteRepository;
        this.userRepository = userRepository;
        this.apodService = apodService;
    }

    // Récupère l'APOD de la date demandée via ApodService, puis l'enregistre en favori.
    // 409 si cette date est déjà en favori pour cet utilisateur.
    @Transactional
    public FavoriteView create(Long userId, LocalDate date) {
        UserEntity user = getUserOrThrow(userId);
        if (favoriteRepository.existsByUserIdAndApodDate(userId, date)) {
            throw new FavoriteAlreadyExistsException("Favori déjà existant pour le " + date);
        }

        ApodView apod = apodService.getApod(date);
        // Pour une image on garde hdUrl si elle existe (plus grande résolution), sinon url ;
        // pour une vidéo hdUrl est toujours null, donc on garde url (le lien de la vidéo).
        String imageUrl = apod.hdUrl() != null ? apod.hdUrl() : apod.url();

        FavoriteEntity saved = favoriteRepository.save(
                new FavoriteEntity(user, apod.date(), apod.title(), imageUrl, apod.mediaType()));
        return FavoriteView.from(saved);
    }

    @Transactional(readOnly = true)
    public List<FavoriteView> findByUser(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new UserNotFoundException("Utilisateur introuvable : " + userId);
        }
        return favoriteRepository.findByUserIdOrderByApodDateDesc(userId).stream()
                .map(FavoriteView::from)
                .toList();
    }

    // Retrait scopé à l'utilisateur : un favori d'un autre utilisateur est traité comme inexistant (404).
    @Transactional
    public void remove(Long userId, Long favoriteId) {
        FavoriteEntity favorite = favoriteRepository.findById(favoriteId)
                .orElseThrow(() -> new FavoriteNotFoundException("Favori introuvable : " + favoriteId));
        if (!favorite.getUser().getId().equals(userId)) {
            throw new FavoriteNotFoundException("Favori introuvable : " + favoriteId);
        }
        favoriteRepository.deleteById(favoriteId);
    }

    private UserEntity getUserOrThrow(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("Utilisateur introuvable : " + userId));
    }
}
