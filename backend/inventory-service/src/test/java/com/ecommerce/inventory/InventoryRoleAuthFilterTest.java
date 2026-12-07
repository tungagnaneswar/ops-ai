package com.ecommerce.inventory;

import static org.junit.jupiter.api.Assertions.*;

import com.ecommerce.inventory.security.JwtRoleFilter;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.util.Date;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.util.ReflectionTestUtils;

class InventoryRoleAuthFilterTest {

    private static final String TEST_SECRET =
            "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";

    private JwtRoleFilter filter;

    @BeforeEach
    void setUp() {
        filter = new JwtRoleFilter();
        ReflectionTestUtils.setField(filter, "jwtSecret", TEST_SECRET);
    }

    @Test
    void setStockRejectedWith403ForCustomerRole() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/inventory");
        req.addHeader("Authorization", "Bearer " + buildToken("bob", List.of("ROLE_USER")));
        MockHttpServletResponse res = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(req, res, chain);

        assertEquals(403, res.getStatus());
        assertNull(chain.getRequest());
    }

    @Test
    void setStockAllowedForAdminRole() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/inventory");
        req.addHeader("Authorization", "Bearer " + buildToken("admin", List.of("ROLE_ADMIN")));
        MockHttpServletResponse res = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(req, res, chain);

        assertEquals(200, res.getStatus());
        assertNotNull(chain.getRequest());
    }

    @Test
    void reserveStockAllowedForAuthenticatedCustomer() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/inventory/reserve");
        req.addHeader("Authorization", "Bearer " + buildToken("bob", List.of("ROLE_USER")));
        MockHttpServletResponse res = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(req, res, chain);

        assertEquals(200, res.getStatus());
        assertNotNull(chain.getRequest());
    }

    @Test
    void reserveStockRejectedWith401WithoutToken() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/inventory/reserve");
        MockHttpServletResponse res = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(req, res, chain);

        assertEquals(401, res.getStatus());
        assertNull(chain.getRequest());
    }

    private String buildToken(String subject, List<String> roles) {
        return Jwts.builder()
                .setSubject(subject)
                .claim("userId", 1L)
                .claim("roles", roles)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(Decoders.BASE64.decode(TEST_SECRET)), SignatureAlgorithm.HS256)
                .compact();
    }
}
