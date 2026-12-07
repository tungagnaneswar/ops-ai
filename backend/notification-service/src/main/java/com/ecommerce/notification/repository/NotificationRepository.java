package com.ecommerce.notification.repository;

import com.ecommerce.notification.model.NotificationRecord;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<NotificationRecord, Long> {
    boolean existsByEventId(String eventId);
    List<NotificationRecord> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<NotificationRecord> findAllByOrderByCreatedAtDesc();
}
