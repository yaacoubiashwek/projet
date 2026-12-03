package tn.esprit.smartcampus.residence.dto;

import tn.esprit.smartcampus.residence.entity.Contract;
import tn.esprit.smartcampus.residence.entity.Enums.ContractStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record ContractResponse(
        Long id,
        Long reservationId,
        String studentId,
        String studentUsername,
        Long roomId,
        String roomNumber,
        String buildingName,
        LocalDate startDate,
        LocalDate endDate,
        BigDecimal monthlyRent,
        ContractStatus status,
        Instant createdAt,
        Instant closedAt) {

    public static ContractResponse from(Contract c) {
        return new ContractResponse(c.getId(), c.getReservation().getId(), c.getStudentId(), c.getStudentUsername(),
                c.getRoom().getId(), c.getRoom().getNumber(), c.getRoom().getBuilding().getName(), c.getStartDate(),
                c.getEndDate(), c.getMonthlyRent(), c.getStatus(), c.getCreatedAt(), c.getClosedAt());
    }
}
