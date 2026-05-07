package com.hotel.reservation.booking.repository;

import com.hotel.reservation.booking.entity.BookingAddOnService;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingAddOnServiceRepository extends JpaRepository<BookingAddOnService, Integer> {
    List<BookingAddOnService> findByBooking_BookingIdOrderByBookingServiceIdAsc(Integer bookingId);
}
