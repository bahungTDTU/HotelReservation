// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.booking.service;

import com.hotel.reservation.auth.entity.Customer;
import com.hotel.reservation.auth.repository.CustomerRepository;
import com.hotel.reservation.booking.dto.AddOnSelectionRequest;
import com.hotel.reservation.booking.dto.BatchBookedRoomResponse;
import com.hotel.reservation.booking.dto.BatchBookingRequest;
import com.hotel.reservation.booking.dto.BatchBookingResponse;
import com.hotel.reservation.booking.dto.BookedAddOnServiceResponse;
import com.hotel.reservation.booking.dto.BookingCancellationResponse;
import com.hotel.reservation.booking.dto.BookingRequest;
import com.hotel.reservation.booking.dto.BookingResponse;
import com.hotel.reservation.booking.dto.CancellationConfirmRequest;
import com.hotel.reservation.booking.dto.CancellationQuoteResponse;
import com.hotel.reservation.booking.entity.AddOnService;
import com.hotel.reservation.booking.entity.Booking;
import com.hotel.reservation.booking.entity.BookingAddOnService;
import com.hotel.reservation.booking.entity.BookingCancellationOtp;
import com.hotel.reservation.booking.entity.Hotel;
import com.hotel.reservation.booking.entity.Room;
import com.hotel.reservation.booking.repository.AddOnServiceRepository;
import com.hotel.reservation.booking.repository.BookingAddOnServiceRepository;
import com.hotel.reservation.booking.repository.BookingCancellationOtpRepository;
import com.hotel.reservation.booking.repository.BookingRepository;
import com.hotel.reservation.booking.repository.RoomRepository;
import com.hotel.reservation.shared.exception.AccountNotVerifiedException;
import com.hotel.reservation.shared.exception.BadRequestException;
import com.hotel.reservation.shared.exception.ConflictException;
import com.hotel.reservation.shared.exception.ResourceNotFoundException;
import com.hotel.reservation.shared.exception.RoomUnavailableException;
import com.hotel.reservation.shared.mail.OtpEmailTemplate;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import jakarta.transaction.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

@Service
public class BookingService {

    private static final Logger LOGGER = LoggerFactory.getLogger(BookingService.class);
    private static final BigDecimal CANCELLATION_FEE_RATE = new BigDecimal("0.20");
    private static final int CANCELLATION_FEE_PERCENT = 20;

    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final CustomerRepository customerRepository;
    private final AddOnServiceRepository addOnServiceRepository;
    private final BookingAddOnServiceRepository bookingAddOnServiceRepository;
    private final BookingCancellationOtpRepository bookingCancellationOtpRepository;
    private final JavaMailSender mailSender;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final SecureRandom secureRandom = new SecureRandom();
    private final String mailFrom;
    private final int otpExpiryMinutes;
    private final boolean logOnlyMailDelivery;

    public BookingService(
            BookingRepository bookingRepository,
            RoomRepository roomRepository,
            CustomerRepository customerRepository,
            AddOnServiceRepository addOnServiceRepository,
            BookingAddOnServiceRepository bookingAddOnServiceRepository,
            BookingCancellationOtpRepository bookingCancellationOtpRepository,
            JavaMailSender mailSender,
            @Value("${app.mail.from}") String mailFrom,
            @Value("${app.verification.otp-expiry-minutes}") int otpExpiryMinutes,
            @Value("${app.mail.delivery-mode:log}") String mailDeliveryMode
    ) {
        this.bookingRepository = bookingRepository;
        this.roomRepository = roomRepository;
        this.customerRepository = customerRepository;
        this.addOnServiceRepository = addOnServiceRepository;
        this.bookingAddOnServiceRepository = bookingAddOnServiceRepository;
        this.bookingCancellationOtpRepository = bookingCancellationOtpRepository;
        this.mailSender = mailSender;
        this.mailFrom = mailFrom;
        this.otpExpiryMinutes = otpExpiryMinutes;
        this.logOnlyMailDelivery = !"smtp".equalsIgnoreCase(mailDeliveryMode);
    }

    @Transactional
    public BookingResponse createBooking(BookingRequest request, Integer authenticatedCustomerId) {
        ensureCustomerCanBook(authenticatedCustomerId);
        StayPeriod stayPeriod = resolveStayPeriod(request.checkInDate(), request.checkOutDate());
        Room room = lockAvailableRoom(request.roomId(), stayPeriod);
        Booking savedBooking = createBookingRecord(room, authenticatedCustomerId, LocalDateTime.now(), stayPeriod);
        List<BookedAddOnServiceResponse> addOns = applyAddOnsToBooking(savedBooking, request.services());
        return toBookingResponse(savedBooking, room, addOns);
    }

    @Transactional
    public BatchBookingResponse createBatchBooking(BatchBookingRequest request, Integer authenticatedCustomerId) {
        ensureCustomerCanBook(authenticatedCustomerId);
        List<Integer> uniqueRoomIds = new ArrayList<>(new LinkedHashSet<>(request.roomIds()));
        uniqueRoomIds.sort(Comparator.naturalOrder());

        if (uniqueRoomIds.isEmpty()) {
            throw new ConflictException("Please select at least one room before booking.");
        }

        StayPeriod stayPeriod = resolveStayPeriod(request.checkInDate(), request.checkOutDate());
        LocalDateTime bookedAt = LocalDateTime.now();
        List<Booking> savedBookings = new ArrayList<>();
        List<Room> bookedRooms = new ArrayList<>();
        BigDecimal roomTotal = BigDecimal.ZERO;
        int totalGuestCapacity = 0;
        Hotel bookingHotel = null;

        for (Integer roomId : uniqueRoomIds) {
            Room room = lockAvailableRoom(roomId, stayPeriod);
            bookingHotel = validateBatchHotel(bookingHotel, room);
            Booking savedBooking = createBookingRecord(room, authenticatedCustomerId, bookedAt, stayPeriod);
            savedBookings.add(savedBooking);
            bookedRooms.add(room);
            roomTotal = roomTotal.add(calculateStayTotal(room, stayPeriod));
            totalGuestCapacity += room.getMaxGuests();
        }

        List<BookedAddOnServiceResponse> addOns = applyAddOnsToBooking(savedBookings.get(0), request.services());
        BigDecimal addOnTotal = calculateAddOnTotal(addOns);
        List<BatchBookedRoomResponse> bookings = new ArrayList<>();
        for (int index = 0; index < savedBookings.size(); index += 1) {
            bookings.add(toBatchBookedRoomResponse(savedBookings.get(index), bookedRooms.get(index)));
        }

        return new BatchBookingResponse(
                bookingHotel.getHotelId(),
                bookingHotel.getName(),
                bookingHotel.getCity(),
                bookings,
                addOns,
                roomTotal,
                addOnTotal,
                roomTotal.add(addOnTotal),
                bookings.size(),
                totalGuestCapacity,
                bookedAt,
                stayPeriod.checkInDate(),
                stayPeriod.checkOutDate(),
                "CONFIRMED"
        );
    }

    @Transactional
    public CancellationQuoteResponse requestCancellationOtp(Integer bookingId, Integer authenticatedCustomerId) {
        Customer customer = customerRepository.findById(authenticatedCustomerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        Booking booking = findOwnedBooking(bookingId, authenticatedCustomerId);
        ensureBookingCanBeCancelled(booking);

        BigDecimal cancellationFee = calculateCancellationFee(booking.getTotalPrice());
        BigDecimal refundAmount = booking.getTotalPrice().subtract(cancellationFee);
        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = now.plusMinutes(otpExpiryMinutes);

        BookingCancellationOtp cancellationOtp = new BookingCancellationOtp();
        cancellationOtp.setBooking(booking);
        cancellationOtp.setCustomerId(authenticatedCustomerId);
        cancellationOtp.setCodeHash(passwordEncoder.encode(otp));
        cancellationOtp.setRequestedAt(now);
        cancellationOtp.setExpiresAt(expiresAt);
        bookingCancellationOtpRepository.save(cancellationOtp);

        sendCancellationOtp(customer, booking, otp, cancellationFee);

        return new CancellationQuoteResponse(
                booking.getBookingId(),
                booking.getTotalPrice(),
                cancellationFee,
                refundAmount,
                CANCELLATION_FEE_PERCENT,
                expiresAt,
                logOnlyMailDelivery
                        ? "Cancellation OTP has been generated. Check backend logs in demo mail mode."
                        : "Cancellation OTP has been sent to the booking email."
        );
    }

    @Transactional
    public BookingCancellationResponse confirmCancellation(
            Integer bookingId,
            Integer authenticatedCustomerId,
            CancellationConfirmRequest request
    ) {
        Booking booking = findOwnedBooking(bookingId, authenticatedCustomerId);
        ensureBookingCanBeCancelled(booking);

        BookingCancellationOtp cancellationOtp = bookingCancellationOtpRepository
                .findTopByBooking_BookingIdAndCustomerIdAndUsedAtIsNullOrderByRequestedAtDesc(bookingId, authenticatedCustomerId)
                .orElseThrow(() -> new BadRequestException("Please request a cancellation OTP first."));

        if (cancellationOtp.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Cancellation OTP has expired. Please request a new code.");
        }

        if (!passwordEncoder.matches(request.otp().trim(), cancellationOtp.getCodeHash())) {
            throw new BadRequestException("Cancellation OTP is invalid.");
        }

        LocalDateTime cancelledAt = LocalDateTime.now();
        BigDecimal cancellationFee = calculateCancellationFee(booking.getTotalPrice());
        booking.setBookingStatus("CANCELLED");
        booking.setCancellationFee(cancellationFee);
        booking.setCancelledAt(cancelledAt);
        cancellationOtp.setUsedAt(cancelledAt);

        Booking savedBooking = bookingRepository.save(booking);
        bookingCancellationOtpRepository.save(cancellationOtp);

        return new BookingCancellationResponse(
                savedBooking.getBookingId(),
                savedBooking.getBookingStatus(),
                savedBooking.getTotalPrice(),
                cancellationFee,
                savedBooking.getTotalPrice().subtract(cancellationFee),
                cancelledAt
        );
    }

    private Room lockAvailableRoom(Integer roomId, StayPeriod stayPeriod) {
        final Room room;
        try {
            room = roomRepository.findByIdForUpdate(roomId)
                    .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        } catch (CannotAcquireLockException ex) {
            throw new RoomUnavailableException("The selected room is being processed by another booking request. Please try again.");
        }

        if (!"Available".equalsIgnoreCase(room.getStatus())) {
            throw new RoomUnavailableException("The selected room is already booked or unavailable.");
        }

        if (bookingRepository.existsOverlappingBooking(roomId, stayPeriod.checkInDate(), stayPeriod.checkOutDate())) {
            throw new RoomUnavailableException("The selected room is already booked for this stay period.");
        }

        return room;
    }

    private void ensureCustomerCanBook(Integer customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        if (!Boolean.TRUE.equals(customer.getEmailVerified())) {
            throw new AccountNotVerifiedException("Please verify your email before booking.");
        }
    }

    private Booking findOwnedBooking(Integer bookingId, Integer customerId) {
        return bookingRepository.findByBookingIdAndUserId(bookingId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
    }

    private void ensureBookingCanBeCancelled(Booking booking) {
        if ("CANCELLED".equalsIgnoreCase(booking.getBookingStatus())) {
            throw new ConflictException("This booking has already been cancelled.");
        }

        if (!booking.getCheckInDate().isAfter(LocalDate.now())) {
            throw new BadRequestException("Only future bookings can be cancelled from this screen.");
        }
    }

    private Hotel validateBatchHotel(Hotel expectedHotel, Room room) {
        if (expectedHotel == null) {
            return room.getHotel();
        }

        if (!expectedHotel.getHotelId().equals(room.getHotel().getHotelId())) {
            throw new ConflictException("All rooms in the same booking flow must belong to one hotel.");
        }

        return expectedHotel;
    }

    private Booking createBookingRecord(Room room, Integer authenticatedCustomerId, LocalDateTime bookedAt, StayPeriod stayPeriod) {
        Booking booking = new Booking();
        booking.setRoom(room);
        booking.setUserId(authenticatedCustomerId);
        booking.setTotalPrice(calculateStayTotal(room, stayPeriod));
        booking.setBookingDate(bookedAt);
        booking.setCheckInDate(stayPeriod.checkInDate());
        booking.setCheckOutDate(stayPeriod.checkOutDate());
        booking.setBookingStatus("CONFIRMED");

        return bookingRepository.save(booking);
    }

    private List<BookedAddOnServiceResponse> applyAddOnsToBooking(Booking booking, List<AddOnSelectionRequest> selections) {
        Map<Integer, Integer> quantitiesByServiceId = normalizeServiceSelections(selections);
        if (quantitiesByServiceId.isEmpty()) {
            return List.of();
        }

        List<BookingAddOnService> bookingServices = new ArrayList<>();
        for (Map.Entry<Integer, Integer> entry : quantitiesByServiceId.entrySet()) {
            AddOnService service = addOnServiceRepository.findById(entry.getKey())
                    .orElseThrow(() -> new ResourceNotFoundException("Add-on service not found"));

            if (!Boolean.TRUE.equals(service.getActive())) {
                throw new ConflictException("Add-on service is not available: " + service.getName());
            }

            BookingAddOnService bookingService = new BookingAddOnService();
            bookingService.setBooking(booking);
            bookingService.setService(service);
            bookingService.setServiceName(service.getName());
            bookingService.setPrice(service.getPrice());
            bookingService.setQuantity(entry.getValue());
            bookingServices.add(bookingService);
        }

        List<BookedAddOnServiceResponse> responses = bookingAddOnServiceRepository.saveAll(bookingServices).stream()
                .map(this::toBookedAddOnServiceResponse)
                .toList();
        booking.setTotalPrice(booking.getTotalPrice().add(calculateAddOnTotal(responses)));
        bookingRepository.save(booking);
        return responses;
    }

    private Map<Integer, Integer> normalizeServiceSelections(List<AddOnSelectionRequest> selections) {
        Map<Integer, Integer> quantitiesByServiceId = new LinkedHashMap<>();
        if (selections == null) {
            return quantitiesByServiceId;
        }

        for (AddOnSelectionRequest selection : selections) {
            if (selection == null || selection.serviceId() == null) {
                continue;
            }
            int quantity = selection.quantity() == null ? 1 : selection.quantity();
            if (quantity < 1) {
                throw new BadRequestException("Add-on service quantity must be at least 1.");
            }
            quantitiesByServiceId.merge(selection.serviceId(), quantity, Integer::sum);
        }

        return quantitiesByServiceId;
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

    private BigDecimal calculateStayTotal(Room room, StayPeriod stayPeriod) {
        long nights = ChronoUnit.DAYS.between(stayPeriod.checkInDate(), stayPeriod.checkOutDate());
        return room.getRate().multiply(BigDecimal.valueOf(nights));
    }

    private BigDecimal calculateAddOnTotal(List<BookedAddOnServiceResponse> addOns) {
        return addOns.stream()
                .map(BookedAddOnServiceResponse::totalPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal calculateCancellationFee(BigDecimal totalPrice) {
        return totalPrice.multiply(CANCELLATION_FEE_RATE).setScale(2, RoundingMode.HALF_UP);
    }

    private void sendCancellationOtp(Customer customer, Booking booking, String otp, BigDecimal cancellationFee) {
        if (logOnlyMailDelivery) {
            LOGGER.warn("Demo mail mode: cancellation OTP for booking #{} and customer {} is {}",
                    booking.getBookingId(), customer.getEmail(), otp);
            return;
        }

        try {
            OtpEmailTemplate.Content content = OtpEmailTemplate.bookingCancellation(
                    customer.getFullName(),
                    booking.getBookingId(),
                    otp,
                    cancellationFee,
                    otpExpiryMinutes
            );
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(mailFrom);
            helper.setTo(customer.getEmail());
            helper.setSubject("Global Hotel - Ma OTP huy dat phong");
            helper.setText(content.plainText(), content.htmlText());
            mailSender.send(message);
        } catch (MessagingException | MailException ex) {
            throw new ConflictException("Cannot send cancellation OTP right now. Please check SMTP configuration.");
        }
    }

    private BookingResponse toBookingResponse(Booking saved, Room room, List<BookedAddOnServiceResponse> addOns) {
        BigDecimal addOnTotal = calculateAddOnTotal(addOns);
        BigDecimal roomTotal = calculateStayTotal(room, new StayPeriod(saved.getCheckInDate(), saved.getCheckOutDate()));
        return new BookingResponse(
                saved.getBookingId(),
                room.getRoomId(),
                saved.getUserId(),
                roomTotal,
                addOnTotal,
                saved.getTotalPrice(),
                saved.getBookingDate(),
                saved.getCheckInDate(),
                saved.getCheckOutDate(),
                saved.getBookingStatus(),
                addOns
        );
    }

    private BatchBookedRoomResponse toBatchBookedRoomResponse(Booking saved, Room room) {
        BigDecimal roomTotal = calculateStayTotal(room, new StayPeriod(saved.getCheckInDate(), saved.getCheckOutDate()));
        return new BatchBookedRoomResponse(
                saved.getBookingId(),
                room.getRoomId(),
                room.getRoomType(),
                room.getRate(),
                room.getMaxGuests(),
                roomTotal,
                saved.getBookingDate(),
                saved.getCheckInDate(),
                saved.getCheckOutDate(),
                saved.getBookingStatus()
        );
    }

    private BookedAddOnServiceResponse toBookedAddOnServiceResponse(BookingAddOnService bookingService) {
        BigDecimal totalPrice = bookingService.getPrice().multiply(BigDecimal.valueOf(bookingService.getQuantity()));
        return new BookedAddOnServiceResponse(
                bookingService.getService().getServiceId(),
                bookingService.getServiceName(),
                bookingService.getPrice(),
                bookingService.getQuantity(),
                totalPrice
        );
    }

    private record StayPeriod(LocalDate checkInDate, LocalDate checkOutDate) {
    }
}
