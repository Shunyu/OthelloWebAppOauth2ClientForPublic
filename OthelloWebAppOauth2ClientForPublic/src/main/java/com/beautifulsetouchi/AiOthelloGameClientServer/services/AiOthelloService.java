
package com.beautifulsetouchi.AiOthelloGameClientServer.services;
 
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.stereotype.Service; 
import org.springframework.web.client.RestTemplate;

import com.beautifulsetouchi.AiOthelloGameClientServer.models.AiOthelloRequestResource;
import com.beautifulsetouchi.AiOthelloGameClientServer.models.AiOthelloResponseResource;

/**
 * AIオセロサーバーに直接リクエストを転送する際に利用するクラス
 * 未ログインの場合にはこちら。
 * @author shunyu
 *
 */
@Service 
public class AiOthelloService {

	@Autowired
	private RestTemplate restTemplate;
	
	private static final String URL = "xxxx";
	
	@Bean
	public RestTemplate restTemplate() {
	    return new RestTemplate();
	}

	public AiOthelloResponseResource getAiOthelloResponse(AiOthelloRequestResource aiOthelloRequestResource) {	

		AiOthelloResponseResource aiOthelloResponseResource = restTemplate.postForObject(URL, aiOthelloRequestResource, AiOthelloResponseResource.class); 
		
		return aiOthelloResponseResource; 
	}

 
}
