package tn.esprit.smartcampus.residence.client;

/** What this service expects from the user service's GET /api/users/{id}. */
public record StudentDto(String id, String username, String email, boolean active, String role) {
}
