package com.ecommerce.notification.service;

import com.ecommerce.notification.event.OrderCreatedEvent;
import com.ecommerce.notification.model.NotificationRecord;
import com.ecommerce.notification.repository.NotificationRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @KafkaListener(
            topics = "${app.kafka.topics.order-created:order-created}",
            groupId = "${spring.kafka.consumer.group-id:notification-service-group}"
    )
    @Transactional
    public void handleOrderCreated(OrderCreatedEvent event) {
        if (event == null || event.getEventId() == null || event.getEventId().isBlank()
                || event.getOrderId() == null || event.getCustomerId() == null || event.getTotalAmount() == null) {
            log.warn("Ignoring malformed OrderCreatedEvent with missing required fields: {}", event);
            return;
        }

        if (notificationRepository.existsByEventId(event.getEventId())) {
            log.info("Duplicate OrderCreatedEvent ignored (idempotent): eventId={} orderId={}",
                    event.getEventId(), event.getOrderId());
            return;
        }

        NotificationRecord record = new NotificationRecord();
        record.setEventId(event.getEventId());
        record.setOrderId(event.getOrderId());
        record.setCustomerId(event.getCustomerId());
        record.setTotalAmount(event.getTotalAmount());
        record.setMessage("Order #" + event.getOrderId() + " confirmed for total $" + event.getTotalAmount());
        record.setStatus("PROCESSED");

        notificationRepository.save(record);
        log.info("Notification processed for orderId={} customerId={} eventId={}",
                event.getOrderId(), event.getCustomerId(), event.getEventId());
    }

    @Transactional(readOnly = true)
    public List<NotificationRecord> getNotificationsForCustomer(Long customerId) {
        return notificationRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);
    }

    @Transactional(readOnly = true)
    public List<NotificationRecord> getAllNotifications() {
        return notificationRepository.findAllByOrderByCreatedAtDesc();
    }
}
