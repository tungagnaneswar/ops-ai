package com.ecommerce.notification.controller;

import com.ecommerce.notification.model.NotificationRecord;
import com.ecommerce.notification.service.NotificationService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<List<NotificationRecord>> getNotifications(
            @RequestHeader(value = "X-User-Id", required = false) Long customerId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        if (roles != null && roles.contains("ROLE_ADMIN")) {
            return ResponseEntity.ok(notificationService.getAllNotifications());
        }
        if (customerId != null) {
            return ResponseEntity.ok(notificationService.getNotificationsForCustomer(customerId));
        }
        return ResponseEntity.ok(notificationService.getAllNotifications());
    }
}
