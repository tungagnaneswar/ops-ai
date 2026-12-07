package com.ecommerce.inventory.service;

import com.ecommerce.inventory.dto.InventoryResponse;
import com.ecommerce.inventory.exception.InsufficientStockException;
import com.ecommerce.inventory.exception.InventoryNotFoundException;
import com.ecommerce.inventory.model.InventoryItem;
import com.ecommerce.inventory.repository.InventoryRepository;
import java.util.List;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InventoryService {

    private static final Logger log = LoggerFactory.getLogger(InventoryService.class);

    private final InventoryRepository inventoryRepository;

    public InventoryService(InventoryRepository inventoryRepository) {
        this.inventoryRepository = inventoryRepository;
    }

    @Transactional(readOnly = true)
    public List<InventoryResponse> getAllInventory() {
        return inventoryRepository.findAllByOrderByProductIdAsc().stream()
                .map(InventoryResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public InventoryResponse getByProductId(Long productId) {
        InventoryItem item = inventoryRepository.findByProductId(productId)
                .orElseThrow(() -> new InventoryNotFoundException(productId));
        return InventoryResponse.fromEntity(item);
    }

    @Transactional
    public InventoryResponse setStock(Long productId, int quantity) {
        if (quantity < 0) {
            throw new IllegalArgumentException("Stock quantity cannot be negative");
        }
        InventoryItem item = inventoryRepository.findByProductIdForUpdate(productId)
                .orElseGet(() -> {
                    InventoryItem created = new InventoryItem();
                    created.setProductId(productId);
                    created.setReservedQuantity(0);
                    return created;
                });
        item.setAvailableQuantity(quantity);
        InventoryItem saved = inventoryRepository.save(item);
        log.info("Set stock for productId={} to available={}", productId, saved.getAvailableQuantity());
        return InventoryResponse.fromEntity(saved);
    }

    @Transactional
    public InventoryResponse adjustStock(Long productId, int delta) {
        InventoryItem item = inventoryRepository.findByProductIdForUpdate(productId)
                .orElseThrow(() -> new InventoryNotFoundException(productId));
        int updated = item.getAvailableQuantity() + delta;
        if (updated < 0) {
            throw new InsufficientStockException(productId, Math.abs(delta), item.getAvailableQuantity());
        }
        item.setAvailableQuantity(updated);
        InventoryItem saved = inventoryRepository.save(item);
        log.info("Adjusted stock for productId={} by delta={}, new available={}",
                productId, delta, saved.getAvailableQuantity());
        return InventoryResponse.fromEntity(saved);
    }

    /**
     * Reserves stock atomically using a pessimistic database write lock to prevent
     * negative stock and concurrent overselling.
     */
    @Transactional
    public InventoryResponse reserveStock(Long productId, int quantity, String orderReference) {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Reservation quantity must be at least 1");
        }
        InventoryItem item = inventoryRepository.findByProductIdForUpdate(productId)
                .orElseThrow(() -> new InventoryNotFoundException(productId));

        if (item.getAvailableQuantity() < quantity) {
            throw new InsufficientStockException(productId, quantity, item.getAvailableQuantity());
        }

        item.setAvailableQuantity(item.getAvailableQuantity() - quantity);
        item.setReservedQuantity(item.getReservedQuantity() + quantity);
        InventoryItem saved = inventoryRepository.save(item);

        log.info("Reserved {} units for productId={} (orderRef={}), remaining available={}",
                quantity, productId, orderReference, saved.getAvailableQuantity());
        return InventoryResponse.fromEntity(saved);
    }

    /**
     * Releases previously reserved stock when an order fails before completion.
     */
    @Transactional
    public InventoryResponse releaseStock(Long productId, int quantity, String orderReference) {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Release quantity must be at least 1");
        }
        InventoryItem item = inventoryRepository.findByProductIdForUpdate(productId)
                .orElseThrow(() -> new InventoryNotFoundException(productId));

        int releaseQty = Math.min(quantity, item.getReservedQuantity());
        item.setReservedQuantity(item.getReservedQuantity() - releaseQty);
        item.setAvailableQuantity(item.getAvailableQuantity() + releaseQty);
        InventoryItem saved = inventoryRepository.save(item);

        log.info("Released {} reserved units for productId={} (orderRef={}), new available={}",
                releaseQty, productId, orderReference, saved.getAvailableQuantity());
        return InventoryResponse.fromEntity(saved);
    }
}
