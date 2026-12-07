package com.ecommerce.product;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.ecommerce.product.dto.ProductRequest;
import com.ecommerce.product.dto.ProductResponse;
import com.ecommerce.product.exception.ProductNotFoundException;
import com.ecommerce.product.model.Product;
import com.ecommerce.product.repository.ProductRepository;
import com.ecommerce.product.service.ProductService;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import tools.jackson.databind.ObjectMapper;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private StringRedisTemplate redisTemplate;
    @Mock
    private ValueOperations<String, String> valueOperations;

    private ObjectMapper objectMapper;
    private ProductService productService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        productService = new ProductService(productRepository, redisTemplate, objectMapper, 300L);
    }

    @Test
    void getProductByIdCacheMissQueriesDatabaseAndWritesRedisWithTtl() {
        Product product = sampleProduct(1L, "Keyboard", "KB-001", new BigDecimal("49.99"));
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("product:1")).thenReturn(null);
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));

        ProductResponse result = productService.getProductById(1L);

        assertEquals("DATABASE", result.getCacheSource());
        assertEquals("Keyboard", result.getName());
        verify(valueOperations).set(eq("product:1"), anyString(), eq(Duration.ofSeconds(300)));
    }

    @Test
    void getProductByIdCacheHitSkipsDatabase() throws Exception {
        ProductResponse cachedDto = new ProductResponse();
        cachedDto.setId(2L);
        cachedDto.setName("Mouse");
        cachedDto.setSku("MS-001");
        cachedDto.setPrice(new BigDecimal("29.99"));
        cachedDto.setAvailable(true);

        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("product:2")).thenReturn(objectMapper.writeValueAsString(cachedDto));

        ProductResponse result = productService.getProductById(2L);

        assertEquals("REDIS_HIT", result.getCacheSource());
        assertEquals("Mouse", result.getName());
        verify(productRepository, never()).findById(anyLong());
    }

    @Test
    void getProductByIdNonExistentDoesNotCacheInRedis() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("product:99")).thenReturn(null);
        when(productRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ProductNotFoundException.class, () -> productService.getProductById(99L));
        verify(valueOperations, never()).set(anyString(), anyString(), any(Duration.class));
    }

    @Test
    void getProductByIdFallsBackToDatabaseWhenRedisThrows() {
        Product product = sampleProduct(3L, "Monitor", "MN-001", new BigDecimal("199.99"));
        when(redisTemplate.opsForValue()).thenThrow(new RuntimeException("Redis connection refused"));
        when(productRepository.findById(3L)).thenReturn(Optional.of(product));

        ProductResponse result = productService.getProductById(3L);

        assertEquals("DATABASE", result.getCacheSource());
        assertEquals("Monitor", result.getName());
    }

    @Test
    void updateAndDeleteProductInvalidateRedisCache() {
        Product existing = sampleProduct(4L, "Desk", "DK-001", new BigDecimal("150.00"));
        when(productRepository.findById(4L)).thenReturn(Optional.of(existing));
        when(productRepository.existsBySkuAndIdNot("DK-001", 4L)).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productRepository.existsById(4L)).thenReturn(true);

        ProductRequest req = new ProductRequest();
        req.setName("Standing Desk");
        req.setSku("DK-001");
        req.setPrice(new BigDecimal("250.00"));
        req.setAvailable(true);

        ProductResponse updated = productService.updateProduct(4L, req);
        assertEquals("Standing Desk", updated.getName());

        productService.deleteProduct(4L);

        verify(redisTemplate, times(2)).delete("product:4");
    }

    private Product sampleProduct(Long id, String name, String sku, BigDecimal price) {
        Product p = new Product();
        p.setId(id);
        p.setName(name);
        p.setSku(sku);
        p.setPrice(price);
        p.setAvailable(true);
        return p;
    }
}
