package com.hotel.reservation.booking.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record CancellationConfirmRequest(
        @NotBlank
        @Pattern(regexp = "\\d{6}", message = "OTP must be 6 digits")
        String otp
) {
}
