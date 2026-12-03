package tn.esprit.smartcampus.residence.unit;

import org.junit.jupiter.api.Test;
import tn.esprit.smartcampus.residence.entity.Contract;
import tn.esprit.smartcampus.residence.entity.Enums.RoomStatus;
import tn.esprit.smartcampus.residence.entity.Payment;
import tn.esprit.smartcampus.residence.entity.Room;
import tn.esprit.smartcampus.residence.service.PaymentScheduleGenerator;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DomainRulesTest {

    @Test
    void roomStatusFollowsOccupancyAndMaintenance() {
        Room room = new Room();
        room.setNumber("A102");
        room.setCapacity(2);
        room.refreshStatus();
        assertThat(room.getStatus()).isEqualTo(RoomStatus.AVAILABLE);

        room.addOccupant();
        assertThat(room.getStatus()).isEqualTo(RoomStatus.AVAILABLE);
        room.addOccupant();
        assertThat(room.getStatus()).isEqualTo(RoomStatus.FULL);
        assertThatThrownBy(room::addOccupant).isInstanceOf(IllegalStateException.class);

        room.removeOccupant();
        room.setUnderMaintenance(true);
        room.refreshStatus();
        assertThat(room.getStatus()).isEqualTo(RoomStatus.MAINTENANCE);
        assertThat(room.hasFreeBed()).isFalse();
    }

    @Test
    void paymentScheduleHasOneInstallmentPerMonth() {
        Contract c = new Contract();
        c.setStudentId("s-1");
        c.setStartDate(LocalDate.of(2026, 9, 15));
        c.setEndDate(LocalDate.of(2027, 6, 30));
        c.setMonthlyRent(new BigDecimal("120.00"));

        List<Payment> payments = new PaymentScheduleGenerator(5).generate(c);

        assertThat(payments).hasSize(10);                        // Sep 2026 .. Jun 2027
        assertThat(payments.get(0).getPeriod()).isEqualTo("2026-09");
        // first due date can't be before the contract starts
        assertThat(payments.get(0).getDueDate()).isEqualTo(LocalDate.of(2026, 9, 15));
        assertThat(payments.get(1).getDueDate()).isEqualTo(LocalDate.of(2026, 10, 5));
        assertThat(payments.get(9).getPeriod()).isEqualTo("2027-06");
        assertThat(payments).allSatisfy(p -> assertThat(p.getAmount()).isEqualByComparingTo("120.00"));
    }
}
