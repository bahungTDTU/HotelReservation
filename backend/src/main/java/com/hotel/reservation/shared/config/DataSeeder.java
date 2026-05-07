// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.shared.config;

import com.hotel.reservation.auth.entity.Customer;
import com.hotel.reservation.auth.repository.CustomerRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.context.annotation.DependsOn;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
@DependsOn("customerVerificationSchemaUpdater")
public class DataSeeder {

    private final CustomerRepository customerRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public DataSeeder(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    @PostConstruct
    public void seedAdmin() {
        customerRepository.findByEmail("admin@globalhotel.com").ifPresentOrElse(existing -> {
            if (!Boolean.TRUE.equals(existing.getEmailVerified())) {
                existing.setEmailVerified(true);
                existing.setEmailVerificationCodeHash(null);
                existing.setEmailVerificationExpiresAt(null);
                existing.setEmailVerificationRequestedAt(null);
                customerRepository.save(existing);
            }
        }, () -> {
            Customer admin = new Customer();
            admin.setFullName("System Administrator");
            admin.setEmail("admin@globalhotel.com");
            admin.setPhone("0000000000");
            admin.setPasswordHash(passwordEncoder.encode("Admin@12345"));
            admin.setRole("ADMIN");
            admin.setEmailVerified(true);
            admin.setCreatedAt(LocalDateTime.now());
            customerRepository.save(admin);
        });
    }
}
