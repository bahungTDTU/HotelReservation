// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.auth.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey secretKey;

    public JwtService(@Value("${app.jwt.secret:change-this-secret-change-this-secret}") String secret) {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.secretKey = Keys.hmacShaKeyFor(keyBytes.length >= 32 ? keyBytes : padKey(keyBytes));
    }

    public String generateToken(Integer customerId, String email, String role) {
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .subject(email)
                .claim("customerId", customerId)
                .claim("role", role)
                .issuedAt(new Date(now))
                .expiration(new Date(now + 1000L * 60 * 60 * 24))
                .signWith(secretKey)
                .compact();
    }

    public JwtPrincipal parseToken(String token) {
        Claims claims = Jwts.parser().verifyWith(secretKey).build().parseSignedClaims(token).getPayload();
        return new JwtPrincipal(
                claims.get("customerId", Integer.class),
                claims.getSubject(),
                claims.get("role", String.class)
        );
    }

    private byte[] padKey(byte[] input) {
        byte[] padded = new byte[32];
        for (int i = 0; i < padded.length; i++) {
            padded[i] = (byte) (i < input.length ? input[i] : '0');
        }
        return padded;
    }

    public record JwtPrincipal(Integer customerId, String email, String role) {
    }
}
