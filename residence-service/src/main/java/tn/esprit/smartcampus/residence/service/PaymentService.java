package tn.esprit.smartcampus.residence.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.smartcampus.residence.dto.PaymentResponse;
import tn.esprit.smartcampus.residence.entity.Enums.PaymentStatus;
import tn.esprit.smartcampus.residence.entity.Payment;
import tn.esprit.smartcampus.residence.exception.BusinessRuleException;
import tn.esprit.smartcampus.residence.exception.ResourceNotFoundException;
import tn.esprit.smartcampus.residence.messaging.ResidenceEventPublisher;
import tn.esprit.smartcampus.residence.messaging.ResidenceEvents.PaymentLate;
import tn.esprit.smartcampus.residence.messaging.RoutingKeys;
import tn.esprit.smartcampus.residence.repository.PaymentRepository;
import tn.esprit.smartcampus.residence.security.CurrentUser;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Rent tracking only: a manager records that a payment was received. No payment gateway. */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final ResidenceEventPublisher eventPublisher;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<PaymentResponse> findMine(CurrentUser student) {
        return paymentRepository.findByStudentIdOrderByDueDateAsc(student.id()).stream()
                .map(PaymentResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> findAll(PaymentStatus status) {
        List<Payment> list = status == null
                ? paymentRepository.findAllByOrderByDueDateAsc()
                : paymentRepository.findByStatusOrderByDueDateAsc(status);
        return list.stream().map(PaymentResponse::from).toList();
    }

    public PaymentResponse markPaid(Long id) {
        Payment p = paymentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Payment", id));
        if (p.getStatus() != PaymentStatus.UNPAID && p.getStatus() != PaymentStatus.LATE) {
            throw new BusinessRuleException("Payment " + id + " is " + p.getStatus() + " and cannot be paid");
        }
        p.setStatus(PaymentStatus.PAID);
        p.setPaidAt(Instant.now(clock));
        return PaymentResponse.from(p);
    }

    /** UNPAID installments past their due date become LATE, and an event is published for each. */
    public int flagLatePayments() {
        LocalDate today = LocalDate.now(clock);
        List<Payment> overdue = paymentRepository.findByStatusAndDueDateBefore(PaymentStatus.UNPAID, today);
        for (Payment p : overdue) {
            p.setStatus(PaymentStatus.LATE);
            eventPublisher.publish(RoutingKeys.PAYMENT_LATE, new PaymentLate(p.getId(), p.getContract().getId(),
                    p.getStudentId(), p.getPeriod(), p.getAmount(), p.getDueDate(), Instant.now(clock)));
        }
        if (!overdue.isEmpty()) {
            log.info("{} payment(s) flagged as LATE", overdue.size());
        }
        return overdue.size();
    }
}
