package tn.esprit.smartcampus.residence.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.smartcampus.residence.client.StudentVerifier;
import tn.esprit.smartcampus.residence.dto.ReservationRequest;
import tn.esprit.smartcampus.residence.dto.ReservationResponse;
import tn.esprit.smartcampus.residence.entity.Enums.ReservationStatus;
import tn.esprit.smartcampus.residence.entity.Reservation;
import tn.esprit.smartcampus.residence.entity.Room;
import tn.esprit.smartcampus.residence.exception.BusinessRuleException;
import tn.esprit.smartcampus.residence.exception.ResourceNotFoundException;
import tn.esprit.smartcampus.residence.messaging.ResidenceEventPublisher;
import tn.esprit.smartcampus.residence.messaging.ResidenceEvents.ReservationDecided;
import tn.esprit.smartcampus.residence.messaging.RoutingKeys;
import tn.esprit.smartcampus.residence.repository.ReservationRepository;
import tn.esprit.smartcampus.residence.security.CurrentUser;

import java.time.Instant;
import java.util.EnumSet;
import java.util.List;

/**
 * Reservation workflow:
 * <pre>
 *   PENDING --approve--> APPROVED --(contract terminated / expired)--> COMPLETED
 *      |----reject----> REJECTED
 *      |----cancel----> CANCELLED   (by the student)
 * </pre>
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ReservationService {

    /** A student may hold only one reservation in one of these states at a time. */
    static final EnumSet<ReservationStatus> ACTIVE_STATES =
            EnumSet.of(ReservationStatus.PENDING, ReservationStatus.APPROVED);

    private final ReservationRepository reservationRepository;
    private final RoomService roomService;
    private final ContractService contractService;
    private final StudentVerifier studentVerifier;
    private final ResidenceEventPublisher eventPublisher;

    public ReservationResponse create(ReservationRequest req, CurrentUser student) {
        if (reservationRepository.existsByStudentIdAndStatusIn(student.id(), ACTIVE_STATES)) {
            throw new BusinessRuleException("You already have a pending or approved reservation");
        }
        Room room = roomService.getEntity(req.roomId());
        if (!room.hasFreeBed()) {
            throw new BusinessRuleException("Room " + room.getNumber() + " has no free bed");
        }
        studentVerifier.verify(student);   // synchronous call to user-service (OpenFeign)

        Reservation r = new Reservation();
        r.setStudentId(student.id());
        r.setStudentUsername(student.username());
        r.setRoom(room);
        r.setStartDate(req.startDate());
        r.setEndDate(req.endDate());
        r.setStudentNote(req.note());
        return ReservationResponse.from(reservationRepository.save(r));
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> findMine(CurrentUser student) {
        return reservationRepository.findByStudentIdOrderByCreatedAtDesc(student.id()).stream()
                .map(ReservationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> findAll(ReservationStatus status) {
        List<Reservation> list = status == null
                ? reservationRepository.findAllByOrderByCreatedAtDesc()
                : reservationRepository.findByStatusOrderByCreatedAtAsc(status);
        return list.stream().map(ReservationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ReservationResponse findById(Long id, CurrentUser user) {
        Reservation r = getEntity(id);
        checkOwnerOrStaff(r.getStudentId(), user);
        return ReservationResponse.from(r);
    }

    public ReservationResponse approve(Long id, String note, CurrentUser manager) {
        Reservation r = getPending(id);
        Room room = r.getRoom();
        if (!room.hasFreeBed()) {
            throw new BusinessRuleException("Room " + room.getNumber()
                    + " has no free bed anymore; reject this request so the student can pick another room");
        }
        room.addOccupant();
        decide(r, ReservationStatus.APPROVED, note, manager);
        contractService.createFor(r);
        publish(r, RoutingKeys.RESERVATION_APPROVED);
        return ReservationResponse.from(r);
    }

    public ReservationResponse reject(Long id, String note, CurrentUser manager) {
        Reservation r = getPending(id);
        decide(r, ReservationStatus.REJECTED, note, manager);
        publish(r, RoutingKeys.RESERVATION_REJECTED);
        return ReservationResponse.from(r);
    }

    public ReservationResponse cancel(Long id, CurrentUser student) {
        Reservation r = getEntity(id);
        if (!r.getStudentId().equals(student.id())) {
            throw new AccessDeniedException("You can only cancel your own reservations");
        }
        if (r.getStatus() != ReservationStatus.PENDING) {
            throw new BusinessRuleException("Only a pending reservation can be cancelled (current: "
                    + r.getStatus() + "). An approved one ends through its contract.");
        }
        r.setStatus(ReservationStatus.CANCELLED);
        return ReservationResponse.from(r);
    }

    private Reservation getPending(Long id) {
        Reservation r = getEntity(id);
        if (r.getStatus() != ReservationStatus.PENDING) {
            throw new BusinessRuleException("Reservation " + id + " is already " + r.getStatus());
        }
        return r;
    }

    private static void decide(Reservation r, ReservationStatus status, String note, CurrentUser manager) {
        r.setStatus(status);
        r.setDecisionNote(note);
        r.setDecidedBy(manager.username());
        r.setDecidedAt(Instant.now());
    }

    private void publish(Reservation r, String routingKey) {
        eventPublisher.publish(routingKey, new ReservationDecided(r.getId(), r.getStudentId(),
                r.getStudentUsername(), r.getRoom().getId(), r.getRoom().getNumber(),
                r.getRoom().getBuilding().getName(), r.getStatus().name(), r.getDecisionNote(), Instant.now()));
    }

    private Reservation getEntity(Long id) {
        return reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation", id));
    }

    /** Students only see their own records; MANAGER and ADMIN see everything. */
    static void checkOwnerOrStaff(String ownerId, CurrentUser user) {
        if (!user.isStaff() && !ownerId.equals(user.id())) {
            throw new AccessDeniedException("You can only access your own data");
        }
    }
}
