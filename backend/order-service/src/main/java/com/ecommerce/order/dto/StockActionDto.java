package com.ecommerce.order.dto;

public class StockActionDto {
    private Long productId;
    private Integer quantity;
    private String orderReference;

    public StockActionDto() {
    }

    public StockActionDto(Long productId, Integer quantity, String orderReference) {
        this.productId = productId;
        this.quantity = quantity;
        this.orderReference = orderReference;
    }

    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }

    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }

    public String getOrderReference() { return orderReference; }
    public void setOrderReference(String orderReference) { this.orderReference = orderReference; }
}
