package com.beautifulsetouchi.AiOthelloGameClientServer.models;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 盤面の位置（マス）の情報を格納するクラス
 * @author shunyu
 *
 */
@RequiredArgsConstructor
@Getter
public class BoardIndex {
    private final int verticalIndex;
    private final int horizontalIndex;
}
