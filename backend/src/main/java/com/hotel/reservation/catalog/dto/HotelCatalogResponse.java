// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
package com.hotel.reservation.catalog.dto;

import java.util.List;

public record HotelCatalogResponse(
        Integer hotelId,
        String city,
        String description,
        List<String> tags,
        List<String> amenities,
        List<String> images
) {
}
