package com.ecommerce.product.repository;

import com.ecommerce.product.model.Product;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {
    Optional<Product> findBySku(String sku);
    boolean existsBySku(String sku);
    boolean existsBySkuAndIdNot(String sku, Long id);
    List<Product> findAllByOrderByCreatedAtDesc();
    List<Product> findByAvailableTrueOrderByCreatedAtDesc();
}
