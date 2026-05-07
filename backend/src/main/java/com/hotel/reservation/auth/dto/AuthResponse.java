// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.auth.dto;

public record AuthResponse(
        Integer customerId,
        String fullName,
        String email,
        String phone,
        String token
) {
}
