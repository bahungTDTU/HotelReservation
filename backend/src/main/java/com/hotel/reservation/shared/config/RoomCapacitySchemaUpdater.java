package com.hotel.reservation.shared.config;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class RoomCapacitySchemaUpdater {

    private final JdbcTemplate jdbcTemplate;

    public RoomCapacitySchemaUpdater(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void ensureRoomCapacityColumn() {
        Integer columnCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Rooms') AND name = 'MaxGuests'",
                Integer.class
        );
        boolean columnWasMissing = columnCount == null || columnCount == 0;

        if (columnWasMissing) {
            jdbcTemplate.execute("""
                    ALTER TABLE dbo.Rooms
                    ADD MaxGuests INT NOT NULL
                    CONSTRAINT DF_Rooms_MaxGuests DEFAULT 2
                    """);
        }

        if (columnWasMissing) {
            jdbcTemplate.execute("""
                    UPDATE dbo.Rooms
                    SET MaxGuests = CASE
                        WHEN RoomType LIKE '%Presidential%' THEN 6
                        WHEN RoomType LIKE '%Family%' THEN 4
                        WHEN RoomType LIKE '%Executive%' THEN 3
                        WHEN RoomType LIKE '%Suite%' THEN 3
                        ELSE 2
                    END
                    """);
            return;
        }

        jdbcTemplate.execute("""
                UPDATE dbo.Rooms
                SET MaxGuests = CASE
                    WHEN RoomType LIKE '%Presidential%' THEN 6
                    WHEN RoomType LIKE '%Family%' THEN 4
                    WHEN RoomType LIKE '%Executive%' THEN 3
                    WHEN RoomType LIKE '%Suite%' THEN 3
                    ELSE 2
                END
                WHERE MaxGuests IS NULL OR MaxGuests <= 0
                """);
    }
}
