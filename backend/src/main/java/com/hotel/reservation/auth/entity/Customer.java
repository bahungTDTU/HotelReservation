// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.auth.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "Customers")
@Getter
@Setter
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "CustomerID")
    private Integer customerId;

    @Column(name = "FullName", nullable = false)
    private String fullName;

    @Column(name = "Email", nullable = false, unique = true)
    private String email;

    @Column(name = "Phone", nullable = false)
    private String phone;

    @Column(name = "PasswordHash", nullable = false)
    private String passwordHash;

    @Column(name = "Role", nullable = false)
    private String role;

    @Column(name = "EmailVerified", nullable = false)
    private Boolean emailVerified = false;

    @Column(name = "EmailVerificationCodeHash")
    private String emailVerificationCodeHash;

    @Column(name = "EmailVerificationExpiresAt")
    private LocalDateTime emailVerificationExpiresAt;

    @Column(name = "EmailVerificationRequestedAt")
    private LocalDateTime emailVerificationRequestedAt;

    @Column(name = "CreatedAt", nullable = false)
    private LocalDateTime createdAt;
}
