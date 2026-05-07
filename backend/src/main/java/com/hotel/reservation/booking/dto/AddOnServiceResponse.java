package com.hotel.reservation.booking.dto;

import java.math.BigDecimal;

public record AddOnServiceResponse(
        Integer serviceId,
        String name,
        String description,
        BigDecimal price,
        Boolean active
) {
}
