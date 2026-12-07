package com.ecommerce.auth;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.ecommerce.auth.dto.AuthResponse;
import com.ecommerce.auth.dto.LoginRequest;
import com.ecommerce.auth.dto.RegisterRequest;
import com.ecommerce.auth.model.Role;
import com.ecommerce.auth.model.Session;
import com.ecommerce.auth.model.User;
import com.ecommerce.auth.model.UserStatus;
import com.ecommerce.auth.repository.RoleRepository;
import com.ecommerce.auth.repository.UserRepository;
import com.ecommerce.auth.security.CustomUserDetails;
import com.ecommerce.auth.security.JwtService;
import com.ecommerce.auth.service.AuthServiceImpl;
import com.ecommerce.auth.service.SessionService;
import java.util.Collections;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceApplicationTests {

    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private UserRepository userRepository;
    @Mock
    private RoleRepository roleRepository;
    @Mock
    private PasswordEncoder encoder;
    @Mock
    private JwtService jwtService;
    @Mock
    private SessionService sessionService;

    @InjectMocks
    private AuthServiceImpl authService;

    @Test
    void registerSuccessAssignsDefaultUserRoleAndEncodesPassword() {
        RegisterRequest req = new RegisterRequest();
        req.setUsername("alice");
        req.setEmail("alice@example.com");
        req.setPassword("secret123");
        req.setFirstName("Alice");
        req.setLastName("Smith");

        Role userRole = new Role();
        userRole.setName("USER");

        when(userRepository.existsByUsername("alice")).thenReturn(false);
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(encoder.encode("secret123")).thenReturn("hashed-pw");
        when(roleRepository.findByName("USER")).thenReturn(Optional.of(userRole));

        authService.register(req);

        verify(userRepository).save(argThat(u ->
                "alice".equals(u.getUsername())
                        && "hashed-pw".equals(u.getPassword())
                        && u.getRoles().contains(userRole)
        ));
    }

    @Test
    void registerDuplicateUsernameThrowsIllegalArgumentException() {
        RegisterRequest req = new RegisterRequest();
        req.setUsername("alice");
        when(userRepository.existsByUsername("alice")).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> authService.register(req));
        verify(userRepository, never()).save(any());
    }

    @Test
    void loginReturnsJwtAndRefreshToken() {
        LoginRequest req = new LoginRequest();
        req.setUsername("alice");
        req.setPassword("secret123");

        CustomUserDetails principal = new CustomUserDetails(
                10L, "alice", "hashed", "alice@example.com", UserStatus.ACTIVE, Collections.emptyList());
        Authentication auth = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());

        User user = new User();
        user.setId(10L);
        user.setUsername("alice");
        user.setEmail("alice@example.com");

        Session session = new Session();
        session.setId(99L);
        session.setRefreshToken("refresh-xyz");

        when(authenticationManager.authenticate(any())).thenReturn(auth);
        when(jwtService.generateJwtToken(auth)).thenReturn("jwt-abc");
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(sessionService.createSession(eq(user), any())).thenReturn(session);

        AuthResponse response = authService.login(req, null);

        assertEquals("jwt-abc", response.getToken());
        assertEquals("refresh-xyz", response.getRefreshToken());
        assertEquals(10L, response.getId());
        assertEquals("alice", response.getUsername());
    }
}
