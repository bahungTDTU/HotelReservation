package com.hotel.reservation.booking.repository;

import com.hotel.reservation.booking.entity.BookingCancellationOtp;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BookingCancellationOtpRepository extends JpaRepository<BookingCancellationOtp, Integer> {
    Optional<BookingCancellationOtp> findTopByBooking_BookingIdAndCustomerIdAndUsedAtIsNullOrderByRequestedAtDesc(
            Integer bookingId,
            Integer customerId
    );
}
