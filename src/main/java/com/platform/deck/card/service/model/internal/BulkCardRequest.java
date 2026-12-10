package com.platform.deck.card.service.model.internal;

import com.platform.deck.card.service.model.request.CardRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Builder;

import java.util.List;

/** Service to service request: create several cards in a deck on behalf of its owner. */
@Builder
public record BulkCardRequest(@NotBlank(message = "ownerId is required")
                              String ownerId,
                              @NotEmpty(message = "cards must not be empty")
                              @Size(max = 500, message = "At most 500 cards per request")
                              List<@Valid CardRequest> cards) {
}