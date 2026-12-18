package com.platform.deck.card.service.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

class CardFrontsTest {

    @Test
    void ignoresCaseAndSurroundingAndRepeatedWhitespace() {
        assertEquals(CardFronts.normalize("Das Hund"), CardFronts.normalize("  das   HUND\n"));
        assertEquals("das hund", CardFronts.normalize("Das\tHund "));
    }

    @Test
    void keepsDifferentWordsAndPunctuationApart() {
        assertNotEquals(CardFronts.normalize("Das Hund"), CardFronts.normalize("Der Hund"));
        assertNotEquals(CardFronts.normalize("Hund"), CardFronts.normalize("Hund?"));
    }

    @Test
    void treatsNullAsEmpty() {
        assertEquals("", CardFronts.normalize(null));
    }
}
