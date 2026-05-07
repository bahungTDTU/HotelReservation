// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.auth.dto;

public record CustomerProfileResponse(
        Integer customerId,
        String fullName,
        String email,
        String phone,
        String token,
        String role,
        boolean emailVerified
) {
}
