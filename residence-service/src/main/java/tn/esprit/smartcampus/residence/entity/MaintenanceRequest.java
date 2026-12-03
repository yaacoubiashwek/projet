package tn.esprit.smartcampus.residence.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenanceCategory;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenancePriority;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenanceStatus;

import java.time.Instant;

@Entity
@Table(name = "maintenance_requests")
@Getter
@Setter
@NoArgsConstructor
public class MaintenanceRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id")
    private Room room;

    @Column(nullable = false, length = 64)
    private String reportedBy;

    @Column(length = 100)
    private String reportedByUsername;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MaintenanceCategory category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private MaintenancePriority priority;

    @Column(nullable = false, length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MaintenanceStatus status = MaintenanceStatus.OPEN;

    /** Set by the manager: the room cannot be booked while this request is in progress. */
    private boolean blocksRoom;

    @Column(length = 500)
    private String managerComment;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant updatedAt;

    private Instant resolvedAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
