package tn.esprit.smartcampus.residence.security;

/** Keycloak realm roles used by this service, plus ready-made @PreAuthorize expressions. */
public final class Roles {

    private Roles() {
    }

    public static final String STUDENT = "STUDENT";
    public static final String MANAGER = "MANAGER";
    public static final String ADMIN = "ADMIN";

    public static final String IS_STUDENT = "hasRole('STUDENT')";
    public static final String IS_STAFF = "hasAnyRole('MANAGER','ADMIN')";
    public static final String IS_STUDENT_OR_STAFF = "hasAnyRole('STUDENT','MANAGER','ADMIN')";
}
