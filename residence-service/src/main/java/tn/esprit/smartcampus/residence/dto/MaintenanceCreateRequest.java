package tn.esprit.smartcampus.residence.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenanceCategory;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenancePriority;

public record MaintenanceCreateRequest(
        @NotNull Long roomId,
        @NotNull MaintenanceCategory category,
        MaintenancePriority priority,
        @NotBlank @Size(min = 10, max = 1000) String description) {
}
