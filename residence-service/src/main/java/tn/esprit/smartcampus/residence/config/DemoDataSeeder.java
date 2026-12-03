package tn.esprit.smartcampus.residence.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.smartcampus.residence.entity.Building;
import tn.esprit.smartcampus.residence.entity.Enums.RoomType;
import tn.esprit.smartcampus.residence.entity.Room;
import tn.esprit.smartcampus.residence.repository.BuildingRepository;
import tn.esprit.smartcampus.residence.repository.RoomRepository;

import java.math.BigDecimal;

/** Inserts a few buildings and rooms on an empty database so the API can be demoed right away. */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "residence.demo-data", havingValue = "true")
public class DemoDataSeeder implements CommandLineRunner {

    private final BuildingRepository buildingRepository;
    private final RoomRepository roomRepository;

    @Override
    @Transactional
    public void run(String... args) {
        if (buildingRepository.count() > 0) {
            return;
        }
        Building a = buildingRepository.save(new Building("Bloc A", "Campus Nord", "Residence for boys"));
        Building b = buildingRepository.save(new Building("Bloc B", "Campus Nord", "Residence for girls"));

        room(a, "A101", 1, RoomType.SINGLE, 1, "180.00");
        room(a, "A102", 1, RoomType.DOUBLE, 2, "120.00");
        room(a, "A201", 2, RoomType.TRIPLE, 3, "90.00");
        room(b, "B101", 1, RoomType.SINGLE, 1, "180.00");
        room(b, "B102", 1, RoomType.DOUBLE, 2, "120.00");
        log.info("Demo data inserted: 2 buildings, 5 rooms");
    }

    private void room(Building building, String number, int floor, RoomType type, int capacity, String price) {
        Room r = new Room();
        r.setBuilding(building);
        r.setNumber(number);
        r.setFloor(floor);
        r.setType(type);
        r.setCapacity(capacity);
        r.setMonthlyPrice(new BigDecimal(price));
        r.refreshStatus();
        roomRepository.save(r);
    }
}
