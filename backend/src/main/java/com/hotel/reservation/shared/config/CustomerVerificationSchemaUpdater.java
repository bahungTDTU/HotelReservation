package com.hotel.reservation.shared.config;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class CustomerVerificationSchemaUpdater {

    private final JdbcTemplate jdbcTemplate;

    public CustomerVerificationSchemaUpdater(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void ensureCustomerVerificationColumns() {
        ensureColumn("EmailVerified", "BIT NULL");
        ensureColumn("EmailVerificationCodeHash", "NVARCHAR(255) NULL");
        ensureColumn("EmailVerificationExpiresAt", "DATETIME2 NULL");
        ensureColumn("EmailVerificationRequestedAt", "DATETIME2 NULL");

        jdbcTemplate.execute("""
                UPDATE dbo.Customers
                SET EmailVerified = CASE WHEN Role = 'ADMIN' THEN 1 ELSE 0 END
                WHERE EmailVerified IS NULL
                """);
        jdbcTemplate.execute("ALTER TABLE dbo.Customers ALTER COLUMN EmailVerified BIT NOT NULL");
    }

    private void ensureColumn(String columnName, String definition) {
        Integer columnCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Customers') AND name = ?",
                Integer.class,
                columnName
        );

        if (columnCount == null || columnCount == 0) {
            jdbcTemplate.execute("ALTER TABLE dbo.Customers ADD " + columnName + " " + definition);
        }
    }
}
