package com.ecommerce.product;

import static org.junit.jupiter.api.Assertions.*;

import com.ecommerce.product.security.JwtRoleFilter;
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

class ProductRoleAuthFilterTest {

    private static final String TEST_SECRET =
            "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";

    private JwtRoleFilter filter;

    @BeforeEach
    void setUp() {
        filter = new JwtRoleFilter();
        ReflectionTestUtils.setField(filter, "jwtSecret", TEST_SECRET);
    }

    @Test
    void getProductsAllowedWithoutToken() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/v1/products");
        MockHttpServletResponse res = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(req, res, chain);

        assertEquals(200, res.getStatus());
        assertNotNull(chain.getRequest());
    }

    @Test
    void createProductRejectedWith401WithoutToken() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/products");
        MockHttpServletResponse res = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(req, res, chain);

        assertEquals(401, res.getStatus());
        assertNull(chain.getRequest());
    }

    @Test
    void createProductRejectedWith403ForCustomerRole() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/products");
        req.addHeader("Authorization", "Bearer " + buildToken("bob", List.of("ROLE_USER")));
        MockHttpServletResponse res = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(req, res, chain);

        assertEquals(403, res.getStatus());
        assertNull(chain.getRequest());
    }

    @Test
    void createAndDeleteProductAllowedForAdminRole() throws Exception {
        String adminJwt = buildToken("admin", List.of("ROLE_ADMIN"));

        MockHttpServletRequest postReq = new MockHttpServletRequest("POST", "/api/v1/products");
        postReq.addHeader("Authorization", "Bearer " + adminJwt);
        MockHttpServletResponse postRes = new MockHttpServletResponse();
        MockFilterChain postChain = new MockFilterChain();
        filter.doFilter(postReq, postRes, postChain);
        assertEquals(200, postRes.getStatus());
        assertNotNull(postChain.getRequest());

        MockHttpServletRequest delReq = new MockHttpServletRequest("DELETE", "/api/v1/products/1");
        delReq.addHeader("Authorization", "Bearer " + adminJwt);
        MockHttpServletResponse delRes = new MockHttpServletResponse();
        MockFilterChain delChain = new MockFilterChain();
        filter.doFilter(delReq, delRes, delChain);
        assertEquals(200, delRes.getStatus());
        assertNotNull(delChain.getRequest());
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
