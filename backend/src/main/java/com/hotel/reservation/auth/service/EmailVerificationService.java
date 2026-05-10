package com.hotel.reservation.auth.service;

import com.hotel.reservation.auth.entity.Customer;
import com.hotel.reservation.shared.exception.BadRequestException;
import com.hotel.reservation.shared.exception.ConflictException;
import com.hotel.reservation.shared.mail.OtpEmailTemplate;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
public class EmailVerificationService {

    private static final Logger LOGGER = LoggerFactory.getLogger(EmailVerificationService.class);

    private final JavaMailSender mailSender;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final SecureRandom secureRandom = new SecureRandom();
    private final String mailFrom;
    private final int expiryMinutes;
    private final boolean logOnlyDelivery;

    public EmailVerificationService(
            JavaMailSender mailSender,
            @Value("${app.mail.from}") String mailFrom,
            @Value("${app.verification.otp-expiry-minutes}") int expiryMinutes,
            @Value("${app.mail.delivery-mode:log}") String mailDeliveryMode
    ) {
        this.mailSender = mailSender;
        this.mailFrom = mailFrom;
        this.expiryMinutes = expiryMinutes;
        this.logOnlyDelivery = !"smtp".equalsIgnoreCase(mailDeliveryMode);
    }

    public LocalDateTime sendOtp(Customer customer) {
        if (Boolean.TRUE.equals(customer.getEmailVerified())) {
            return null;
        }

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(expiryMinutes);

        customer.setEmailVerificationCodeHash(passwordEncoder.encode(otp));
        customer.setEmailVerificationExpiresAt(expiresAt);
        customer.setEmailVerificationRequestedAt(LocalDateTime.now());

        if (logOnlyDelivery) {
            LOGGER.warn("Demo mail mode: verification OTP for {} is {} and expires at {}",
                    customer.getEmail(), otp, expiresAt);
            return expiresAt;
        }

        try {
            OtpEmailTemplate.Content content = OtpEmailTemplate.accountVerification(customer.getFullName(), otp, expiryMinutes);
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(mailFrom);
            helper.setTo(customer.getEmail());
            helper.setSubject("Global Hotel - Ma OTP xac minh tai khoan");
            helper.setText(content.plainText(), content.htmlText());
            mailSender.send(message);
            return expiresAt;
        } catch (MessagingException | MailException ex) {
            customer.setEmailVerificationCodeHash(null);
            customer.setEmailVerificationExpiresAt(null);
            customer.setEmailVerificationRequestedAt(null);
            throw new ConflictException("Cannot send verification OTP right now. Please check SMTP configuration.");
        }
    }

    public void verifyOtp(Customer customer, String otp) {
        if (Boolean.TRUE.equals(customer.getEmailVerified())) {
            return;
        }

        if (customer.getEmailVerificationCodeHash() == null || customer.getEmailVerificationExpiresAt() == null) {
            throw new BadRequestException("Please request a verification OTP first.");
        }

        if (customer.getEmailVerificationExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Verification OTP has expired. Please request a new code.");
        }

        if (!passwordEncoder.matches(otp, customer.getEmailVerificationCodeHash())) {
            throw new BadRequestException("Verification OTP is invalid.");
        }

        customer.setEmailVerified(true);
        customer.setEmailVerificationCodeHash(null);
        customer.setEmailVerificationExpiresAt(null);
        customer.setEmailVerificationRequestedAt(null);
    }
}
