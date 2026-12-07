package com.ecommerce.order.event;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public class OrderCreatedEvent {

    private String eventId;
    private Long orderId;
    private Long customerId;
    private BigDecimal totalAmount;
    private OffsetDateTime createdAt;

    public OrderCreatedEvent() {
    }

    public OrderCreatedEvent(String eventId, Long orderId, Long customerId, BigDecimal totalAmount, OffsetDateTime createdAt) {
        this.eventId = eventId;
        this.orderId = orderId;
        this.customerId = customerId;
        this.totalAmount = totalAmount;
        this.createdAt = createdAt;
    }

    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }

    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }

    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}
