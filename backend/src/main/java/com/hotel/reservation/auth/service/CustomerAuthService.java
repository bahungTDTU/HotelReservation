// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.auth.service;

import com.hotel.reservation.auth.dto.CustomerProfileResponse;
import com.hotel.reservation.auth.dto.LoginRequest;
import com.hotel.reservation.auth.dto.OtpVerificationRequest;
import com.hotel.reservation.auth.dto.PasswordChangeRequest;
import com.hotel.reservation.auth.dto.ProfileUpdateRequest;
import com.hotel.reservation.auth.dto.RegisterRequest;
import com.hotel.reservation.auth.dto.VerificationOtpResponse;
import com.hotel.reservation.auth.entity.Customer;
import com.hotel.reservation.auth.repository.CustomerRepository;
import com.hotel.reservation.shared.exception.BadRequestException;
import com.hotel.reservation.shared.exception.ConflictException;
import com.hotel.reservation.shared.exception.ResourceNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;

@Service
public class CustomerAuthService {

    private final CustomerRepository customerRepository;
    private final JwtService jwtService;
    private final EmailVerificationService emailVerificationService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public CustomerAuthService(
            CustomerRepository customerRepository,
            JwtService jwtService,
            EmailVerificationService emailVerificationService
    ) {
        this.customerRepository = customerRepository;
        this.jwtService = jwtService;
        this.emailVerificationService = emailVerificationService;
    }

    @Transactional
    public CustomerProfileResponse register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        customerRepository.findByEmail(normalizedEmail).ifPresent(customer -> {
            throw new ConflictException("Email already exists");
        });

        Customer customer = new Customer();
        customer.setFullName(request.fullName().trim());
        customer.setEmail(normalizedEmail);
        customer.setPhone(request.phone().trim());
        customer.setPasswordHash(passwordEncoder.encode(request.password()));
        customer.setRole("CUSTOMER");
        customer.setEmailVerified(false);
        customer.setCreatedAt(LocalDateTime.now());

        Customer saved = customerRepository.save(customer);
        emailVerificationService.sendOtp(saved);
        customerRepository.save(saved);
        String token = jwtService.generateToken(saved.getCustomerId(), saved.getEmail(), saved.getRole());
        return toProfile(saved, token);
    }

    public CustomerProfileResponse login(LoginRequest request) {
        Customer customer = customerRepository.findByEmail(normalizeEmail(request.email()))
                .orElseThrow(() -> new ResourceNotFoundException("Invalid credentials"));

        if (!passwordEncoder.matches(request.password(), customer.getPasswordHash())) {
            throw new ResourceNotFoundException("Invalid credentials");
        }

        String token = jwtService.generateToken(customer.getCustomerId(), customer.getEmail(), customer.getRole());
        return toProfile(customer, token);
    }

    public CustomerProfileResponse profile(Integer customerId) {
        return toProfile(findCustomer(customerId), null);
    }

    @Transactional
    public CustomerProfileResponse updateProfile(Integer customerId, ProfileUpdateRequest request) {
        Customer customer = findCustomer(customerId);
        String normalizedEmail = normalizeEmail(request.email());
        boolean emailChanged = !customer.getEmail().equalsIgnoreCase(normalizedEmail);

        customerRepository.findByEmail(normalizedEmail)
                .filter(existing -> !existing.getCustomerId().equals(customerId))
                .ifPresent(existing -> {
                    throw new ConflictException("Email already exists");
                });

        customer.setPhone(request.phone().trim());

        if (emailChanged) {
            customer.setEmail(normalizedEmail);
            customer.setEmailVerified(false);
            customer.setEmailVerificationCodeHash(null);
            customer.setEmailVerificationExpiresAt(null);
            customer.setEmailVerificationRequestedAt(null);
            emailVerificationService.sendOtp(customer);
        }

        Customer saved = customerRepository.save(customer);
        String token = emailChanged
                ? jwtService.generateToken(saved.getCustomerId(), saved.getEmail(), saved.getRole())
                : null;
        return toProfile(saved, token);
    }

    @Transactional
    public CustomerProfileResponse changePassword(Integer customerId, PasswordChangeRequest request) {
        Customer customer = findCustomer(customerId);

        if (!passwordEncoder.matches(request.currentPassword(), customer.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }

        if (passwordEncoder.matches(request.newPassword(), customer.getPasswordHash())) {
            throw new BadRequestException("New password must be different from the current password.");
        }

        customer.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        Customer saved = customerRepository.save(customer);
        return toProfile(saved, null);
    }

    @Transactional
    public VerificationOtpResponse sendVerificationOtp(Integer customerId) {
        Customer customer = findCustomer(customerId);
        if (Boolean.TRUE.equals(customer.getEmailVerified())) {
            return new VerificationOtpResponse(true, null, "Email is already verified.");
        }

        LocalDateTime expiresAt = emailVerificationService.sendOtp(customer);
        customerRepository.save(customer);
        return new VerificationOtpResponse(false, expiresAt, "Verification OTP has been sent.");
    }

    @Transactional
    public CustomerProfileResponse verifyEmail(Integer customerId, OtpVerificationRequest request) {
        Customer customer = findCustomer(customerId);
        emailVerificationService.verifyOtp(customer, request.otp());
        Customer saved = customerRepository.save(customer);
        return toProfile(saved, null);
    }

    private Customer findCustomer(Integer customerId) {
        return customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
    }

    private CustomerProfileResponse toProfile(Customer customer, String token) {
        return new CustomerProfileResponse(
                customer.getCustomerId(),
                customer.getFullName(),
                customer.getEmail(),
                customer.getPhone(),
                token,
                customer.getRole(),
                Boolean.TRUE.equals(customer.getEmailVerified())
        );
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
