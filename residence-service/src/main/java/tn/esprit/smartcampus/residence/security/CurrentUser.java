package tn.esprit.smartcampus.residence.security;

import java.util.Set;

/**
 * The authenticated caller, extracted from the Keycloak JWT.
 *
 * @param id       Keycloak user id ("sub" claim) - stable, used as the foreign key in this service
 * @param username "preferred_username" claim - for display only
 * @param roles    realm roles (STUDENT, MANAGER, ADMIN)
 * @param token    raw JWT, forwarded on inter-service calls
 */
public record CurrentUser(String id, String username, Set<String> roles, String token) {

    public boolean isStaff() {
        return roles.contains(Roles.MANAGER) || roles.contains(Roles.ADMIN);
    }
}
