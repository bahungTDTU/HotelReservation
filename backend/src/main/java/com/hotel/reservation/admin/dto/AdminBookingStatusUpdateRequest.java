package com.hotel.reservation.admin.dto;

import jakarta.validation.constraints.NotBlank;

public record AdminBookingStatusUpdateRequest(
        @NotBlank String status
) {
}
