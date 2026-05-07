package com.hotel.reservation.shared.config;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class RoomPriceSchemaUpdater {

    private final JdbcTemplate jdbcTemplate;

    public RoomPriceSchemaUpdater(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void ensureRoomPriceSchema() {
        ensureRoomsBasePriceColumn();
        ensureRateChangeLogTable();
        ensureRateChangeLogColumn("BasePrice", "DECIMAL(18,2) NULL");
        ensureRateChangeLogColumn("ChangePercent", "DECIMAL(9,2) NULL");
        ensureRateChangeLogColumn("ChangeDirection", "NVARCHAR(20) NULL");
        backfillRateChangeLogColumns();
        requireRateChangeLogColumn("BasePrice", "DECIMAL(18,2)");
        requireRateChangeLogColumn("ChangePercent", "DECIMAL(9,2)");
        requireRateChangeLogColumn("ChangeDirection", "NVARCHAR(20)");
        recreateRoomRateTrigger();
    }

    private void ensureRoomsBasePriceColumn() {
        Integer columnCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Rooms') AND name = 'BasePrice'",
                Integer.class
        );

        if (columnCount == null || columnCount == 0) {
            jdbcTemplate.execute("ALTER TABLE dbo.Rooms ADD BasePrice DECIMAL(18,2) NULL");
        }

        jdbcTemplate.execute("""
                UPDATE dbo.Rooms
                SET BasePrice = Rate
                WHERE BasePrice IS NULL OR BasePrice <= 0
                """);
        jdbcTemplate.execute("ALTER TABLE dbo.Rooms ALTER COLUMN BasePrice DECIMAL(18,2) NOT NULL");
    }

    private void ensureRateChangeLogTable() {
        jdbcTemplate.execute("""
                IF OBJECT_ID('dbo.RateChangeLogs', 'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.RateChangeLogs (
                        LogID INT IDENTITY(1,1) PRIMARY KEY,
                        RoomID INT NOT NULL,
                        BasePrice DECIMAL(18,2) NOT NULL,
                        OldRate DECIMAL(18,2) NOT NULL,
                        NewRate DECIMAL(18,2) NOT NULL,
                        ChangePercent DECIMAL(9,2) NOT NULL,
                        ChangeDirection NVARCHAR(20) NOT NULL,
                        ChangeTime DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
                        CONSTRAINT FK_RateChangeLogs_Rooms FOREIGN KEY (RoomID) REFERENCES dbo.Rooms(RoomID)
                    );
                END
                """);
    }

    private void ensureRateChangeLogColumn(String columnName, String definition) {
        Integer columnCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sys.columns WHERE object_id = OBJECT_ID('dbo.RateChangeLogs') AND name = ?",
                Integer.class,
                columnName
        );

        if (columnCount == null || columnCount == 0) {
            jdbcTemplate.execute("ALTER TABLE dbo.RateChangeLogs ADD " + columnName + " " + definition);
        }
    }

    private void backfillRateChangeLogColumns() {
        jdbcTemplate.execute("""
                UPDATE logs
                SET BasePrice = COALESCE(r.BasePrice, logs.OldRate, logs.NewRate)
                FROM dbo.RateChangeLogs logs
                LEFT JOIN dbo.Rooms r ON r.RoomID = logs.RoomID
                WHERE logs.BasePrice IS NULL OR logs.BasePrice <= 0
                """);
        jdbcTemplate.execute("""
                UPDATE dbo.RateChangeLogs
                SET ChangePercent = CASE
                    WHEN BasePrice IS NULL OR BasePrice <= 0 THEN 0
                    ELSE CAST(((NewRate - BasePrice) * 100.0 / BasePrice) AS DECIMAL(9,2))
                END
                WHERE ChangePercent IS NULL
                """);
        jdbcTemplate.execute("""
                UPDATE dbo.RateChangeLogs
                SET ChangeDirection = CASE
                    WHEN NewRate > BasePrice THEN N'INCREASE'
                    WHEN NewRate < BasePrice THEN N'DECREASE'
                    ELSE N'UNCHANGED'
                END
                WHERE ChangeDirection IS NULL OR LTRIM(RTRIM(ChangeDirection)) = ''
                """);
    }

    private void requireRateChangeLogColumn(String columnName, String type) {
        jdbcTemplate.execute("ALTER TABLE dbo.RateChangeLogs ALTER COLUMN " + columnName + " " + type + " NOT NULL");
    }

    private void recreateRoomRateTrigger() {
        jdbcTemplate.execute("""
                CREATE OR ALTER TRIGGER dbo.trg_RoomRateAlert
                ON dbo.Rooms
                AFTER UPDATE
                AS
                BEGIN
                    SET NOCOUNT ON;

                    INSERT INTO dbo.RateChangeLogs (RoomID, BasePrice, OldRate, NewRate, ChangePercent, ChangeDirection, ChangeTime)
                    SELECT
                        i.RoomID,
                        i.BasePrice,
                        d.Rate,
                        i.Rate,
                        CAST(((i.Rate - i.BasePrice) * 100.0 / i.BasePrice) AS DECIMAL(9,2)),
                        CASE
                            WHEN i.Rate > i.BasePrice THEN N'INCREASE'
                            WHEN i.Rate < i.BasePrice THEN N'DECREASE'
                            ELSE N'UNCHANGED'
                        END,
                        SYSUTCDATETIME()
                    FROM inserted i
                    INNER JOIN deleted d ON d.RoomID = i.RoomID
                    WHERE i.BasePrice > 0
                      AND i.Rate <> d.Rate
                      AND (
                          (d.Rate > 0 AND (i.Rate > d.Rate * 1.5 OR i.Rate < d.Rate * 0.5))
                          OR i.Rate > i.BasePrice * 1.5
                          OR i.Rate < i.BasePrice * 0.5
                      );
                END
                """);
    }
}
