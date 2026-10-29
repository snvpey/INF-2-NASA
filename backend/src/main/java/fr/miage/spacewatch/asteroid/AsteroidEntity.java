package fr.miage.spacewatch.asteroid;

import java.util.List;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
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
    private double absoluteMagnitudeH;

    @Column(name = "estimated_diameter_km_min")
    private double estimatedDiameterKmMin;

    @Column(name = "estimated_diameter_km_max")
    private double estimatedDiameterKmMax;

    @Column(name = "potentially_hazardous")
    private boolean potentiallyHazardous;

    @ElementCollection
    @CollectionTable(name = "asteroid_close_approaches", joinColumns = @JoinColumn(name = "asteroid_id"))
    private List<CloseApproach> closeApproaches;

    protected AsteroidEntity() {}

    public AsteroidEntity(String id, String name, String nasaJplUrl, double absoluteMagnitudeH,
                           double estimatedDiameterKmMin, double estimatedDiameterKmMax,
                           boolean potentiallyHazardous, List<CloseApproach> closeApproaches) {
        this.id = id;
        this.name = name;
        this.nasaJplUrl = nasaJplUrl;
        this.absoluteMagnitudeH = absoluteMagnitudeH;
        this.estimatedDiameterKmMin = estimatedDiameterKmMin;
        this.estimatedDiameterKmMax = estimatedDiameterKmMax;
        this.potentiallyHazardous = potentiallyHazardous;
        this.closeApproaches = closeApproaches;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getNasaJplUrl() { return nasaJplUrl; }
    public double getAbsoluteMagnitudeH() { return absoluteMagnitudeH; }
    public double getEstimatedDiameterKmMin() { return estimatedDiameterKmMin; }
    public double getEstimatedDiameterKmMax() { return estimatedDiameterKmMax; }
    public boolean isPotentiallyHazardous() { return potentiallyHazardous; }
    public List<CloseApproach> getCloseApproaches() { return closeApproaches; }
}
