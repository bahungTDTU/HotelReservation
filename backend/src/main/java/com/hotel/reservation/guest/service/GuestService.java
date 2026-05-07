// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.guest.service;

import com.hotel.reservation.catalog.dto.HotelCatalogResponse;
import com.hotel.reservation.catalog.service.CatalogService;
import com.hotel.reservation.guest.dto.BookingHistoryResponse;
import com.hotel.reservation.guest.dto.ChainHotelResponse;
import com.hotel.reservation.guest.dto.HotelSummaryResponse;
import com.hotel.reservation.guest.dto.RoomSearchResponse;
import com.hotel.reservation.guest.dto.StayDetailResponse;
import com.hotel.reservation.guest.dto.StayDetailSummaryResponse;
import com.hotel.reservation.guest.dto.StaySearchResponse;
import com.hotel.reservation.guest.repository.GuestQueryRepository;
import com.hotel.reservation.shared.exception.BadRequestException;
import com.hotel.reservation.shared.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;

@Service
public class GuestService {

    private final GuestQueryRepository guestQueryRepository;
    private final CatalogService catalogService;

    public GuestService(GuestQueryRepository guestQueryRepository, CatalogService catalogService) {
        this.guestQueryRepository = guestQueryRepository;
        this.catalogService = catalogService;
    }

    public List<HotelSummaryResponse> listHotels() {
        return guestQueryRepository.listHotels();
    }

    public List<RoomSearchResponse> searchRooms(String city, String roomType) {
        return guestQueryRepository.searchRooms(city, roomType);
    }

    public List<StaySearchResponse> searchStays(String city, Integer guests, Integer rooms, LocalDate checkInDate, LocalDate checkOutDate) {
        int normalizedGuests = guests == null || guests < 1 ? 1 : guests;
        int normalizedRooms = rooms == null || rooms < 1 ? 1 : rooms;
        StayPeriod stayPeriod = resolveStayPeriod(checkInDate, checkOutDate);

        return guestQueryRepository.searchStays(city, normalizedGuests, normalizedRooms, stayPeriod.checkInDate(), stayPeriod.checkOutDate()).stream()
                .map(this::enrichStaySearch)
                .toList();
    }

    public List<String> listStayDestinations() {
        return guestQueryRepository.listStayDestinations();
    }

    public List<BookingHistoryResponse> bookingHistory(Integer userId) {
        return guestQueryRepository.getBookingHistory(userId);
    }

    public List<ChainHotelResponse> listChainHotels(String q) {
        return guestQueryRepository.listChainHotels(q).stream()
                .map(this::enrichChainHotel)
                .toList();
    }

    public StayDetailResponse getStayDetail(Integer hotelId, LocalDate checkInDate, LocalDate checkOutDate) {
        StayPeriod stayPeriod = resolveStayPeriod(checkInDate, checkOutDate);
        StayDetailSummaryResponse summary = guestQueryRepository.findStaySummary(hotelId, stayPeriod.checkInDate(), stayPeriod.checkOutDate());
        if (summary == null) {
            throw new ResourceNotFoundException("Hotel not found");
        }

        HotelCatalogResponse catalog = catalogService.findByHotelId(hotelId).orElse(null);
        return new StayDetailResponse(
                summary.hotelId(),
                summary.name(),
                summary.city(),
                summary.availableRoomCount(),
                summary.startingRate(),
                summary.endingRate(),
                catalog != null ? catalog.description() : defaultDescription(summary.name(), summary.city()),
                catalog != null ? safeList(catalog.tags()) : List.of(),
                catalog != null ? safeList(catalog.amenities()) : List.of(),
                catalog != null ? safeList(catalog.images()) : List.of(),
                guestQueryRepository.listAvailableRoomsByHotel(hotelId, stayPeriod.checkInDate(), stayPeriod.checkOutDate())
        );
    }

    private StayPeriod resolveStayPeriod(LocalDate requestedCheckInDate, LocalDate requestedCheckOutDate) {
        LocalDate checkInDate = requestedCheckInDate != null ? requestedCheckInDate : LocalDate.now().plusDays(1);
        LocalDate checkOutDate = requestedCheckOutDate != null ? requestedCheckOutDate : checkInDate.plusDays(1);

        if (checkInDate.isBefore(LocalDate.now())) {
            throw new BadRequestException("Check-in date cannot be in the past.");
        }

        if (!checkOutDate.isAfter(checkInDate)) {
            throw new BadRequestException("Check-out date must be after check-in date.");
        }

        return new StayPeriod(checkInDate, checkOutDate);
    }

    private StaySearchResponse enrichStaySearch(StaySearchResponse item) {
        HotelCatalogResponse catalog = catalogService.findByHotelId(item.hotelId()).orElse(null);
        return new StaySearchResponse(
                item.hotelId(),
                item.name(),
                item.city(),
                item.availableRoomCount(),
                item.recommendedRoomCount(),
                item.recommendedGuestCapacity(),
                item.startingRate(),
                item.endingRate(),
                catalog != null ? catalog.description() : defaultDescription(item.name(), item.city()),
                catalog != null ? safeList(catalog.tags()) : List.of(),
                catalog != null ? safeList(catalog.amenities()) : List.of(),
                catalog != null ? safeList(catalog.images()) : List.of()
        );
    }

    private ChainHotelResponse enrichChainHotel(ChainHotelResponse item) {
        HotelCatalogResponse catalog = catalogService.findByHotelId(item.hotelId()).orElse(null);
        return new ChainHotelResponse(
                item.hotelId(),
                item.name(),
                item.city(),
                item.roomCount(),
                item.startingRate(),
                item.endingRate(),
                catalog != null ? catalog.description() : defaultDescription(item.name(), item.city()),
                catalog != null ? safeList(catalog.tags()) : List.of(),
                catalog != null ? safeList(catalog.amenities()) : List.of(),
                catalog != null ? safeList(catalog.images()) : List.of()
        );
    }

    private List<String> safeList(List<String> input) {
        return input == null ? Collections.emptyList() : input;
    }

    private String defaultDescription(String hotelName, String city) {
        return hotelName + " offers a curated stay experience in " + city + ".";
    }

    private record StayPeriod(LocalDate checkInDate, LocalDate checkOutDate) {
    }
}
