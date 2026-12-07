package com.ecommerce.inventory.exception;

public class InsufficientStockException extends RuntimeException {
    public InsufficientStockException(Long productId, int requested, int available) {
        super("Insufficient stock for productId=" + productId + ": requested=" + requested + ", available=" + available);
    }
}
