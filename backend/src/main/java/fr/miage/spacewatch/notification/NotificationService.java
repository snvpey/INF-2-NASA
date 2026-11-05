package fr.miage.spacewatch.notification;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import fr.miage.spacewatch.user.UserEntity;
import fr.miage.spacewatch.user.UserNotFoundException;
import fr.miage.spacewatch.user.UserRepository;

// SCRUM-28 : logique métier des notifications.
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    // Crée une notification pour un utilisateur.
    // Pas d'endpoint HTTP pour ça : c'est le consumer JMS (SCRUM-33) qui l'appellera
    // après la création d'un utilisateur (message de bienvenue).
    @Transactional
    public NotificationView create(Long userId, String message) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("Utilisateur introuvable : " + userId));
        NotificationEntity saved = notificationRepository.save(new NotificationEntity(user, message));
        return NotificationView.from(saved);
    }

    // Notifications d'un utilisateur, de la plus récente à la plus ancienne.
    // On vérifie d'abord que l'utilisateur existe : sinon on renverrait une liste vide (200)
    // pour un id inconnu, alors que c'est une erreur du client (404).
    @Transactional(readOnly = true)
    public List<NotificationView> findByUser(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new UserNotFoundException("Utilisateur introuvable : " + userId);
        }
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(NotificationView::from)
                .toList();
    }

    // Marque une notification comme lue. Pas besoin d'appeler save() : l'entité est suivie
    // par Hibernate pendant la transaction, la modification est enregistrée (UPDATE) à la fin
    // de la méthode (même principe que UserService.update).
    @Transactional
    public NotificationView markAsRead(Long id) {
        NotificationEntity notification = notificationRepository.findById(id)
                .orElseThrow(() -> new NotificationNotFoundException("Notification introuvable : " + id));
        notification.markAsRead();
        return NotificationView.from(notification);
    }
}
