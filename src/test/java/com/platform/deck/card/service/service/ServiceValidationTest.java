package com.platform.deck.card.service.service;

import com.platform.deck.card.service.entity.Card;
import com.platform.deck.card.service.entity.Deck;
import com.platform.deck.card.service.exception.ForbiddenException;
import com.platform.deck.card.service.exception.ResourceNotFoundException;
import com.platform.deck.card.service.repository.CardRepository;
import com.platform.deck.card.service.repository.DeckRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ServiceValidationTest {

    @Mock
    private DeckRepository deckRepository;
    @Mock
    private CardRepository cardRepository;

    private ServiceValidation validation() {
        return new ServiceValidation(deckRepository, cardRepository);
    }

    @Test
    void theOwnerGetsTheDeck() {
        Deck deck = Deck.builder().id("d1").ownerId("alice").name("German").build();
        when(deckRepository.findById("d1")).thenReturn(Optional.of(deck));

        assertThat(validation().validateDeckOwnership("d1", "alice")).isSameAs(deck);
    }

    @Test
    void anotherUserIsForbiddenFromTheDeck() {
        when(deckRepository.findById("d1")).thenReturn(Optional.of(Deck.builder().id("d1").ownerId("alice").build()));

        assertThatThrownBy(() -> validation().validateDeckOwnership("d1", "mallory"))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void aMissingDeckIsNotFound() {
        when(deckRepository.findById("nope")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> validation().validateDeckOwnership("nope", "alice"))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("nope");
    }

    @Test
    void theOwnerGetsTheCard() {
        Card card = Card.builder().id("c1").deckId("d1").ownerId("alice").front("Q").back("A").build();
        when(cardRepository.findById("c1")).thenReturn(Optional.of(card));

        assertThat(validation().validateCardOwnership("c1", "alice")).isSameAs(card);
    }

    @Test
    void anotherUserIsForbiddenFromTheCard() {
        when(cardRepository.findById("c1")).thenReturn(Optional.of(Card.builder().id("c1").ownerId("alice").build()));

        assertThatThrownBy(() -> validation().validateCardOwnership("c1", "mallory"))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void aMissingCardIsNotFound() {
        when(cardRepository.findById("c9")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> validation().validateCardOwnership("c9", "alice"))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("c9");
    }

    @Test
    void newCardsStartWithTheDefaultSm2State() {
        Card card = Card.builder().front("Q").back("A").build();

        assertThat(card.getEaseFactor()).isEqualTo(2.5f);
        assertThat(card.getInterval()).isEqualTo(1);
        assertThat(card.getNextReviewDate()).isNotNull();
    }
}