package fr.miage.spacewatch.notification;

import java.time.Instant;

import fr.miage.spacewatch.user.UserEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

// SCRUM-28 : une notification adressée à un utilisateur.
// Elles seront créées par le consumer JMS (SCRUM-33) : « Bienvenue {name} ! Photo du jour : ... »
@Entity
@Table(name = "notifications")
public class NotificationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String message;

    // READ est un mot réservé dans certaines bases SQL : la colonne s'appelle is_read en base,
    // mais le champ Java (et donc le JSON envoyé au front) reste "read"
    @Column(name = "is_read", nullable = false)
    private boolean read;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    // Plusieurs notifications pour un même utilisateur : c'est cette table qui porte
    // la clé étrangère user_id (côté propriétaire de la relation, comme CloseApproach -> AsteroidEntity).
    // LAZY : l'utilisateur n'est pas chargé quand on lit une notification, on n'en a pas besoin.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserEntity user;

    // Constructeur vide obligatoire pour JPA
    protected NotificationEntity() {}

    public NotificationEntity(UserEntity user, String message) {
        this.user = user;
        this.message = message;
        this.read = false;   // une nouvelle notification n'est jamais lue
    }

    // Date remplie automatiquement juste avant l'INSERT (même principe que UserEntity)
    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    // Pas de setRead(boolean) : une notification lue ne redevient pas non lue
    public void markAsRead() {
        this.read = true;
    }

    public Long getId() { return id; }
    public String getMessage() { return message; }
    public boolean isRead() { return read; }
    public Instant getCreatedAt() { return createdAt; }
    public UserEntity getUser() { return user; }
}
