package com.beautifulsetouchi.AiOthelloGameClientServer.services;

import org.springframework.context.annotation.Scope;
import org.springframework.context.annotation.ScopedProxyMode;
import org.springframework.stereotype.Component;
import org.springframework.web.context.WebApplicationContext;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
@Scope(
    value = WebApplicationContext.SCOPE_SESSION,
    proxyMode = ScopedProxyMode.TARGET_CLASS
)
public class OthelloManager {

    private final Map<String, OthelloService> othelloServices = new ConcurrentHashMap<>();

    public OthelloService getOthelloService(final String tabId) {
        return this.othelloServices.computeIfAbsent(
            tabId,
            key -> new OthelloService()
        );
    }

    public void removeOthelloService(final String tabId) {
        this.othelloServices.remove(tabId);
    }
}
