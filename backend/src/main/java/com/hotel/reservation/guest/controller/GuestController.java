// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.guest.controller;

import com.hotel.reservation.auth.service.JwtService;
import com.hotel.reservation.booking.dto.AddOnServiceResponse;
import com.hotel.reservation.booking.service.AddOnServiceCatalogService;
import com.hotel.reservation.catalog.document.HomepageConfig;
import com.hotel.reservation.catalog.repository.HomepageConfigRepository;
import com.hotel.reservation.guest.dto.BookingHistoryResponse;
import com.hotel.reservation.guest.dto.ChainHotelResponse;
import com.hotel.reservation.guest.dto.HotelSummaryResponse;
import com.hotel.reservation.guest.dto.RoomSearchResponse;
import com.hotel.reservation.guest.dto.StayDetailResponse;
import com.hotel.reservation.guest.dto.StaySearchResponse;
import com.hotel.reservation.guest.service.GuestService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/guest")
public class GuestController {

    private final GuestService guestService;
    private final AddOnServiceCatalogService addOnServiceCatalogService;
    private final HomepageConfigRepository homepageConfigRepository;

    public GuestController(GuestService guestService, AddOnServiceCatalogService addOnServiceCatalogService, HomepageConfigRepository homepageConfigRepository) {
        this.guestService = guestService;
        this.addOnServiceCatalogService = addOnServiceCatalogService;
        this.homepageConfigRepository = homepageConfigRepository;
    }

    @GetMapping("/home")
    public List<HotelSummaryResponse> home() {
        return guestService.listHotels();
    }

    @GetMapping("/rooms/search")
    public List<RoomSearchResponse> searchRooms(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String roomType
    ) {
        return guestService.searchRooms(city, roomType);
    }

    @GetMapping("/stays/search")
    public List<StaySearchResponse> searchStays(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Integer guests,
            @RequestParam(required = false) Integer rooms,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkInDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOutDate
    ) {
        return guestService.searchStays(city, guests, rooms, checkInDate, checkOutDate);
    }

    @GetMapping("/stays/destinations")
    public List<String> listStayDestinations() {
        return guestService.listStayDestinations();
    }

    @GetMapping("/add-on-services")
    public List<AddOnServiceResponse> listAddOnServices() {
        return addOnServiceCatalogService.listActiveServices();
    }

    @GetMapping("/stays/{hotelId}")
    public StayDetailResponse getStayDetail(
            @PathVariable Integer hotelId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkInDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOutDate
    ) {
        return guestService.getStayDetail(hotelId, checkInDate, checkOutDate);
    }

    @GetMapping("/bookings/history")
    public List<BookingHistoryResponse> bookingHistory(@AuthenticationPrincipal JwtService.JwtPrincipal principal) {
        return guestService.bookingHistory(principal.customerId());
    }

    @GetMapping("/chains")
    public List<ChainHotelResponse> chainHotels(@RequestParam(required = false) String q) {
        return guestService.listChainHotels(q);
    }

    @GetMapping("/homepage-config")
    public HomepageConfig getHomepageConfig() {
        return homepageConfigRepository.findById("homepage").orElse(null);
    }
}
