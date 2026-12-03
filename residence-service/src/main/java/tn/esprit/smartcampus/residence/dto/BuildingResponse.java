package tn.esprit.smartcampus.residence.dto;

import tn.esprit.smartcampus.residence.entity.Building;

public record BuildingResponse(Long id, String name, String address, String description) {

    public static BuildingResponse from(Building b) {
        return new BuildingResponse(b.getId(), b.getName(), b.getAddress(), b.getDescription());
    }
}
