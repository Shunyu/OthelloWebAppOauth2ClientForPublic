package com.beautifulsetouchi.AiOthelloGameClientServer.controllers;

import com.beautifulsetouchi.AiOthelloGameClientServer.models.*;
import com.beautifulsetouchi.AiOthelloGameClientServer.services.AiOthelloService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

/**
 * ログイン後盤面画面（AIモード）では対戦成績も表示されるようになっている。
 * 
 * そのようなログイン後盤面画面などのレスポンスや
 * 対戦成績の取得・最良手の取得時に発生する
 * リソースサーバーへのリクエストの仲介を実施するコントローラークラス
 * @author shunyu
 *
 */
@RestController
public class AiOthelloController {

	@Autowired
	private final AiOthelloService aiOthelloService;

	public AiOthelloController(final AiOthelloService aiOthelloService) {
		this.aiOthelloService = aiOthelloService;
	}

	/**
	 * ログインせずに、AIオセロ機能を利用する場合の、AIオセロサーバーへのアクセスの仲介を行う。
	 * このメソッドでは、AIオセロサーバーにリクエストを送っている。
	 *
	 * @param aiOthelloRequestResource
	 * @return
	 */
	@PostMapping("/ai-othello/v1/best-move")
	public AiOthelloResponseResource getBestMove(@RequestBody final AiOthelloRequestResource aiOthelloRequestResource) {

		final AiOthelloResponseResource aiOthelloResponseResource = aiOthelloService.getAiOthelloResponse(aiOthelloRequestResource);
		
		return aiOthelloResponseResource; 
	}

}
