package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Base64;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class SignInTest {

    static final String URL = "https://abcdefgh.supabase.co";

    static String token(String role) {
        Base64.Encoder b = Base64.getUrlEncoder().withoutPadding();
        return b.encodeToString("{\"alg\":\"HS256\"}".getBytes()) + "." + b.encodeToString(("{\"role\":\"" + role + "\"}").getBytes()) + ".sig";
    }

    static String csp(SignInConfig config) throws Exception {
        MockHttpServletResponse res = new MockHttpServletResponse();
        new SecurityHeaders(config).doFilter(new MockHttpServletRequest("GET", "/"), res, new MockFilterChain());
        return res.getHeader("Content-Security-Policy");
    }

    @Test
    void offWithoutSettings() throws Exception {
        SignInConfig config = new SignInConfig("", "");
        assertFalse(config.on());
        assertEquals(Boolean.FALSE, new SignInController(config).signIn().getBody().get("on"));
        assertTrue(csp(config).contains("connect-src 'self';"));
    }

    @Test
    void onWithAProjectAndItsPublicKey() throws Exception {
        for (String key : new String[] { "sb_publishable_abc123", token("anon") }) {
            SignInConfig config = new SignInConfig(URL + "/", key);
            assertTrue(config.on());
            assertEquals(URL, new SignInController(config).signIn().getBody().get("url"));
            assertTrue(csp(config).contains("connect-src 'self' " + URL + ";"));
        }
    }

    @Test
    void aSecretKeyIsNeverSentToABrowser() {
        for (String key : new String[] { "sb_secret_abc123", token("service_role") }) {
            SignInConfig config = new SignInConfig(URL, key);
            assertFalse(config.on());
            assertFalse(new SignInController(config).signIn().getBody().containsValue(key));
        }
    }

    @Test
    void anAddressThatCouldBendThePolicyIsRefused() {
        for (String url : new String[] { "http://abc.supabase.co", "https://abc.supabase.co; script-src *", "https://abc.supabase.co/path", "javascript:alert(1)", "https://a b" })
            assertFalse(new SignInConfig(url, "sb_publishable_x").on(), url);
        assertFalse(new SignInConfig(URL, "").on());
    }
}
