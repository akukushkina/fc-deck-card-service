package com.platform.deck.card.service.service.impl;

import com.platform.deck.card.service.repository.CardRepository;
import com.platform.deck.card.service.repository.DeckRepository;
import com.platform.deck.card.service.service.UserDataCleanupService;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class UserDataCleanupServiceImpl implements UserDataCleanupService {

    private final CardRepository cardRepository;
    private final DeckRepository deckRepository;
    private final MeterRegistry meterRegistry;

    public UserDataCleanupServiceImpl(CardRepository cardRepository, DeckRepository deckRepository, MeterRegistry meterRegistry) {
        this.cardRepository = cardRepository;
        this.deckRepository = deckRepository;
        this.meterRegistry = meterRegistry;
    }

    @Override
    public void deleteUserData(String userId) {
        record("cards", cardRepository.deleteByOwnerId(userId));
        record("decks", deckRepository.deleteByOwnerId(userId));
    }

    private void record(String collection, long deleted) {
        meterRegistry.counter("userdata.deleted", "collection", collection).increment(deleted);
        log.info("Deleted {} documents from {} for a deleted account", deleted, collection);
    }
}