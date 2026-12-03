package tn.esprit.smartcampus.residence.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

/**
 * Synchronous call to the user-management microservice (another SmartCampus module).
 * "name" is the Eureka service id: Feign + Spring Cloud LoadBalancer resolve the real address,
 * so no host/port is hard-coded. The caller's JWT is forwarded so that service can authorize us.
 */
@FeignClient(name = "${residence.student-check.service-id:user-service}",
        fallbackFactory = UserServiceClientFallbackFactory.class)
public interface UserServiceClient {

    @GetMapping("/api/users/{id}")
    StudentDto getUser(@RequestHeader("Authorization") String bearerToken, @PathVariable("id") String id);
}
