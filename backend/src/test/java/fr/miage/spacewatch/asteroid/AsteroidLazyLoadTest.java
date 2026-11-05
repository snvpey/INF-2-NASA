package fr.miage.spacewatch.asteroid;

import static org.assertj.core.api.Assertions.*;

import java.time.LocalDate;
import java.util.List;

import org.hibernate.Hibernate;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

import jakarta.persistence.EntityManager;

@DataJpaTest(properties = {
        "spring.jpa.properties.hibernate.generate_statistics=true",
        "spring.jpa.properties.hibernate.format_sql=true"
})
class AsteroidLazyLoadTest {

    @Autowired
    AsteroidRepository repository;

    @Autowired
    EntityManager em;

    private Statistics stats;

    @BeforeEach
    void preparerDonnees() {
        AsteroidEntity dangereux = asteroide("9000001", "Test dangereux", true);
        dangereux.addCloseApproach(passage(LocalDate.of(2026, 11, 10), 5_000_000, 13.0));
        dangereux.addCloseApproach(passage(LocalDate.of(2027, 3, 2), 9_000_000, 23.4));

        AsteroidEntity inoffensif = asteroide("9000002", "Test inoffensif", false);
        inoffensif.addCloseApproach(passage(LocalDate.of(2026, 12, 1), 30_000_000, 78.0));

        em.persist(dangereux);
        em.persist(inoffensif);
        em.flush();
        em.clear();   // vide le cache : sinon les objets ci-dessus seraient réutilisés

        stats = em.getEntityManagerFactory().unwrap(SessionFactory.class).getStatistics();
        stats.clear();
    }

    @Test
    void listing_ne_charge_pas_les_passages() {
        System.out.println("=== LISTING : aucune requete sur close_approach attendue ===");

        List<AsteroidEntity> liste = repository.findByHazardousTrue();

        assertThat(liste).hasSize(1);
        assertThat(liste.get(0).getName()).isEqualTo("Test dangereux");
        assertThat(Hibernate.isInitialized(liste.get(0).getCloseApproaches())).isFalse();
        assertThat(stats.getPrepareStatementCount()).isEqualTo(1);   // un seul SELECT
        assertThat(stats.getCollectionFetchCount()).isZero();
    }

    @Test
    void acceder_a_la_collection_declenche_la_requete_sur_close_approach() {
        System.out.println("=== ACCES LAZY : la requete close_approach apparait ici ===");

        AsteroidEntity dangereux = repository.findByHazardousTrue().get(0);
        assertThat(Hibernate.isInitialized(dangereux.getCloseApproaches())).isFalse();

        int taille = dangereux.getCloseApproaches().size();   // premier accès réel

        assertThat(taille).isEqualTo(2);
        assertThat(Hibernate.isInitialized(dangereux.getCloseApproaches())).isTrue();
        assertThat(stats.getCollectionFetchCount()).isEqualTo(1);
    }

    @Test
    void detail_charge_asteroide_et_passages_en_une_seule_requete() {
        System.out.println("=== DETAIL : close_approach chargee par un JOIN FETCH ===");

        AsteroidEntity detail = repository.findDetailById("9000001").orElseThrow();

        assertThat(Hibernate.isInitialized(detail.getCloseApproaches())).isTrue();
        assertThat(detail.getCloseApproaches()).hasSize(2);
        assertThat(stats.getPrepareStatementCount()).isEqualTo(1);
    }

    // --- données de test synthétiques ---

    private AsteroidEntity asteroide(String id, String nom, boolean dangereux) {
        return new AsteroidEntity(id, nom, "https://example.org/" + id, 20.0,
                dangereux, new EstimatedDiameter(0.1, 0.3));
    }

    private CloseApproach passage(LocalDate date, double km, double lunar) {
        return new CloseApproach(date, new MissDistance(km, lunar), 25_000.0, "Earth");
    }
}