package com.ecommerce.order.service;

import com.ecommerce.order.dto.CreateOrderRequest;
import com.ecommerce.order.dto.OrderItemRequest;
import com.ecommerce.order.dto.OrderResponse;
import com.ecommerce.order.dto.ProductDto;
import com.ecommerce.order.dto.StockActionDto;
import com.ecommerce.order.event.OrderCreatedEvent;
import com.ecommerce.order.exception.OrderNotFoundException;
import com.ecommerce.order.exception.OrderProcessingException;
import com.ecommerce.order.model.Order;
import com.ecommerce.order.model.OrderItem;
import com.ecommerce.order.model.OrderStatus;
import com.ecommerce.order.repository.OrderRepository;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    private final OrderRepository orderRepository;
    private final KafkaTemplate<String, OrderCreatedEvent> kafkaTemplate;
    private final RestClient productClient;
    private final RestClient inventoryClient;
    private final String orderCreatedTopic;

    public OrderService(
            OrderRepository orderRepository,
            KafkaTemplate<String, OrderCreatedEvent> kafkaTemplate,
            RestClient.Builder restClientBuilder,
            @Value("${services.product-url:http://localhost:8082}") String productServiceUrl,
            @Value("${services.inventory-url:http://localhost:8085}") String inventoryServiceUrl,
            @Value("${app.kafka.topics.order-created:order-created}") String orderCreatedTopic) {
        this.orderRepository = orderRepository;
        this.kafkaTemplate = kafkaTemplate;
        this.productClient = restClientBuilder.baseUrl(productServiceUrl).build();
        this.inventoryClient = restClientBuilder.baseUrl(inventoryServiceUrl).build();
        this.orderCreatedTopic = orderCreatedTopic;
    }

    public List<OrderResponse> getOrdersForCustomer(Long customerId) {
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(customerId).stream()
                .map(OrderResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<OrderResponse> getAllOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(OrderResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public OrderResponse getOrderById(Long orderId, Long customerId, boolean isAdmin) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));
        if (!isAdmin && customerId != null && !order.getCustomerId().equals(customerId)) {
            throw new OrderProcessingException(HttpStatus.FORBIDDEN, "Access denied to order " + orderId);
        }
        return OrderResponse.fromEntity(order);
    }

    public OrderResponse placeOrder(Long customerId, String customerUsername, CreateOrderRequest request) {
        return placeOrder(customerId, customerUsername, null, request);
    }

    public OrderResponse placeOrder(
            Long customerId,
            String customerUsername,
            String authorizationHeader,
            CreateOrderRequest request) {
        // Merge duplicate productIds in the same order request so inventory is reserved once per product
        Map<Long, Integer> requestedQuantities = new LinkedHashMap<>();
        for (OrderItemRequest itemReq : request.getItems()) {
            requestedQuantities.merge(itemReq.getProductId(), itemReq.getQuantity(), Integer::sum);
        }

        String orderReference = "ORD-TMP-" + UUID.randomUUID().toString().substring(0, 8);
        List<StockActionDto> reservedItems = new ArrayList<>();

        Order order = new Order();
        order.setCustomerId(customerId);
        order.setCustomerUsername(customerUsername);
        order.setStatus(OrderStatus.CONFIRMED);

        BigDecimal totalAmount = BigDecimal.ZERO;

        try {
            for (Map.Entry<Long, Integer> entry : requestedQuantities.entrySet()) {
                Long productId = entry.getKey();
                int quantity = entry.getValue();

                ProductDto product = fetchProduct(productId);
                if (!product.isAvailable()) {
                    throw new OrderProcessingException(HttpStatus.BAD_REQUEST,
                            "Product '" + product.getName() + "' is currently unavailable");
                }

                reserveInventory(productId, quantity, orderReference, authorizationHeader);
                reservedItems.add(new StockActionDto(productId, quantity, orderReference));

                BigDecimal lineTotal = product.getPrice().multiply(BigDecimal.valueOf(quantity));
                totalAmount = totalAmount.add(lineTotal);

                OrderItem item = new OrderItem();
                item.setProductId(product.getId());
                item.setProductName(product.getName());
                item.setSku(product.getSku());
                item.setQuantity(quantity);
                item.setUnitPrice(product.getPrice());
                item.setLineTotal(lineTotal);
                order.addItem(item);
            }

            order.setTotalAmount(totalAmount);
            Order savedOrder = orderRepository.save(order);

            publishOrderCreatedEvent(savedOrder);
            return OrderResponse.fromEntity(savedOrder);
        } catch (RuntimeException ex) {
            // Compensation: release any stock already reserved before failing the order
            releaseReservedItems(reservedItems, authorizationHeader);
            throw ex;
        }
    }

    private ProductDto fetchProduct(Long productId) {
        try {
            ProductDto product = productClient.get()
                    .uri("/api/v1/products/{id}", productId)
                    .retrieve()
                    .body(ProductDto.class);
            if (product == null) {
                throw new OrderProcessingException(HttpStatus.NOT_FOUND, "Product not found: " + productId);
            }
            return product;
        } catch (HttpClientErrorException.NotFound ex) {
            throw new OrderProcessingException(HttpStatus.NOT_FOUND, "Product not found: " + productId);
        } catch (ResourceAccessException ex) {
            throw new OrderProcessingException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Product service is unavailable or timed out");
        }
    }

    private void reserveInventory(Long productId, int quantity, String orderReference, String authorizationHeader) {
        try {
            RestClient.RequestBodySpec req = inventoryClient.post()
                    .uri("/api/v1/inventory/reserve")
                    .body(new StockActionDto(productId, quantity, orderReference));
            if (authorizationHeader != null && !authorizationHeader.isBlank()) {
                req.header("Authorization", authorizationHeader);
            }
            req.retrieve().toBodilessEntity();
        } catch (HttpClientErrorException.Conflict ex) {
            throw new OrderProcessingException(HttpStatus.CONFLICT,
                    "Insufficient stock for productId=" + productId);
        } catch (HttpClientErrorException.NotFound ex) {
            throw new OrderProcessingException(HttpStatus.BAD_REQUEST,
                    "No inventory record configured for productId=" + productId);
        } catch (ResourceAccessException ex) {
            throw new OrderProcessingException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Inventory service is unavailable or timed out");
        }
    }

    private void releaseReservedItems(List<StockActionDto> reservedItems, String authorizationHeader) {
        for (StockActionDto reserved : reservedItems) {
            try {
                RestClient.RequestBodySpec req = inventoryClient.post()
                        .uri("/api/v1/inventory/release")
                        .body(reserved);
                if (authorizationHeader != null && !authorizationHeader.isBlank()) {
                    req.header("Authorization", authorizationHeader);
                }
                req.retrieve().toBodilessEntity();
            } catch (Exception releaseEx) {
                log.error("Failed to release reserved stock for productId={} qty={}: {}",
                        reserved.getProductId(), reserved.getQuantity(), releaseEx.getMessage());
            }
        }
    }

    private void publishOrderCreatedEvent(Order savedOrder) {
        OrderCreatedEvent event = new OrderCreatedEvent(
                UUID.randomUUID().toString(),
                savedOrder.getId(),
                savedOrder.getCustomerId(),
                savedOrder.getTotalAmount(),
                savedOrder.getCreatedAt() != null ? savedOrder.getCreatedAt() : OffsetDateTime.now()
        );
        try {
            kafkaTemplate.send(orderCreatedTopic, String.valueOf(savedOrder.getId()), event)
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            log.error("Failed to publish OrderCreatedEvent for orderId={}: {}",
                                    savedOrder.getId(), ex.getMessage());
                        } else {
                            log.info("Published OrderCreatedEvent eventId={} orderId={} to topic={}",
                                    event.getEventId(), savedOrder.getId(), orderCreatedTopic);
                        }
                    });
        } catch (Exception ex) {
            log.error("Kafka send error for orderId={}: {}", savedOrder.getId(), ex.getMessage());
        }
    }
}
