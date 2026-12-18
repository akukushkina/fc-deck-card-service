package com.platform.deck.card.service.model.internal;

import lombok.Builder;

@Builder
/**
 * @param created cards stored
 * @param skipped cards left out because the deck, or an earlier card of the same request, already has that front
 */
public record BulkCardResponse(int created, int skipped) {
}