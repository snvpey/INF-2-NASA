package fr.miage.spacewatch.asteroid;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/*
 * Pattern : Embedded Value. Cet objet n'a ni identité ni table propre : ses champs
 * sont stockés comme colonnes de la table de l'astéroïde, mais manipulé comme un
 * seul objet cohérnt.
 */
@Embeddable
public class EstimatedDiameter {

    @Column(name = "estimated_diameter_km_min")
    private double minKm;

    @Column(name = "estimated_diameter_km_max")
    private double maxKm;

    protected EstimatedDiameter() {}

    public EstimatedDiameter(double minKm, double maxKm) {
        this.minKm = minKm;
        this.maxKm = maxKm;
    }

    public double getMinKm() { return minKm; }
    public double getMaxKm() { return maxKm; }
}