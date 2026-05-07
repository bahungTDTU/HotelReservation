package com.hotel.reservation.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminCustomerResponse(
        Integer customerId,
        String fullName,
        String email,
        String phone,
        String role,
        LocalDateTime createdAt,
        long bookingCount,
        BigDecimal lifetimeValue
) {
}
