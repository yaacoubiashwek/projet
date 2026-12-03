package tn.esprit.smartcampus.residence.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.smartcampus.residence.entity.Enums.PaymentStatus;
import tn.esprit.smartcampus.residence.entity.Payment;

import java.time.LocalDate;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByStudentIdOrderByDueDateAsc(String studentId);

    List<Payment> findByStatusOrderByDueDateAsc(PaymentStatus status);

    List<Payment> findAllByOrderByDueDateAsc();

    List<Payment> findByContractIdOrderByDueDateAsc(Long contractId);

    List<Payment> findByStatusAndDueDateBefore(PaymentStatus status, LocalDate date);
}
