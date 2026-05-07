// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
package com.hotel.reservation.catalog.repository;

import com.hotel.reservation.catalog.model.HotelCatalogDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface HotelCatalogRepository extends MongoRepository<HotelCatalogDocument, String> {
    List<HotelCatalogDocument> findByCityIgnoreCaseAndAmenitiesAllIgnoreCase(String city, List<String> amenities);

    Optional<HotelCatalogDocument> findByHotelId(Integer hotelId);

    void deleteByHotelId(Integer hotelId);
}
