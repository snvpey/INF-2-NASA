package fr.miage.spacewatch.asteroid;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** Passage rapproché d'un astéroïde près d'un corps (la Terre en général). */
@Entity
@Table(name = "close_approach")
public class CloseApproach {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "approach_date", nullable = false)
    private LocalDate approachDate;

    /** Pattern : Embedded Value (voir {@link MissDistance}). */
    @Embedded
    private MissDistance missDistance;

    @Column(name = "velocity_kmh")
    private double velocityKmh;

    @Column(name = "orbiting_body")
    private String orbitingBody;

    // Côté propriétaire de la relation : porte la clé étrangère asteroid_id
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "asteroid_id", nullable = false)
    private AsteroidEntity asteroid;

    protected CloseApproach() {}

    public CloseApproach(LocalDate approachDate, MissDistance missDistance,
                         double velocityKmh, String orbitingBody) {
        this.approachDate = approachDate;
        this.missDistance = missDistance;
        this.velocityKmh = velocityKmh;
        this.orbitingBody = orbitingBody;
    }

    public Long getId() { return id; }
    public LocalDate getApproachDate() { return approachDate; }
    public MissDistance getMissDistance() { return missDistance; }
    public double getVelocityKmh() { return velocityKmh; }
    public String getOrbitingBody() { return orbitingBody; }
    public AsteroidEntity getAsteroid() { return asteroid; }
    void setAsteroid(AsteroidEntity asteroid) { this.asteroid = asteroid; }
}