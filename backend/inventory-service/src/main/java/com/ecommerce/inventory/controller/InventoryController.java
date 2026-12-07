package com.ecommerce.inventory.controller;

import com.ecommerce.inventory.dto.InventoryResponse;
import com.ecommerce.inventory.dto.InventoryUpsertRequest;
import com.ecommerce.inventory.dto.StockActionRequest;
import com.ecommerce.inventory.service.InventoryService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    public ResponseEntity<List<InventoryResponse>> getAllInventory() {
        return ResponseEntity.ok(inventoryService.getAllInventory());
    }

    @GetMapping("/{productId}")
    public ResponseEntity<InventoryResponse> getInventoryByProductId(@PathVariable Long productId) {
        return ResponseEntity.ok(inventoryService.getByProductId(productId));
    }

    @PostMapping
    public ResponseEntity<InventoryResponse> setStock(@Valid @RequestBody InventoryUpsertRequest request) {
        return ResponseEntity.ok(inventoryService.setStock(request.getProductId(), request.getQuantity()));
    }

    @PutMapping("/{productId}/adjust")
    public ResponseEntity<InventoryResponse> adjustStock(
            @PathVariable Long productId,
            @RequestParam int delta) {
        return ResponseEntity.ok(inventoryService.adjustStock(productId, delta));
    }

    @PostMapping("/reserve")
    public ResponseEntity<InventoryResponse> reserveStock(@Valid @RequestBody StockActionRequest request) {
        return ResponseEntity.ok(inventoryService.reserveStock(
                request.getProductId(), request.getQuantity(), request.getOrderReference()));
    }

    @PostMapping("/release")
    public ResponseEntity<InventoryResponse> releaseStock(@Valid @RequestBody StockActionRequest request) {
        return ResponseEntity.ok(inventoryService.releaseStock(
                request.getProductId(), request.getQuantity(), request.getOrderReference()));
    }
}
