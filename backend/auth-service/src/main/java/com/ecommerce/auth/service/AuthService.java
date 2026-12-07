package com.ecommerce.auth.service;

import com.ecommerce.auth.dto.AuthResponse;
import com.ecommerce.auth.dto.LoginRequest;
import com.ecommerce.auth.dto.RegisterRequest;
import jakarta.servlet.http.HttpServletRequest;

public interface AuthService {
    AuthResponse login(LoginRequest loginRequest);
    AuthResponse login(LoginRequest loginRequest, HttpServletRequest request);
    void register(RegisterRequest registerRequest);
}
