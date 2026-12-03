package tn.esprit.smartcampus.residence.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class AppConfig {

    /** Injected instead of calling LocalDate.now() directly, so date-based rules can be tested. */
    @Bean
    public Clock clock() {
        return Clock.systemDefaultZone();
    }

    /** Swagger UI with an "Authorize" button: paste a Keycloak access token to call secured endpoints. */
    @Bean
    public OpenAPI residenceOpenApi() {
        String scheme = "keycloak-jwt";
        return new OpenAPI()
                .info(new Info()
                        .title("SmartCampus - Residence Service API")
                        .version("1.0.0")
                        .description("Rooms, reservations, contracts, rent payments and maintenance requests "
                                + "of the university residence. Roles: STUDENT, MANAGER, ADMIN (Keycloak)."))
                .addSecurityItem(new SecurityRequirement().addList(scheme))
                .components(new Components().addSecuritySchemes(scheme, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")));
    }
}
