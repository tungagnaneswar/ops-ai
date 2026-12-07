package com.ecommerce.order.controller;

import com.ecommerce.order.dto.CreateOrderRequest;
import com.ecommerce.order.dto.OrderResponse;
import com.ecommerce.order.service.OrderService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            @RequestHeader(value = "X-User-Id", defaultValue = "1") Long customerId,
            @RequestHeader(value = "X-Username", defaultValue = "customer") String customerUsername,
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @Valid @RequestBody CreateOrderRequest request) {
        OrderResponse created = orderService.placeOrder(customerId, customerUsername, authorizationHeader, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<List<OrderResponse>> getOrders(
            @RequestHeader(value = "X-User-Id", required = false) Long customerId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        if (roles != null && roles.contains("ROLE_ADMIN")) {
            return ResponseEntity.ok(orderService.getAllOrders());
        }
        if (customerId != null) {
            return ResponseEntity.ok(orderService.getOrdersForCustomer(customerId));
        }
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getOrderById(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Id", required = false) Long customerId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        boolean isAdmin = roles != null && roles.contains("ROLE_ADMIN");
        return ResponseEntity.ok(orderService.getOrderById(id, customerId, isAdmin));
    }
}
