package tn.esprit.smartcampus.residence.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.smartcampus.residence.entity.Contract;
import tn.esprit.smartcampus.residence.entity.Enums.ContractStatus;

import java.time.LocalDate;
import java.util.List;

public interface ContractRepository extends JpaRepository<Contract, Long> {

    List<Contract> findByStudentIdOrderByCreatedAtDesc(String studentId);

    List<Contract> findByStatusOrderByCreatedAtDesc(ContractStatus status);

    List<Contract> findAllByOrderByCreatedAtDesc();

    boolean existsByStudentIdAndRoomIdAndStatus(String studentId, Long roomId, ContractStatus status);

    List<Contract> findByStatusAndEndDateBefore(ContractStatus status, LocalDate date);
}
