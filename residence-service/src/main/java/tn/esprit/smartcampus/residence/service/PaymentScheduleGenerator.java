package tn.esprit.smartcampus.residence.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tn.esprit.smartcampus.residence.entity.Contract;
import tn.esprit.smartcampus.residence.entity.Payment;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

/**
 * Builds one installment per month covered by the contract (start month to end month, inclusive).
 * Each installment is due on a fixed day of its month, but never before the contract starts.
 */
@Component
public class PaymentScheduleGenerator {

    private final int dueDay;

    public PaymentScheduleGenerator(@Value("${residence.payments.due-day:5}") int dueDay) {
        if (dueDay < 1 || dueDay > 28) {
            throw new IllegalArgumentException("residence.payments.due-day must be between 1 and 28");
        }
        this.dueDay = dueDay;
    }

    public List<Payment> generate(Contract contract) {
        List<Payment> payments = new ArrayList<>();
        YearMonth month = YearMonth.from(contract.getStartDate());
        YearMonth last = YearMonth.from(contract.getEndDate());
        while (!month.isAfter(last)) {
            LocalDate due = month.atDay(dueDay);
            if (due.isBefore(contract.getStartDate())) {
                due = contract.getStartDate();
            }
            Payment p = new Payment();
            p.setContract(contract);
            p.setStudentId(contract.getStudentId());
            p.setPeriod(month.toString());
            p.setAmount(contract.getMonthlyRent());
            p.setDueDate(due);
            payments.add(p);
            month = month.plusMonths(1);
        }
        return payments;
    }
}
