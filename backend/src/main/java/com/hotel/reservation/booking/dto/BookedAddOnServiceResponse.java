package com.hotel.reservation.booking.dto;

import java.math.BigDecimal;

public record BookedAddOnServiceResponse(
        Integer serviceId,
        String name,
        BigDecimal price,
        Integer quantity,
        BigDecimal totalPrice
) {
}
