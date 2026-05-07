package com.hotel.reservation.admin.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record AdminRoomBatchRequest(
        @NotNull Integer hotelId,
        @NotBlank String roomType,
        @DecimalMin(value = "0.01") BigDecimal basePrice,
        @NotNull @DecimalMin(value = "0.01") BigDecimal rate,
        @NotNull @Min(1) Integer maxGuests,
        @NotBlank String status,
        @NotNull @Min(1) Integer quantity
) {
}
