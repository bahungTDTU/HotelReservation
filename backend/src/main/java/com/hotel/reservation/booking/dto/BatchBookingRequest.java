package com.hotel.reservation.booking.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;
import java.util.List;

public record BatchBookingRequest(
        @NotEmpty List<@Positive Integer> roomIds,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        List<AddOnSelectionRequest> services
) {
}
