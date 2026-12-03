package tn.esprit.smartcampus.residence.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.smartcampus.residence.dto.RoomRequest;
import tn.esprit.smartcampus.residence.dto.RoomResponse;
import tn.esprit.smartcampus.residence.entity.Enums.RoomStatus;
import tn.esprit.smartcampus.residence.entity.Enums.RoomType;
import tn.esprit.smartcampus.residence.security.Roles;
import tn.esprit.smartcampus.residence.service.RoomService;

import java.util.List;

@Tag(name = "Rooms")
@RestController
@RequestMapping("/api/residence/rooms")
@RequiredArgsConstructor
public class RoomController {

    private final RoomService roomService;

    @Operation(summary = "Search rooms", description = "All filters are optional. status=AVAILABLE lists rooms with a free bed.")
    @GetMapping
    @PreAuthorize(Roles.IS_STUDENT_OR_STAFF)
    public List<RoomResponse> search(@RequestParam(required = false) Long buildingId,
                                     @RequestParam(required = false) RoomType type,
                                     @RequestParam(required = false) RoomStatus status) {
        return roomService.search(buildingId, type, status);
    }

    @Operation(summary = "Get a room")
    @GetMapping("/{id}")
    @PreAuthorize(Roles.IS_STUDENT_OR_STAFF)
    public RoomResponse findById(@PathVariable Long id) {
        return roomService.findById(id);
    }

    @Operation(summary = "Create a room (MANAGER, ADMIN)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.IS_STAFF)
    public RoomResponse create(@Valid @RequestBody RoomRequest request) {
        return roomService.create(request);
    }

    @Operation(summary = "Update a room (MANAGER, ADMIN)")
    @PutMapping("/{id}")
    @PreAuthorize(Roles.IS_STAFF)
    public RoomResponse update(@PathVariable Long id, @Valid @RequestBody RoomRequest request) {
        return roomService.update(id, request);
    }

    @Operation(summary = "Delete a room without history (MANAGER, ADMIN)")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(Roles.IS_STAFF)
    public void delete(@PathVariable Long id) {
        roomService.delete(id);
    }
}
