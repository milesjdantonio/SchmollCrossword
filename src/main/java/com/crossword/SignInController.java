package com.crossword;

import java.util.Map;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

// Tells the browser whether sign-in is switched on, and the two public values it needs (SignInConfig)
@RestController
public class SignInController {

    private final SignInConfig config;

    public SignInController(SignInConfig config) {
        this.config = config;
    }

    @GetMapping("/api/signin")
    public ResponseEntity<Map<String, Object>> signIn() {
        Map<String, Object> body = config.on()
                ? Map.of("on", true, "url", config.url, "key", config.key)
                : Map.of("on", false);
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(body);
    }
}
