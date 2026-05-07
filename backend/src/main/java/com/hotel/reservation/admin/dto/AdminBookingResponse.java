package com.hotel.reservation.admin.dto;

import com.hotel.reservation.booking.dto.BookedAddOnServiceResponse;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record AdminBookingResponse(
        Integer bookingId,
        Integer customerId,
        String customerName,
        String customerEmail,
        String customerPhone,
        Integer roomId,
        Integer hotelId,
        String hotelName,
        String city,
        String roomType,
        BigDecimal basePrice,
        BigDecimal rate,
        Integer maxGuests,
        BigDecimal roomTotalPrice,
        BigDecimal serviceTotalPrice,
        BigDecimal totalPrice,
        LocalDateTime bookingDate,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        String status,
        BigDecimal cancellationFee,
        LocalDateTime cancelledAt,
        List<BookedAddOnServiceResponse> services
) {
}
