package com.beautifulsetouchi.AiOthelloGameClientServer.controllers;

import com.beautifulsetouchi.AiOthelloGameClientServer.models.*;
import com.beautifulsetouchi.AiOthelloGameClientServer.services.AiOthelloService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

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
public class SecurityApiController {

	@Autowired
	private final WebClient webClient;
	@Autowired
	private final AiOthelloService aiOthelloService;

	private final static String PLAY_RESULT_UPDATE_URL = "xxxx";
	private final static String BESTMOVE_GET_URL = "xxxx";

	public SecurityApiController(
		WebClient webClient,
		AiOthelloService aiOthelloService
	) {
		this.webClient = webClient;
		this.aiOthelloService = aiOthelloService;
	}


	/**
	 * JavaScriptから対戦成績のアップデートを行うリクエストを行う際に使われる。
	 * リソースサーバーへのリクエストの仲介を実施している。
	 *
	 * @param gameResultRequestResource
	 */
	@PostMapping("/ai-othello/v2/playresult/update")
	@ResponseStatus(value = HttpStatus.OK)
	public void postGameResult(
		@RequestBody GameResultRequestResource gameResultRequestResource
	) {

		// BODYには、ゲーム結果の妥当性の判定に必要なデータ（盤面推移）も含める。
		// ログインされていない場合には、何もしない。
		// ログインしている場合には、実際の妥当性判定を行うリソースサーバーに、リクエストを仲介する。
		
		System.out.println("/user/v2/playresult/update");
		String gameresult = gameResultRequestResource.getGameresult();
		System.out.println("gameresult: "+gameresult);
		List<GameSituation> gameSituationList = gameResultRequestResource.getGameSituationList();
		System.out.println("gameSituationList: "+gameSituationList);
		
		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
		boolean registeredUserFlag;
		if (authentication instanceof AnonymousAuthenticationToken) {
			registeredUserFlag = false;
		} else {
			registeredUserFlag = true;
		}
		System.out.println("registeredUserFlag on result:"+registeredUserFlag);
		
		System.out.println("othelloMode: ai");
		if (registeredUserFlag) {

			String userName = authentication.getName();
			System.out.println("userId: "+userName);
			
			System.out.println("before post othello result");

			Map<String, Object> playResult = webClient.post()
					.uri(PLAY_RESULT_UPDATE_URL)
					.contentType(MediaType.APPLICATION_JSON)
					.body(Mono.just(gameResultRequestResource),GameResultRequestResource.class)
					.retrieve()
					.bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
					.block();
			
			System.out.println("after post othello result");
			System.out.println("playResult: "+playResult);
		
		} else {
			System.out.println("unregistered: anonymous user");
		}
	}

	/**
	 * ログインして、AIオセロ機能を利用する場合の、AIオセロサーバーへのアクセスの仲介を行う。
	 * この場合、AIオセロサーバーの前段にはリソースサーバーを配置した状態で利用するので、
	 * このメソッドでは、リソースサーバーにリクエストを送っている。
	 * 
	 * @param aiOthelloRequestResource
	 * @return
	 */
	@PostMapping("/ai-othello/v2/best-move")
	public LoginUserAiOthelloResponseResource getBestMoveIdAndBestMove(@RequestBody AiOthelloRequestResource aiOthelloRequestResource) {

		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
		boolean registeredUserFlag;
		if (authentication instanceof AnonymousAuthenticationToken){
			registeredUserFlag = false;
		} else {
			registeredUserFlag = true;
		}

		System.out.println("registeredUserFlag on getBestMove:"+registeredUserFlag);
		
		LoginUserAiOthelloResponseResource loginUserAiOthelloResponseResource = new LoginUserAiOthelloResponseResource();
		if(registeredUserFlag) {
			loginUserAiOthelloResponseResource = webClient.post()
					.uri(BESTMOVE_GET_URL)
					.contentType(MediaType.APPLICATION_JSON)
					.body(Mono.just(aiOthelloRequestResource),AiOthelloRequestResource.class)
					.retrieve()
					.bodyToMono(new ParameterizedTypeReference<LoginUserAiOthelloResponseResource>() {})
					.block();
		} else {
			AiOthelloResponseResource aiOthelloResponseResource = aiOthelloService.getAiOthelloResponse(aiOthelloRequestResource);
			loginUserAiOthelloResponseResource.setBestmoveFromAiOthelloResponseResource(aiOthelloResponseResource);
			loginUserAiOthelloResponseResource.setBestmoveid("");
		}

		return loginUserAiOthelloResponseResource; 
	}
}
