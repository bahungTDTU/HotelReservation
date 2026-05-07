// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.auth.controller;

import com.hotel.reservation.auth.dto.CustomerProfileResponse;
import com.hotel.reservation.auth.dto.LoginRequest;
import com.hotel.reservation.auth.dto.OtpVerificationRequest;
import com.hotel.reservation.auth.dto.PasswordChangeRequest;
import com.hotel.reservation.auth.dto.ProfileUpdateRequest;
import com.hotel.reservation.auth.dto.RegisterRequest;
import com.hotel.reservation.auth.dto.VerificationOtpResponse;
import com.hotel.reservation.auth.service.CustomerAuthService;
import com.hotel.reservation.auth.service.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final CustomerAuthService authService;

    public AuthController(CustomerAuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<CustomerProfileResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<CustomerProfileResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/profile")
    public CustomerProfileResponse profile(@AuthenticationPrincipal JwtService.JwtPrincipal principal) {
        return authService.profile(principal.customerId());
    }

    @PutMapping("/profile")
    public CustomerProfileResponse updateProfile(@AuthenticationPrincipal JwtService.JwtPrincipal principal,
                                                 @Valid @RequestBody ProfileUpdateRequest request) {
        return authService.updateProfile(principal.customerId(), request);
    }

    @PutMapping("/profile/password")
    public CustomerProfileResponse changePassword(@AuthenticationPrincipal JwtService.JwtPrincipal principal,
                                                  @Valid @RequestBody PasswordChangeRequest request) {
        return authService.changePassword(principal.customerId(), request);
    }

    @PostMapping("/verification/send")
    public VerificationOtpResponse sendVerificationOtp(@AuthenticationPrincipal JwtService.JwtPrincipal principal) {
        return authService.sendVerificationOtp(principal.customerId());
    }

    @PostMapping("/verification/confirm")
    public CustomerProfileResponse confirmVerificationOtp(@AuthenticationPrincipal JwtService.JwtPrincipal principal,
                                                          @Valid @RequestBody OtpVerificationRequest request) {
        return authService.verifyEmail(principal.customerId(), request);
    }
}
