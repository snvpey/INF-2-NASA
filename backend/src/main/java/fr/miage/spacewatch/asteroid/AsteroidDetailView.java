package fr.miage.spacewatch.asteroid;

import java.util.Comparator;
import java.util.List;

/** Vue de détail : l'astéroïde et tous ses passages, triés par date. */
public record AsteroidDetailView(
        String id,
        String name,
        String nasaJplUrl,
        double absoluteMagnitude,
        boolean hazardous,
        double diameterMinKm,
        double diameterMaxKm,
        List<CloseApproachView> closeApproaches) {

    /** À appeler DANS la transaction : elle parcourt la collection lazy. */
    static AsteroidDetailView from(AsteroidEntity a) {
        List<CloseApproachView> approaches = a.getCloseApproaches().stream()
                .sorted(Comparator.comparing(CloseApproach::getApproachDate))
                .map(CloseApproachView::from)
                .toList();   // liste immuable, détachée de Hibernate

        return new AsteroidDetailView(
                a.getId(),
                a.getName(),
                a.getNasaJplUrl(),
                a.getAbsoluteMagnitude(),
                a.isHazardous(),
                a.getEstimatedDiameter().getMinKm(),
                a.getEstimatedDiameter().getMaxKm(),
                approaches);
    }
}