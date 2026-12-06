package com.beautifulsetouchi.AiOthelloGameClientServer.services;

import com.beautifulsetouchi.AiOthelloGameClientServer.models.BoardIndex;
import lombok.Getter;
import lombok.Setter;


/**
 * オセロの盤面の情報、およびオセロのルールなどを保持するクラス
 * @author shunyu
 *
 */
public class OthelloService {
	
    private static final int BLACK = 1;
    private static final int WHITE = 2;

    @Getter
    private int[][] boardArray;

    @Getter
    @Setter
    private int player;

    @Getter
    private int blackStoneNum;
    @Getter
    private int whiteStoneNum;

    @Getter
    private boolean isGameOver;

    public OthelloService() {
        initializeOthello();
    }

    public void initializeOthello(){

        boardArray = new int[10][10];

        initializeBoard();

        this.player = BLACK;
        this.blackStoneNum = 2;
        this.whiteStoneNum = 2;
        this.isGameOver = false;
    }

    private void initializeBoard(){

        for(int i = 0; i < 10; i++){
            for(int j = 0; j < 10; j++){
                this.boardArray[i][j] = -1;
            }
        }

        for(int i = 1; i < 9; i++){
            for(int j = 1; j < 9; j++){
                this.boardArray[i][j] = 0;
            }
        }

        this.boardArray[4][4] = 1;
        this.boardArray[4][5] = 2;
        this.boardArray[5][4] = 2;
        this.boardArray[5][5] = 1;
    }

    private int getOpponentPlayer(){
        int opponentPlayer = 3 - this.player;
        return opponentPlayer;
    }

    private int countTurnOverStones(int p, int q, int d, int e){
        int i;
        int opponentPlayer = getOpponentPlayer();

        for(i = 1; this.boardArray[p+i*d][q+i*e] == opponentPlayer; i++){}

        if (this.boardArray[p+i*d][q+i*e] == this.player) {
            return i - 1;
        } else {
            return 0;
        }
    }

    
    private boolean isLegalMove(int p, int q) {
        if (p < 1 || p > 8 || q < 1 || q > 8){
            return false;
        }
        if (this.boardArray[p][q] != 0){
            return false;
        }

        for (int d = -1; d <= 1; d++){
            for (int e = -1; e <= 1; e++){
                if (d == 0 && e == 0){
                    continue;
                }
                if (countTurnOverStones(p, q, d, e) > 0){
                    return true;
                }
            }
        }

        return false;    	
    }
    
    private boolean isLegalMove(BoardIndex boardIndex) {
    	
        int p = boardIndex.getVerticalIndex();
        int q = boardIndex.getHorizontalIndex();

        return isLegalMove(p, q); 
    }

    private boolean existLegelMove(){

        for (int i = 1; i <= 8; i++){
            for (int j = 1; j <= 8; j++){
                if (isLegalMove(i, j)){
                    return true;
                }
            }
        }
        return false;
    }

    private void turnOverStones(BoardIndex boardIndex){

        int p = boardIndex.getVerticalIndex();
        int q = boardIndex.getHorizontalIndex();

        for (int d = -1; d <= 1; d++){
            for (int e = -1; e <= 1; e++){
                if (d == 0 && e == 0){
                    continue;
                }
                int count = countTurnOverStones(p, q, d, e);

                for (int i = 1; i <= count; i++){
                    int tempVerticalIndex = p + i * d;
                    int tempHorizontalIndex = q + i * e;
                    this.boardArray[tempVerticalIndex][tempHorizontalIndex] = this.player;
                }
            }
        }

        this.boardArray[p][q] = this.player;

    }

    private void countStone(){
        this.blackStoneNum = 0;
        this.whiteStoneNum = 0;
        for (int i = 1; i <= 8; i++){
            for (int j = 1; j <= 8; j++){
                switch(this.boardArray[i][j]){
                    case BLACK:
                        this.blackStoneNum++;
                        break;
                    case WHITE:
                        this.whiteStoneNum++;
                        break;
                }

            }
        }
    }

    public boolean isGameUpdated(BoardIndex boardIndex){

    	boolean gameUpdated = false;
    	
    	if (isLegalMove(boardIndex)) {
	        turnOverStones(boardIndex);
	        countStone();
	        setPlayer(getOpponentPlayer());
	        gameUpdated = true;
    	}

        if (!existLegelMove()) {
            setPlayer(getOpponentPlayer());
            if (!existLegelMove()) {
                gameOver();
            }
        }

        return gameUpdated;
    }

    private void gameOver(){
        countStone();
        this.isGameOver = true;
    }

    public int[][] getHintArray(){

        int[][] hintArray = new int[10][10];

        for(int i = 0; i < 10; i++){
            for(int j = 0; j < 10; j++){
                hintArray[i][j] = -1;
            }
        }

        for(int i = 1; i < 9; i++){
            for(int j = 1; j < 9; j++){
                hintArray[i][j] = 0;
            }
        }

        for (int i = 1; i <= 8; i++){
            for (int j = 1; j <= 8; j++){
                if (isLegalMove(i, j)){
                    if (player == BLACK) {
                        hintArray[i][j] = 1;
                    } else {
                        hintArray[i][j] = 2;
                    }
                }
            }
        }

        return hintArray;
    }

}
