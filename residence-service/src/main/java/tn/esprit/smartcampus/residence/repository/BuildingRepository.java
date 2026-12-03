package tn.esprit.smartcampus.residence.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.smartcampus.residence.entity.Building;

public interface BuildingRepository extends JpaRepository<Building, Long> {

    boolean existsByNameIgnoreCase(String name);
}
