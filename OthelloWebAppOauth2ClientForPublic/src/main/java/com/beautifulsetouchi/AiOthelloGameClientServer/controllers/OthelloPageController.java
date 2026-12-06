package com.beautifulsetouchi.AiOthelloGameClientServer.controllers;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * オセロゲームのウェブページのトップページに導くコントローラークラス
 * @author shunyu
 *
 */
@Controller
public class OthelloPageController {
	
	@GetMapping("/othello/homepage")
	public String getOthelloHomepage() {
		return "index";
	}
	
	@GetMapping("/")
	public String getRoot() {
		
		return "forward:othello/homepage";
	}

	@GetMapping("/othello/error")
	public final String getErrorPage() {
		return "error";
	}
	
}
	