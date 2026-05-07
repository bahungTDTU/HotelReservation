package com.hotel.reservation.admin.dto;

import jakarta.validation.constraints.NotNull;

public record AdminBookingRoomChangeRequest(
        @NotNull Integer roomId
) {
}
