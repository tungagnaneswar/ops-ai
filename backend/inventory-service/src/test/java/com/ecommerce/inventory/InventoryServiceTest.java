package com.ecommerce.inventory;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.ecommerce.inventory.dto.InventoryResponse;
import com.ecommerce.inventory.exception.InsufficientStockException;
import com.ecommerce.inventory.model.InventoryItem;
import com.ecommerce.inventory.repository.InventoryRepository;
import com.ecommerce.inventory.service.InventoryService;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock
    private InventoryRepository inventoryRepository;

    @InjectMocks
    private InventoryService inventoryService;

    @Test
    void reserveStockDecrementsAvailableAndIncrementsReserved() {
        InventoryItem item = new InventoryItem();
        item.setId(1L);
        item.setProductId(10L);
        item.setAvailableQuantity(15);
        item.setReservedQuantity(2);

        when(inventoryRepository.findByProductIdForUpdate(10L)).thenReturn(Optional.of(item));
        when(inventoryRepository.save(any(InventoryItem.class))).thenAnswer(inv -> inv.getArgument(0));

        InventoryResponse res = inventoryService.reserveStock(10L, 5, "ORD-1");

        assertEquals(10, res.getAvailableQuantity());
        assertEquals(7, res.getReservedQuantity());
    }

    @Test
    void reserveStockThrowsInsufficientStockAndPreventsNegativeStock() {
        InventoryItem item = new InventoryItem();
        item.setProductId(10L);
        item.setAvailableQuantity(3);
        item.setReservedQuantity(0);

        when(inventoryRepository.findByProductIdForUpdate(10L)).thenReturn(Optional.of(item));

        assertThrows(InsufficientStockException.class,
                () -> inventoryService.reserveStock(10L, 5, "ORD-2"));
        verify(inventoryRepository, never()).save(any());
    }

    @Test
    void releaseStockRestoresAvailableQuantity() {
        InventoryItem item = new InventoryItem();
        item.setProductId(10L);
        item.setAvailableQuantity(10);
        item.setReservedQuantity(5);

        when(inventoryRepository.findByProductIdForUpdate(10L)).thenReturn(Optional.of(item));
        when(inventoryRepository.save(any(InventoryItem.class))).thenAnswer(inv -> inv.getArgument(0));

        InventoryResponse res = inventoryService.releaseStock(10L, 4, "ORD-1");

        assertEquals(14, res.getAvailableQuantity());
        assertEquals(1, res.getReservedQuantity());
    }
}
