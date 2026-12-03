package tn.esprit.smartcampus.residence.messaging;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/** Event payloads published to RabbitMQ (serialized as JSON). */
public final class ResidenceEvents {

    private ResidenceEvents() {
    }

    public record ReservationDecided(Long reservationId, String studentId, String studentUsername, Long roomId,
                                     String roomNumber, String buildingName, String status, String note,
                                     Instant occurredAt) {
    }

    public record ContractClosed(Long contractId, String studentId, Long roomId, String status,
                                 Instant occurredAt) {
    }

    public record PaymentLate(Long paymentId, Long contractId, String studentId, String period,
                              BigDecimal amount, LocalDate dueDate, Instant occurredAt) {
    }

    public record MaintenanceChanged(Long requestId, Long roomId, String roomNumber, String reportedBy,
                                     String category, String priority, String status, Instant occurredAt) {
    }
}
