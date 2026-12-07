package com.ecommerce.inventory.dto;

import com.ecommerce.inventory.model.InventoryItem;
import java.time.OffsetDateTime;

public class InventoryResponse {

    private Long id;
    private Long productId;
    private int availableQuantity;
    private int reservedQuantity;
    private OffsetDateTime updatedAt;

    public InventoryResponse() {
    }

    public static InventoryResponse fromEntity(InventoryItem item) {
        InventoryResponse dto = new InventoryResponse();
        dto.setId(item.getId());
        dto.setProductId(item.getProductId());
        dto.setAvailableQuantity(item.getAvailableQuantity());
        dto.setReservedQuantity(item.getReservedQuantity());
        dto.setUpdatedAt(item.getUpdatedAt());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }

    public int getAvailableQuantity() { return availableQuantity; }
    public void setAvailableQuantity(int availableQuantity) { this.availableQuantity = availableQuantity; }

    public int getReservedQuantity() { return reservedQuantity; }
    public void setReservedQuantity(int reservedQuantity) { this.reservedQuantity = reservedQuantity; }

    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}
