// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.booking.controller;

import com.hotel.reservation.booking.dto.BatchBookingRequest;
import com.hotel.reservation.booking.dto.BatchBookingResponse;
import com.hotel.reservation.booking.dto.BookingCancellationResponse;
import com.hotel.reservation.booking.dto.BookingRequest;
import com.hotel.reservation.booking.dto.BookingResponse;
import com.hotel.reservation.booking.dto.CancellationConfirmRequest;
import com.hotel.reservation.booking.dto.CancellationQuoteResponse;
import com.hotel.reservation.booking.service.BookingService;
import com.hotel.reservation.auth.service.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<BookingResponse> create(@Valid @RequestBody BookingRequest request,
                                                  @AuthenticationPrincipal JwtService.JwtPrincipal principal) {
        BookingResponse response = bookingService.createBooking(request, principal.customerId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/batch")
    public ResponseEntity<BatchBookingResponse> createBatch(@Valid @RequestBody BatchBookingRequest request,
                                                            @AuthenticationPrincipal JwtService.JwtPrincipal principal) {
        BatchBookingResponse response = bookingService.createBatchBooking(request, principal.customerId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/{bookingId}/cancellation/request")
    public CancellationQuoteResponse requestCancellationOtp(@PathVariable Integer bookingId,
                                                            @AuthenticationPrincipal JwtService.JwtPrincipal principal) {
        return bookingService.requestCancellationOtp(bookingId, principal.customerId());
    }

    @PostMapping("/{bookingId}/cancellation/confirm")
    public BookingCancellationResponse confirmCancellation(@PathVariable Integer bookingId,
                                                           @Valid @RequestBody CancellationConfirmRequest request,
                                                           @AuthenticationPrincipal JwtService.JwtPrincipal principal) {
        return bookingService.confirmCancellation(bookingId, principal.customerId(), request);
    }
}
