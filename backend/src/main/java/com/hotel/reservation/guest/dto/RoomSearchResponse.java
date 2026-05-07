// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.guest.dto;

import java.math.BigDecimal;

public record RoomSearchResponse(
        Integer roomId,
        Integer hotelId,
        String hotelName,
        String city,
        String roomType,
        BigDecimal rate,
        String status
) {
}
