package tn.esprit.smartcampus.residence.messaging;

/**
 * Routing keys used on the topic exchange. Other services subscribe with patterns, e.g.
 * "residence.#" (everything) or "residence.payment.*" (payments only).
 */
public final class RoutingKeys {

    private RoutingKeys() {
    }

    public static final String RESERVATION_APPROVED = "residence.reservation.approved";
    public static final String RESERVATION_REJECTED = "residence.reservation.rejected";
    public static final String CONTRACT_CLOSED = "residence.contract.closed";
    public static final String PAYMENT_LATE = "residence.payment.late";
    public static final String MAINTENANCE_CREATED = "residence.maintenance.created";
    public static final String MAINTENANCE_UPDATED = "residence.maintenance.updated";
}
