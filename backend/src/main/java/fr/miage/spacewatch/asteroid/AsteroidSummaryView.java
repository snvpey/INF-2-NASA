package fr.miage.spacewatch.asteroid;

/** Vue de liste : aucune donnée de passage (la collection lazy n'est jamais touchée). */
public record AsteroidSummaryView(
        String id,
        String name,
        String nasaJplUrl,
        double absoluteMagnitude,
        boolean hazardous,
        double diameterMinKm,
        double diameterMaxKm) {

    public static AsteroidSummaryView from(AsteroidEntity a) {
        return new AsteroidSummaryView(
                a.getId(),
                a.getName(),
                a.getNasaJplUrl(),
                a.getAbsoluteMagnitude(),
                a.isHazardous(),
                a.getEstimatedDiameter().getMinKm(),
                a.getEstimatedDiameter().getMaxKm());
    }
}