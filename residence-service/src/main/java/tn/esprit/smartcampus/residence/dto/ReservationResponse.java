package tn.esprit.smartcampus.residence.dto;

import tn.esprit.smartcampus.residence.entity.Enums.ReservationStatus;
import tn.esprit.smartcampus.residence.entity.Reservation;

import java.time.Instant;
import java.time.LocalDate;

public record ReservationResponse(
        Long id,
        String studentId,
        String studentUsername,
        Long roomId,
        String roomNumber,
        String buildingName,
        LocalDate startDate,
        LocalDate endDate,
        ReservationStatus status,
        String studentNote,
        String decisionNote,
        String decidedBy,
        Instant createdAt,
        Instant decidedAt) {

    public static ReservationResponse from(Reservation r) {
        return new ReservationResponse(r.getId(), r.getStudentId(), r.getStudentUsername(), r.getRoom().getId(),
                r.getRoom().getNumber(), r.getRoom().getBuilding().getName(), r.getStartDate(), r.getEndDate(),
                r.getStatus(), r.getStudentNote(), r.getDecisionNote(), r.getDecidedBy(), r.getCreatedAt(),
                r.getDecidedAt());
    }
}
