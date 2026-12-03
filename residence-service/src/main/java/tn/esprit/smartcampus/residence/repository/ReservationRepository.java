package tn.esprit.smartcampus.residence.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.smartcampus.residence.entity.Enums.ReservationStatus;
import tn.esprit.smartcampus.residence.entity.Reservation;

import java.util.Collection;
import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    boolean existsByStudentIdAndStatusIn(String studentId, Collection<ReservationStatus> statuses);

    boolean existsByRoomId(Long roomId);

    List<Reservation> findByStudentIdOrderByCreatedAtDesc(String studentId);

    List<Reservation> findByStatusOrderByCreatedAtAsc(ReservationStatus status);

    List<Reservation> findAllByOrderByCreatedAtDesc();
}
