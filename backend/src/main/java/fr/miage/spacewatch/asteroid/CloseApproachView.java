package fr.miage.spacewatch.asteroid;

import java.time.LocalDate;

public record CloseApproachView(
        LocalDate approachDate,
        double missDistanceKm,
        double missDistanceLunar,
        double velocityKmh,
        String orbitingBody) {

    static CloseApproachView from(CloseApproach c) {
        return new CloseApproachView(
                c.getApproachDate(),
                c.getMissDistance().getKm(),
                c.getMissDistance().getLunar(),
                c.getVelocityKmh(),
                c.getOrbitingBody());
    }
}