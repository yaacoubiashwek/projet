package tn.esprit.smartcampus.residence.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Topology: one durable topic exchange owned by this service. A durable "notifications" queue is bound
 * to every residence event so messages can be seen (and consumed later by a notification service)
 * in the RabbitMQ management UI.
 */
@Configuration
public class RabbitConfig {

    @Bean
    public TopicExchange residenceExchange(@Value("${residence.messaging.exchange}") String name) {
        return new TopicExchange(name, true, false);
    }

    @Bean
    public Queue residenceNotificationsQueue(@Value("${residence.messaging.notifications-queue}") String name) {
        return QueueBuilder.durable(name).build();
    }

    @Bean
    public Binding residenceNotificationsBinding(Queue residenceNotificationsQueue, TopicExchange residenceExchange) {
        return BindingBuilder.bind(residenceNotificationsQueue).to(residenceExchange).with("residence.#");
    }

    /** Send payloads as JSON instead of Java serialization, so any language can consume them. */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
