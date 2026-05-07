package com.hotel.reservation.admin.dto;

import java.math.BigDecimal;
import java.util.List;

public record AdminHotelResponse(
        Integer hotelId,
        String name,
        String city,
        String description,
        List<String> tags,
        List<String> amenities,
        List<String> images,
        long totalRooms,
        long availableRooms,
        BigDecimal startingRate,
        BigDecimal endingRate
) {
}
