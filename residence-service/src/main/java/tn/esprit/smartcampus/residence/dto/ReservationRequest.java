package tn.esprit.smartcampus.residence.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** The student id is NOT part of the request: it is taken from the JWT. */
public record ReservationRequest(
        @NotNull Long roomId,
        @NotNull @FutureOrPresent LocalDate startDate,
        @NotNull LocalDate endDate,
        @Size(max = 500) String note) {

    @AssertTrue(message = "endDate must be after startDate")
    public boolean isPeriodValid() {
        return startDate == null || endDate == null || endDate.isAfter(startDate);
    }

    @AssertTrue(message = "a reservation cannot exceed 12 months")
    public boolean isPeriodShortEnough() {
        return startDate == null || endDate == null || !endDate.isAfter(startDate.plusMonths(12));
    }
}
