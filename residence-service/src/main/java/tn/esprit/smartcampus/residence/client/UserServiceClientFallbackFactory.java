package tn.esprit.smartcampus.residence.client;

import feign.FeignException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

/**
 * Circuit-breaker fallback (Resilience4j). Distinguishes two cases:
 * <ul>
 *   <li>the user service answered 404 -> the student really does not exist -> {@link StudentNotFound}</li>
 *   <li>the user service is down / slow / unknown to Eureka -> return null = "could not verify"</li>
 * </ul>
 */
@Slf4j
@Component
public class UserServiceClientFallbackFactory implements FallbackFactory<UserServiceClient> {

    @Override
    public UserServiceClient create(Throwable cause) {
        return (token, id) -> {
            if (cause instanceof FeignException.NotFound) {
                throw new StudentNotFound(id);
            }
            log.warn("user-service unavailable, cannot verify student {}: {}", id, cause.toString());
            return null;
        };
    }

    public static class StudentNotFound extends RuntimeException {
        public StudentNotFound(String id) {
            super("Student " + id + " is unknown to the user service");
        }
    }
}
