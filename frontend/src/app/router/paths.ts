export const ROUTES = {
  // Public storefront
  HOME: '/',
  PRODUCTS: '/products',
  PRODUCT_DETAIL: '/products/:id',
  productDetail: (id: number | string) => `/products/${id}`,
  LOGIN: '/login',
  REGISTER: '/register',

  // Customer routes
  CART: '/cart',
  CHECKOUT: '/checkout',
  MY_ORDERS: '/my-orders',
  MY_ORDER_DETAIL: '/my-orders/:id',
  myOrderDetail: (id: number | string) => `/my-orders/${id}`,
  PROFILE: '/profile',

  // Admin routes
  ADMIN: '/admin',
  ADMIN_PRODUCTS: '/admin/products',
  ADMIN_PRODUCT_NEW: '/admin/products/new',
  ADMIN_PRODUCT_EDIT: '/admin/products/:id/edit',
  adminProductEdit: (id: number | string) => `/admin/products/${id}/edit`,
  ADMIN_INVENTORY: '/admin/inventory',
  ADMIN_ORDERS: '/admin/orders',
  ADMIN_ORDER_DETAIL: '/admin/orders/:id',
  adminOrderDetail: (id: number | string) => `/admin/orders/${id}`,
  ADMIN_PROFILE: '/admin/profile',

  // Error routes
  UNAUTHORIZED: '/unauthorized',
} as const;
