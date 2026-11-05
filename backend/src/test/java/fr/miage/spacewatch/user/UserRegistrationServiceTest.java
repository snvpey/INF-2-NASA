package fr.miage.spacewatch.user;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.util.concurrent.atomic.AtomicBoolean;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import fr.miage.spacewatch.messaging.UserCreatedEvent;
import fr.miage.spacewatch.messaging.UserEventEnricher;
import fr.miage.spacewatch.messaging.UserEventPublisher;

@DataJpaTest
@Import({UserService.class, UserRegistrationService.class})
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class UserRegistrationServiceTest {

    @Autowired UserRegistrationService registrationService;
    @Autowired UserRepository userRepository;

    @MockitoBean UserEventPublisher eventPublisher;
    @MockitoBean UserEventEnricher eventEnricher;

    // L'enrichissement du titre APOD est testé dans UserEventEnricherTest : ici l'enricher
    // est transparent (renvoie l'événement reçu tel quel).
    @BeforeEach
    void enricherTransparent() {
        when(eventEnricher.enrich(any())).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @AfterEach
    void nettoyer() {
        userRepository.deleteAll();
    }

    @Test
    void creation_reussie_produit_exactement_un_message() {
        registrationService.register(new UserRequest("Alice", "alice@example.org"));

        verify(eventPublisher, times(1)).publish(any(UserCreatedEvent.class));
        assertThat(userRepository.count()).isEqualTo(1);
    }

    @Test
    void email_duplique_produit_zero_message_et_aucune_ligne_en_plus() {
        userRepository.save(new UserEntity("Alice", "alice@example.org"));

        assertThatThrownBy(() ->
                registrationService.register(new UserRequest("Autre", "alice@example.org")))
                .isInstanceOf(EmailAlreadyUsedException.class);

        verifyNoInteractions(eventPublisher);
        assertThat(userRepository.count()).isEqualTo(1);
    }

    @Test
    void nom_invalide_produit_zero_message_et_zero_ligne() {
        assertThatThrownBy(() ->
                registrationService.register(new UserRequest("  ", "bob@example.org")))
                .isInstanceOf(InvalidNameException.class);

        verifyNoInteractions(eventPublisher);
        assertThat(userRepository.count()).isZero();
    }

    @Test
    void le_message_est_publie_hors_de_toute_transaction_donc_apres_le_commit() {
        AtomicBoolean transactionActive = new AtomicBoolean(true);
        doAnswer(invocation -> {
            transactionActive.set(TransactionSynchronizationManager.isActualTransactionActive());
            return null;
        }).when(eventPublisher).publish(any());

        registrationService.register(new UserRequest("Alice", "alice@example.org"));

        assertThat(transactionActive).isFalse();
    }
}