package com.platform.deck.card.service.service.impl;

import com.platform.deck.card.service.entity.Card;
import com.platform.deck.card.service.entity.Deck;
import com.platform.deck.card.service.mapper.CardMapper;
import com.platform.deck.card.service.mapper.InternalCallMapper;
import com.platform.deck.card.service.model.internal.BulkCardRequest;
import com.platform.deck.card.service.model.internal.BulkCardResponse;
import com.platform.deck.card.service.model.internal.OwnerResponse;
import com.platform.deck.card.service.model.internal.Sm2UpdateRequest;
import com.platform.deck.card.service.model.internal.Sm2UpdateResponse;
import com.platform.deck.card.service.model.request.CardRequest;
import com.platform.deck.card.service.model.response.CardResponse;
import com.platform.deck.card.service.model.response.PagedResponse;
import com.platform.deck.card.service.repository.CardRepository;
import com.platform.deck.card.service.repository.DeckRepository;
import com.platform.deck.card.service.service.ServiceValidation;
import com.platform.deck.card.service.exception.ForbiddenException;
import com.platform.deck.card.service.exception.ResourceNotFoundException;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static com.platform.deck.card.service.util.TestUtil.*;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.doThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class InternalCallsServiceImplTest {

    @Mock
    private DeckRepository deckRepository;

    @Mock
    private InternalCallMapper internalCallMapper;

    @Mock
    private CardRepository cardRepository;

    @Mock
    private CardMapper cardMapper;
    @Mock
    private ServiceValidation serviceValidation;

    @InjectMocks
    private InternalCallsServiceImpl internalCallsService;

    private Deck deck;
    private Card card;
    private OwnerResponse ownerResponse;
    private CardResponse cardResponse;
    private Sm2UpdateResponse sm2UpdateResponse;

    @BeforeEach
    void setUp() {
        deck = testDeck();
        card = testCard();
        ownerResponse = testOwnerResponse();
        cardResponse = testCardResponse();
        sm2UpdateResponse = testSm2Response();
    }

    @Nested
    class GetOwner {

        @Test
        void getOwner_ShouldReturnOwnerResponse_WhenDeckExists() {

            when(deckRepository.findById(DECK_ID)).thenReturn(Optional.of(deck));
            when(internalCallMapper.mapToInternalResponse(deck)).thenReturn(ownerResponse);

            OwnerResponse actualResponse = internalCallsService.getOwner(DECK_ID);

            assertNotNull(actualResponse);
            assertEquals(ownerResponse.getUserId(), actualResponse.getUserId());
            assertEquals(ownerResponse.getDeckId(), actualResponse.getDeckId());

            InOrder inOrder = inOrder(deckRepository, internalCallMapper);
            inOrder.verify(deckRepository).findById(DECK_ID);
            inOrder.verify(internalCallMapper).mapToInternalResponse(deck);
        }
    }

    @Nested
    class ListDueCards {

        @Test
        void listDueCards_ShouldReturnListOfCardResponses_WhenDeckExists() {

            int limit = 10;
            List<Card> dueCards = List.of(card);

            when(deckRepository.existsById(DECK_ID)).thenReturn(true);
            when(cardRepository.findByDeckIdAndNextReviewDateLessThanEqual(eq(DECK_ID), any(LocalDate.class), eq(limit)))
                    .thenReturn(dueCards);
            when(cardMapper.mapToCardResponse(card)).thenReturn(cardResponse);

            List<CardResponse> actualResponses = internalCallsService.listDueCards(DECK_ID, limit);

            assertNotNull(actualResponses);
            assertEquals(1, actualResponses.size());
            assertEquals(cardResponse, actualResponses.get(0));

            InOrder inOrder = inOrder(deckRepository, cardRepository, cardMapper);
            inOrder.verify(deckRepository).existsById(DECK_ID);
            inOrder.verify(cardRepository).findByDeckIdAndNextReviewDateLessThanEqual(eq(DECK_ID), any(LocalDate.class), eq(limit));
            inOrder.verify(cardMapper).mapToCardResponse(card);
        }
    }

    @Nested
    class ListCards {
        @Test
        void listCards_ShouldReturnAllCardsOfTheDeck() {
            when(deckRepository.existsById(DECK_ID)).thenReturn(true);
            when(cardRepository.findByDeckId(DECK_ID)).thenReturn(List.of(card, card));
            when(cardMapper.mapToCardResponse(card)).thenReturn(cardResponse);

            assertEquals(2, internalCallsService.listCards(DECK_ID).size());
        }

        @Test
        void listCards_ShouldThrowNotFound_WhenDeckDoesNotExist() {
            when(deckRepository.existsById(DECK_ID)).thenReturn(false);

            assertThrows(ResourceNotFoundException.class, () -> internalCallsService.listCards(DECK_ID));
        }
    }

    @Nested
    class ListCardsPage {
        @Test
        void listCardsPage_ShouldReturnOnePageOldestFirst() {
            when(deckRepository.existsById(DECK_ID)).thenReturn(true);
            when(cardRepository.findByDeckIdOrderByCreatedAtAsc(DECK_ID, PageRequest.of(1, 2)))
                    .thenReturn(new PageImpl<>(List.of(card), PageRequest.of(1, 2), 3));
            when(cardMapper.mapToCardResponse(card)).thenReturn(cardResponse);

            PagedResponse<CardResponse> page = internalCallsService.listCardsPage(DECK_ID, 1, 2);

            assertEquals(1, page.getContent().size());
            assertEquals(1, page.getPage());
            assertEquals(2, page.getPageSize());
            assertEquals(3, page.getTotalElements());
            assertEquals(2, page.getTotalPages());
        }

        @Test
        void listCardsPage_ShouldThrowNotFound_WhenDeckDoesNotExist() {
            when(deckRepository.existsById(DECK_ID)).thenReturn(false);

            assertThrows(ResourceNotFoundException.class, () -> internalCallsService.listCardsPage(DECK_ID, 0, 100));
        }
    }

    @Nested
    class BulkCreateCards {
        @Test
        void bulkCreateCards_ShouldSaveAllCardsForTheOwner() {
            CardRequest first = CardRequest.builder().front("a").back("1").build();
            CardRequest second = CardRequest.builder().front("b").back("2").build();
            Card firstCard = Card.builder().front("a").back("1").build();
            Card secondCard = Card.builder().front("b").back("2").build();
            when(cardMapper.mapToCard(first, DECK_ID, "owner-1")).thenReturn(firstCard);
            when(cardMapper.mapToCard(second, DECK_ID, "owner-1")).thenReturn(secondCard);

            BulkCardResponse response = internalCallsService.bulkCreateCards(DECK_ID,
                    BulkCardRequest.builder().ownerId("owner-1").cards(List.of(first, second)).build());

            assertEquals(2, response.created());
            verify(serviceValidation).validateDeckOwnership(DECK_ID, "owner-1");
            ArgumentCaptor<List<Card>> saved = ArgumentCaptor.forClass(List.class);
            verify(cardRepository).saveAll(saved.capture());
            assertEquals(List.of(firstCard, secondCard), saved.getValue());
        }

        @Test
        void bulkCreateCards_ShouldSkipFrontsTheDeckHasAndRepeatsWithinTheRequest() {
            CardRequest known = CardRequest.builder().front(" Das  hund").back("1").build();
            CardRequest fresh = CardRequest.builder().front("Die Katze").back("2").build();
            CardRequest repeated = CardRequest.builder().front("die katze").back("3").build();
            Card freshCard = Card.builder().front("Die Katze").back("2").build();
            when(cardRepository.findFrontsByDeckId(DECK_ID)).thenReturn(List.of(Card.builder().id("c1").front("Das Hund").build()));
            when(cardMapper.mapToCard(fresh, DECK_ID, "owner-1")).thenReturn(freshCard);

            BulkCardResponse response = internalCallsService.bulkCreateCards(DECK_ID,
                    BulkCardRequest.builder().ownerId("owner-1").cards(List.of(known, fresh, repeated)).build());

            assertEquals(1, response.created());
            assertEquals(2, response.skipped());
            verify(cardRepository).saveAll(List.of(freshCard));
        }

        @Test
        void bulkCreateCards_ShouldSaveNothing_WhenEveryCardIsADuplicate() {
            when(cardRepository.findFrontsByDeckId(DECK_ID)).thenReturn(List.of(Card.builder().id("c1").front("Das Hund").build()));

            BulkCardResponse response = internalCallsService.bulkCreateCards(DECK_ID,
                    BulkCardRequest.builder().ownerId("owner-1").cards(List.of(testCardRequest())).build());

            assertEquals(0, response.created());
            assertEquals(1, response.skipped());
            verify(cardRepository, never()).saveAll(any());
        }

        @Test
        void bulkCreateCards_ShouldSaveNothing_WhenTheDeckBelongsToSomeoneElse() {
            doThrow(new ForbiddenException("Access denied")).when(serviceValidation).validateDeckOwnership(DECK_ID, "owner-1");

            assertThrows(ForbiddenException.class, () -> internalCallsService.bulkCreateCards(DECK_ID,
                    BulkCardRequest.builder().ownerId("owner-1").cards(List.of(testCardRequest())).build()));
            verify(cardRepository, never()).saveAll(any());
        }
    }

    @Nested
    class UpdateSm {

        @Test
        void updateSm_ShouldReturnSm2UpdateResponse_WhenCardExists() {

            Sm2UpdateRequest request = testSm2Request();

            when(cardRepository.findById(CARD_ID)).thenReturn(Optional.of(card));
            when(cardRepository.save(card)).thenReturn(card);
            when(internalCallMapper.mapToSm2Response(card)).thenReturn(sm2UpdateResponse);

            Sm2UpdateResponse actualResponse = internalCallsService.updateSm(CARD_ID, request);

            assertNotNull(actualResponse);
            assertEquals(sm2UpdateResponse.getEaseFactor(), actualResponse.getEaseFactor());
            assertEquals(sm2UpdateResponse.getInterval(), actualResponse.getInterval());

            InOrder inOrder = inOrder(cardRepository, internalCallMapper);
            inOrder.verify(cardRepository).findById(CARD_ID);
            inOrder.verify(cardRepository).save(card);
            inOrder.verify(internalCallMapper).mapToSm2Response(card);
        }
    }
}
