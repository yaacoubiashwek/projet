package tn.esprit.smartcampus.residence.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.smartcampus.residence.dto.BuildingRequest;
import tn.esprit.smartcampus.residence.dto.BuildingResponse;
import tn.esprit.smartcampus.residence.security.Roles;
import tn.esprit.smartcampus.residence.service.BuildingService;

import java.util.List;

@Tag(name = "Buildings")
@RestController
@RequestMapping("/api/residence/buildings")
@RequiredArgsConstructor
public class BuildingController {

    private final BuildingService buildingService;

    @Operation(summary = "List buildings")
    @GetMapping
    @PreAuthorize(Roles.IS_STUDENT_OR_STAFF)
    public List<BuildingResponse> findAll() {
        return buildingService.findAll();
    }

    @Operation(summary = "Get a building")
    @GetMapping("/{id}")
    @PreAuthorize(Roles.IS_STUDENT_OR_STAFF)
    public BuildingResponse findById(@PathVariable Long id) {
        return buildingService.findById(id);
    }

    @Operation(summary = "Create a building (MANAGER, ADMIN)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.IS_STAFF)
    public BuildingResponse create(@Valid @RequestBody BuildingRequest request) {
        return buildingService.create(request);
    }

    @Operation(summary = "Update a building (MANAGER, ADMIN)")
    @PutMapping("/{id}")
    @PreAuthorize(Roles.IS_STAFF)
    public BuildingResponse update(@PathVariable Long id, @Valid @RequestBody BuildingRequest request) {
        return buildingService.update(id, request);
    }

    @Operation(summary = "Delete an empty building (MANAGER, ADMIN)")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(Roles.IS_STAFF)
    public void delete(@PathVariable Long id) {
        buildingService.delete(id);
    }
}
