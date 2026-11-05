package fr.miage.spacewatch.asteroid;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AsteroidRepository extends JpaRepository<AsteroidEntity, String> {

    // Listing : ne charge pas les passages (lazy)
    List<AsteroidEntity> findByHazardousTrue();
    List<AsteroidEntity> findByHazardousFalse();
    // Détail : charge l'astéroïde et ses passages en une seule requête
    @Query("select a from AsteroidEntity a left join fetch a.closeApproaches where a.id = :id")
    Optional<AsteroidEntity> findDetailById(@Param("id") String id);
}