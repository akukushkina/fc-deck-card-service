package com.platform.deck.card.service.service.impl;

import com.platform.deck.card.service.repository.CardRepository;
import com.platform.deck.card.service.repository.DeckRepository;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserDataCleanupServiceImplTest {

    @Mock
    private CardRepository cardRepository;

    @Mock
    private DeckRepository deckRepository;

    private SimpleMeterRegistry meters;
    private UserDataCleanupServiceImpl service;

    @BeforeEach
    void setUp() {
        meters = new SimpleMeterRegistry();
        service = new UserDataCleanupServiceImpl(cardRepository, deckRepository, meters);
    }

    @Test
    @DisplayName("Deletes the user's data from every collection, in order, and counts it")
    void deletesEverythingOfTheUser() {
        // GIVEN
        when(cardRepository.deleteByOwnerId("alice")).thenReturn(3L);
        when(deckRepository.deleteByOwnerId("alice")).thenReturn(4L);

        // WHEN
        service.deleteUserData("alice");

        // THEN
        InOrder inOrder = inOrder(cardRepository, deckRepository);
        inOrder.verify(cardRepository).deleteByOwnerId("alice");
        inOrder.verify(deckRepository).deleteByOwnerId("alice");
        assertThat(meters.get("userdata.deleted").tag("collection", "cards").counter().count()).isEqualTo(3.0);
        assertThat(meters.get("userdata.deleted").tag("collection", "decks").counter().count()).isEqualTo(4.0);
    }

    @Test
    @DisplayName("A user without data is not an error, so a redelivered event does no harm")
    void aUserWithoutDataIsNotAnError() {
        // WHEN
        service.deleteUserData("nobody");

        // THEN
        assertThat(meters.get("userdata.deleted").tag("collection", "cards").counter().count()).isZero();
        assertThat(meters.get("userdata.deleted").tag("collection", "decks").counter().count()).isZero();
    }

    @Test
    @DisplayName("A failing delete is passed on, so the event is retried")
    void aFailingDeleteIsPassedOn() {
        // GIVEN
        when(cardRepository.deleteByOwnerId("alice")).thenThrow(new IllegalStateException("db down"));

        // WHEN / THEN
        assertThatThrownBy(() -> service.deleteUserData("alice")).isInstanceOf(IllegalStateException.class);
        verifyNoInteractions(deckRepository);
    }
}