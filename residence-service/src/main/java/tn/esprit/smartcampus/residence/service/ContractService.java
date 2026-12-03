package tn.esprit.smartcampus.residence.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.smartcampus.residence.dto.ContractResponse;
import tn.esprit.smartcampus.residence.dto.PaymentResponse;
import tn.esprit.smartcampus.residence.entity.Contract;
import tn.esprit.smartcampus.residence.entity.Enums.ContractStatus;
import tn.esprit.smartcampus.residence.entity.Enums.PaymentStatus;
import tn.esprit.smartcampus.residence.entity.Enums.ReservationStatus;
import tn.esprit.smartcampus.residence.entity.Reservation;
import tn.esprit.smartcampus.residence.exception.BusinessRuleException;
import tn.esprit.smartcampus.residence.exception.ResourceNotFoundException;
import tn.esprit.smartcampus.residence.messaging.ResidenceEventPublisher;
import tn.esprit.smartcampus.residence.messaging.ResidenceEvents.ContractClosed;
import tn.esprit.smartcampus.residence.messaging.RoutingKeys;
import tn.esprit.smartcampus.residence.repository.ContractRepository;
import tn.esprit.smartcampus.residence.repository.PaymentRepository;
import tn.esprit.smartcampus.residence.security.CurrentUser;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ContractService {

    private final ContractRepository contractRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentScheduleGenerator scheduleGenerator;
    private final ResidenceEventPublisher eventPublisher;
    private final Clock clock;

    /** Called when a reservation is approved: creates the contract and its monthly payment schedule. */
    Contract createFor(Reservation reservation) {
        Contract c = new Contract();
        c.setReservation(reservation);
        c.setStudentId(reservation.getStudentId());
        c.setStudentUsername(reservation.getStudentUsername());
        c.setRoom(reservation.getRoom());
        c.setStartDate(reservation.getStartDate());
        c.setEndDate(reservation.getEndDate());
        c.setMonthlyRent(reservation.getRoom().getMonthlyPrice());
        c = contractRepository.save(c);
        paymentRepository.saveAll(scheduleGenerator.generate(c));
        return c;
    }

    @Transactional(readOnly = true)
    public List<ContractResponse> findMine(CurrentUser student) {
        return contractRepository.findByStudentIdOrderByCreatedAtDesc(student.id()).stream()
                .map(ContractResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ContractResponse> findAll(ContractStatus status) {
        List<Contract> list = status == null
                ? contractRepository.findAllByOrderByCreatedAtDesc()
                : contractRepository.findByStatusOrderByCreatedAtDesc(status);
        return list.stream().map(ContractResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ContractResponse findById(Long id, CurrentUser user) {
        Contract c = getEntity(id);
        ReservationService.checkOwnerOrStaff(c.getStudentId(), user);
        return ContractResponse.from(c);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> findPayments(Long contractId, CurrentUser user) {
        Contract c = getEntity(contractId);
        ReservationService.checkOwnerOrStaff(c.getStudentId(), user);
        return paymentRepository.findByContractIdOrderByDueDateAsc(contractId).stream()
                .map(PaymentResponse::from).toList();
    }

    /** Early end of a contract (the student leaves): frees the bed and cancels future installments. */
    public ContractResponse terminate(Long id) {
        Contract c = getEntity(id);
        if (c.getStatus() != ContractStatus.ACTIVE) {
            throw new BusinessRuleException("Contract " + id + " is already " + c.getStatus());
        }
        close(c, ContractStatus.TERMINATED);
        return ContractResponse.from(c);
    }

    /** Daily job (see ResidenceScheduler): contracts whose end date has passed become EXPIRED. */
    public int expireFinishedContracts() {
        LocalDate today = LocalDate.now(clock);
        List<Contract> finished = contractRepository.findByStatusAndEndDateBefore(ContractStatus.ACTIVE, today);
        finished.forEach(c -> close(c, ContractStatus.EXPIRED));
        return finished.size();
    }

    private void close(Contract c, ContractStatus finalStatus) {
        LocalDate today = LocalDate.now(clock);
        c.setStatus(finalStatus);
        c.setClosedAt(Instant.now(clock));
        c.getRoom().removeOccupant();
        c.getReservation().setStatus(ReservationStatus.COMPLETED);
        // Installments not yet due are no longer owed; overdue ones stay (the debt remains).
        paymentRepository.findByContractIdOrderByDueDateAsc(c.getId()).stream()
                .filter(p -> p.getStatus() == PaymentStatus.UNPAID && p.getDueDate().isAfter(today))
                .forEach(p -> p.setStatus(PaymentStatus.CANCELLED));
        eventPublisher.publish(RoutingKeys.CONTRACT_CLOSED,
                new ContractClosed(c.getId(), c.getStudentId(), c.getRoom().getId(), finalStatus.name(),
                        Instant.now(clock)));
        log.info("Contract {} closed as {}", c.getId(), finalStatus);
    }

    private Contract getEntity(Long id) {
        return contractRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Contract", id));
    }
}
