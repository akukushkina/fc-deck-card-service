package com.platform.deck.card.service.repository;

import com.platform.deck.card.service.entity.Card;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface CardRepository extends MongoRepository<Card, String> {

    Page<Card> findByDeckIdOrderByCreatedAtAsc(String deckId, Pageable pageable);

    void deleteByDeckId(String deckId);

    long deleteByOwnerId(String ownerId);

    List<Card> findByDeckIdAndNextReviewDateLessThanEqual(String deckId, LocalDate date);

    Page<Card> findByDeckIdAndOwnerIdOrderByCreatedAtDesc(String deckId, String userId, Pageable sanitizedPageable);


    @Query("{ 'deckId': ?0, 'nextReviewDate': { '$lte': ?1 } }")
    List<Card> findByDeckIdAndNextReviewDateLessThanEqual(String deckId, LocalDate date,  int limit);

    Card findByIdAndDeckId(String cardId, String deckId);

    /** The cards of a deck with only their id and front, for the duplicate check. */
    @Query(value = "{ 'deckId': ?0 }", fields = "{ 'front': 1 }")
    List<Card> findFrontsByDeckId(String deckId);

    List<Card> findByDeckId(String deckId);
}
