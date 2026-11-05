package fr.miage.spacewatch.user;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import fr.miage.spacewatch.asteroid.AsteroidEntity;
import fr.miage.spacewatch.favorite.FavoriteEntity;
import fr.miage.spacewatch.notification.NotificationEntity;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "app_users")
public class UserEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;
    
    // SCRUM-28 : notifications de l'utilisateur. La clé étrangère user_id est dans la table
    // notifications (mappedBy = "user" : c'est NotificationEntity.user qui porte la relation).
    // cascade ALL + orphanRemoval : supprimer l'utilisateur supprime aussi ses notifications,
    // sinon la base refuserait de supprimer un utilisateur encore référencé par une notification.
    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<NotificationEntity> notifications = new ArrayList<>();

    // SCRUM-27 : favoris APOD de l'utilisateur, même principe que les notifications.
    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<FavoriteEntity> favorites = new ArrayList<>();

    // SCRUM-26 : watchlist = astéroïdes suivis par l'utilisateur.
    // Relation plusieurs-à-plusieurs : un utilisateur suit plusieurs astéroïdes, et un astéroïde
    // peut être suivi par plusieurs utilisateurs. JPA la stocke dans la table de jointure
    // user_watchlist (user_id, asteroid_id), sans entité Java à écrire pour cette table.
    // UserEntity est le côté propriétaire (c'est lui qui a le @JoinTable) : quand on supprime
    // un utilisateur, Hibernate supprime aussi ses lignes de user_watchlist. Les astéroïdes,
    // eux, restent en base : pas de cascade, ils n'appartiennent pas à l'utilisateur.
    // Set et pas List : un même astéroïde ne peut pas être deux fois dans la watchlist.
    // Une @ManyToMany est LAZY par défaut : la watchlist n'est chargée que si on la lit.
    @ManyToMany
    @JoinTable(name = "user_watchlist",
               joinColumns = @JoinColumn(name = "user_id"),
               inverseJoinColumns = @JoinColumn(name = "asteroid_id"))
    private Set<AsteroidEntity> watchlist = new HashSet<>();

    //Constructeur vide car JPA a besoin pour fonctionner.
    protected UserEntity() {}

    public UserEntity(String name, String email) {
        this.name = name;
        this.email = email;
    }

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public Instant getCreatedAt() { return createdAt; }
    public List<NotificationEntity> getNotifications() { return notifications; }
    public List<FavoriteEntity> getFavorites() { return favorites; }
    public Set<AsteroidEntity> getWatchlist() { return watchlist; }

    // SCRUM-26 : Set.add renvoie false si l'astéroïde est déjà présent (et ne l'ajoute pas).
    // AsteroidEntity ne redéfinit pas equals() : la comparaison se fait sur l'objet Java,
    // ce qui marche car dans une même transaction Hibernate ne crée qu'un seul objet par ligne en base.
    public boolean addToWatchlist(AsteroidEntity asteroid) {
        return watchlist.add(asteroid);
    }

    public void removeFromWatchlist(AsteroidEntity asteroid) {
        watchlist.remove(asteroid);
    }
}