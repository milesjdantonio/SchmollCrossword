package com.crossword;

import java.io.IOException;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.regex.Pattern;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/*
 * Makes request.getRemoteAddr() the player's own address, for the rate limits.
 *
 * Online, a request passes through Cloudflare (once for the website, once for this server) before it gets here, and each
 * stop writes down who called it, at the right-hand end of the X-Forwarded-For header:
 *
 *     anything the player made up, the player, Cloudflare, Cloudflare
 *
 * So the header is read from the right, stepping over Cloudflare's own addresses, and the first other address is the
 * player. What a player writes in the header themselves always ends up to the left of their real address, where it's
 * never read. If the request didn't come through Cloudflare at all, the header is ignored.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class VisitorAddress implements Filter {

    // (first: the list below is read with it)
    private static final Pattern ADDRESS = Pattern.compile("(25[0-5]|2[0-4]\\d|1?\\d?\\d)(\\.(25[0-5]|2[0-4]\\d|1?\\d?\\d)){3}|[0-9a-fA-F:.]*:[0-9a-fA-F:.]*");

    // Cloudflare's servers (https://www.cloudflare.com/ips/), without 104.28.0.0/15: visitors using its VPN come from there.
    private static final List<Range> CLOUDFLARE = ranges(
            "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18", "108.162.192.0/18",
            "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15",
            "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
            "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32");

    private static final int STOPS = 2;      // the most Cloudflare stops there are between a player and this server

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) throws IOException, ServletException {
        if (req instanceof HttpServletRequest http) {
            String caller = http.getRemoteAddr(), visitor = of(caller, Collections.list(http.getHeaders("X-Forwarded-For")));
            if (!visitor.equals(caller)) {
                req = new HttpServletRequestWrapper(http) {
                    @Override public String getRemoteAddr() { return visitor; }
                    @Override public String getRemoteHost() { return visitor; }
                };
            }
        }
        chain.doFilter(req, res);
    }

    // caller: who the last stop says called it. forwarded: the X-Forwarded-For lines, whose right-hand end is the stop before.
    static String of(String caller, List<String> forwarded) {
        List<String> before = new ArrayList<>();
        for (String line : forwarded) for (String one : line.split(",")) before.add(one.trim());
        String visitor = String.valueOf(caller);
        int i = before.size() - 1;
        for (int stops = 0; stops < STOPS && i >= 0 && isCloudflare(visitor); stops++, i--) {
            if (parse(before.get(i)) == null) break;       // not an address: keep the last one that was
            visitor = before.get(i);
        }
        return visitor;
    }

    static boolean isCloudflare(String address) {
        byte[] a = parse(address);
        return a != null && !(a.length == 4 && (a[0] & 255) == 104 && (a[1] & 254) == 28) && CLOUDFLARE.stream().anyMatch(r -> r.holds(a));
    }

    // The address as bytes, or null if it isn't one. The pattern comes first so that a name is never looked up.
    private static byte[] parse(String address) {
        if (address == null || address.length() > 45 || !ADDRESS.matcher(address).matches()) return null;
        try {
            return InetAddress.getByName(address).getAddress();
        } catch (UnknownHostException e) {
            return null;
        }
    }

    private record Range(byte[] start, int bits) {
        boolean holds(byte[] address) {
            if (address.length != start.length) return false;
            for (int i = 0; i < bits; i++) {
                int bit = 128 >> (i % 8);
                if ((address[i / 8] & bit) != (start[i / 8] & bit)) return false;
            }
            return true;
        }
    }

    private static List<Range> ranges(String... all) {
        return Arrays.stream(all).map(one -> {
            String[] half = one.split("/");
            return new Range(parse(half[0]), Integer.parseInt(half[1]));
        }).toList();
    }
}
