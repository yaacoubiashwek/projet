package tn.esprit.smartcampus.residence.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.smartcampus.residence.dto.DecisionRequest;
import tn.esprit.smartcampus.residence.dto.ReservationRequest;
import tn.esprit.smartcampus.residence.dto.ReservationResponse;
import tn.esprit.smartcampus.residence.entity.Enums.ReservationStatus;
import tn.esprit.smartcampus.residence.security.CurrentUserProvider;
import tn.esprit.smartcampus.residence.security.Roles;
import tn.esprit.smartcampus.residence.service.ReservationService;

import java.util.List;

@Tag(name = "Reservations")
@RestController
@RequestMapping("/api/residence/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;
    private final CurrentUserProvider currentUser;

    @Operation(summary = "Request a room (STUDENT)", description = "The student is identified from the JWT.")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.IS_STUDENT)
    public ReservationResponse create(@Valid @RequestBody ReservationRequest request) {
        return reservationService.create(request, currentUser.get());
    }

    @Operation(summary = "My reservations (STUDENT)")
    @GetMapping("/me")
    @PreAuthorize(Roles.IS_STUDENT)
    public List<ReservationResponse> mine() {
        return reservationService.findMine(currentUser.get());
    }

    @Operation(summary = "All reservations, optionally filtered by status (MANAGER, ADMIN)")
    @GetMapping
    @PreAuthorize(Roles.IS_STAFF)
    public List<ReservationResponse> findAll(@RequestParam(required = false) ReservationStatus status) {
        return reservationService.findAll(status);
    }

    @Operation(summary = "Get one reservation (owner or staff)")
    @GetMapping("/{id}")
    @PreAuthorize(Roles.IS_STUDENT_OR_STAFF)
    public ReservationResponse findById(@PathVariable Long id) {
        return reservationService.findById(id, currentUser.get());
    }

    @Operation(summary = "Approve: assigns the bed, creates the contract and payment schedule (MANAGER)")
    @PatchMapping("/{id}/approve")
    @PreAuthorize(Roles.IS_STAFF)
    public ReservationResponse approve(@PathVariable Long id,
                                       @Valid @RequestBody(required = false) DecisionRequest decision) {
        return reservationService.approve(id, decision != null ? decision.note() : null, currentUser.get());
    }

    @Operation(summary = "Reject a pending reservation (MANAGER)")
    @PatchMapping("/{id}/reject")
    @PreAuthorize(Roles.IS_STAFF)
    public ReservationResponse reject(@PathVariable Long id,
                                      @Valid @RequestBody(required = false) DecisionRequest decision) {
        return reservationService.reject(id, decision != null ? decision.note() : null, currentUser.get());
    }

    @Operation(summary = "Cancel my pending reservation (STUDENT)")
    @PatchMapping("/{id}/cancel")
    @PreAuthorize(Roles.IS_STUDENT)
    public ReservationResponse cancel(@PathVariable Long id) {
        return reservationService.cancel(id, currentUser.get());
    }
}
