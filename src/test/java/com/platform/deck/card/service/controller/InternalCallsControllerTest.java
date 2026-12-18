package com.platform.deck.card.service.controller;

import tools.jackson.databind.ObjectMapper;
import com.platform.deck.card.service.model.response.CardResponse;
import com.platform.deck.card.service.service.InternalCallsService;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.platform.deck.card.service.model.internal.BulkCardRequest;
import com.platform.deck.card.service.model.internal.BulkCardResponse;
import com.platform.deck.card.service.model.request.CardRequest;
import java.util.List;

import static com.platform.deck.card.service.util.TestUtil.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(InternalCallsController.class)
public class InternalCallsControllerTest {

    @MockitoBean
    InternalCallsService internalCallsService;

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper objectMapper;

    public static String INTER_URL = "/internal/decks/" + DECK_ID ;

    @Nested
    class DeckOwner {
        @Test
        void DeckOwner_ShouldReturnSuccess() throws Exception {
            when(internalCallsService.getOwner(DECK_ID))
                    .thenReturn(testOwnerResponse());

            mockMvc.perform(
                    get(INTER_URL + "/owner")
            )
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.userId").value(testOwnerResponse().getUserId()));
        }
    }

    @Nested
    class DueCards {
        @Test
        void DueCards_ShouldReturnDueCards() throws Exception {
            int limit = 10;

            List<CardResponse> cardResponseList = List.of(testCardResponse());

            when(internalCallsService.listDueCards(DECK_ID, 10))
                    .thenReturn(cardResponseList);

            mockMvc.perform(
                    get(INTER_URL + "/due-cards")
            )
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$").isArray());
        }
    }

    @Nested
    class CardsPage {
        @Test
        void CardsPage_ShouldReturnAPage() throws Exception {
            when(internalCallsService.listCardsPage(DECK_ID, 1, 50))
                    .thenReturn(testPagedResponse(List.of(testCardResponse())));

            mockMvc.perform(get(INTER_URL + "/cards/page").param("page", "1").param("size", "50"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content").isArray());
        }

        @Test
        void CardsPage_ShouldFallBackToDefaultsForBadParameters() throws Exception {
            when(internalCallsService.listCardsPage(DECK_ID, 0, 100))
                    .thenReturn(testPagedResponse(List.of(testCardResponse())));

            mockMvc.perform(get(INTER_URL + "/cards/page").param("page", "-3").param("size", "9999"))
                    .andExpect(status().isOk());
        }
    }

    @Nested
    class BulkCreate {
        @Test
        void BulkCreate_ShouldReturnCreatedCount() throws Exception {
            BulkCardRequest request = BulkCardRequest.builder().ownerId("u1").cards(List.of(testCardRequest())).build();
            when(internalCallsService.bulkCreateCards(DECK_ID, request)).thenReturn(new BulkCardResponse(1, 0));

            mockMvc.perform(post(INTER_URL + "/cards/bulk")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.created").value(1));
        }

        @Test
        void BulkCreate_ShouldRejectInvalidCards() throws Exception {
            BulkCardRequest request = BulkCardRequest.builder().ownerId("u1")
                    .cards(List.of(CardRequest.builder().front("").back("x").build())).build();

            mockMvc.perform(post(INTER_URL + "/cards/bulk")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest());
        }

        @Test
        void BulkCreate_ShouldRejectMissingOwnerAndEmptyList() throws Exception {
            mockMvc.perform(post(INTER_URL + "/cards/bulk")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"ownerId\":\"\",\"cards\":[]}"))
                    .andExpect(status().isBadRequest());
        }
    }

    @Nested
    class UpdateSm2 {
        @Test
        void UpdateSm2_ShouldUpdateSm2() throws Exception {

            when(internalCallsService.updateSm(CARD_ID, testSm2Request()))
                    .thenReturn(testSm2Response());

            mockMvc.perform(
                    patch("/internal/cards/" + CARD_ID + "/sm2")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(testCardResponse()))
            )
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.easeFactor").value(testSm2Response().getEaseFactor()));        }
    }
}
