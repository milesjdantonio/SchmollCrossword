package com.crossword;

import java.io.IOException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/*
 * The developer's tools (the admin page, admin.html, calls these with the X-Admin-Key header):
 *
 *   GET  /api/health                  {"ok":true}: for the host's health check (no key, nothing private)
 *   GET  /api/admin/status            how the game is doing (HealthReport)
 *   GET  /api/admin/client            the address the server sees this request coming from (to check the host's proxy)
 *   GET  /api/admin/history?days=30  players, solves and points for each day (numbers only), for the charts
 *   POST /api/admin/daily/disable     { date, kind }: switch a daily off; the next request makes a new one
 *
 * Reports are read at /api/admin/reports (ReportController) and a name is hidden at /api/admin/leaderboard/hide
 * (LeaderboardController).
 */
@RestController
public class AdminController {

    private final String key;
    private final HealthReport health;

    @Autowired
    public AdminController(HealthReport health) {
        this(AdminKey.configured(), health);
    }

    AdminController(String key, HealthReport health) {
        this.key = key;
        this.health = health;
    }

    @GetMapping(value = "/api/health", produces = MediaType.APPLICATION_JSON_VALUE)
    public String healthCheck() {
        return "{\"ok\":true}";
    }

    /*
     * What the rate limits see. Open it from two different networks (a phone on mobile data, a computer on Wi-Fi) through the
     * public site: the two "person" values must differ. If they match, the host's proxy is hiding who is calling and every
     * limit is counting the whole site as one player. Needs the admin key, and shows only the caller's own address.
     */
    @GetMapping(value = "/api/admin/client", produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> client(@RequestHeader(value = "X-Admin-Key", required = false) String given, HttpServletRequest request) {
        AdminKey.require(key, given);
        String forwarded = request.getHeader("X-Forwarded-For");
        return Map.of("address", String.valueOf(request.getRemoteAddr()), "person", RateLimiter.person(request.getRemoteAddr()),
                "forwardedFor", forwarded == null ? "" : forwarded);
    }

    // Temporary: the caller's own connection as it reaches the server, to set the limits up behind the host's proxy.
    // It answers each caller only about themself, saves nothing, and is never cached.
    @GetMapping(value = "/api/client", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, String>> connection(HttpServletRequest request) {
        Map<String, String> seen = new java.util.TreeMap<>();
        seen.put("address", String.valueOf(request.getRemoteAddr()));
        for (String h : List.of("X-Forwarded-For", "X-Real-IP", "Forwarded", "CF-Connecting-IP", "CF-Worker", "True-Client-IP", "X-Forwarded-Host", "Host", "Via"))
            if (request.getHeader(h) != null) seen.put(h, String.join(" | ", java.util.Collections.list(request.getHeaders(h))));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(seen);
    }

    @GetMapping(value = "/api/admin/status", produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> status(@RequestHeader(value = "X-Admin-Key", required = false) String given) {
        AdminKey.require(key, given);
        return health.status(LocalDate.now());
    }

    @GetMapping(value = "/api/admin/history", produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> history(@RequestHeader(value = "X-Admin-Key", required = false) String given,
                                       @RequestParam(value = "days", defaultValue = "30") int days) throws IOException {
        AdminKey.require(key, given);
        int span = Math.max(7, Math.min(365, days));
        return Map.of("days", health.history(LocalDate.now(), span), "dailies", LeaderboardController.DAILIES);
    }

    public record Disable(String date, String kind) {}

    @PostMapping(value = "/api/admin/daily/disable", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> disable(@RequestBody Disable d, @RequestHeader(value = "X-Admin-Key", required = false) String given) throws IOException {
        AdminKey.require(key, given);
        if (d == null || d.kind() == null || !Arrays.asList(DailyMaker.KINDS).contains(d.kind())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "kind must be one of " + String.join(", ", DailyMaker.KINDS));
        }
        LocalDate date;
        try {
            date = LocalDate.parse(d.date());
        } catch (DateTimeParseException | NullPointerException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "date must look like 2026-10-08");
        }
        return Map.of("disabled", PuzzleStore.disableDaily(PuzzleStore.DAILY_FOLDER, date, d.kind()));
    }
}
