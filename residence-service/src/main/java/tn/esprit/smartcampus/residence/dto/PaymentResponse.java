package tn.esprit.smartcampus.residence.dto;

import tn.esprit.smartcampus.residence.entity.Enums.PaymentStatus;
import tn.esprit.smartcampus.residence.entity.Payment;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record PaymentResponse(
        Long id,
        Long contractId,
        String studentId,
        String period,
        BigDecimal amount,
        LocalDate dueDate,
        Instant paidAt,
        PaymentStatus status) {

    public static PaymentResponse from(Payment p) {
        return new PaymentResponse(p.getId(), p.getContract().getId(), p.getStudentId(), p.getPeriod(),
                p.getAmount(), p.getDueDate(), p.getPaidAt(), p.getStatus());
    }
}
