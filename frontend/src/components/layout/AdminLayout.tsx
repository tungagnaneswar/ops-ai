import React, { useEffect, useState } from 'react';
import {
  AppstoreOutlined,
  BellOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  ShopOutlined,
  ShoppingOutlined,
  UserOutlined,
} from '@ant-design/icons';
import {
  Badge,
  Breadcrumb,
  Button,
  Drawer,
  Dropdown,
  Layout,
  List,
  Menu,
  Popover,
  Space,
  Tag,
  Typography,
} from 'antd';
import type { MenuProps } from 'antd';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { useAuth } from '../../hooks/useAuth';
import { notificationsApi } from '../../services/api';
import type { NotificationRecord } from '../../types/api';
import { formatCurrency, formatDateTime } from '../../utils/format';
import ThemeToggle from '../ThemeToggle';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  useEffect(() => {
    let active = true;
    notificationsApi
      .getAll()
      .then((list) => {
        if (active) setNotifications(Array.isArray(list) ? list.slice(0, 8) : []);
      })
      .catch(() => {
        // Non-blocking notification fetch
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  const getSelectedKey = (): string => {
    const p = location.pathname;
    if (p.startsWith(ROUTES.ADMIN_PRODUCTS)) return ROUTES.ADMIN_PRODUCTS;
    if (p.startsWith(ROUTES.ADMIN_INVENTORY)) return ROUTES.ADMIN_INVENTORY;
    if (p.startsWith(ROUTES.ADMIN_ORDERS)) return ROUTES.ADMIN_ORDERS;
    if (p.startsWith(ROUTES.ADMIN_PROFILE)) return ROUTES.ADMIN_PROFILE;
    return ROUTES.ADMIN;
  };

  const navItems: MenuProps['items'] = [
    {
      key: ROUTES.ADMIN,
      icon: <DashboardOutlined />,
      label: <Link to={ROUTES.ADMIN}>Dashboard</Link>,
    },
    {
      key: ROUTES.ADMIN_PRODUCTS,
      icon: <AppstoreOutlined />,
      label: <Link to={ROUTES.ADMIN_PRODUCTS}>Products</Link>,
    },
    {
      key: ROUTES.ADMIN_INVENTORY,
      icon: <DatabaseOutlined />,
      label: <Link to={ROUTES.ADMIN_INVENTORY}>Inventory</Link>,
    },
    {
      key: ROUTES.ADMIN_ORDERS,
      icon: <ShoppingOutlined />,
      label: <Link to={ROUTES.ADMIN_ORDERS}>Orders</Link>,
    },
    {
      key: ROUTES.ADMIN_PROFILE,
      icon: <UserOutlined />,
      label: <Link to={ROUTES.ADMIN_PROFILE}>My Account</Link>,
    },
  ];

  const getBreadcrumbs = () => {
    const p = location.pathname;
    const items = [{ title: <Link to={ROUTES.ADMIN}>Admin</Link> }];
    if (p === ROUTES.ADMIN) {
      items.push({ title: <span>Dashboard</span> });
    } else if (p === ROUTES.ADMIN_PRODUCTS) {
      items.push({ title: <span>Products</span> });
    } else if (p === ROUTES.ADMIN_PRODUCT_NEW) {
      items.push({ title: <Link to={ROUTES.ADMIN_PRODUCTS}>Products</Link> });
      items.push({ title: <span>New Product</span> });
    } else if (p.includes('/products/') && p.endsWith('/edit')) {
      items.push({ title: <Link to={ROUTES.ADMIN_PRODUCTS}>Products</Link> });
      items.push({ title: <span>Edit Product</span> });
    } else if (p.startsWith(ROUTES.ADMIN_INVENTORY)) {
      items.push({ title: <span>Inventory</span> });
    } else if (p === ROUTES.ADMIN_ORDERS) {
      items.push({ title: <span>Orders</span> });
    } else if (p.startsWith(`${ROUTES.ADMIN_ORDERS}/`)) {
      items.push({ title: <Link to={ROUTES.ADMIN_ORDERS}>Orders</Link> });
      items.push({ title: <span>Order Details</span> });
    } else if (p.startsWith(ROUTES.ADMIN_PROFILE)) {
      items.push({ title: <span>My Account</span> });
    }
    return items;
  };

  const profileMenu: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: <Link to={ROUTES.ADMIN_PROFILE}>Admin Profile</Link>,
    },
    {
      key: 'storefront',
      icon: <ShopOutlined />,
      label: <Link to={ROUTES.HOME}>View Storefront</Link>,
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

  const notificationContent = (
    <div className="w-80 max-h-80 overflow-y-auto">
      <div className="font-semibold text-sm pb-2 mb-2 border-b border-slate-200 dark:border-zinc-800">
        Order Notification Events (Kafka)
      </div>
      <List
        size="small"
        dataSource={notifications}
        locale={{ emptyText: 'No notification events recorded yet.' }}
        renderItem={(item) => (
          <List.Item className="!px-0">
            <div className="w-full space-y-1">
              <div className="flex items-center justify-between gap-2">
                <Text strong className="text-xs">
                  Order #{item.orderId}
                </Text>
                <Tag color="green" className="!m-0 text-[10px]">
                  {item.status}
                </Tag>
              </div>
              <div className="text-xs text-slate-600 dark:text-zinc-300">{item.message}</div>
              <div className="text-[11px] text-slate-400 flex justify-between">
                <span>{formatCurrency(item.totalAmount)}</span>
                <span>{formatDateTime(item.createdAt)}</span>
              </div>
            </div>
          </List.Item>
        )}
      />
    </div>
  );

  return (
    <Layout className="min-h-screen">
      {/* Desktop Sidebar */}
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        breakpoint="lg"
        className="hidden md:block border-r border-slate-200 dark:border-zinc-800"
        theme="light"
        width={240}
      >
        <div className="h-16 px-4 flex items-center gap-2.5 border-b border-slate-200 dark:border-zinc-800">
          <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-blue-600 text-white flex items-center justify-center shrink-0">
            <DashboardOutlined />
          </div>
          {!collapsed && (
            <div className="leading-tight overflow-hidden">
              <div className="font-bold text-sm truncate">Admin Console</div>
              <div className="text-[11px] text-slate-500 truncate">E-Commerce Platform</div>
            </div>
          )}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[getSelectedKey()]}
          items={navItems}
          className="!border-e-0 pt-2"
        />
      </Sider>

      {/* Mobile Sidebar Drawer */}
      <Drawer
        title="Admin Console"
        placement="left"
        onClose={() => setMobileOpen(false)}
        open={mobileOpen}
        width={250}
        styles={{ body: { padding: 0 } }}
      >
        <Menu
          mode="inline"
          selectedKeys={[getSelectedKey()]}
          items={navItems}
          onClick={() => setMobileOpen(false)}
          className="!border-e-0"
        />
      </Drawer>

      <Layout>
        <Header className="!px-4 sm:!px-6 flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 !bg-white dark:!bg-zinc-900 h-16">
          <div className="flex items-center gap-3">
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              className="hidden md:inline-flex"
              aria-label="Toggle sidebar"
            />
            <Button
              type="text"
              icon={<MenuUnfoldOutlined />}
              onClick={() => setMobileOpen(true)}
              className="md:hidden"
              aria-label="Open admin menu"
            />
            <Breadcrumb items={getBreadcrumbs()} className="hidden sm:block" />
          </div>

          <Space size="middle">
            <Popover content={notificationContent} trigger="click" placement="bottomRight">
              <Badge count={notifications.length} size="small">
                <Button icon={<BellOutlined />} aria-label="Order notifications" />
              </Badge>
            </Popover>

            <ThemeToggle />

            <Dropdown menu={{ items: profileMenu }} placement="bottomRight" trigger={['click']}>
              <Button icon={<UserOutlined />}>
                <span className="hidden sm:inline">{user?.username}</span>
                <Tag color="geekblue" className="!ml-2 !mr-0 hidden sm:inline">
                  ADMIN
                </Tag>
              </Button>
            </Dropdown>
          </Space>
        </Header>

        <Content className="p-4 sm:p-6 lg:p-8 bg-slate-50 dark:bg-zinc-950">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
};
