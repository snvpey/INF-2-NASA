package fr.miage.spacewatch.asteroid;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "asteroids")
public class AsteroidEntity {

    @Id
    private String id;

    @Column(nullable = false)
    private String name;

    @Column(name = "nasa_jpl_url")
    private String nasaJplUrl;

    @Column(name = "absolute_magnitude_h")
    private double absoluteMagnitude;

    @Column(name = "potentially_hazardous")
    private boolean hazardous;

    /** Pattern : Embedded Value (voir {@link EstimatedDiameter}). */
    @Embedded
    private EstimatedDiameter estimatedDiameter;

    /**
     * Passages rapprochés de l'astéroïde.
     *
     * <p>Pattern : Lazy Load. La collection n'est pas chargée avec l'astéroïde :
     * Hibernate la remplace par un proxy et n'exécute la requête sur close_approach
     * qu'au premier accès à son contenu. Un listing d'astéroïdes ne touche donc pas
     * à cette table ; seul le détail la charge.</p>
     */
    @OneToMany(mappedBy = "asteroid", fetch = FetchType.LAZY,
               cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CloseApproach> closeApproaches = new ArrayList<>();

    protected AsteroidEntity() {}

    public AsteroidEntity(String id, String name, String nasaJplUrl, double absoluteMagnitude,
                          boolean hazardous, EstimatedDiameter estimatedDiameter) {
        this.id = id;
        this.name = name;
        this.nasaJplUrl = nasaJplUrl;
        this.absoluteMagnitude = absoluteMagnitude;
        this.hazardous = hazardous;
        this.estimatedDiameter = estimatedDiameter;
    }

    /** Garde les deux côtés de la relation synchronisés. */
    public void addCloseApproach(CloseApproach approach) {
        closeApproaches.add(approach);
        approach.setAsteroid(this);
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getNasaJplUrl() { return nasaJplUrl; }
    public double getAbsoluteMagnitude() { return absoluteMagnitude; }
    public boolean isHazardous() { return hazardous; }
    public EstimatedDiameter getEstimatedDiameter() { return estimatedDiameter; }
    public List<CloseApproach> getCloseApproaches() { return closeApproaches; }
}