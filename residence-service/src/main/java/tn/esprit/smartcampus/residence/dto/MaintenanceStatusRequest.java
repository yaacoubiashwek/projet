package tn.esprit.smartcampus.residence.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenanceStatus;

/**
 * @param blocksRoom when moving to IN_PROGRESS: true = the room cannot be booked until resolved.
 *                   Ignored for other transitions; null keeps the current value.
 */
public record MaintenanceStatusRequest(
        @NotNull MaintenanceStatus status,
        Boolean blocksRoom,
        @Size(max = 500) String comment) {
}
