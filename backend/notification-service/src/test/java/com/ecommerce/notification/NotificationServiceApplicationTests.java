package com.ecommerce.notification;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.ecommerce.notification.event.OrderCreatedEvent;
import com.ecommerce.notification.model.NotificationRecord;
import com.ecommerce.notification.repository.NotificationRepository;
import com.ecommerce.notification.service.NotificationService;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class NotificationServiceApplicationTests {

    @Mock
    private NotificationRepository notificationRepository;

    @InjectMocks
    private NotificationService notificationService;

    @Test
    void handleOrderCreatedPersistsNotificationRecord() {
        OrderCreatedEvent event = new OrderCreatedEvent();
        event.setEventId("evt-123");
        event.setOrderId(10L);
        event.setCustomerId(5L);
        event.setTotalAmount(new BigDecimal("99.50"));
        event.setCreatedAt(OffsetDateTime.now());

        when(notificationRepository.existsByEventId("evt-123")).thenReturn(false);

        notificationService.handleOrderCreated(event);

        verify(notificationRepository).save(any(NotificationRecord.class));
    }

    @Test
    void handleOrderCreatedIgnoresDuplicateEventIdempotently() {
        OrderCreatedEvent event = new OrderCreatedEvent();
        event.setEventId("evt-dup");
        event.setOrderId(10L);
        event.setCustomerId(5L);
        event.setTotalAmount(new BigDecimal("99.50"));

        when(notificationRepository.existsByEventId("evt-dup")).thenReturn(true);

        notificationService.handleOrderCreated(event);

        verify(notificationRepository, never()).save(any());
    }

    @Test
    void handleOrderCreatedSafelyIgnoresMalformedEvent() {
        OrderCreatedEvent malformed = new OrderCreatedEvent();
        malformed.setEventId(null);

        notificationService.handleOrderCreated(malformed);

        verify(notificationRepository, never()).existsByEventId(any());
        verify(notificationRepository, never()).save(any());
    }
}
