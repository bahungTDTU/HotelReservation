package com.hotel.reservation.guest.dto;

import java.math.BigDecimal;
import java.util.List;

public record StaySearchResponse(
        Integer hotelId,
        String name,
        String city,
        Integer availableRoomCount,
        Integer recommendedRoomCount,
        Integer recommendedGuestCapacity,
        BigDecimal startingRate,
        BigDecimal endingRate,
        String description,
        List<String> tags,
        List<String> amenities,
        List<String> images
) {
}
