package com.hotel.reservation.booking.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record BatchBookingResponse(
        Integer hotelId,
        String hotelName,
        String city,
        List<BatchBookedRoomResponse> bookings,
        List<BookedAddOnServiceResponse> services,
        BigDecimal roomTotal,
        BigDecimal addOnTotal,
        BigDecimal totalPrice,
        Integer roomCount,
        Integer totalGuestCapacity,
        LocalDateTime bookingDate,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        String status
) {
}
