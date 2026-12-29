package com.crossword;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class VisitorAddressTest {

    static final String PLAYER = "203.0.113.50", CF = "172.71.150.12", CF2 = "162.158.4.9";

    static String of(String caller, String... forwarded) {
        return VisitorAddress.of(caller, List.of(forwarded));
    }

    @Test
    void thePlayerIsFoundBehindBothStops() {
        assertEquals(PLAYER, of(CF, PLAYER + "," + CF));
        assertEquals(PLAYER, of(CF2, PLAYER + ", " + CF));
        assertEquals(PLAYER, of(CF, PLAYER), "one stop");
        assertEquals("2001:db8:1:2::9", of("2a06:98c0:3600::103", "2001:db8:1:2::9, 2606:4700::1"));
    }

    @Test
    void whatAPlayerMakesUpIsNeverRead() {
        assertEquals(PLAYER, of(CF, "198.51.100.1," + PLAYER + "," + CF));
        assertEquals(PLAYER, of(CF, "198.51.100.1", PLAYER + "," + CF), "in a line of its own");
        assertEquals(PLAYER, of(CF, CF + "," + CF2 + "," + PLAYER + "," + CF), "even Cloudflare's own addresses");
        assertEquals(PLAYER, of(CF, "198.51.100.1," + PLAYER), "one stop");
        assertEquals("104.28.1.2", of(CF, "198.51.100.1,104.28.1.2"), "a visitor on Cloudflare's VPN");
        assertEquals("104.28.1.2", of(CF, "198.51.100.1,104.28.1.2," + CF));
    }

    @Test
    void withoutCloudflareTheHeaderIsIgnored() {
        assertEquals(PLAYER, of(PLAYER, "198.51.100.1"));
        assertEquals("127.0.0.1", of("127.0.0.1", "198.51.100.1"));
        assertEquals(CF, of(CF));
    }

    @Test
    void oddTextIsNeverTakenForAnAddress() {
        for (String odd : List.of("", "example.com", "unknown", "999.1.1.1", "1.2.3.4:80", "::::", "a".repeat(500), ",,,"))
            assertEquals(CF, of(CF, odd), odd);
    }

    @Test
    void cloudflaresOwnAddresses() {
        for (String yes : List.of("172.64.0.0", "172.71.255.255", "104.16.0.1", "104.27.255.255", "131.0.75.255", "2a06:98c7::1")) assertTrue(VisitorAddress.isCloudflare(yes), yes);
        for (String no : List.of("172.63.255.255", "172.72.0.0", "104.28.0.1", "104.29.9.9", "131.0.76.0", "10.0.0.1", "2a06:98c8::1", "::1", "", "cloudflare.com")) assertFalse(VisitorAddress.isCloudflare(no), no);
    }

    // The limit itself, through the filter: 30 an hour each, whatever a player puts in the header
    @Test
    void onePlayerIsStoppedAndTheNextIsNot() throws Exception {
        RateLimiter limiter = new RateLimiter(30, 3_000);
        for (int i = 1; i <= 31; i++) assertEquals(i <= 30, limiter.allow(seen("198.51.100." + i + "," + PLAYER + "," + CF), i), "try " + i);
        assertTrue(limiter.allow(seen("203.0.113.51," + CF), 40), "someone else, through the same stops");
    }

    private static String seen(String forwarded) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/custom/delete");
        request.setRemoteAddr(CF);
        request.addHeader("X-Forwarded-For", forwarded);
        MockFilterChain chain = new MockFilterChain();
        new VisitorAddress().doFilter(request, new MockHttpServletResponse(), chain);
        return chain.getRequest().getRemoteAddr();
    }
}
