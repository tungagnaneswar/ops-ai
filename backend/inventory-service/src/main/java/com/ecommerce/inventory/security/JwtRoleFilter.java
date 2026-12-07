package com.ecommerce.inventory.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.security.Key;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Enforces JWT authentication for reserve/release operations and ROLE_ADMIN authorization
 * for stock management endpoints directly inside inventory-service.
 */
@Component
public class JwtRoleFilter extends OncePerRequestFilter {

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String path = request.getRequestURI();
        if (path.startsWith("/actuator/")
                || HttpMethod.OPTIONS.matches(request.getMethod())
                || (HttpMethod.GET.matches(request.getMethod()) && path.startsWith("/api/v1/inventory"))) {
            filterChain.doFilter(request, response);
            return;
        }

        String headerAuth = request.getHeader("Authorization");
        if (!StringUtils.hasText(headerAuth) || !headerAuth.startsWith("Bearer ")) {
            sendError(response, HttpStatus.UNAUTHORIZED, "Authentication required");
            return;
        }

        try {
            Claims claims = Jwts.parserBuilder()
                    .setSigningKey(signingKey())
                    .build()
                    .parseClaimsJws(headerAuth.substring(7))
                    .getBody();

            boolean requiresAdmin = !(path.equals("/api/v1/inventory/reserve") || path.equals("/api/v1/inventory/release"));
            if (requiresAdmin) {
                Object rolesObj = claims.get("roles");
                boolean isAdmin = rolesObj instanceof List<?> list
                        && list.stream().map(String::valueOf).anyMatch("ROLE_ADMIN"::equals);
                if (!isAdmin) {
                    sendError(response, HttpStatus.FORBIDDEN, "ROLE_ADMIN is required to manage inventory");
                    return;
                }
            }

            filterChain.doFilter(request, response);
        } catch (Exception ex) {
            sendError(response, HttpStatus.UNAUTHORIZED, "Invalid or expired JWT token");
        }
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
}
