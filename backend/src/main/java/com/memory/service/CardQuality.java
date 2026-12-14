package com.memory.service;

import com.memory.entity.Card;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Lightweight quality gate for generated cards.
 *
 * The tutorial-to-card pipeline used to treat every sentence as an answer and
 * then manufacture a question from that same sentence. That produces cards
 * like: "请说明「本章」中“某句话”的含义" -> "某句话". These cards are
 * circular and cannot be reviewed, so reject or flag them.
 */
public final class CardQuality {
    private static final Pattern GENERIC_FRONT = Pattern.compile(
            "(含义或要点|的要点|是什么意思|请说明|请解释|什么是|有哪些|为什么|如何)");
    private static final Pattern COMMANDISH = Pattern.compile(
            "^(readelf|objdump|gcc|gdb|nm|ldd|file|make|sed|grep|cat|ls|cd|echo)\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern NUMBERED = Pattern.compile("^[（(]?[0-9一二三四五六七八九十]+[）).、]");
    private static final Pattern NORMALIZE = Pattern.compile("[\\s\\p{P}\\p{S}]+");

    private CardQuality() {
    }

    public static String reason(Card card) {
        return reason(card.getFront(), card.getBack());
    }

    public static String reason(String front, String back) {
        String rawFront = front == null ? "" : front;
        String rawBack = back == null ? "" : back;
        String f = normalize(rawFront);
        String b = normalize(rawBack);
        if (f.isEmpty() || b.isEmpty()) return "empty";
        if (b.length() < 18) return "short";
        if (b.equals(f) || f.contains(b) || b.contains(f)) return "echo";
        if (GENERIC_FRONT.matcher(rawFront).find() && b.length() < 55) {
            return "thin";
        }
        if (NUMBERED.matcher(rawBack.trim()).find() && b.length() < 45) {
            return "thin";
        }
        if (COMMANDISH.matcher(rawBack.trim()).find() && b.length() < 70) {
            return "thin";
        }
        return null;
    }

    private static String normalize(String value) {
        if (value == null) return "";
        return NORMALIZE.matcher(value.toLowerCase(Locale.ROOT)).replaceAll("");
    }
}
