package com.ecommerce.product.service;

import com.ecommerce.product.dto.ProductRequest;
import com.ecommerce.product.dto.ProductResponse;
import com.ecommerce.product.exception.DuplicateSkuException;
import com.ecommerce.product.exception.ProductNotFoundException;
import com.ecommerce.product.model.Product;
import com.ecommerce.product.repository.ProductRepository;
import java.time.Duration;
import java.util.List;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
public class ProductService {

    private static final Logger log = LoggerFactory.getLogger(ProductService.class);
    private static final String CACHE_KEY_PREFIX = "product:";

    private final ProductRepository productRepository;
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final long productTtlSeconds;

    public ProductService(
            ProductRepository productRepository,
            StringRedisTemplate redisTemplate,
            ObjectMapper objectMapper,
            @Value("${app.cache.product-ttl-seconds:300}") long productTtlSeconds) {
        this.productRepository = productRepository;
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
        this.productTtlSeconds = productTtlSeconds;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProducts(boolean onlyAvailable) {
        List<Product> products = onlyAvailable
                ? productRepository.findByAvailableTrueOrderByCreatedAtDesc()
                : productRepository.findAllByOrderByCreatedAtDesc();
        return products.stream()
                .map(p -> ProductResponse.fromEntity(p, "DATABASE"))
                .collect(Collectors.toList());
    }

    /**
     * Cache-aside read:
     * 1. Check Redis first. On hit, return cached DTO without hitting PostgreSQL.
     * 2. On miss (or Redis failure fallback), query PostgreSQL.
     * 3. Only cache found products (never cache 404/errors) with configurable TTL.
     */
    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        String key = CACHE_KEY_PREFIX + id;
        ProductResponse cached = readFromCache(key);
        if (cached != null) {
            log.info("Redis CACHE HIT for key={}", key);
            cached.setCacheSource("REDIS_HIT");
            return cached;
        }

        log.info("Redis CACHE MISS for key={}, querying PostgreSQL", key);
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        ProductResponse response = ProductResponse.fromEntity(product, "DATABASE");
        writeToCache(key, response);
        return response;
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        String sku = request.getSku().trim();
        if (productRepository.existsBySku(sku)) {
            throw new DuplicateSkuException(sku);
        }

        Product product = new Product();
        applyRequest(product, request, sku);
        Product saved = productRepository.save(product);

        ProductResponse response = ProductResponse.fromEntity(saved, "DATABASE");
        writeToCache(CACHE_KEY_PREFIX + saved.getId(), response);
        return response;
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        String sku = request.getSku().trim();
        if (productRepository.existsBySkuAndIdNot(sku, id)) {
            throw new DuplicateSkuException(sku);
        }

        applyRequest(product, request, sku);
        Product updated = productRepository.save(product);

        evictFromCache(CACHE_KEY_PREFIX + id);
        return ProductResponse.fromEntity(updated, "DATABASE");
    }

    @Transactional
    public void deleteProduct(Long id) {
        if (!productRepository.existsById(id)) {
            throw new ProductNotFoundException(id);
        }
        productRepository.deleteById(id);
        evictFromCache(CACHE_KEY_PREFIX + id);
    }

    private void applyRequest(Product product, ProductRequest request, String sku) {
        product.setName(request.getName().trim());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setSku(sku);
        product.setAvailable(request.getAvailable() == null || request.getAvailable());
        product.setImageUrl(request.getImageUrl());
    }

    private ProductResponse readFromCache(String key) {
        try {
            String json = redisTemplate.opsForValue().get(key);
            if (json == null || json.isBlank()) {
                return null;
            }
            return objectMapper.readValue(json, ProductResponse.class);
        } catch (Exception ex) {
            log.warn("Redis read fallback for key={}: {}", key, ex.getMessage());
            return null;
        }
    }

    private void writeToCache(String key, ProductResponse response) {
        try {
            String json = objectMapper.writeValueAsString(response);
            redisTemplate.opsForValue().set(key, json, Duration.ofSeconds(productTtlSeconds));
            log.info("Cached key={} in Redis with TTL={}s", key, productTtlSeconds);
        } catch (Exception ex) {
            log.warn("Redis write skipped for key={}: {}", key, ex.getMessage());
        }
    }

    private void evictFromCache(String key) {
        try {
            Boolean deleted = redisTemplate.delete(key);
            log.info("Invalidated Redis cache for key={} (existed={})", key, deleted);
        } catch (Exception ex) {
            log.warn("Redis cache invalidation failed for key={}: {}", key, ex.getMessage());
        }
    }
}
