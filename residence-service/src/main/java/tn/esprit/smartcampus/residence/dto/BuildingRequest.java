package tn.esprit.smartcampus.residence.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BuildingRequest(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 255) String address,
        @Size(max = 500) String description) {
}
