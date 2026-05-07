// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
package com.hotel.reservation.catalog.service;

import com.hotel.reservation.catalog.dto.HotelCatalogResponse;
import com.hotel.reservation.catalog.model.HotelCatalogDocument;
import com.hotel.reservation.catalog.repository.HotelCatalogRepository;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Service
public class CatalogService {

    private final HotelCatalogRepository hotelCatalogRepository;

    public CatalogService(HotelCatalogRepository hotelCatalogRepository) {
        this.hotelCatalogRepository = hotelCatalogRepository;
    }

    public List<HotelCatalogResponse> search(String city, List<String> amenities) {
        List<String> filters = amenities == null ? Collections.emptyList() : amenities;
        if (filters.isEmpty()) {
            return hotelCatalogRepository.findAll().stream()
                    .filter(item -> item.getCity() != null && item.getCity().equalsIgnoreCase(city))
                    .map(this::toResponse)
                    .toList();
        }
        return hotelCatalogRepository.findByCityIgnoreCaseAndAmenitiesAllIgnoreCase(city, filters)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public Optional<HotelCatalogResponse> findByHotelId(Integer hotelId) {
        return hotelCatalogRepository.findByHotelId(hotelId).map(this::toResponse);
    }

    private HotelCatalogResponse toResponse(HotelCatalogDocument item) {
        return new HotelCatalogResponse(
                item.getHotelId(),
                item.getCity(),
                item.getDescription(),
                safeList(item.getTags()),
                safeList(item.getAmenities()),
                safeList(item.getImages())
        );
    }

    private List<String> safeList(List<String> values) {
        return values == null ? Collections.emptyList() : values;
    }
}
