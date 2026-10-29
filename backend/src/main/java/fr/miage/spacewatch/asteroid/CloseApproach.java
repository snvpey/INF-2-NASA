package fr.miage.spacewatch.asteroid;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class CloseApproach {

    @Column(name = "close_approach_date")
    private LocalDate closeApproachDate;

    @Column(name = "relative_velocity_km_per_hour")
    private double relativeVelocityKmPerHour;

    @Column(name = "miss_distance_km")
    private double missDistanceKm;

    @Column(name = "orbiting_body")
    private String orbitingBody;

    protected CloseApproach() {}

    public CloseApproach(LocalDate closeApproachDate, double relativeVelocityKmPerHour,
                          double missDistanceKm, String orbitingBody) {
        this.closeApproachDate = closeApproachDate;
        this.relativeVelocityKmPerHour = relativeVelocityKmPerHour;
        this.missDistanceKm = missDistanceKm;
        this.orbitingBody = orbitingBody;
    }

    public LocalDate getCloseApproachDate() { return closeApproachDate; }
    public double getRelativeVelocityKmPerHour() { return relativeVelocityKmPerHour; }
    public double getMissDistanceKm() { return missDistanceKm; }
    public String getOrbitingBody() { return orbitingBody; }
}
