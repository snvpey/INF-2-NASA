package fr.miage.spacewatch.asteroid;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CloseApproachRepository extends JpaRepository<CloseApproach, Long> {

    List<CloseApproach> findByAsteroidIdOrderByApproachDateAsc(String asteroidId);
}