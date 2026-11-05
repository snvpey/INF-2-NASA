package fr.miage.spacewatch.asteroid;

import static org.assertj.core.api.Assertions.*;

import java.time.LocalDate;
import java.util.List;

import org.hibernate.LazyInitializationException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@DataJpaTest
@Import(AsteroidService.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)   // pas de transaction englobante
class AsteroidServiceTest {

    @Autowired AsteroidService service;
    @Autowired AsteroidRepository repository;

    @BeforeEach
    void donnees() {
        AsteroidEntity dangereux = asteroide("9000001", "Test dangereux", true);
        dangereux.addCloseApproach(passage(LocalDate.of(2027, 3, 2)));
        dangereux.addCloseApproach(passage(LocalDate.of(2026, 11, 10)));

        AsteroidEntity inoffensif = asteroide("9000002", "Test inoffensif", false);
        inoffensif.addCloseApproach(passage(LocalDate.of(2026, 12, 1)));

        repository.save(dangereux);
        repository.save(inoffensif);
    }

    @AfterEach
    void nettoyer() {
        repository.deleteAll();
    }

    @Test
    void liste_sans_filtre_renvoie_tout() {
        assertThat(service.list(null)).extracting(AsteroidSummaryView::id)
                .containsExactlyInAnyOrder("9000001", "9000002");
    }

    @Test
    void liste_filtre_hazardous_true() {
        assertThat(service.list(true)).extracting(AsteroidSummaryView::id)
                .containsExactly("9000001");
    }

    @Test
    void liste_filtre_hazardous_false() {
        assertThat(service.list(false)).extracting(AsteroidSummaryView::id)
                .containsExactly("9000002");
    }

    @Test
    void detail_contient_les_passages_tries_sans_lazy_exception() {
        AsteroidDetailView detail = service.getDetail("9000001");

        assertThat(detail.closeApproaches()).hasSize(2);
        assertThat(detail.closeApproaches().get(0).approachDate())
                .isEqualTo(LocalDate.of(2026, 11, 10));   // trié par date croissante
    }

    @Test
    void detail_d_un_id_inconnu_leve_AsteroidNotFoundException() {
        assertThatThrownBy(() -> service.getDetail("inconnu"))
                .isInstanceOf(AsteroidNotFoundException.class);
    }

    @Test
    void sans_transaction_l_acces_lazy_echoue_ce_que_le_service_evite() {
        List<AsteroidEntity> liste = repository.findByHazardousTrue();

        assertThatThrownBy(() -> liste.get(0).getCloseApproaches().size())
                .isInstanceOf(LazyInitializationException.class);
    }

    private AsteroidEntity asteroide(String id, String nom, boolean dangereux) {
        return new AsteroidEntity(id, nom, "https://example.org/" + id, 20.0,
                dangereux, new EstimatedDiameter(0.1, 0.3));
    }

    private CloseApproach passage(LocalDate date) {
        return new CloseApproach(date, new MissDistance(5_000_000, 13.0), 25_000.0, "Earth");
    }
}