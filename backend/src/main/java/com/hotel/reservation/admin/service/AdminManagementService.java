package com.hotel.reservation.admin.service;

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
import com.hotel.reservation.admin.repository.AdminQueryRepository;
import com.hotel.reservation.auth.entity.Customer;
import com.hotel.reservation.auth.repository.CustomerRepository;
import com.hotel.reservation.booking.entity.Booking;
import com.hotel.reservation.booking.entity.BookingAddOnService;
import com.hotel.reservation.booking.repository.BookingRepository;
import com.hotel.reservation.booking.entity.Hotel;
import com.hotel.reservation.booking.entity.Room;
import com.hotel.reservation.booking.repository.BookingAddOnServiceRepository;
import com.hotel.reservation.booking.repository.HotelRepository;
import com.hotel.reservation.booking.repository.RoomRepository;
import com.hotel.reservation.catalog.model.HotelCatalogDocument;
import com.hotel.reservation.catalog.repository.HotelCatalogRepository;
import com.hotel.reservation.shared.exception.BadRequestException;
import com.hotel.reservation.shared.exception.ConflictException;
import com.hotel.reservation.shared.exception.ResourceNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
public class AdminManagementService {

    private final AdminQueryRepository adminQueryRepository;
    private final HotelRepository hotelRepository;
    private final RoomRepository roomRepository;
    private final BookingRepository bookingRepository;
    private final BookingAddOnServiceRepository bookingAddOnServiceRepository;
    private final CustomerRepository customerRepository;
    private final HotelCatalogRepository hotelCatalogRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AdminManagementService(
            AdminQueryRepository adminQueryRepository,
            HotelRepository hotelRepository,
            RoomRepository roomRepository,
            BookingRepository bookingRepository,
            BookingAddOnServiceRepository bookingAddOnServiceRepository,
            CustomerRepository customerRepository,
            HotelCatalogRepository hotelCatalogRepository
    ) {
        this.adminQueryRepository = adminQueryRepository;
        this.hotelRepository = hotelRepository;
        this.roomRepository = roomRepository;
        this.bookingRepository = bookingRepository;
        this.bookingAddOnServiceRepository = bookingAddOnServiceRepository;
        this.customerRepository = customerRepository;
        this.hotelCatalogRepository = hotelCatalogRepository;
    }

    public AdminOverviewResponse getOverview() {
        return adminQueryRepository.getOverview();
    }

    public List<AdminHotelResponse> listHotels() {
        Map<Integer, HotelCatalogDocument> catalogByHotelId = new LinkedHashMap<>();
        hotelCatalogRepository.findAll().forEach(document -> {
            if (document.getHotelId() != null) {
                catalogByHotelId.put(document.getHotelId(), document);
            }
        });

        return adminQueryRepository.listHotels().stream()
                .map(item -> enrichHotel(item, catalogByHotelId.get(item.hotelId())))
                .toList();
    }

    public AdminHotelResponse createHotel(AdminHotelRequest request) {
        Hotel hotel = new Hotel();
        hotel.setName(request.name().trim());
        hotel.setCity(request.city().trim());

        Hotel savedHotel = hotelRepository.save(hotel);
        upsertCatalog(savedHotel, request);
        return findHotel(savedHotel.getHotelId());
    }

    public AdminHotelResponse updateHotel(Integer hotelId, AdminHotelRequest request) {
        Hotel hotel = hotelRepository.findById(hotelId)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found"));
        hotel.setName(request.name().trim());
        hotel.setCity(request.city().trim());

        Hotel savedHotel = hotelRepository.save(hotel);
        upsertCatalog(savedHotel, request);
        return findHotel(savedHotel.getHotelId());
    }

    @Transactional
    public void deleteHotel(Integer hotelId) {
        Hotel hotel = hotelRepository.findById(hotelId)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found"));

        if (roomRepository.existsByHotel_HotelId(hotelId)) {
            throw new ConflictException("Delete every room in this hotel before deleting the hotel.");
        }

        hotelRepository.delete(hotel);
        hotelCatalogRepository.deleteByHotelId(hotelId);
    }

    public List<AdminRoomResponse> listRooms() {
        return adminQueryRepository.listRooms();
    }

    public AdminRoomResponse createRoom(AdminRoomRequest request) {
        Hotel hotel = hotelRepository.findById(request.hotelId())
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found"));

        Room room = new Room();
        applyRoomDetails(room, hotel, request.roomType(), request.basePrice(), request.rate(), request.maxGuests(), request.status());

        Room savedRoom = roomRepository.save(room);
        return findRoom(savedRoom.getRoomId());
    }

    @Transactional
    public List<AdminRoomResponse> createRooms(AdminRoomBatchRequest request) {
        Hotel hotel = hotelRepository.findById(request.hotelId())
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found"));

        List<Room> roomsToCreate = new ArrayList<>();
        for (int index = 0; index < request.quantity(); index += 1) {
            Room room = new Room();
            applyRoomDetails(room, hotel, request.roomType(), request.basePrice(), request.rate(), request.maxGuests(), request.status());
            roomsToCreate.add(room);
        }

        List<Room> savedRooms = roomRepository.saveAll(roomsToCreate);
        return savedRooms.stream()
                .map(Room::getRoomId)
                .map(this::findRoom)
                .toList();
    }

    public AdminRoomResponse updateRoom(Integer roomId, AdminRoomRequest request) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        Hotel hotel = hotelRepository.findById(request.hotelId())
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found"));

        applyRoomDetails(room, hotel, request.roomType(), request.basePrice(), request.rate(), request.maxGuests(), request.status());

        roomRepository.save(room);
        return findRoom(roomId);
    }

    @Transactional
    public void deleteRoom(Integer roomId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        if (bookingRepository.existsByRoom_RoomId(roomId)) {
            throw new ConflictException("This room already has bookings and cannot be deleted.");
        }

        if (adminQueryRepository.roomHasRateChangeLogs(roomId)) {
            throw new ConflictException("This room has rate-change logs and cannot be deleted.");
        }

        roomRepository.delete(room);
    }

    public List<AdminCustomerResponse> listCustomers() {
        return adminQueryRepository.listCustomers();
    }

    public List<AdminBookingResponse> listCustomerBookings(Integer customerId) {
        customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        return adminQueryRepository.listCustomerBookings(customerId);
    }

    public List<AdminBookingRoomOptionResponse> listBookingRoomOptions(Integer bookingId) {
        Booking booking = findBookingEntity(bookingId);
        if ("CANCELLED".equalsIgnoreCase(booking.getBookingStatus())) {
            throw new ConflictException("Cancelled bookings cannot be moved to another room.");
        }
        return adminQueryRepository.listAvailableRoomOptionsForBooking(bookingId);
    }

    public AdminCustomerResponse createCustomer(AdminCustomerRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        customerRepository.findByEmail(normalizedEmail).ifPresent(existing -> {
            throw new ConflictException("Email already exists");
        });

        String password = normalizePassword(request.password(), true);
        Customer customer = new Customer();
        customer.setFullName(request.fullName().trim());
        customer.setEmail(normalizedEmail);
        customer.setPhone(request.phone().trim());
        customer.setPasswordHash(passwordEncoder.encode(password));
        customer.setRole("CUSTOMER");
        customer.setEmailVerified(false);
        customer.setCreatedAt(LocalDateTime.now());

        Customer savedCustomer = customerRepository.save(customer);
        return findCustomer(savedCustomer.getCustomerId());
    }

    public AdminCustomerResponse updateCustomer(Integer customerId, AdminCustomerRequest request) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        String normalizedEmail = request.email().trim().toLowerCase();
        customerRepository.findByEmail(normalizedEmail)
                .filter(existing -> !existing.getCustomerId().equals(customerId))
                .ifPresent(existing -> {
                    throw new ConflictException("Email already exists");
                });

        customer.setFullName(request.fullName().trim());
        boolean emailChanged = !customer.getEmail().equalsIgnoreCase(normalizedEmail);
        customer.setEmail(normalizedEmail);
        customer.setPhone(request.phone().trim());
        if (emailChanged) {
            customer.setEmailVerified(false);
            customer.setEmailVerificationCodeHash(null);
            customer.setEmailVerificationExpiresAt(null);
            customer.setEmailVerificationRequestedAt(null);
        }

        String password = normalizePassword(request.password(), false);
        if (password != null) {
            customer.setPasswordHash(passwordEncoder.encode(password));
        }

        customerRepository.save(customer);
        return findCustomer(customerId);
    }

    @Transactional
    public void deleteCustomer(Integer customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        if ("ADMIN".equalsIgnoreCase(customer.getRole())) {
            throw new ConflictException("Admin accounts cannot be deleted from this screen.");
        }

        if (bookingRepository.existsByUserId(customerId)) {
            throw new ConflictException("This customer already has bookings and cannot be deleted.");
        }

        customerRepository.delete(customer);
    }

    @Transactional
    public AdminBookingResponse updateBookingStatus(Integer bookingId, AdminBookingStatusUpdateRequest request) {
        Booking booking = findBookingEntity(bookingId);
        String status = normalizeBookingStatus(request.status());

        if (isActiveBookingStatus(status)) {
            ensureBookingRoomCanStayActive(booking);
            booking.setCancellationFee(null);
            booking.setCancelledAt(null);
        } else {
            booking.setCancellationFee(calculateCancellationFee(booking.getTotalPrice()));
            booking.setCancelledAt(LocalDateTime.now());
        }

        booking.setBookingStatus(status);
        bookingRepository.saveAndFlush(booking);
        return findBookingResponse(bookingId);
    }

    @Transactional
    public AdminBookingResponse changeBookingRoom(Integer bookingId, AdminBookingRoomChangeRequest request) {
        Booking booking = findBookingEntity(bookingId);
        if ("CANCELLED".equalsIgnoreCase(booking.getBookingStatus())) {
            throw new ConflictException("Cancelled bookings cannot be moved to another room.");
        }

        Room currentRoom = booking.getRoom();
        Room nextRoom = roomRepository.findByIdForUpdate(request.roomId())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        if (currentRoom.getRoomId().equals(nextRoom.getRoomId())) {
            throw new BadRequestException("Please choose a different room.");
        }

        if (!currentRoom.getHotel().getHotelId().equals(nextRoom.getHotel().getHotelId())) {
            throw new ConflictException("The replacement room must belong to the same hotel.");
        }

        if (!"Available".equalsIgnoreCase(nextRoom.getStatus())) {
            throw new ConflictException("The replacement room is not available for assignment.");
        }

        if (bookingRepository.existsOverlappingBookingExcluding(
                nextRoom.getRoomId(),
                booking.getBookingId(),
                booking.getCheckInDate(),
                booking.getCheckOutDate()
        )) {
            throw new ConflictException("The replacement room is already booked for this stay period.");
        }

        booking.setRoom(nextRoom);
        booking.setTotalPrice(calculateStayTotal(nextRoom, booking).add(calculateAddOnTotal(booking.getBookingId())));
        bookingRepository.saveAndFlush(booking);
        return findBookingResponse(bookingId);
    }

    private AdminHotelResponse findHotel(Integer hotelId) {
        return listHotels().stream()
                .filter(item -> item.hotelId().equals(hotelId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found"));
    }

    private AdminRoomResponse findRoom(Integer roomId) {
        return listRooms().stream()
                .filter(item -> item.roomId().equals(roomId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
    }

    private AdminCustomerResponse findCustomer(Integer customerId) {
        return listCustomers().stream()
                .filter(item -> item.customerId().equals(customerId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
    }

    private Booking findBookingEntity(Integer bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
    }

    private AdminBookingResponse findBookingResponse(Integer bookingId) {
        return adminQueryRepository.findBooking(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
    }

    private AdminHotelResponse enrichHotel(AdminHotelResponse item, HotelCatalogDocument document) {
        String description = document != null && document.getDescription() != null && !document.getDescription().isBlank()
                ? document.getDescription()
                : defaultDescription(item.name(), item.city());

        return new AdminHotelResponse(
                item.hotelId(),
                item.name(),
                item.city(),
                description,
                normalizeList(document != null ? document.getTags() : List.of()),
                normalizeList(document != null ? document.getAmenities() : List.of()),
                normalizeList(document != null ? document.getImages() : List.of()),
                item.totalRooms(),
                item.availableRooms(),
                item.startingRate(),
                item.endingRate()
        );
    }

    private void upsertCatalog(Hotel hotel, AdminHotelRequest request) {
        HotelCatalogDocument document = hotelCatalogRepository.findByHotelId(hotel.getHotelId())
                .orElseGet(HotelCatalogDocument::new);

        document.setHotelId(hotel.getHotelId());
        document.setCity(hotel.getCity());
        document.setDescription(normalizeDescription(request.description(), hotel.getName(), hotel.getCity()));
        document.setTags(normalizeList(request.tags()));
        document.setAmenities(normalizeList(request.amenities()));
        document.setImages(normalizeList(request.images()));
        hotelCatalogRepository.save(document);
    }

    private List<String> normalizeList(List<String> values) {
        if (values == null) {
            return List.of();
        }

        return values.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .distinct()
                .toList();
    }

    private String normalizeDescription(String description, String hotelName, String city) {
        if (description == null || description.isBlank()) {
            return defaultDescription(hotelName, city);
        }
        return description.trim();
    }

    private String defaultDescription(String hotelName, String city) {
        return hotelName + " offers a curated stay experience in " + city + ".";
    }

    private String normalizePassword(String password, boolean required) {
        if (password == null || password.isBlank()) {
            if (required) {
                throw new ConflictException("Password is required");
            }
            return null;
        }
        return password.trim();
    }

    private void applyRoomDetails(Room room, Hotel hotel, String roomType, BigDecimal basePrice, BigDecimal rate, Integer maxGuests, String status) {
        room.setHotel(hotel);
        room.setRoomType(roomType.trim());
        room.setBasePrice(basePrice == null ? rate : basePrice);
        room.setRate(rate);
        room.setMaxGuests(maxGuests);
        room.setStatus(status.trim());
    }

    private String normalizeBookingStatus(String status) {
        String normalized = status == null ? "" : status.trim().toUpperCase().replace("-", "_").replace(" ", "_");
        Set<String> allowedStatuses = Set.of("PENDING", "BOOKED", "CONFIRMED", "CHECKED_IN", "COMPLETED", "CANCELLED");
        if (!allowedStatuses.contains(normalized)) {
            throw new BadRequestException("Unsupported booking status: " + status);
        }
        return normalized;
    }

    private boolean isActiveBookingStatus(String status) {
        return !"CANCELLED".equalsIgnoreCase(status);
    }

    private void ensureBookingRoomCanStayActive(Booking booking) {
        Room room = booking.getRoom();
        if (!"Available".equalsIgnoreCase(room.getStatus())) {
            throw new ConflictException("The assigned room is not available for active booking status.");
        }

        if (bookingRepository.existsOverlappingBookingExcluding(
                room.getRoomId(),
                booking.getBookingId(),
                booking.getCheckInDate(),
                booking.getCheckOutDate()
        )) {
            throw new ConflictException("Another active booking already uses this room for the stay period.");
        }
    }

    private BigDecimal calculateStayTotal(Room room, Booking booking) {
        long nights = ChronoUnit.DAYS.between(booking.getCheckInDate(), booking.getCheckOutDate());
        return room.getRate().multiply(BigDecimal.valueOf(Math.max(1, nights)));
    }

    private BigDecimal calculateAddOnTotal(Integer bookingId) {
        return bookingAddOnServiceRepository.findByBooking_BookingIdOrderByBookingServiceIdAsc(bookingId).stream()
                .map(this::calculateBookingAddOnTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal calculateBookingAddOnTotal(BookingAddOnService bookingService) {
        return bookingService.getPrice().multiply(BigDecimal.valueOf(bookingService.getQuantity()));
    }

    private BigDecimal calculateCancellationFee(BigDecimal totalPrice) {
        return totalPrice.multiply(new BigDecimal("0.20"));
    }
}
