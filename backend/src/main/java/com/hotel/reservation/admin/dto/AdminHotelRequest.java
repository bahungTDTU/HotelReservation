package com.hotel.reservation.admin.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.List;

public record AdminHotelRequest(
        @NotBlank String name,
        @NotBlank String city,
        String description,
        List<String> tags,
        List<String> amenities,
        List<String> images
) {
}
