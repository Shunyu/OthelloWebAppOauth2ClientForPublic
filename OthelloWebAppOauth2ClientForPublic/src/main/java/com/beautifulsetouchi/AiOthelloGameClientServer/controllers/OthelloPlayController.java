package com.beautifulsetouchi.AiOthelloGameClientServer.controllers;

import java.util.HashMap;
import java.util.Map;

import com.beautifulsetouchi.AiOthelloGameClientServer.models.BoardStringIndex;
import com.beautifulsetouchi.AiOthelloGameClientServer.services.OthelloManager;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import com.beautifulsetouchi.AiOthelloGameClientServer.models.BoardIndex;
import com.beautifulsetouchi.AiOthelloGameClientServer.services.OthelloService;

/**
 * オセロゲームを利用する際にリクエストを送るURIを設定したコントローラークラス
 * JavaScriptからこれらのURIにリクエストが送られながら、オセロゲームが進む。
 * @author shunyu
 *
 */
@RestController
public class OthelloPlayController {
	
	@Autowired
	private OthelloManager othelloManager;

	@GetMapping("/othello/v1/game-status")
	public Map<String, Object> getOthelloBoard(
		@RequestHeader("X-Tab-Id") final String tabId
	){

		final OthelloService othelloService = this.othelloManager.getOthelloService(tabId);
		int[][] boardArray = othelloService.getBoardArray();		
		int player = othelloService.getPlayer();
		int blackStoneNum = othelloService.getBlackStoneNum();
		int whiteStoneNum = othelloService.getWhiteStoneNum();
		boolean gameOverFlag = othelloService.isGameOver();
		
		Map<String, Object> boardStatus = new HashMap<>();
		boardStatus.put("player", player);
		boardStatus.put("blackStoneNum", blackStoneNum);
		boardStatus.put("whiteStoneNum", whiteStoneNum);
		boardStatus.put("boardArray", boardArray);
		boardStatus.put("gameOverFlag", gameOverFlag);
		
		return boardStatus;
	}	
	
	@GetMapping("/othello/v1/game-status/update/{position:.+}")
	public Map<String, Object> updateOthelloBoard(
		@RequestHeader("X-Tab-Id") final String tabId,
		@PathVariable("position") final String position
	){
		final OthelloService othelloService = this.othelloManager.getOthelloService(tabId);
		int verticalIndex = Integer.parseInt(position.substring(0, 1));
		int horizontalIndex = Integer.parseInt(position.substring(1, 2));
		BoardIndex boardIndex = new BoardIndex(verticalIndex, horizontalIndex);
		boolean gameUpdated = othelloService.isGameUpdated(boardIndex);
		int[][] boardArray = othelloService.getBoardArray();
		
		int player = othelloService.getPlayer();
		int blackStoneNum = othelloService.getBlackStoneNum();
		int whiteStoneNum = othelloService.getWhiteStoneNum();
		boolean gameOverFlag = othelloService.isGameOver();
		
		Map<String, Object> boardStatus = new HashMap<>();
		boardStatus.put("player", player);
		boardStatus.put("blackStoneNum", blackStoneNum);
		boardStatus.put("whiteStoneNum", whiteStoneNum);
		boardStatus.put("boardArray", boardArray);
		boardStatus.put("gameOverFlag", gameOverFlag);
		boardStatus.put("gameUpdated", gameUpdated);
		
		return boardStatus;
	}

	@PostMapping("/othello/v1/game-status/update")
	public Map<String, Object> updateOthelloBoard2(
		@RequestHeader("X-Tab-Id") final String tabId,
		@RequestBody final BoardStringIndex boardStringIndex
	) {
		final OthelloService othelloService = this.othelloManager.getOthelloService(tabId);
		final int verticalIndex = Integer.parseInt(boardStringIndex.getRow());
		final int horizontalIndex = Integer.parseInt(boardStringIndex.getCol());
		final BoardIndex boardIndex = new BoardIndex(verticalIndex, horizontalIndex);
		final boolean gameUpdated = othelloService.isGameUpdated(boardIndex);
		final int[][] boardArray = othelloService.getBoardArray();

		final int player = othelloService.getPlayer();
		final int blackStoneNum = othelloService.getBlackStoneNum();
		final int whiteStoneNum = othelloService.getWhiteStoneNum();
		final boolean gameOverFlag = othelloService.isGameOver();

		final Map<String, Object> boardStatus = new HashMap<>();
		boardStatus.put("player", player);
		boardStatus.put("blackStoneNum", blackStoneNum);
		boardStatus.put("whiteStoneNum", whiteStoneNum);
		boardStatus.put("boardArray", boardArray);
		boardStatus.put("gameOverFlag", gameOverFlag);
		boardStatus.put("gameUpdated", gameUpdated);

		return boardStatus;
	}

	
	@GetMapping("/othello/v1/game-status/hint")
	public int[][] getHintBoard(
		@RequestHeader("X-Tab-Id") final String tabId
	){
		final OthelloService othelloService = this.othelloManager.getOthelloService(tabId);
		int[][] hintArray = othelloService.getHintArray();
		
		return hintArray;
	}
	
	
	@GetMapping("/othello/v1/game-status/summary")
	public int[] getOthelloStatus(
		@RequestHeader("X-Tab-Id") final String tabId
	) {
		final OthelloService othelloService = this.othelloManager.getOthelloService(tabId);
		int player = othelloService.getPlayer();
		int blackStoneNum = othelloService.getBlackStoneNum();
		int whiteStoneNum = othelloService.getWhiteStoneNum();
		
		int[] statusArray = new int[3];
		statusArray[0] = player;
		statusArray[1] = blackStoneNum;
		statusArray[2] = whiteStoneNum;
		
		return statusArray;
	}

	@GetMapping("/othello/v1/game-status/gameover-flag")
	public boolean getGameOverFlag(
		@RequestHeader("X-Tab-Id") final String tabId
	) {
		final OthelloService othelloService = this.othelloManager.getOthelloService(tabId);
		boolean gameOverFlag = othelloService.isGameOver();
		
		return gameOverFlag;
	}	

	@GetMapping("/othello/v1/new-game")
	public Map<String, Object> getNewOthelloGame(
		@RequestHeader("X-Tab-Id") final String tabId
	) {
		final OthelloService othelloService = this.othelloManager.getOthelloService(tabId);
		othelloService.initializeOthello();
		int[][] boardArray = othelloService.getBoardArray();

		int player = othelloService.getPlayer();
		int blackStoneNum = othelloService.getBlackStoneNum();
		int whiteStoneNum = othelloService.getWhiteStoneNum();
		boolean gameOverFlag = othelloService.isGameOver();
		
		Map<String, Object> boardStatus = new HashMap<>();
		boardStatus.put("player", player);
		boardStatus.put("blackStoneNum", blackStoneNum);
		boardStatus.put("whiteStoneNum", whiteStoneNum);
		boardStatus.put("boardArray", boardArray);
		boardStatus.put("gameOverFlag", gameOverFlag);
		
		return boardStatus;
	}
	
}
