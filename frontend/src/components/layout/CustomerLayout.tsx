import React, { useState } from 'react';
import {
  AppstoreOutlined,
  DashboardOutlined,
  HomeOutlined,
  LoginOutlined,
  LogoutOutlined,
  MenuOutlined,
  SearchOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Badge, Button, Drawer, Dropdown, Input, Space, Typography } from 'antd';
import type { MenuProps } from 'antd';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import ThemeToggle from '../ThemeToggle';

const { Text } = Typography;

export const CustomerLayout: React.FC = () => {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchValue, setSearchValue] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get('q') || '';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearch = (value: string) => {
    const trimmed = value.trim();
    setMobileMenuOpen(false);
    if (trimmed) {
      navigate(`${ROUTES.PRODUCTS}?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate(ROUTES.PRODUCTS);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.HOME, { replace: true });
  };

  const userMenuItems: MenuProps['items'] = isAdmin
    ? [
        {
          key: 'admin',
          icon: <DashboardOutlined />,
          label: <Link to={ROUTES.ADMIN}>Admin Dashboard</Link>,
        },
        {
          key: 'profile',
          icon: <UserOutlined />,
          label: <Link to={ROUTES.ADMIN_PROFILE}>Account Settings</Link>,
        },
        { type: 'divider' },
        {
          key: 'logout',
          icon: <LogoutOutlined />,
          danger: true,
          label: 'Sign Out',
          onClick: handleLogout,
        },
      ]
    : [
        {
          key: 'orders',
          icon: <ShoppingOutlined />,
          label: <Link to={ROUTES.MY_ORDERS}>My Orders</Link>,
        },
        {
          key: 'profile',
          icon: <UserOutlined />,
          label: <Link to={ROUTES.PROFILE}>My Profile</Link>,
        },
        { type: 'divider' },
        {
          key: 'logout',
          icon: <LogoutOutlined />,
          danger: true,
          label: 'Sign Out',
          onClick: handleLogout,
        },
      ];

  const isActive = (path: string) =>
    path === ROUTES.HOME ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100">
      {/* Top Admin Preview Notice if an Admin visits the storefront */}
      {isAdmin && (
        <div className="bg-blue-600 text-white text-xs sm:text-sm py-1.5 px-4 flex items-center justify-center gap-3">
          <span>Signed in as Administrator ({user?.username}).</span>
          <Link to={ROUTES.ADMIN} className="underline font-medium text-white hover:text-blue-100">
            Open Admin Dashboard →
          </Link>
        </div>
      )}

      {/* Storefront Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand + Primary Nav */}
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
              aria-label="Open menu"
            >
              <MenuOutlined className="text-lg" />
            </button>

            <Link to={ROUTES.HOME} className="flex items-center gap-2.5 shrink-0 no-underline">
              <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-sm">
                <ShoppingOutlined className="text-lg" />
              </div>
              <div className="leading-tight">
                <div className="font-bold text-base tracking-tight text-slate-900 dark:text-white">
                  E-Commerce
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 hidden sm:block">
                  Microservices Platform
                </div>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <Link
                to={ROUTES.HOME}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(ROUTES.HOME)
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400'
                    : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
              >
                Home
              </Link>
              <Link
                to={ROUTES.PRODUCTS}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(ROUTES.PRODUCTS)
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400'
                    : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
              >
                Catalogue
              </Link>
              {isAuthenticated && !isAdmin && (
                <Link
                  to={ROUTES.MY_ORDERS}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive(ROUTES.MY_ORDERS)
                      ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400'
                      : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  My Orders
                </Link>
              )}
            </nav>
          </div>

          {/* Center: Search Bar */}
          <div className="hidden lg:block flex-1 max-w-md">
            <Input.Search
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onSearch={handleSearch}
              placeholder="Search products by name or SKU..."
              allowClear
              prefix={<SearchOutlined className="text-slate-400" />}
            />
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />

            {!isAdmin && (
              <Link to={ROUTES.CART} aria-label="Shopping cart">
                <Badge count={totalItems} size="small" offset={[-2, 4]}>
                  <Button
                    icon={<ShoppingCartOutlined />}
                    type={isActive(ROUTES.CART) ? 'primary' : 'default'}
                  >
                    <span className="hidden sm:inline">Cart</span>
                  </Button>
                </Badge>
              </Link>
            )}

            {isAuthenticated ? (
              <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
                <Button icon={<UserOutlined />}>
                  <span className="hidden sm:inline max-w-[120px] truncate">
                    {user?.firstName || user?.username}
                  </span>
                </Button>
              </Dropdown>
            ) : (
              <Space size="small">
                <Link to={ROUTES.LOGIN}>
                  <Button icon={<LoginOutlined />}>Sign In</Button>
                </Link>
                <Link to={ROUTES.REGISTER} className="hidden sm:inline-block">
                  <Button type="primary">Register</Button>
                </Link>
              </Space>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <Drawer
        title="E-Commerce Microservices Platform"
        placement="left"
        onClose={() => setMobileMenuOpen(false)}
        open={mobileMenuOpen}
        width={280}
      >
        <div className="space-y-4">
          <Input.Search
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onSearch={handleSearch}
            placeholder="Search products..."
            allowClear
          />
          <div className="flex flex-col gap-1">
            <Link
              to={ROUTES.HOME}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <HomeOutlined /> Home
            </Link>
            <Link
              to={ROUTES.PRODUCTS}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <AppstoreOutlined /> Product Catalogue
            </Link>
            {!isAdmin && (
              <Link
                to={ROUTES.CART}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <ShoppingCartOutlined /> Cart ({totalItems})
              </Link>
            )}
            {isAuthenticated && !isAdmin && (
              <>
                <Link
                  to={ROUTES.MY_ORDERS}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <ShoppingOutlined /> My Orders
                </Link>
                <Link
                  to={ROUTES.PROFILE}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <UserOutlined /> My Profile
                </Link>
              </>
            )}
            {isAdmin && (
              <Link
                to={ROUTES.ADMIN}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-blue-600 font-medium hover:bg-blue-50 dark:hover:bg-blue-950/30"
              >
                <DashboardOutlined /> Admin Dashboard
              </Link>
            )}
          </div>
        </div>
      </Drawer>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Storefront Footer */}
      <footer className="border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 font-bold text-base text-slate-900 dark:text-white mb-2">
                <ShoppingOutlined className="text-blue-600" />
                E-Commerce Microservices Platform
              </div>
              <Text type="secondary" className="text-sm block">
                Full-stack Spring Boot microservices storefront powered by API Gateway, Auth,
                Product (Redis), Inventory, Order, and Notification (Kafka) services.
              </Text>
            </div>

            <div>
              <div className="font-semibold text-sm mb-3 text-slate-900 dark:text-white">Shop</div>
              <ul className="space-y-2 text-sm list-none p-0 m-0">
                <li>
                  <Link to={ROUTES.HOME} className="text-slate-600 dark:text-zinc-400 hover:text-blue-600">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to={ROUTES.PRODUCTS} className="text-slate-600 dark:text-zinc-400 hover:text-blue-600">
                    All Products
                  </Link>
                </li>
                {!isAdmin && (
                  <li>
                    <Link to={ROUTES.CART} className="text-slate-600 dark:text-zinc-400 hover:text-blue-600">
                      Shopping Cart
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <div className="font-semibold text-sm mb-3 text-slate-900 dark:text-white">Account</div>
              <ul className="space-y-2 text-sm list-none p-0 m-0">
                {isAuthenticated ? (
                  <>
                    {!isAdmin && (
                      <li>
                        <Link
                          to={ROUTES.MY_ORDERS}
                          className="text-slate-600 dark:text-zinc-400 hover:text-blue-600"
                        >
                          Order History
                        </Link>
                      </li>
                    )}
                    <li>
                      <Link
                        to={isAdmin ? ROUTES.ADMIN_PROFILE : ROUTES.PROFILE}
                        className="text-slate-600 dark:text-zinc-400 hover:text-blue-600"
                      >
                        Profile & Security
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link to={ROUTES.LOGIN} className="text-slate-600 dark:text-zinc-400 hover:text-blue-600">
                        Sign In
                      </Link>
                    </li>
                    <li>
                      <Link to={ROUTES.REGISTER} className="text-slate-600 dark:text-zinc-400 hover:text-blue-600">
                        Create Account
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-zinc-800 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
            <span>© {new Date().getFullYear()} E-Commerce Microservices Platform</span>
            <span>Orders place directly without online payment processing</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
