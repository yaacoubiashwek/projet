package tn.esprit.smartcampus.residence;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.JwtRequestPostProcessor;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tn.esprit.smartcampus.residence.entity.Building;
import tn.esprit.smartcampus.residence.entity.Enums.RoomType;
import tn.esprit.smartcampus.residence.entity.Room;
import tn.esprit.smartcampus.residence.messaging.ResidenceEventPublisher;
import tn.esprit.smartcampus.residence.messaging.RoutingKeys;
import tn.esprit.smartcampus.residence.repository.BuildingRepository;
import tn.esprit.smartcampus.residence.repository.RoomRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end tests of the REST API with an in-memory database. Keycloak tokens are simulated with
 * Spring Security's jwt() helper; RabbitMQ is replaced by a mock publisher.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ResidenceApiIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    BuildingRepository buildingRepository;
    @Autowired
    RoomRepository roomRepository;
    @MockBean
    ResidenceEventPublisher eventPublisher;

    Room doubleRoom;
    String studentId;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        Building b = buildingRepository.save(new Building("Bloc " + suffix, "Campus", null));
        Room r = new Room();
        r.setBuilding(b);
        r.setNumber("R1");
        r.setFloor(1);
        r.setType(RoomType.DOUBLE);
        r.setCapacity(2);
        r.setMonthlyPrice(new BigDecimal("120.00"));
        r.refreshStatus();
        doubleRoom = roomRepository.save(r);
        studentId = "student-" + suffix;
    }

    // ---------------------------------------------------------------- security

    @Test
    void requestWithoutTokenIsRejected() throws Exception {
        mvc.perform(get("/api/residence/rooms")).andExpect(status().isUnauthorized());
    }

    @Test
    void studentCanBrowseRoomsButCannotCreateThem() throws Exception {
        mvc.perform(get("/api/residence/rooms").with(student(studentId)))
                .andExpect(status().isOk());

        mvc.perform(post("/api/residence/rooms").with(student(studentId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("buildingId", 1, "number", "X1", "floor", 0,
                                "type", "SINGLE", "capacity", 1, "monthlyPrice", 100))))
                .andExpect(status().isForbidden());
    }

    @Test
    void managerCannotCreateReservationsForStudents() throws Exception {
        mvc.perform(post("/api/residence/reservations").with(manager())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reservationBody(doubleRoom.getId())))
                .andExpect(status().isForbidden());
    }

    // ---------------------------------------------------------------- validation

    @Test
    void invalidReservationReturns400WithFieldErrors() throws Exception {
        String body = json.writeValueAsString(Map.of(
                "roomId", doubleRoom.getId(),
                "startDate", LocalDate.now().plusDays(10).toString(),
                "endDate", LocalDate.now().plusDays(5).toString()));
        mvc.perform(post("/api/residence/reservations").with(student(studentId))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.periodValid").exists());
    }

    // ---------------------------------------------------------------- full workflow

    @Test
    void reservationApprovalCreatesContractPaymentsAndFillsTheBed() throws Exception {
        // 1. student requests a bed
        JsonNode created = readJson(mvc.perform(post("/api/residence/reservations").with(student(studentId))
                        .contentType(MediaType.APPLICATION_JSON).content(reservationBody(doubleRoom.getId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.studentId").value(studentId))
                .andReturn().getResponse().getContentAsString());
        long reservationId = created.get("id").asLong();

        // 2. only one active reservation per student
        mvc.perform(post("/api/residence/reservations").with(student(studentId))
                        .contentType(MediaType.APPLICATION_JSON).content(reservationBody(doubleRoom.getId())))
                .andExpect(status().isConflict());

        // 3. another student cannot read it
        mvc.perform(get("/api/residence/reservations/" + reservationId).with(student("someone-else")))
                .andExpect(status().isForbidden());

        // 4. manager approves
        mvc.perform(patch("/api/residence/reservations/" + reservationId + "/approve").with(manager())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"note\":\"Welcome\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.decidedBy").value("manager1"));
        verify(eventPublisher).publish(eq(RoutingKeys.RESERVATION_APPROVED), any());

        // 5. the room now has one occupant, one free bed
        mvc.perform(get("/api/residence/rooms/" + doubleRoom.getId()).with(student(studentId)))
                .andExpect(jsonPath("$.occupants").value(1))
                .andExpect(jsonPath("$.freeBeds").value(1))
                .andExpect(jsonPath("$.status").value("AVAILABLE"));

        // 6. contract + monthly payments exist for the student
        JsonNode contracts = readJson(mvc.perform(get("/api/residence/contracts/me").with(student(studentId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("ACTIVE"))
                .andExpect(jsonPath("$[0].monthlyRent").value(120.00))
                .andReturn().getResponse().getContentAsString());
        long contractId = contracts.get(0).get("id").asLong();

        JsonNode payments = readJson(mvc.perform(get("/api/residence/payments/me").with(student(studentId)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        org.assertj.core.api.Assertions.assertThat(payments.size()).isBetween(6, 7);

        // 7. manager records a payment
        long firstPaymentId = payments.get(0).get("id").asLong();
        mvc.perform(patch("/api/residence/payments/" + firstPaymentId + "/pay").with(manager()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"));
        mvc.perform(patch("/api/residence/payments/" + firstPaymentId + "/pay").with(manager()))
                .andExpect(status().isConflict());

        // 8. student reports a problem in their room
        String maintenance = json.writeValueAsString(Map.of("roomId", doubleRoom.getId(), "category", "PLUMBING",
                "priority", "HIGH", "description", "Water leak under the sink"));
        JsonNode m = readJson(mvc.perform(post("/api/residence/maintenance").with(student(studentId))
                        .contentType(MediaType.APPLICATION_JSON).content(maintenance))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andReturn().getResponse().getContentAsString());

        // 9. manager starts a blocking repair -> room goes to MAINTENANCE, then resolves it
        mvc.perform(patch("/api/residence/maintenance/" + m.get("id").asLong() + "/status").with(manager())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\",\"blocksRoom\":true}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/residence/rooms/" + doubleRoom.getId()).with(student(studentId)))
                .andExpect(jsonPath("$.status").value("MAINTENANCE"));
        mvc.perform(patch("/api/residence/maintenance/" + m.get("id").asLong() + "/status").with(manager())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"RESOLVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resolvedAt").exists());
        mvc.perform(get("/api/residence/rooms/" + doubleRoom.getId()).with(student(studentId)))
                .andExpect(jsonPath("$.status").value("AVAILABLE"));

        // 10. terminating the contract frees the bed
        mvc.perform(patch("/api/residence/contracts/" + contractId + "/terminate").with(manager()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("TERMINATED"));
        mvc.perform(get("/api/residence/rooms/" + doubleRoom.getId()).with(student(studentId)))
                .andExpect(jsonPath("$.occupants").value(0));
        mvc.perform(get("/api/residence/reservations/me").with(student(studentId)))
                .andExpect(jsonPath("$[0].status").value("COMPLETED"));
    }

    @Test
    void studentWithoutContractCannotReportMaintenance() throws Exception {
        String body = json.writeValueAsString(Map.of("roomId", doubleRoom.getId(), "category", "OTHER",
                "description", "Broken window in the room"));
        mvc.perform(post("/api/residence/maintenance").with(student(studentId))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
    }

    @Test
    void approvingIntoAFullRoomIsRefused() throws Exception {
        Room single = new Room();
        single.setBuilding(doubleRoom.getBuilding());
        single.setNumber("S1");
        single.setType(RoomType.SINGLE);
        single.setCapacity(1);
        single.setMonthlyPrice(new BigDecimal("180.00"));
        single.refreshStatus();
        single = roomRepository.save(single);

        long first = createReservation("first-" + studentId, single.getId());
        long second = createReservation("second-" + studentId, single.getId());

        mvc.perform(patch("/api/residence/reservations/" + first + "/approve").with(manager()))
                .andExpect(status().isOk());
        mvc.perform(patch("/api/residence/reservations/" + second + "/approve").with(manager()))
                .andExpect(status().isConflict());
        mvc.perform(patch("/api/residence/reservations/" + second + "/reject").with(manager()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));
    }

    @Test
    void unknownRoomReturns404() throws Exception {
        mvc.perform(get("/api/residence/rooms/999999").with(student(studentId)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Room with id 999999 not found"));
    }

    // ---------------------------------------------------------------- helpers

    private long createReservation(String student, long roomId) throws Exception {
        String res = mvc.perform(post("/api/residence/reservations").with(student(student))
                        .contentType(MediaType.APPLICATION_JSON).content(reservationBody(roomId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return readJson(res).get("id").asLong();
    }

    private String reservationBody(long roomId) throws Exception {
        return json.writeValueAsString(Map.of(
                "roomId", roomId,
                "startDate", LocalDate.now().plusDays(1).toString(),
                "endDate", LocalDate.now().plusMonths(6).toString(),
                "note", "First year student"));
    }

    private JsonNode readJson(String s) throws Exception {
        return json.readTree(s);
    }

    private static JwtRequestPostProcessor student(String id) {
        return jwt().jwt(j -> j.subject(id).claim("preferred_username", id))
                .authorities(new SimpleGrantedAuthority("ROLE_STUDENT"));
    }

    private static JwtRequestPostProcessor manager() {
        return jwt().jwt(j -> j.subject("manager-id").claim("preferred_username", "manager1"))
                .authorities(new SimpleGrantedAuthority("ROLE_MANAGER"));
    }
}
