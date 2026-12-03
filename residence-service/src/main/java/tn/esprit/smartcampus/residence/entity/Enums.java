package tn.esprit.smartcampus.residence.entity;

/**
 * All the enumerations of the residence domain, grouped in one place for readability.
 */
public final class Enums {

    private Enums() {
    }

    public enum RoomType { SINGLE, DOUBLE, TRIPLE }

    /** Derived from occupancy and maintenance state, see {@link Room#refreshStatus()}. */
    public enum RoomStatus { AVAILABLE, FULL, MAINTENANCE }

    public enum ReservationStatus { PENDING, APPROVED, REJECTED, CANCELLED, COMPLETED }

    public enum ContractStatus { ACTIVE, TERMINATED, EXPIRED }

    public enum PaymentStatus { UNPAID, PAID, LATE, CANCELLED }

    public enum MaintenanceCategory { PLUMBING, ELECTRICITY, FURNITURE, HEATING, INTERNET, CLEANING, OTHER }

    public enum MaintenancePriority { LOW, MEDIUM, HIGH }

    public enum MaintenanceStatus { OPEN, IN_PROGRESS, RESOLVED }
}
