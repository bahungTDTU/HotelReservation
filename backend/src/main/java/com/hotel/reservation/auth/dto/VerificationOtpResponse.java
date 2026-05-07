package com.hotel.reservation.auth.dto;

import java.time.LocalDateTime;

public record VerificationOtpResponse(
        boolean emailVerified,
        LocalDateTime expiresAt,
        String message
) {
}
