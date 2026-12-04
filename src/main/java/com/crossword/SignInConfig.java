package com.crossword;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/*
 * Sign-in settings for "Sign in with Google", which runs through Supabase. Two values come from the host's
 * environment: SUPABASE_URL (the project's address) and SUPABASE_ANON_KEY (its public "anon" or "publishable" key,
 * which is meant to be seen by browsers). Without both, sign-in is switched off and the game works as before.
 *
 * A Supabase project also has a secret key ("service_role" / "sb_secret_...") that can do anything to the database.
 * If one is put here by mistake it is refused, so it can never reach a browser.
 */
@Component
public class SignInConfig {

    private static final Logger log = LoggerFactory.getLogger(SignInConfig.class);
    // https://<host>, nothing else: no path, query, spaces or anything that could change the security policy
    private static final Pattern ORIGIN = Pattern.compile("https://[a-z0-9.-]+(:\\d{1,5})?");

    final String url;            // "" when sign-in is off
    final String key;

    public SignInConfig(@Value("${schmoll.supabase.url:}") String url, @Value("${schmoll.supabase.anon-key:}") String key) {
        String u = url == null ? "" : url.trim().replaceAll("/+$", "");
        String k = key == null ? "" : key.trim();
        if (u.isEmpty() && k.isEmpty()) {
            this.url = this.key = "";
            return;
        }
        String problem = null;
        if (u.isEmpty() || k.isEmpty()) problem = "set both SUPABASE_URL and SUPABASE_ANON_KEY";
        else if (!ORIGIN.matcher(u).matches() || URI.create(u).getHost() == null) problem = "SUPABASE_URL must look like https://yourproject.supabase.co";
        else if (isSecretKey(k)) problem = "SUPABASE_ANON_KEY is a SECRET key. Use the anon/publishable key, and reset the secret one in Supabase";
        if (problem != null) {
            log.error("Sign-in is off: {}", problem);                 // (never log the key itself)
            this.url = this.key = "";
            return;
        }
        this.url = u;
        this.key = k;
    }

    boolean on() {
        return !url.isEmpty();
    }

    // Supabase's secret keys: the new "sb_secret_..." kind, or an old-style token whose payload says "service_role"
    static boolean isSecretKey(String key) {
        if (key.startsWith("sb_secret_")) return true;
        String[] parts = key.split("\\.");
        if (parts.length != 3) return false;
        try {
            String payload = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
            return payload.contains("service_role");
        } catch (IllegalArgumentException notBase64) {
            return false;
        }
    }
}
