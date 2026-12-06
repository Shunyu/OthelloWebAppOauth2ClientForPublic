package com.beautifulsetouchi.AiOthelloGameClientServer.controllers;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.reactive.function.client.WebClient;

/**
 * ログイン後盤面画面（AIモード）では対戦成績も表示されるようになっている。
 * 
 * そのようなログイン後盤面画面などのレスポンスや
 * 対戦成績の取得・最良手の取得時に発生する
 * リソースサーバーへのリクエストの仲介を実施するコントローラークラス
 * @author shunyu
 *
 */
@Controller
public class SecurityController {

	@Autowired
	private final WebClient webClient;

	private final static String PLAYER_RESULT_GET_URL = "xxxx";

	public SecurityController(
		WebClient webClient
	) {
		this.webClient = webClient;
	}

	/**
	 * ウェブページ"about"の返却を行う。
	 * @param type
	 * @return
	 */
	@GetMapping("/othello/about")
	public String getHomepageInfo(@RequestParam(name = "type") String type) {
		
		Object authentication = SecurityContextHolder.getContext().getAuthentication();
		boolean registeredUserFlag = false;
		if (authentication instanceof AnonymousAuthenticationToken){
			registeredUserFlag = false;
		} else {
			registeredUserFlag = true;
		}

		System.out.println("registeredUserFlag on about:"+registeredUserFlag);
				
		
		
		if (type.equals("anonymous") && !registeredUserFlag) {
			System.out.println("case1");
			return "about";
			
		} else if (type.equals("registered") && registeredUserFlag) {
			System.out.println("case2");
			return "about";
						
		} else {
			System.out.println("case3");
			return "invalid";
			
		}
		
	}

	/**
	 * ウェブページ"result"の返却を行う。
	 * @param othelloMode
	 * @param type
	 * @param blackNum
	 * @param whiteNum
	 * @param model
	 * @return
	 */
	@GetMapping("/othello/result/{othelloMode}")
	public String getOthelloResult(
		@PathVariable("othelloMode") String othelloMode,
		@RequestParam(name = "type") String type,
		@RequestParam(name = "blackNum") String blackNum,
		@RequestParam(name = "whiteNum") String whiteNum,
		Model model
	) {
				
		model.addAttribute("othelloMode", othelloMode);
		model.addAttribute("type", type);
		model.addAttribute("blackNum", blackNum);
		model.addAttribute("whiteNum", whiteNum);
		
		System.out.println("/othello/result/othelloMode");
		System.out.println("othelloMode:"+othelloMode);
		System.out.println("type:"+type);
		System.out.println("blackNum:"+blackNum);
		System.out.println("whiteNum:"+whiteNum);
		
		String winner;
		Integer blackNumInteger = Integer.parseInt(blackNum);
		Integer whiteNumInteger = Integer.parseInt(whiteNum);
		if (blackNumInteger > whiteNumInteger) {
			winner = "black";
		} else if (blackNumInteger < whiteNumInteger) {
			winner = "white";
		} else {
			winner = "draw";
		}
		model.addAttribute("winner", winner);
		
		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
		boolean registeredUserFlag;
		if (authentication instanceof AnonymousAuthenticationToken) {
			registeredUserFlag = false;
		} else {
			registeredUserFlag = true;
		}
		System.out.println("registeredUserFlag on result:"+registeredUserFlag);
		
		if (othelloMode.equals("normal") || othelloMode.equals("mican") || othelloMode.equals("ai")) {
			if (type.equals("anonymous") && !registeredUserFlag) {
				System.out.println("case1:anonymous "+registeredUserFlag);			
				return "result";
				
			} else if (type.equals("registered") && registeredUserFlag) {
				System.out.println("case2:registered "+registeredUserFlag);
				return "result";
			} else {
				System.out.println("case3");
				return "invalid";
			}	
		} else {
			System.out.println("case4");
			return "invalid";
		}
		
	}
	
	/**
	 * ウェブページ"board"の返却を行う。
	 * ログインユーザーの場合には、リソースサーバーに対して対戦成績を取得するリクエストを送り、
	 * 対戦成績の実績の情報を取得して、ウェブページに埋め込む。
	 * @param othelloMode
	 * @param type
	 * @param model
	 * @return
	 */	
	@GetMapping("/othello/board/graphic/{othelloMode}")
	public String getOthelloBoardGraphic(
			@PathVariable("othelloMode") String othelloMode,
			@RequestParam(name = "type") String type,
			Model model
	) {
		
		model.addAttribute("othelloMode", othelloMode);
		model.addAttribute("type", type);
		
		System.out.println("othelloMode:"+othelloMode);
		System.out.println("type:"+type);

		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
		boolean registeredUserFlag;
		if (authentication instanceof AnonymousAuthenticationToken){
			registeredUserFlag = false;
		} else {
			registeredUserFlag = true;
		}

		System.out.println("registeredUserFlag on graphic:"+registeredUserFlag);
		
		if (othelloMode.equals("normal") || othelloMode.equals("mican") || othelloMode.equals("ai")) {
			
			if (type.equals("anonymous") && !registeredUserFlag) {
				System.out.println("case1:anonymous "+registeredUserFlag);
				return "board";
				
			} else if (type.equals("registered") && registeredUserFlag) {
				System.out.println("case2:registered "+registeredUserFlag);
				
				if (othelloMode.equals("ai")) {
					System.out.println("othelloMode:ai");
					
					String userName = authentication.getName();
					System.out.println("userId:"+userName);
					
					Map<String, Object> playResult = webClient.get()
							.uri(PLAYER_RESULT_GET_URL)
							.retrieve()
							.bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
							.block();
					
					Integer winNum = (Integer)playResult.get("winNum");
					Integer drawNum = (Integer)playResult.get("drawNum");
					Integer loseNum = (Integer)playResult.get("loseNum");
					
					model.addAttribute("winNum", Integer.toString(winNum));
					model.addAttribute("drawNum", Integer.toString(drawNum));
					model.addAttribute("loseNum", Integer.toString(loseNum));
					
					return "board";					
				} else {
					System.out.println("othelloMode:else");
					return "board";
				}
				
			} else {
				System.out.println("case3");
				return "invalid";
			}
			
		} else {
			System.out.println("case4");
			return "invalid";
		}
		
	}
}
