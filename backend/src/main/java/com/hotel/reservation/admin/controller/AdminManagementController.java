package com.hotel.reservation.admin.controller;

import com.hotel.reservation.admin.dto.AdminBookingResponse;
import com.hotel.reservation.admin.dto.AdminBookingRoomChangeRequest;
import com.hotel.reservation.admin.dto.AdminBookingRoomOptionResponse;
import com.hotel.reservation.admin.dto.AdminBookingStatusUpdateRequest;
import com.hotel.reservation.admin.dto.AdminCustomerRequest;
import com.hotel.reservation.admin.dto.AdminCustomerResponse;
import com.hotel.reservation.admin.dto.AdminHotelRequest;
import com.hotel.reservation.admin.dto.AdminHotelResponse;
import com.hotel.reservation.admin.dto.AdminOverviewResponse;
import com.hotel.reservation.admin.dto.AdminRoomBatchRequest;
import com.hotel.reservation.admin.dto.AdminRoomRequest;
import com.hotel.reservation.admin.dto.AdminRoomResponse;
import com.hotel.reservation.booking.dto.AddOnServiceRequest;
import com.hotel.reservation.booking.dto.AddOnServiceResponse;
import com.hotel.reservation.booking.service.AddOnServiceCatalogService;
import com.hotel.reservation.catalog.document.HomepageConfig;
import com.hotel.reservation.catalog.repository.HomepageConfigRepository;
import com.hotel.reservation.admin.service.AdminManagementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminManagementController {

    private final AdminManagementService adminManagementService;
    private final AddOnServiceCatalogService addOnServiceCatalogService;
    private final HomepageConfigRepository homepageConfigRepository;

    public AdminManagementController(
            AdminManagementService adminManagementService,
            AddOnServiceCatalogService addOnServiceCatalogService,
            HomepageConfigRepository homepageConfigRepository
    ) {
        this.adminManagementService = adminManagementService;
        this.addOnServiceCatalogService = addOnServiceCatalogService;
        this.homepageConfigRepository = homepageConfigRepository;
    }

    @GetMapping("/overview")
    public AdminOverviewResponse getOverview() {
        return adminManagementService.getOverview();
    }

    @GetMapping("/hotels")
    public List<AdminHotelResponse> listHotels() {
        return adminManagementService.listHotels();
    }

    @PostMapping("/hotels")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminHotelResponse createHotel(@Valid @RequestBody AdminHotelRequest request) {
        return adminManagementService.createHotel(request);
    }

    @PutMapping("/hotels/{hotelId}")
    public AdminHotelResponse updateHotel(@PathVariable Integer hotelId, @Valid @RequestBody AdminHotelRequest request) {
        return adminManagementService.updateHotel(hotelId, request);
    }

    @DeleteMapping("/hotels/{hotelId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteHotel(@PathVariable Integer hotelId) {
        adminManagementService.deleteHotel(hotelId);
    }

    @GetMapping("/rooms")
    public List<AdminRoomResponse> listRooms() {
        return adminManagementService.listRooms();
    }

    @PostMapping("/rooms")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminRoomResponse createRoom(@Valid @RequestBody AdminRoomRequest request) {
        return adminManagementService.createRoom(request);
    }

    @PostMapping("/rooms/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public List<AdminRoomResponse> createRooms(@Valid @RequestBody AdminRoomBatchRequest request) {
        return adminManagementService.createRooms(request);
    }

    @PutMapping("/rooms/{roomId}")
    public AdminRoomResponse updateRoom(@PathVariable Integer roomId, @Valid @RequestBody AdminRoomRequest request) {
        return adminManagementService.updateRoom(roomId, request);
    }

    @DeleteMapping("/rooms/{roomId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRoom(@PathVariable Integer roomId) {
        adminManagementService.deleteRoom(roomId);
    }

    @GetMapping("/customers")
    public List<AdminCustomerResponse> listCustomers() {
        return adminManagementService.listCustomers();
    }

    @GetMapping("/customers/{customerId}/bookings")
    public List<AdminBookingResponse> listCustomerBookings(@PathVariable Integer customerId) {
        return adminManagementService.listCustomerBookings(customerId);
    }

    @PostMapping("/customers")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminCustomerResponse createCustomer(@Valid @RequestBody AdminCustomerRequest request) {
        return adminManagementService.createCustomer(request);
    }

    @PutMapping("/customers/{customerId}")
    public AdminCustomerResponse updateCustomer(@PathVariable Integer customerId, @Valid @RequestBody AdminCustomerRequest request) {
        return adminManagementService.updateCustomer(customerId, request);
    }

    @DeleteMapping("/customers/{customerId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCustomer(@PathVariable Integer customerId) {
        adminManagementService.deleteCustomer(customerId);
    }

    @GetMapping("/bookings/{bookingId}/room-options")
    public List<AdminBookingRoomOptionResponse> listBookingRoomOptions(@PathVariable Integer bookingId) {
        return adminManagementService.listBookingRoomOptions(bookingId);
    }

    @PutMapping("/bookings/{bookingId}/status")
    public AdminBookingResponse updateBookingStatus(
            @PathVariable Integer bookingId,
            @Valid @RequestBody AdminBookingStatusUpdateRequest request
    ) {
        return adminManagementService.updateBookingStatus(bookingId, request);
    }

    @PutMapping("/bookings/{bookingId}/room")
    public AdminBookingResponse changeBookingRoom(
            @PathVariable Integer bookingId,
            @Valid @RequestBody AdminBookingRoomChangeRequest request
    ) {
        return adminManagementService.changeBookingRoom(bookingId, request);
    }

    @GetMapping("/add-on-services")
    public List<AddOnServiceResponse> listAddOnServices() {
        return addOnServiceCatalogService.listAllServices();
    }

    @PostMapping("/add-on-services")
    @ResponseStatus(HttpStatus.CREATED)
    public AddOnServiceResponse createAddOnService(@Valid @RequestBody AddOnServiceRequest request) {
        return addOnServiceCatalogService.createService(request);
    }

    @PutMapping("/add-on-services/{serviceId}")
    public AddOnServiceResponse updateAddOnService(
            @PathVariable Integer serviceId,
            @Valid @RequestBody AddOnServiceRequest request
    ) {
        return addOnServiceCatalogService.updateService(serviceId, request);
    }

    @DeleteMapping("/add-on-services/{serviceId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAddOnService(@PathVariable Integer serviceId) {
        addOnServiceCatalogService.deactivateService(serviceId);
    }

    @GetMapping("/homepage-config")
    public HomepageConfig getHomepageConfig() {
        return homepageConfigRepository.findById("homepage").orElse(null);
    }

    @PutMapping("/homepage-config")
    public HomepageConfig updateHomepageConfig(@RequestBody HomepageConfig config) {
        config.setId("homepage");
        return homepageConfigRepository.save(config);
    }
}
