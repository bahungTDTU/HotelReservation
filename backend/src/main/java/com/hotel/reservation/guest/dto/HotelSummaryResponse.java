// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.guest.dto;

public record HotelSummaryResponse(
        Integer hotelId,
        String name,
        String city
) {
}
