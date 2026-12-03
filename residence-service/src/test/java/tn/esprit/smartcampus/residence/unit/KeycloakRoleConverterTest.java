package tn.esprit.smartcampus.residence.unit;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import tn.esprit.smartcampus.residence.security.KeycloakRoleConverter;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class KeycloakRoleConverterTest {

    @Test
    void realmRolesBecomeSpringRoles() {
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "RS256")
                .subject("8f1c-uuid")
                .claim("preferred_username", "student1")
                .claim("realm_access", Map.of("roles", List.of("STUDENT", "offline_access")))
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .build();

        var auth = new KeycloakRoleConverter().convert(jwt);

        assertThat(auth.getName()).isEqualTo("student1");
        assertThat(auth.getAuthorities()).extracting(GrantedAuthority::getAuthority)
                .containsExactlyInAnyOrder("ROLE_STUDENT", "ROLE_OFFLINE_ACCESS");
    }

    @Test
    void tokenWithoutRealmRolesHasNoAuthorities() {
        Jwt jwt = Jwt.withTokenValue("token").header("alg", "RS256").subject("x")
                .issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(300)).build();

        assertThat(new KeycloakRoleConverter().convert(jwt).getAuthorities()).isEmpty();
    }
}
