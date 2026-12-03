package tn.esprit.smartcampus.residence.client;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tn.esprit.smartcampus.residence.exception.BusinessRuleException;
import tn.esprit.smartcampus.residence.security.CurrentUser;

/**
 * Before accepting a reservation, asks the user service (via OpenFeign) whether the student exists
 * and is active.
 * <p>
 * Controlled by {@code residence.student-check.enabled}. It is off by default because this repository
 * only contains the residence module; turn it on when the team's user-service is registered in Eureka.
 * If the user service is down, the reservation is accepted in degraded mode (the JWT already proves
 * the caller is an authenticated STUDENT) and a warning is logged.
 */
@Slf4j
@Component
public class StudentVerifier {

    private final UserServiceClient userServiceClient;
    private final boolean enabled;

    public StudentVerifier(UserServiceClient userServiceClient,
                           @Value("${residence.student-check.enabled:false}") boolean enabled) {
        this.userServiceClient = userServiceClient;
        this.enabled = enabled;
    }

    public void verify(CurrentUser user) {
        if (!enabled) {
            return;
        }
        StudentDto student;
        try {
            student = userServiceClient.getUser("Bearer " + user.token(), user.id());
        } catch (UserServiceClientFallbackFactory.StudentNotFound ex) {
            throw new BusinessRuleException(ex.getMessage());
        }
        if (student == null) {
            log.warn("Accepting reservation for {} without user-service verification (degraded mode)",
                    user.username());
            return;
        }
        if (!student.active()) {
            throw new BusinessRuleException("Student account " + user.username() + " is not active");
        }
    }
}
