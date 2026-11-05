package fr.miage.spacewatch.notification;

import java.time.Instant;

// Ce que reçoit le front (interface AppNotification dans models.ts).
// On ne renvoie pas l'entité : elle contient l'utilisateur en LAZY, que Jackson ne pourrait pas lire
// une fois la transaction fermée (open-in-view=false).
public record NotificationView(Long id, String message, boolean read, Instant createdAt) {

    // Conversion entité -> DTO (même principe que UserView.from(UserEntity))
    public static NotificationView from(NotificationEntity n) {
        return new NotificationView(n.getId(), n.getMessage(), n.isRead(), n.getCreatedAt());
    }
}
