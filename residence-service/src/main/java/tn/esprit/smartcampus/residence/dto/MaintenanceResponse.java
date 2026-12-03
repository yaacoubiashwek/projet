package tn.esprit.smartcampus.residence.dto;

import tn.esprit.smartcampus.residence.entity.Enums.MaintenanceCategory;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenancePriority;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenanceStatus;
import tn.esprit.smartcampus.residence.entity.MaintenanceRequest;

import java.time.Instant;

public record MaintenanceResponse(
        Long id,
        Long roomId,
        String roomNumber,
        String buildingName,
        String reportedBy,
        String reportedByUsername,
        MaintenanceCategory category,
        MaintenancePriority priority,
        String description,
        MaintenanceStatus status,
        boolean blocksRoom,
        String managerComment,
        Instant createdAt,
        Instant updatedAt,
        Instant resolvedAt) {

    public static MaintenanceResponse from(MaintenanceRequest m) {
        return new MaintenanceResponse(m.getId(), m.getRoom().getId(), m.getRoom().getNumber(),
                m.getRoom().getBuilding().getName(), m.getReportedBy(), m.getReportedByUsername(), m.getCategory(),
                m.getPriority(), m.getDescription(), m.getStatus(), m.isBlocksRoom(), m.getManagerComment(),
                m.getCreatedAt(), m.getUpdatedAt(), m.getResolvedAt());
    }
}
