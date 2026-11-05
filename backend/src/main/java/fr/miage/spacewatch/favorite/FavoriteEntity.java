package fr.miage.spacewatch.favorite;

import java.time.Instant;
import java.time.LocalDate;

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
import jakarta.persistence.UniqueConstraint;

// SCRUM-27 : favori APOD d'un utilisateur. Contrainte unique (user, apod_date) : on ne met
// pas deux fois la même photo en favori pour un même utilisateur.
@Entity
@Table(name = "favorites", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "apod_date"}))
public class FavoriteEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "apod_date", nullable = false)
    private LocalDate apodDate;

    @Column(nullable = false)
    private String title;

    @Column(name = "image_url", nullable = false)
    private String imageUrl;

    @Column(name = "media_type", nullable = false)
    private String mediaType;

    @Column(nullable = false, updatable = false)
    private Instant savedAt;

    // Côté propriétaire de la relation, comme NotificationEntity.user
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserEntity user;

    protected FavoriteEntity() {}

    public FavoriteEntity(UserEntity user, LocalDate apodDate, String title, String imageUrl, String mediaType) {
        this.user = user;
        this.apodDate = apodDate;
        this.title = title;
        this.imageUrl = imageUrl;
        this.mediaType = mediaType;
    }

    @PrePersist
    void onCreate() {
        this.savedAt = Instant.now();
    }

    public Long getId() { return id; }
    public LocalDate getApodDate() { return apodDate; }
    public String getTitle() { return title; }
    public String getImageUrl() { return imageUrl; }
    public String getMediaType() { return mediaType; }
    public Instant getSavedAt() { return savedAt; }
    public UserEntity getUser() { return user; }
}
