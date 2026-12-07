export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  sessionId?: number;
  type: string;
  id: number;
  username: string;
  email: string;
}

export interface Session {
  id: number;
  ipAddress?: string;
  userAgent?: string;
  browser?: string;
  os?: string;
  device?: string;
  createdAt: string;
  expiresAt: string;
  current?: boolean;
}

export interface UserProfile {
  id: number;
  publicId?: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  status?: string;
  roles?: string[];
  createdAt?: string;
  lastLoginAt?: string;
}

export interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  sku: string;
  available: boolean;
  imageUrl?: string;
  createdAt?: string;
  updatedAt?: string;
  cacheSource?: string;
}

export interface ProductRequest {
  name: string;
  description?: string;
  price: number;
  sku: string;
  available: boolean;
  imageUrl?: string;
}

export interface InventoryItem {
  id: number;
  productId: number;
  availableQuantity: number;
  reservedQuantity: number;
  updatedAt?: string;
}

export interface OrderItemPayload {
  productId: number;
  quantity: number;
}

export interface OrderItemResponse {
  productId: number;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  customerId: number;
  customerUsername?: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  items: OrderItemResponse[];
}

export interface NotificationRecord {
  id: number;
  eventId: string;
  orderId: number;
  customerId: number;
  totalAmount: number;
  message: string;
  status: string;
  createdAt: string;
}
