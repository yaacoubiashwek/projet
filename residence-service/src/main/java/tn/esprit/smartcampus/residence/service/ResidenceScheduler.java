package tn.esprit.smartcampus.residence.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Nightly housekeeping. Managers can also trigger it on demand: POST /api/residence/jobs/daily. */
@Slf4j
@Component
@RequiredArgsConstructor
public class ResidenceScheduler {

    private final PaymentService paymentService;
    private final ContractService contractService;

    @Scheduled(cron = "${residence.jobs.daily-cron:0 0 1 * * *}")
    public void scheduledRun() {
        run();
    }

    public DailyJobResult run() {
        int late = paymentService.flagLatePayments();
        int expired = contractService.expireFinishedContracts();
        log.info("Daily residence job: {} payment(s) flagged late, {} contract(s) expired", late, expired);
        return new DailyJobResult(late, expired);
    }

    public record DailyJobResult(int paymentsFlaggedLate, int contractsExpired) {
    }
}
