package fr.miage.spacewatch.notification;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

// SCRUM-28 : endpoints des notifications (utilisés par la page /notifications du front, SCRUM-41)
//   GET   /users/{userId}/notifications -> notifications de l'utilisateur, la plus récente en premier
//   PATCH /notifications/{id}/read      -> marque la notification comme lue
// Pas de @RequestMapping sur la classe : les deux URL n'ont pas le même préfixe.
@RestController
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping("/users/{userId}/notifications")
    public List<NotificationView> findByUser(@PathVariable Long userId) {
        return notificationService.findByUser(userId);
    }

    // PATCH et pas PUT : on ne modifie qu'un seul champ (read), pas toute la notification.
    // Renvoie 200 avec la notification à jour.
    @PatchMapping("/notifications/{id}/read")
    public NotificationView markAsRead(@PathVariable Long id) {
        return notificationService.markAsRead(id);
    }
}
