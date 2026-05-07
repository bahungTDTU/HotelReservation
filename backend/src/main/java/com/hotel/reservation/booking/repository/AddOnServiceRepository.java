package com.hotel.reservation.booking.repository;

import com.hotel.reservation.booking.entity.AddOnService;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AddOnServiceRepository extends JpaRepository<AddOnService, Integer> {
    List<AddOnService> findByActiveTrueOrderByNameAsc();

    List<AddOnService> findAllByOrderByActiveDescNameAsc();
}
