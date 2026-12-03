package tn.esprit.smartcampus.residence.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.smartcampus.residence.entity.Enums.MaintenanceStatus;
import tn.esprit.smartcampus.residence.entity.MaintenanceRequest;

import java.util.List;

public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {

    List<MaintenanceRequest> findByReportedByOrderByCreatedAtDesc(String studentId);

    List<MaintenanceRequest> findByStatusOrderByCreatedAtAsc(MaintenanceStatus status);

    List<MaintenanceRequest> findAllByOrderByCreatedAtDesc();

    boolean existsByRoomIdAndStatusAndBlocksRoomTrueAndIdNot(Long roomId, MaintenanceStatus status, Long excludedId);

    boolean existsByRoomId(Long roomId);
}
