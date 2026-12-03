package tn.esprit.smartcampus.residence.exception;

/** A request that is well-formed but breaks a business rule. Mapped to HTTP 409 Conflict. */
public class BusinessRuleException extends RuntimeException {

    public BusinessRuleException(String message) {
        super(message);
    }
}
