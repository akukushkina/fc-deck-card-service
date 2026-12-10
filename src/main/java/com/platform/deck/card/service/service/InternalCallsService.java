package com.platform.deck.card.service.service;

import com.platform.deck.card.service.model.internal.BulkCardRequest;
import com.platform.deck.card.service.model.internal.BulkCardResponse;
import com.platform.deck.card.service.model.internal.OwnerResponse;
import com.platform.deck.card.service.model.internal.Sm2UpdateRequest;
import com.platform.deck.card.service.model.internal.Sm2UpdateResponse;
import com.platform.deck.card.service.model.response.CardResponse;
import com.platform.deck.card.service.model.response.PagedResponse;

import java.util.List;

public interface InternalCallsService {
    OwnerResponse getOwner(String deckId);

    List<CardResponse> listDueCards(String deckId, int limit);

    Sm2UpdateResponse updateSm(String cardId, Sm2UpdateRequest request);

    CardResponse getCard(String cardId);

    List<CardResponse> listCards(String deckId);

    /** One page of a deck's cards, oldest first. */
    PagedResponse<CardResponse> listCardsPage(String deckId, int page, int pageSize);

    /** Creates all cards of the request in the deck, which must belong to the request's owner. */
    BulkCardResponse bulkCreateCards(String deckId, BulkCardRequest request);
}
