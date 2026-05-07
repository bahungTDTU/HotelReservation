// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.booking.repository;

import com.hotel.reservation.booking.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Integer> {
    boolean existsByRoom_RoomId(Integer roomId);

    boolean existsByUserId(Integer userId);

    Optional<Booking> findByBookingIdAndUserId(Integer bookingId, Integer userId);

    @Query("""
            SELECT CASE WHEN COUNT(booking) > 0 THEN TRUE ELSE FALSE END
            FROM Booking booking
            WHERE booking.room.roomId = :roomId
              AND UPPER(COALESCE(booking.bookingStatus, 'CONFIRMED')) <> 'CANCELLED'
              AND booking.checkInDate < :checkOutDate
              AND booking.checkOutDate > :checkInDate
            """)
    boolean existsOverlappingBooking(
            @Param("roomId") Integer roomId,
            @Param("checkInDate") LocalDate checkInDate,
            @Param("checkOutDate") LocalDate checkOutDate
    );

    @Query("""
            SELECT CASE WHEN COUNT(booking) > 0 THEN TRUE ELSE FALSE END
            FROM Booking booking
            WHERE booking.room.roomId = :roomId
              AND booking.bookingId <> :excludedBookingId
              AND UPPER(COALESCE(booking.bookingStatus, 'CONFIRMED')) <> 'CANCELLED'
              AND booking.checkInDate < :checkOutDate
              AND booking.checkOutDate > :checkInDate
            """)
    boolean existsOverlappingBookingExcluding(
            @Param("roomId") Integer roomId,
            @Param("excludedBookingId") Integer excludedBookingId,
            @Param("checkInDate") LocalDate checkInDate,
            @Param("checkOutDate") LocalDate checkOutDate
    );
}
