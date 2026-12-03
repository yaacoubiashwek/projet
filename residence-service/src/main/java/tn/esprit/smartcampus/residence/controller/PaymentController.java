package tn.esprit.smartcampus.residence.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.smartcampus.residence.dto.PaymentResponse;
import tn.esprit.smartcampus.residence.entity.Enums.PaymentStatus;
import tn.esprit.smartcampus.residence.security.CurrentUserProvider;
import tn.esprit.smartcampus.residence.security.Roles;
import tn.esprit.smartcampus.residence.service.PaymentService;
import tn.esprit.smartcampus.residence.service.ResidenceScheduler;
import tn.esprit.smartcampus.residence.service.ResidenceScheduler.DailyJobResult;

import java.util.List;

@Tag(name = "Payments")
@RestController
@RequestMapping("/api/residence")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;
    private final ResidenceScheduler scheduler;
    private final CurrentUserProvider currentUser;

    @Operation(summary = "My rent installments (STUDENT)")
    @GetMapping("/payments/me")
    @PreAuthorize(Roles.IS_STUDENT)
    public List<PaymentResponse> mine() {
        return paymentService.findMine(currentUser.get());
    }

    @Operation(summary = "All installments, optionally filtered by status (MANAGER, ADMIN)")
    @GetMapping("/payments")
    @PreAuthorize(Roles.IS_STAFF)
    public List<PaymentResponse> findAll(@RequestParam(required = false) PaymentStatus status) {
        return paymentService.findAll(status);
    }

    @Operation(summary = "Record that an installment was paid (MANAGER)")
    @PatchMapping("/payments/{id}/pay")
    @PreAuthorize(Roles.IS_STAFF)
    public PaymentResponse pay(@PathVariable Long id) {
        return paymentService.markPaid(id);
    }

    @Operation(summary = "Run the daily job now: flag late payments, expire finished contracts (MANAGER)")
    @PostMapping("/jobs/daily")
    @PreAuthorize(Roles.IS_STAFF)
    public DailyJobResult runDailyJob() {
        return scheduler.run();
    }
}
