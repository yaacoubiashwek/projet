package tn.esprit.smartcampus.residence.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.esprit.smartcampus.residence.entity.Enums.RoomStatus;
import tn.esprit.smartcampus.residence.entity.Enums.RoomType;

import java.math.BigDecimal;

@Entity
@Table(name = "rooms", uniqueConstraints = @UniqueConstraint(columnNames = {"building_id", "number"}))
@Getter
@Setter
@NoArgsConstructor
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String number;

    private int floor;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RoomType type;

    /** Number of beds. */
    private int capacity;

    /** Beds currently taken by an active contract. */
    private int occupants;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal monthlyPrice;

    /** True while a blocking maintenance request is being handled. */
    private boolean underMaintenance;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RoomStatus status = RoomStatus.AVAILABLE;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "building_id")
    private Building building;

    /** Optimistic locking: two managers approving the last bed at the same time cannot both succeed. */
    @Version
    private Long version;

    public boolean hasFreeBed() {
        return !underMaintenance && occupants < capacity;
    }

    public void addOccupant() {
        if (!hasFreeBed()) {
            throw new IllegalStateException("Room " + number + " has no free bed");
        }
        occupants++;
        refreshStatus();
    }

    public void removeOccupant() {
        if (occupants > 0) {
            occupants--;
        }
        refreshStatus();
    }

    /** Status is always derived from the real state, never set by hand. */
    public void refreshStatus() {
        if (underMaintenance) {
            status = RoomStatus.MAINTENANCE;
        } else if (occupants >= capacity) {
            status = RoomStatus.FULL;
        } else {
            status = RoomStatus.AVAILABLE;
        }
    }
}
