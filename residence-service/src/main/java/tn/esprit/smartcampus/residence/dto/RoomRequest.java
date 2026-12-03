package tn.esprit.smartcampus.residence.dto;

import jakarta.validation.constraints.*;
import tn.esprit.smartcampus.residence.entity.Enums.RoomType;

import java.math.BigDecimal;

public record RoomRequest(
        @NotNull Long buildingId,
        @NotBlank @Size(max = 20) String number,
        @Min(0) @Max(50) int floor,
        @NotNull RoomType type,
        @Min(1) @Max(6) int capacity,
        @NotNull @DecimalMin(value = "0.0", inclusive = false) @Digits(integer = 8, fraction = 2) BigDecimal monthlyPrice) {
}
