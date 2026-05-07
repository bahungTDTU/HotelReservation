// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.booking.repository;

import com.hotel.reservation.booking.entity.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Integer> {

    boolean existsByHotel_HotelId(Integer hotelId);

    @Query(value = "SELECT * FROM Rooms WITH (UPDLOCK, ROWLOCK) WHERE RoomID = :roomId", nativeQuery = true)
    Optional<Room> findByIdForUpdate(@Param("roomId") Integer roomId);
}
