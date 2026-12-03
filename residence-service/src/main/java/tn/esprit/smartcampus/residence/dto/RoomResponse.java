package tn.esprit.smartcampus.residence.dto;

import tn.esprit.smartcampus.residence.entity.Enums.RoomStatus;
import tn.esprit.smartcampus.residence.entity.Enums.RoomType;
import tn.esprit.smartcampus.residence.entity.Room;

import java.math.BigDecimal;

public record RoomResponse(
        Long id,
        Long buildingId,
        String buildingName,
        String number,
        int floor,
        RoomType type,
        int capacity,
        int occupants,
        int freeBeds,
        BigDecimal monthlyPrice,
        RoomStatus status) {

    public static RoomResponse from(Room r) {
        int free = r.isUnderMaintenance() ? 0 : Math.max(0, r.getCapacity() - r.getOccupants());
        return new RoomResponse(r.getId(), r.getBuilding().getId(), r.getBuilding().getName(), r.getNumber(),
                r.getFloor(), r.getType(), r.getCapacity(), r.getOccupants(), free, r.getMonthlyPrice(),
                r.getStatus());
    }
}
