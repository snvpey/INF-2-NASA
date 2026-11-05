package fr.miage.spacewatch.notification;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<NotificationEntity, Long> {

    // Requête générée par Spring Data à partir du nom de la méthode (comme existsByEmail dans UserRepository) :
    //   findByUserId         -> where notification.user.id = :userId
    //   OrderByCreatedAtDesc -> order by created_at desc (du plus récent au plus ancien)
    List<NotificationEntity> findByUserIdOrderByCreatedAtDesc(Long userId);
}
