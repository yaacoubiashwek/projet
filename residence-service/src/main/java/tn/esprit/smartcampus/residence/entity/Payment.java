package tn.esprit.smartcampus.residence.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.esprit.smartcampus.residence.entity.Enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * One monthly rent installment. This only tracks what is owed and what was paid:
 * no real payment gateway is involved.
 */
@Entity
@Table(name = "payments", indexes = @Index(columnList = "studentId"))
@Getter
@Setter
@NoArgsConstructor
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contract_id")
    private Contract contract;

    @Column(nullable = false, length = 64)
    private String studentId;

    /** Month covered, formatted "yyyy-MM". */
    @Column(nullable = false, length = 7)
    private String period;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private LocalDate dueDate;

    private Instant paidAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PaymentStatus status = PaymentStatus.UNPAID;
}
