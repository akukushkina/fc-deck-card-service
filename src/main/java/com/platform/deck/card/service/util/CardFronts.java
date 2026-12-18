package com.platform.deck.card.service.util;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Two cards of a deck are duplicates when their fronts are equal after {@link #normalize}: surrounding whitespace
 * removed, inner whitespace collapsed to one space, case ignored. batch-service applies the same rule to imports.
 */
public final class CardFronts {

    private static final Pattern WHITESPACE = Pattern.compile("\\s+");

    private CardFronts() {
    }

    public static String normalize(String front) {
        if (front == null) {
            return "";
        }
        return WHITESPACE.matcher(front.strip()).replaceAll(" ").toLowerCase(Locale.ROOT);
    }
}
