package com.ecommerce.order;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

import com.ecommerce.order.dto.CreateOrderRequest;
import com.ecommerce.order.dto.OrderItemRequest;
import com.ecommerce.order.dto.OrderResponse;
import com.ecommerce.order.event.OrderCreatedEvent;
import com.ecommerce.order.exception.OrderProcessingException;
import com.ecommerce.order.model.Order;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.order.service.OrderService;
import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private KafkaTemplate<String, OrderCreatedEvent> kafkaTemplate;

    private MockRestServiceServer mockServer;
    private OrderService orderService;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        mockServer = MockRestServiceServer.bindTo(builder).build();
        orderService = new OrderService(
                orderRepository,
                kafkaTemplate,
                builder,
                "http://product-service:8082",
                "http://inventory-service:8085",
                "order-created"
        );
    }

    @Test
    void placeOrderSuccessReservesStockSavesOrderAndPublishesKafkaEvent() {
        mockServer.expect(requestTo("http://product-service:8082/api/v1/products/1"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess(
                        "{\"id\":1,\"name\":\"Keyboard\",\"price\":50.00,\"sku\":\"KB-1\",\"available\":true}",
                        MediaType.APPLICATION_JSON));

        mockServer.expect(requestTo("http://inventory-service:8085/api/v1/inventory/reserve"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(101L);
            return o;
        });
        when(kafkaTemplate.send(eq("order-created"), eq("101"), any(OrderCreatedEvent.class)))
                .thenReturn(CompletableFuture.completedFuture(null));

        OrderItemRequest item = new OrderItemRequest();
        item.setProductId(1L);
        item.setQuantity(2);
        CreateOrderRequest req = new CreateOrderRequest();
        req.setItems(List.of(item));

        OrderResponse response = orderService.placeOrder(7L, "alice", req);

        assertEquals(101L, response.getId());
        assertEquals(new BigDecimal("100.00"), response.getTotalAmount());
        verify(kafkaTemplate).send(eq("order-created"), eq("101"), argThat(ev ->
                ev.getOrderId().equals(101L)
                        && ev.getCustomerId().equals(7L)
                        && ev.getTotalAmount().compareTo(new BigDecimal("100.00")) == 0));
        mockServer.verify();
    }

    @Test
    void placeOrderReleasesReservedStockWhenSecondItemFails() {
        mockServer.expect(requestTo("http://product-service:8082/api/v1/products/1"))
                .andRespond(withSuccess(
                        "{\"id\":1,\"name\":\"Keyboard\",\"price\":50.00,\"sku\":\"KB-1\",\"available\":true}",
                        MediaType.APPLICATION_JSON));
        mockServer.expect(requestTo("http://inventory-service:8085/api/v1/inventory/reserve"))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        mockServer.expect(requestTo("http://product-service:8082/api/v1/products/2"))
                .andRespond(withSuccess(
                        "{\"id\":2,\"name\":\"Mouse\",\"price\":25.00,\"sku\":\"MS-1\",\"available\":true}",
                        MediaType.APPLICATION_JSON));
        mockServer.expect(requestTo("http://inventory-service:8085/api/v1/inventory/reserve"))
                .andRespond(withResourceNotFound());

        // Compensation release for product 1
        mockServer.expect(requestTo("http://inventory-service:8085/api/v1/inventory/release"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        OrderItemRequest i1 = new OrderItemRequest();
        i1.setProductId(1L);
        i1.setQuantity(1);
        OrderItemRequest i2 = new OrderItemRequest();
        i2.setProductId(2L);
        i2.setQuantity(1);

        CreateOrderRequest req = new CreateOrderRequest();
        req.setItems(List.of(i1, i2));

        assertThrows(OrderProcessingException.class, () -> orderService.placeOrder(7L, "alice", req));
        verify(orderRepository, never()).save(any());
        verify(kafkaTemplate, never()).send(anyString(), anyString(), any());
        mockServer.verify();
    }

    @Test
    void getOrderByIdRejectsOtherCustomerAndAllowsOwnerOrAdmin() {
        Order order = new Order();
        order.setId(55L);
        order.setCustomerId(7L);
        order.setTotalAmount(new BigDecimal("25.00"));

        when(orderRepository.findById(55L)).thenReturn(java.util.Optional.of(order));

        assertThrows(OrderProcessingException.class, () -> orderService.getOrderById(55L, 99L, false));
        assertEquals(55L, orderService.getOrderById(55L, 7L, false).getId());
        assertEquals(55L, orderService.getOrderById(55L, 99L, true).getId());
    }
}
