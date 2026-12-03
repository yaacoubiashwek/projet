package tn.esprit.smartcampus.residence.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.smartcampus.residence.entity.Enums.RoomStatus;
import tn.esprit.smartcampus.residence.entity.Enums.RoomType;
import tn.esprit.smartcampus.residence.entity.Room;

import java.util.List;

public interface RoomRepository extends JpaRepository<Room, Long> {

    /** Every filter is optional: a null parameter is ignored. */
    @Query("""
            select r from Room r join fetch r.building b
            where (:buildingId is null or b.id = :buildingId)
              and (:type is null or r.type = :type)
              and (:status is null or r.status = :status)
            order by b.name, r.number
            """)
    List<Room> search(@Param("buildingId") Long buildingId,
                      @Param("type") RoomType type,
                      @Param("status") RoomStatus status);

    boolean existsByBuildingIdAndNumberIgnoreCase(Long buildingId, String number);

    boolean existsByBuildingId(Long buildingId);
}
