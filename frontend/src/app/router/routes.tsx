import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Spin } from 'antd';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { AdminRoute, CustomerRoute, PublicRoute } from './guards';
import { ROUTES } from './paths';

const HomePage = lazy(() =>
  import('../../pages/public/HomePage').then((m) => ({ default: m.HomePage }))
);
const CataloguePage = lazy(() =>
  import('../../pages/public/CataloguePage').then((m) => ({ default: m.CataloguePage }))
);
const ProductDetailPage = lazy(() =>
  import('../../pages/public/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const LoginPage = lazy(() =>
  import('../../pages/public/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../../pages/public/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);

const CartPage = lazy(() =>
  import('../../pages/customer/CartPage').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('../../pages/customer/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const CustomerOrdersPage = lazy(() =>
  import('../../pages/customer/CustomerOrdersPage').then((m) => ({ default: m.CustomerOrdersPage }))
);
const CustomerOrderDetailPage = lazy(() =>
  import('../../pages/customer/CustomerOrderDetailPage').then((m) => ({
    default: m.CustomerOrderDetailPage,
  }))
);
const CustomerProfilePage = lazy(() =>
  import('../../pages/customer/CustomerProfilePage').then((m) => ({
    default: m.CustomerProfilePage,
  }))
);

const AdminDashboardPage = lazy(() =>
  import('../../pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminProductsPage = lazy(() =>
  import('../../pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminProductFormPage = lazy(() =>
  import('../../pages/admin/AdminProductFormPage').then((m) => ({
    default: m.AdminProductFormPage,
  }))
);
const AdminInventoryPage = lazy(() =>
  import('../../pages/admin/AdminInventoryPage').then((m) => ({ default: m.AdminInventoryPage }))
);
const AdminOrdersPage = lazy(() =>
  import('../../pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminOrderDetailPage = lazy(() =>
  import('../../pages/admin/AdminOrderDetailPage').then((m) => ({
    default: m.AdminOrderDetailPage,
  }))
);
const AdminProfilePage = lazy(() =>
  import('../../pages/admin/AdminProfilePage').then((m) => ({ default: m.AdminProfilePage }))
);

const UnauthorizedPage = lazy(() =>
  import('../../pages/errors/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage }))
);
const NotFoundPage = lazy(() =>
  import('../../pages/errors/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const RouteFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <Spin size="large" />
  </div>
);

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Public Storefront & Auth Routes */}
          <Route element={<CustomerLayout />}>
            <Route element={<PublicRoute />}>
              <Route path={ROUTES.HOME} element={<HomePage />} />
              <Route path={ROUTES.PRODUCTS} element={<CataloguePage />} />
              <Route path={ROUTES.PRODUCT_DETAIL} element={<ProductDetailPage />} />
            </Route>

            <Route element={<PublicRoute redirectIfAuthenticated />}>
              <Route path={ROUTES.LOGIN} element={<LoginPage />} />
              <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
            </Route>

            {/* Customer Protected Routes */}
            <Route element={<CustomerRoute />}>
              <Route path={ROUTES.CART} element={<CartPage />} />
              <Route path={ROUTES.CHECKOUT} element={<CheckoutPage />} />
              <Route path={ROUTES.MY_ORDERS} element={<CustomerOrdersPage />} />
              <Route path={ROUTES.MY_ORDER_DETAIL} element={<CustomerOrderDetailPage />} />
              <Route path={ROUTES.PROFILE} element={<CustomerProfilePage />} />
            </Route>
          </Route>

          {/* Admin Protected Routes */}
          <Route element={<AdminRoute />}>
            <Route path={ROUTES.ADMIN} element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="products/new" element={<AdminProductFormPage />} />
              <Route path="products/:id/edit" element={<AdminProductFormPage />} />
              <Route path="inventory" element={<AdminInventoryPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="orders/:id" element={<AdminOrderDetailPage />} />
              <Route path="profile" element={<AdminProfilePage />} />
            </Route>
          </Route>

          {/* Error Routes */}
          <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};
