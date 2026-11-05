package fr.miage.spacewatch.asteroid;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/*
 * Pattern : Embedded Value. Les deux mesures décrivent la même grandeur elles
 * sont stockées dans les colonnes de la table close_approach.</p>
 */
@Embeddable
public class MissDistance {

    @Column(name = "miss_distance_km")
    private double km;

    @Column(name = "miss_distance_lunar")
    private double lunar;

    protected MissDistance() {}

    public MissDistance(double km, double lunar) {
        this.km = km;
        this.lunar = lunar;
    }

    public double getKm() { return km; }
    public double getLunar() { return lunar; }
}