package com.platform.deck.card.service.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalControllerAdviceTest {

    private final GlobalControllerAdvice advice = new GlobalControllerAdvice();
    private final WebRequest request = new ServletWebRequest(new MockHttpServletRequest());

    private static void assertError(ResponseEntity<ErrorResponse> response, HttpStatus status, String message) {
        assertThat(response.getStatusCode()).isEqualTo(status);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getStatus()).isEqualTo(status.name());
        assertThat(response.getBody().getMessage()).isEqualTo(message);
        assertThat(response.getBody().getTimestamp()).isNotNull();
    }

    @Test
    void mapsEachDomainExceptionToItsStatusAndKeepsTheMessage() {
        assertError(advice.handleResourceNotFoundException(new ResourceNotFoundException("No deck found with id: d1"), request),
                HttpStatus.NOT_FOUND, "No deck found with id: d1");
        assertError(advice.handleForbiddenException(new ForbiddenException("Access denied"), request),
                HttpStatus.FORBIDDEN, "Access denied");
        assertError(advice.handleDuplicateResourceException(new DuplicateResourceException("Deck exists"), request),
                HttpStatus.CONFLICT, "Deck exists");
        assertError(advice.handleInvalidTokenException(new InvalidTokenException("Bad token"), request),
                HttpStatus.UNAUTHORIZED, "Bad token");
        assertError(advice.handleServiceUnavailableException(new ServiceUnavailableException("Database down"), request),
                HttpStatus.SERVICE_UNAVAILABLE, "Database down");
        assertError(advice.handleValidationException(new ValidationException("Name is required"), request),
                HttpStatus.BAD_REQUEST, "Name is required");
    }

    @Test
    void theNotFoundMessageIsKeptForEveryConstructor() {
        assertThat(new ResourceNotFoundException("Deck d1").getMessage()).isEqualTo("Deck d1");
        assertThat(new ResourceNotFoundException("Deck d1", "u1").getMessage()).isEqualTo("Deck d1");
        assertThat(new ResourceNotFoundException("Deck d1", 7L).getMessage()).isEqualTo("Deck d1");
    }

    @Test
    void unexpectedErrorsGiveAGeneralMessageWithoutDetails() {
        assertError(advice.handleGeneralException(new IllegalStateException("connection to 10.0.3.17 refused"), request),
                HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred");
    }
}
