package tn.esprit.smartcampus.residence.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.smartcampus.residence.dto.MaintenanceCreateRequest;
import tn.esprit.smartcampus.residence.dto.MaintenanceResponse;
import tn.esprit.smartcampus.residence.dto.MaintenanceStatusRequest;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenanceStatus;
import tn.esprit.smartcampus.residence.security.CurrentUserProvider;
import tn.esprit.smartcampus.residence.security.Roles;
import tn.esprit.smartcampus.residence.service.MaintenanceService;

import java.util.List;

@Tag(name = "Maintenance")
@RestController
@RequestMapping("/api/residence/maintenance")
@RequiredArgsConstructor
public class MaintenanceController {

    private final MaintenanceService maintenanceService;
    private final CurrentUserProvider currentUser;

    @Operation(summary = "Report a problem", description = "Students can only report for the room of their active contract.")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.IS_STUDENT_OR_STAFF)
    public MaintenanceResponse create(@Valid @RequestBody MaintenanceCreateRequest request) {
        return maintenanceService.create(request, currentUser.get());
    }

    @Operation(summary = "Requests I reported")
    @GetMapping("/me")
    @PreAuthorize(Roles.IS_STUDENT_OR_STAFF)
    public List<MaintenanceResponse> mine() {
        return maintenanceService.findMine(currentUser.get());
    }

    @Operation(summary = "All requests, optionally filtered by status (MANAGER, ADMIN)")
    @GetMapping
    @PreAuthorize(Roles.IS_STAFF)
    public List<MaintenanceResponse> findAll(@RequestParam(required = false) MaintenanceStatus status) {
        return maintenanceService.findAll(status);
    }

    @Operation(summary = "Get one request (reporter or staff)")
    @GetMapping("/{id}")
    @PreAuthorize(Roles.IS_STUDENT_OR_STAFF)
    public MaintenanceResponse findById(@PathVariable Long id) {
        return maintenanceService.findById(id, currentUser.get());
    }

    @Operation(summary = "Move a request forward: OPEN -> IN_PROGRESS -> RESOLVED (MANAGER)")
    @PatchMapping("/{id}/status")
    @PreAuthorize(Roles.IS_STAFF)
    public MaintenanceResponse updateStatus(@PathVariable Long id, @Valid @RequestBody MaintenanceStatusRequest request) {
        return maintenanceService.updateStatus(id, request);
    }
}
