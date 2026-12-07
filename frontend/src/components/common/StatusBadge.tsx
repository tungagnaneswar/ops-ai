import React from 'react';
import { Tag } from 'antd';

export const OrderStatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  const colorMap: Record<string, string> = {
    CONFIRMED: 'success',
    COMPLETED: 'success',
    PROCESSED: 'success',
    PENDING: 'processing',
    CREATED: 'processing',
    CANCELLED: 'error',
    FAILED: 'error',
  };

  return <Tag color={colorMap[normalized] || 'default'}>{normalized}</Tag>;
};

export const StockStatusBadge: React.FC<{ available: boolean; quantity?: number | null }> = ({
  available,
  quantity,
}) => {
  if (!available) {
    return <Tag color="default">Unavailable</Tag>;
  }
  if (quantity === undefined || quantity === null) {
    return <Tag color="blue">Available</Tag>;
  }
  if (quantity <= 0) {
    return <Tag color="error">Out of Stock</Tag>;
  }
  if (quantity <= 5) {
    return <Tag color="warning">Low Stock ({quantity})</Tag>;
  }
  return <Tag color="success">In Stock ({quantity})</Tag>;
};
