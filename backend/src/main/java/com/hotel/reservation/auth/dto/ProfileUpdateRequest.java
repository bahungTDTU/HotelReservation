package com.hotel.reservation.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record ProfileUpdateRequest(
        @Email @NotBlank String email,
        @NotBlank String phone
) {
}
