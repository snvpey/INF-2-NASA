package fr.miage.spacewatch.favorite;

import java.time.Instant;
import java.time.LocalDate;

// Ce que reçoit le front (interface Favorite dans models.ts), même principe que NotificationView.
public record FavoriteView(Long id, LocalDate apodDate, String title, String imageUrl,
                            String mediaType, Instant savedAt) {

    public static FavoriteView from(FavoriteEntity f) {
        return new FavoriteView(f.getId(), f.getApodDate(), f.getTitle(), f.getImageUrl(),
                f.getMediaType(), f.getSavedAt());
    }
}
