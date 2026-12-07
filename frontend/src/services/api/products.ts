import type { Product, ProductRequest } from '../../types/api';
import { apiRequest } from './client';

export const productsApi = {
  getAll: (availableOnly = false): Promise<Product[]> =>
    apiRequest<Product[]>(`/products?availableOnly=${availableOnly}`),

  getById: (id: number): Promise<Product> =>
    apiRequest<Product>(`/products/${id}`),

  create: (data: ProductRequest): Promise<Product> =>
    apiRequest<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: ProductRequest): Promise<Product> =>
    apiRequest<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: number): Promise<void> =>
    apiRequest<void>(`/products/${id}`, { method: 'DELETE' }),
};
