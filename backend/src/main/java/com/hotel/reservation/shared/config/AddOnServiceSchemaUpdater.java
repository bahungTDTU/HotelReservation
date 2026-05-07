package com.hotel.reservation.shared.config;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class AddOnServiceSchemaUpdater {

    private final JdbcTemplate jdbcTemplate;

    public AddOnServiceSchemaUpdater(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void ensureAddOnServiceSchema() {
        ensureBookingCancellationColumns();
        ensureAddOnServicesTable();
        ensureBookingAddOnServicesTable();
        ensureBookingCancellationOtpsTable();
        seedDefaultServices();
    }

    private void ensureBookingCancellationColumns() {
        ensureBookingColumn("CancellationFee", "DECIMAL(18,2) NULL");
        ensureBookingColumn("CancelledAt", "DATETIME2 NULL");
    }

    private void ensureBookingColumn(String columnName, String definition) {
        Integer columnCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Bookings') AND name = ?",
                Integer.class,
                columnName
        );

        if (columnCount == null || columnCount == 0) {
            jdbcTemplate.execute("ALTER TABLE dbo.Bookings ADD " + columnName + " " + definition);
        }
    }

    private void ensureAddOnServicesTable() {
        jdbcTemplate.execute("""
                IF OBJECT_ID('dbo.AddOnServices', 'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.AddOnServices (
                        ServiceID INT IDENTITY(1,1) PRIMARY KEY,
                        Name NVARCHAR(120) NOT NULL,
                        Description NVARCHAR(500) NULL,
                        Price DECIMAL(18,2) NOT NULL,
                        Active BIT NOT NULL DEFAULT 1,
                        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
                    );
                END
                """);
    }

    private void ensureBookingAddOnServicesTable() {
        jdbcTemplate.execute("""
                IF OBJECT_ID('dbo.BookingAddOnServices', 'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.BookingAddOnServices (
                        BookingServiceID INT IDENTITY(1,1) PRIMARY KEY,
                        BookingID INT NOT NULL,
                        ServiceID INT NOT NULL,
                        ServiceName NVARCHAR(120) NOT NULL,
                        Price DECIMAL(18,2) NOT NULL,
                        Quantity INT NOT NULL DEFAULT 1,
                        CONSTRAINT FK_BookingAddOnServices_Bookings FOREIGN KEY (BookingID) REFERENCES dbo.Bookings(BookingID),
                        CONSTRAINT FK_BookingAddOnServices_AddOnServices FOREIGN KEY (ServiceID) REFERENCES dbo.AddOnServices(ServiceID)
                    );
                END
                """);
    }

    private void ensureBookingCancellationOtpsTable() {
        jdbcTemplate.execute("""
                IF OBJECT_ID('dbo.BookingCancellationOtps', 'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.BookingCancellationOtps (
                        CancellationOtpID INT IDENTITY(1,1) PRIMARY KEY,
                        BookingID INT NOT NULL,
                        CustomerID INT NOT NULL,
                        CodeHash NVARCHAR(255) NOT NULL,
                        ExpiresAt DATETIME2 NOT NULL,
                        RequestedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
                        UsedAt DATETIME2 NULL,
                        CONSTRAINT FK_BookingCancellationOtps_Bookings FOREIGN KEY (BookingID) REFERENCES dbo.Bookings(BookingID)
                    );
                END
                """);
    }

    private void seedDefaultServices() {
        jdbcTemplate.execute("""
                IF NOT EXISTS (SELECT 1 FROM dbo.AddOnServices)
                BEGIN
                    INSERT INTO dbo.AddOnServices (Name, Description, Price, Active) VALUES
                    (N'Gói spa thư giãn', N'Một lượt spa chăm sóc cơ thể trong kỳ lưu trú.', 450000, 1),
                    (N'Bữa sáng buffet', N'Buffet sáng mỗi khách cho một ngày lưu trú.', 250000, 1),
                    (N'Đưa đón sân bay', N'Dịch vụ xe riêng một chiều giữa sân bay và khách sạn.', 650000, 1);
                END
                """);
    }
}
