import type { NotificationRecord, Order, OrderItemPayload } from '../../types/api';
import { apiRequest } from './client';

export const ordersApi = {
  getAll: (): Promise<Order[]> => apiRequest<Order[]>('/orders'),

  getById: (id: number): Promise<Order> => apiRequest<Order>(`/orders/${id}`),

  placeOrder: (items: OrderItemPayload[]): Promise<Order> =>
    apiRequest<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
};

export const notificationsApi = {
  getAll: (): Promise<NotificationRecord[]> =>
    apiRequest<NotificationRecord[]>('/notifications'),
};
