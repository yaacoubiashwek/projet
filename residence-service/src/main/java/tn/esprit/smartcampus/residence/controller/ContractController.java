package tn.esprit.smartcampus.residence.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.smartcampus.residence.dto.ContractResponse;
import tn.esprit.smartcampus.residence.dto.PaymentResponse;
import tn.esprit.smartcampus.residence.entity.Enums.ContractStatus;
import tn.esprit.smartcampus.residence.security.CurrentUserProvider;
import tn.esprit.smartcampus.residence.security.Roles;
import tn.esprit.smartcampus.residence.service.ContractService;

import java.util.List;

@Tag(name = "Contracts")
@RestController
@RequestMapping("/api/residence/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;
    private final CurrentUserProvider currentUser;

    @Operation(summary = "My contracts (STUDENT)")
    @GetMapping("/me")
    @PreAuthorize(Roles.IS_STUDENT)
    public List<ContractResponse> mine() {
        return contractService.findMine(currentUser.get());
    }

    @Operation(summary = "All contracts, optionally filtered by status (MANAGER, ADMIN)")
    @GetMapping
    @PreAuthorize(Roles.IS_STAFF)
    public List<ContractResponse> findAll(@RequestParam(required = false) ContractStatus status) {
        return contractService.findAll(status);
    }

    @Operation(summary = "Get one contract (owner or staff)")
    @GetMapping("/{id}")
    @PreAuthorize(Roles.IS_STUDENT_OR_STAFF)
    public ContractResponse findById(@PathVariable Long id) {
        return contractService.findById(id, currentUser.get());
    }

    @Operation(summary = "Payment schedule of a contract (owner or staff)")
    @GetMapping("/{id}/payments")
    @PreAuthorize(Roles.IS_STUDENT_OR_STAFF)
    public List<PaymentResponse> payments(@PathVariable Long id) {
        return contractService.findPayments(id, currentUser.get());
    }

    @Operation(summary = "Terminate early: frees the bed, cancels future installments (MANAGER)")
    @PatchMapping("/{id}/terminate")
    @PreAuthorize(Roles.IS_STAFF)
    public ContractResponse terminate(@PathVariable Long id) {
        return contractService.terminate(id);
    }
}
