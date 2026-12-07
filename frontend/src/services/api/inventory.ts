import type { InventoryItem } from '../../types/api';
import { apiRequest } from './client';

export const inventoryApi = {
  getAll: (): Promise<InventoryItem[]> =>
    apiRequest<InventoryItem[]>('/inventory'),

  getByProductId: (productId: number): Promise<InventoryItem> =>
    apiRequest<InventoryItem>(`/inventory/${productId}`),

  setStock: (productId: number, quantity: number): Promise<InventoryItem> =>
    apiRequest<InventoryItem>('/inventory', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    }),

  adjustStock: (productId: number, delta: number): Promise<InventoryItem> =>
    apiRequest<InventoryItem>(`/inventory/${productId}/adjust?delta=${delta}`, {
      method: 'PUT',
    }),
};
