package tn.esprit.smartcampus.residence.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.smartcampus.residence.dto.BuildingRequest;
import tn.esprit.smartcampus.residence.dto.BuildingResponse;
import tn.esprit.smartcampus.residence.entity.Building;
import tn.esprit.smartcampus.residence.exception.BusinessRuleException;
import tn.esprit.smartcampus.residence.exception.ResourceNotFoundException;
import tn.esprit.smartcampus.residence.repository.BuildingRepository;
import tn.esprit.smartcampus.residence.repository.RoomRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BuildingService {

    private final BuildingRepository buildingRepository;
    private final RoomRepository roomRepository;

    @Transactional(readOnly = true)
    public List<BuildingResponse> findAll() {
        return buildingRepository.findAll().stream().map(BuildingResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public BuildingResponse findById(Long id) {
        return BuildingResponse.from(getEntity(id));
    }

    public BuildingResponse create(BuildingRequest req) {
        if (buildingRepository.existsByNameIgnoreCase(req.name().trim())) {
            throw new BusinessRuleException("A building named '" + req.name() + "' already exists");
        }
        return BuildingResponse.from(buildingRepository.save(
                new Building(req.name().trim(), req.address(), req.description())));
    }

    public BuildingResponse update(Long id, BuildingRequest req) {
        Building b = getEntity(id);
        String name = req.name().trim();
        if (!b.getName().equalsIgnoreCase(name) && buildingRepository.existsByNameIgnoreCase(name)) {
            throw new BusinessRuleException("A building named '" + name + "' already exists");
        }
        b.setName(name);
        b.setAddress(req.address());
        b.setDescription(req.description());
        return BuildingResponse.from(b);
    }

    public void delete(Long id) {
        Building b = getEntity(id);
        if (roomRepository.existsByBuildingId(id)) {
            throw new BusinessRuleException("Cannot delete a building that still has rooms");
        }
        buildingRepository.delete(b);
    }

    Building getEntity(Long id) {
        return buildingRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Building", id));
    }
}
