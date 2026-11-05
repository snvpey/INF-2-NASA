package fr.miage.spacewatch.asteroid;

import fr.miage.spacewatch.nasa.NasaNeo;

/**
 * Pattern : Message Translator.
 * Traduit le DTO NASA (NasaNeo) vers notre modèle métier (AsteroidEntity + CloseApproach).
 */
public final class NeoMapper {

    private NeoMapper() {}

    public static AsteroidEntity toEntity(NasaNeo neo) {
        AsteroidEntity asteroid = new AsteroidEntity(
                neo.id(),
                neo.name(),
                neo.nasaJplUrl(),
                neo.absoluteMagnitudeH(),
                neo.potentiallyHazardous(),
                new EstimatedDiameter(
                        neo.estimatedDiameter().kilometers().min(),
                        neo.estimatedDiameter().kilometers().max()));

        neo.closeApproachData().stream()
                .map(NeoMapper::toCloseApproach)
                .forEach(asteroid::addCloseApproach);
        return asteroid;
    }

    private static CloseApproach toCloseApproach(NasaNeo.CloseApproach c) {
        return new CloseApproach(
                c.closeApproachDate(),
                new MissDistance(c.missDistance().kilometers(), c.missDistance().lunar()),
                c.relativeVelocity().kilometersPerHour(),
                c.orbitingBody());
    }
}