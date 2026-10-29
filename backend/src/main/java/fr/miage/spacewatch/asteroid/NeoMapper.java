package fr.miage.spacewatch.asteroid;

import java.util.List;

import fr.miage.spacewatch.nasa.NasaNeo;

// Pattern : Message Translator.
// Traduit le DTO NASA (NasaNeo, déjà converti chaînes -> nombres par Jackson dans NasaClient)
// vers notre modèle métier (AsteroidEntity + CloseApproach).
public final class NeoMapper {

    private NeoMapper() {}

    public static AsteroidEntity toEntity(NasaNeo neo) {
        List<CloseApproach> closeApproaches = neo.closeApproachData().stream()
                .map(NeoMapper::toCloseApproach)
                .toList();

        return new AsteroidEntity(
                neo.id(),
                neo.name(),
                neo.nasaJplUrl(),
                neo.absoluteMagnitudeH(),
                neo.estimatedDiameter().kilometers().min(),
                neo.estimatedDiameter().kilometers().max(),
                neo.potentiallyHazardous(),
                closeApproaches);
    }

    private static CloseApproach toCloseApproach(NasaNeo.CloseApproach c) {
        return new CloseApproach(
                c.closeApproachDate(),
                c.relativeVelocity().kilometersPerHour(),
                c.missDistance().kilometers(),
                c.orbitingBody());
    }
}
