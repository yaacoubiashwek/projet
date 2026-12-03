package tn.esprit.smartcampus.residence.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.smartcampus.residence.dto.RoomRequest;
import tn.esprit.smartcampus.residence.dto.RoomResponse;
import tn.esprit.smartcampus.residence.entity.Building;
import tn.esprit.smartcampus.residence.entity.Enums.RoomStatus;
import tn.esprit.smartcampus.residence.entity.Enums.RoomType;
import tn.esprit.smartcampus.residence.entity.Room;
import tn.esprit.smartcampus.residence.exception.BusinessRuleException;
import tn.esprit.smartcampus.residence.exception.ResourceNotFoundException;
import tn.esprit.smartcampus.residence.repository.MaintenanceRequestRepository;
import tn.esprit.smartcampus.residence.repository.ReservationRepository;
import tn.esprit.smartcampus.residence.repository.RoomRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class RoomService {

    private final RoomRepository roomRepository;
    private final BuildingService buildingService;
    private final ReservationRepository reservationRepository;
    private final MaintenanceRequestRepository maintenanceRepository;

    @Transactional(readOnly = true)
    public List<RoomResponse> search(Long buildingId, RoomType type, RoomStatus status) {
        return roomRepository.search(buildingId, type, status).stream().map(RoomResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public RoomResponse findById(Long id) {
        return RoomResponse.from(getEntity(id));
    }

    public RoomResponse create(RoomRequest req) {
        Building building = buildingService.getEntity(req.buildingId());
        if (roomRepository.existsByBuildingIdAndNumberIgnoreCase(building.getId(), req.number().trim())) {
            throw new BusinessRuleException("Room " + req.number() + " already exists in " + building.getName());
        }
        Room room = new Room();
        room.setBuilding(building);
        apply(room, req);
        room.refreshStatus();
        return RoomResponse.from(roomRepository.save(room));
    }

    public RoomResponse update(Long id, RoomRequest req) {
        Room room = getEntity(id);
        if (req.capacity() < room.getOccupants()) {
            throw new BusinessRuleException("Capacity cannot be lower than the current number of occupants ("
                    + room.getOccupants() + ")");
        }
        boolean buildingChanged = !room.getBuilding().getId().equals(req.buildingId());
        boolean identityChanged = buildingChanged || !room.getNumber().equalsIgnoreCase(req.number().trim());
        if (identityChanged
                && roomRepository.existsByBuildingIdAndNumberIgnoreCase(req.buildingId(), req.number().trim())) {
            throw new BusinessRuleException("Room " + req.number() + " already exists in that building");
        }
        if (buildingChanged) {
            if (room.getOccupants() > 0) {
                throw new BusinessRuleException("Cannot move an occupied room to another building");
            }
            room.setBuilding(buildingService.getEntity(req.buildingId()));
        }
        apply(room, req);
        room.refreshStatus();
        return RoomResponse.from(room);
    }

    public void delete(Long id) {
        Room room = getEntity(id);
        if (room.getOccupants() > 0 || reservationRepository.existsByRoomId(id)
                || maintenanceRepository.existsByRoomId(id)) {
            throw new BusinessRuleException("Cannot delete a room that has occupants or history "
                    + "(reservations / maintenance). Keep it for traceability.");
        }
        roomRepository.delete(room);
    }

    Room getEntity(Long id) {
        return roomRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Room", id));
    }

    private static void apply(Room room, RoomRequest req) {
        room.setNumber(req.number().trim());
        room.setFloor(req.floor());
        room.setType(req.type());
        room.setCapacity(req.capacity());
        room.setMonthlyPrice(req.monthlyPrice());
    }
}
