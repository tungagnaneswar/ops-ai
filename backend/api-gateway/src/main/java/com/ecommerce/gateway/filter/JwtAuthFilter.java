package com.ecommerce.gateway.filter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.security.Key;
import java.time.OffsetDateTime;
import java.util.Collections;
import java.util.Enumeration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthFilter.class);

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        if (isPublicRoute(request)) {
            filterChain.doFilter(request, response);
            return;
        }

        String headerAuth = request.getHeader("Authorization");
        if (!StringUtils.hasText(headerAuth) || !headerAuth.startsWith("Bearer ")) {
            sendError(response, HttpStatus.UNAUTHORIZED, "Missing or invalid Authorization header");
            return;
        }

        String token = headerAuth.substring(7);
        try {
            Claims claims = Jwts.parserBuilder()
                    .setSigningKey(signingKey())
                    .build()
                    .parseClaimsJws(token)
                    .getBody();

            String username = claims.getSubject();
            Object userIdObj = claims.get("userId");
            String userId = userIdObj != null ? String.valueOf(userIdObj) : "1";

            Object rolesObj = claims.get("roles");
            String roles = "";
            if (rolesObj instanceof List<?> roleList) {
                roles = String.join(",", roleList.stream().map(String::valueOf).toList());
            }

            if (requiresAdminRole(request) && !roles.contains("ROLE_ADMIN")) {
                sendError(response, HttpStatus.FORBIDDEN, "Admin role required for this operation");
                return;
            }

            HttpServletRequest wrapped = wrapWithUserHeaders(request, userId, username, roles);
            filterChain.doFilter(wrapped, response);
        } catch (Exception ex) {
            log.warn("JWT validation failed at gateway for path={}: {}", request.getRequestURI(), ex.getMessage());
            sendError(response, HttpStatus.UNAUTHORIZED, "Invalid or expired JWT token");
        }
    }

    private boolean requiresAdminRole(HttpServletRequest request) {
        String path = request.getRequestURI();
        String method = request.getMethod();
        if (path.startsWith("/api/v1/products") && !HttpMethod.GET.matches(method)) {
            return true;
        }
        if (path.startsWith("/api/v1/inventory")
                && !HttpMethod.GET.matches(method)
                && !path.equals("/api/v1/inventory/reserve")
                && !path.equals("/api/v1/inventory/release")) {
            return true;
        }
        return false;
    }

    private boolean isPublicRoute(HttpServletRequest request) {
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        if (path.startsWith("/actuator/")) {
            return true;
        }
        if (path.equals("/api/v1/auth/login")
                || path.equals("/api/v1/auth/register")
                || path.equals("/api/v1/auth/refresh")
                || path.equals("/api/v1/auth/logout")) {
            return true;
        }
        if (HttpMethod.GET.matches(request.getMethod())
                && (path.startsWith("/api/v1/products") || path.startsWith("/api/v1/inventory"))) {
            return true;
        }
        return false;
    }

    private Key signingKey() {
        return Keys.hmacShaKeyFor(Decoders.BASE64.decode(jwtSecret));
    }

    private void sendError(HttpServletResponse response, HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        String json = String.format(
                "{\"timestamp\":\"%s\",\"status\":%d,\"error\":\"%s\",\"message\":\"%s\"}",
                OffsetDateTime.now(), status.value(), status.getReasonPhrase(), message.replace("\"", "'"));
        response.getWriter().write(json);
    }

    private HttpServletRequest wrapWithUserHeaders(
            HttpServletRequest request, String userId, String username, String roles) {
        Map<String, String> extraHeaders = new LinkedHashMap<>();
        extraHeaders.put("X-User-Id", userId);
        extraHeaders.put("X-Username", username != null ? username : "");
        extraHeaders.put("X-User-Roles", roles);

        return new HttpServletRequestWrapper(request) {
            @Override
            public String getHeader(String name) {
                for (Map.Entry<String, String> entry : extraHeaders.entrySet()) {
                    if (entry.getKey().equalsIgnoreCase(name)) {
                        return entry.getValue();
                    }
                }
                return super.getHeader(name);
            }

            @Override
            public Enumeration<String> getHeaders(String name) {
                for (Map.Entry<String, String> entry : extraHeaders.entrySet()) {
                    if (entry.getKey().equalsIgnoreCase(name)) {
                        return Collections.enumeration(List.of(entry.getValue()));
                    }
                }
                return super.getHeaders(name);
            }

            @Override
            public Enumeration<String> getHeaderNames() {
                List<String> names = Collections.list(super.getHeaderNames());
                for (String key : extraHeaders.keySet()) {
                    if (names.stream().noneMatch(n -> n.equalsIgnoreCase(key))) {
                        names.add(key);
                    }
                }
                return Collections.enumeration(names);
            }
        };
    }
}
