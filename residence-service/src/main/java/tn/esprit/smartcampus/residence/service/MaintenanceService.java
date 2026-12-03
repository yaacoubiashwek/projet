package tn.esprit.smartcampus.residence.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.smartcampus.residence.dto.MaintenanceCreateRequest;
import tn.esprit.smartcampus.residence.dto.MaintenanceResponse;
import tn.esprit.smartcampus.residence.dto.MaintenanceStatusRequest;
import tn.esprit.smartcampus.residence.entity.Enums.ContractStatus;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenancePriority;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenanceStatus;
import tn.esprit.smartcampus.residence.entity.MaintenanceRequest;
import tn.esprit.smartcampus.residence.entity.Room;
import tn.esprit.smartcampus.residence.exception.BusinessRuleException;
import tn.esprit.smartcampus.residence.exception.ResourceNotFoundException;
import tn.esprit.smartcampus.residence.messaging.ResidenceEventPublisher;
import tn.esprit.smartcampus.residence.messaging.ResidenceEvents.MaintenanceChanged;
import tn.esprit.smartcampus.residence.messaging.RoutingKeys;
import tn.esprit.smartcampus.residence.repository.ContractRepository;
import tn.esprit.smartcampus.residence.repository.MaintenanceRequestRepository;
import tn.esprit.smartcampus.residence.security.CurrentUser;

import java.time.Instant;
import java.util.List;

/**
 * Maintenance workflow:  OPEN -> IN_PROGRESS -> RESOLVED   (OPEN -> RESOLVED is also allowed).
 * A manager can mark a request as blocking: while it is IN_PROGRESS the room cannot be booked.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class MaintenanceService {

    private final MaintenanceRequestRepository maintenanceRepository;
    private final ContractRepository contractRepository;
    private final RoomService roomService;
    private final ResidenceEventPublisher eventPublisher;

    public MaintenanceResponse create(MaintenanceCreateRequest req, CurrentUser user) {
        Room room = roomService.getEntity(req.roomId());
        if (!user.isStaff() && !contractRepository.existsByStudentIdAndRoomIdAndStatus(
                user.id(), room.getId(), ContractStatus.ACTIVE)) {
            throw new AccessDeniedException("You can only report problems for the room you live in");
        }
        MaintenanceRequest m = new MaintenanceRequest();
        m.setRoom(room);
        m.setReportedBy(user.id());
        m.setReportedByUsername(user.username());
        m.setCategory(req.category());
        m.setPriority(req.priority() != null ? req.priority() : MaintenancePriority.MEDIUM);
        m.setDescription(req.description().trim());
        m = maintenanceRepository.save(m);
        publish(m, RoutingKeys.MAINTENANCE_CREATED);
        return MaintenanceResponse.from(m);
    }

    @Transactional(readOnly = true)
    public List<MaintenanceResponse> findMine(CurrentUser user) {
        return maintenanceRepository.findByReportedByOrderByCreatedAtDesc(user.id()).stream()
                .map(MaintenanceResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<MaintenanceResponse> findAll(MaintenanceStatus status) {
        List<MaintenanceRequest> list = status == null
                ? maintenanceRepository.findAllByOrderByCreatedAtDesc()
                : maintenanceRepository.findByStatusOrderByCreatedAtAsc(status);
        return list.stream().map(MaintenanceResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public MaintenanceResponse findById(Long id, CurrentUser user) {
        MaintenanceRequest m = getEntity(id);
        ReservationService.checkOwnerOrStaff(m.getReportedBy(), user);
        return MaintenanceResponse.from(m);
    }

    public MaintenanceResponse updateStatus(Long id, MaintenanceStatusRequest req) {
        MaintenanceRequest m = getEntity(id);
        MaintenanceStatus from = m.getStatus();
        MaintenanceStatus to = req.status();
        if (!isAllowed(from, to)) {
            throw new BusinessRuleException("Cannot move a maintenance request from " + from + " to " + to);
        }
        m.setStatus(to);
        if (req.comment() != null) {
            m.setManagerComment(req.comment());
        }
        Room room = m.getRoom();
        if (to == MaintenanceStatus.IN_PROGRESS) {
            if (req.blocksRoom() != null) {
                m.setBlocksRoom(req.blocksRoom());
            }
            if (m.isBlocksRoom()) {
                room.setUnderMaintenance(true);
            }
        } else if (to == MaintenanceStatus.RESOLVED) {
            m.setResolvedAt(Instant.now());
            // Free the room only if no other blocking request is still being handled.
            boolean otherBlocking = maintenanceRepository.existsByRoomIdAndStatusAndBlocksRoomTrueAndIdNot(
                    room.getId(), MaintenanceStatus.IN_PROGRESS, m.getId());
            room.setUnderMaintenance(otherBlocking);
        }
        room.refreshStatus();
        publish(m, RoutingKeys.MAINTENANCE_UPDATED);
        return MaintenanceResponse.from(m);
    }

    static boolean isAllowed(MaintenanceStatus from, MaintenanceStatus to) {
        return switch (from) {
            case OPEN -> to == MaintenanceStatus.IN_PROGRESS || to == MaintenanceStatus.RESOLVED;
            case IN_PROGRESS -> to == MaintenanceStatus.RESOLVED;
            case RESOLVED -> false;
        };
    }

    private void publish(MaintenanceRequest m, String routingKey) {
        eventPublisher.publish(routingKey, new MaintenanceChanged(m.getId(), m.getRoom().getId(),
                m.getRoom().getNumber(), m.getReportedBy(), m.getCategory().name(), m.getPriority().name(),
                m.getStatus().name(), Instant.now()));
    }

    private MaintenanceRequest getEntity(Long id) {
        return maintenanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance request", id));
    }
}
