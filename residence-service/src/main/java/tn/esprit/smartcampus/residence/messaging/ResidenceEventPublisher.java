package tn.esprit.smartcampus.residence.messaging;

import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Publishes domain events to RabbitMQ.
 * <ul>
 *   <li>Events are sent only AFTER the database transaction commits, so consumers never hear about
 *       something that was rolled back.</li>
 *   <li>If the broker is down, the error is logged and the business operation still succeeds
 *       (notifications are not critical for the residence workflow).</li>
 * </ul>
 */
@Slf4j
@Component
public class ResidenceEventPublisher {

    private final RabbitTemplate rabbitTemplate;
    private final String exchange;

    public ResidenceEventPublisher(RabbitTemplate rabbitTemplate,
                                   @Value("${residence.messaging.exchange}") String exchange) {
        this.rabbitTemplate = rabbitTemplate;
        this.exchange = exchange;
    }

    public void publish(String routingKey, Object event) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    send(routingKey, event);
                }
            });
        } else {
            send(routingKey, event);
        }
    }

    private void send(String routingKey, Object event) {
        try {
            rabbitTemplate.convertAndSend(exchange, routingKey, event);
            log.info("Published {} -> {}", routingKey, event);
        } catch (AmqpException ex) {
            log.warn("Could not publish {} (broker unavailable?): {}", routingKey, ex.getMessage());
        }
    }
}
