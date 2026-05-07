// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
package com.hotel.reservation.catalog.controller;

import com.hotel.reservation.catalog.dto.HotelCatalogResponse;
import com.hotel.reservation.catalog.service.CatalogService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

@RestController
@RequestMapping("/api/catalog")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/search")
    public List<HotelCatalogResponse> search(
            @RequestParam String city,
            @RequestParam(required = false) String amenities
    ) {
        List<String> amenityList = amenities == null || amenities.isBlank()
                ? Collections.emptyList()
                : Arrays.stream(amenities.split(","))
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .toList();
        return catalogService.search(city, amenityList);
    }
}
