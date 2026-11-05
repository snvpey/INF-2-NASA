package fr.miage.spacewatch.favorite;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FavoriteRepository extends JpaRepository<FavoriteEntity, Long> {

    List<FavoriteEntity> findByUserIdOrderByApodDateDesc(Long userId);

    boolean existsByUserIdAndApodDate(Long userId, LocalDate apodDate);
}
