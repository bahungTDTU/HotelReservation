package com.hotel.reservation.catalog.repository;

import com.hotel.reservation.catalog.document.HomepageConfig;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface HomepageConfigRepository extends MongoRepository<HomepageConfig, String> {
}
