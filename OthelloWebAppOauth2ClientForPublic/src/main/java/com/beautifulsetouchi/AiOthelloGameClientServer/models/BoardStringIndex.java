package com.beautifulsetouchi.AiOthelloGameClientServer.models;

import lombok.Getter;

@Getter
public class BoardStringIndex {
    private final String row;
    private final String col;

    public BoardStringIndex(final String row, final String col) {
        validateIndex(row, "row");
        validateIndex(col, "col");
        this.row = row;
        this.col = col;
    }

    private static void validateIndex(final String value, final String fieldName) {
        if (value == null || !value.matches("[1-8]")) {
            throw new IllegalArgumentException(
                    fieldName + "は１以上８以下の文字列です: " + value
            );
        }
    }
}
