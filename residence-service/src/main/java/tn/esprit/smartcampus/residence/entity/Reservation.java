package tn.esprit.smartcampus.residence.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.esprit.smartcampus.residence.entity.Enums.ReservationStatus;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "reservations", indexes = @Index(columnList = "studentId"))
@Getter
@Setter
@NoArgsConstructor
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Keycloak user id ("sub" claim of the JWT). Users live in Keycloak, not in this database. */
    @Column(nullable = false, length = 64)
    private String studentId;

    @Column(length = 100)
    private String studentUsername;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id")
    private Room room;

    @Column(nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReservationStatus status = ReservationStatus.PENDING;

    @Column(length = 500)
    private String studentNote;

    @Column(length = 500)
    private String decisionNote;

    @Column(length = 100)
    private String decidedBy;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant decidedAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }
}
