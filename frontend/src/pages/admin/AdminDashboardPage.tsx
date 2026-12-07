import React, { useEffect, useMemo, useState } from 'react';
import {
  AppstoreOutlined,
  DatabaseOutlined,
  ExclamationCircleOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import { Alert, Button, Card, Empty, Skeleton, Space, Statistic, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { OrderStatusBadge, StockStatusBadge } from '../../components/common/StatusBadge';
import { inventoryApi, ordersApi, productsApi } from '../../services/api';
import type { InventoryItem, Order, Product } from '../../types/api';
import { formatCurrency, formatDateTime } from '../../utils/format';

const { Title, Text } = Typography;

export const AdminDashboardPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [prodList, invList, orderList] = await Promise.all([
          productsApi.getAll(false),
          inventoryApi.getAll(),
          ordersApi.getAll(),
        ]);
        if (!active) return;
        setProducts(Array.isArray(prodList) ? prodList : []);
        setInventory(Array.isArray(invList) ? invList : []);
        setOrders(Array.isArray(orderList) ? orderList : []);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard data');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const productMap = useMemo(() => {
    const map: Record<number, Product> = {};
    for (const p of products) map[p.id] = p;
    return map;
  }, [products]);

  const totalStockUnits = useMemo(
    () => inventory.reduce((sum, item) => sum + (item.availableQuantity || 0), 0),
    [inventory]
  );

  const lowStockItems = useMemo(
    () => inventory.filter((item) => item.availableQuantity <= 5),
    [inventory]
  );

  const orderStatusSummary = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const o of orders) {
      const key = (o.status || 'UNKNOWN').toUpperCase();
      counts[key] = (counts[key] || 0) + 1;
    }
    return Object.entries(counts);
  }, [orders]);

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [orders]
  );

  const recentOrderCols: ColumnsType<Order> = [
    {
      title: 'Order',
      dataIndex: 'id',
      key: 'id',
      render: (id: number) => (
        <Link to={ROUTES.adminOrderDetail(id)} className="font-semibold text-blue-600 hover:underline">
          #{id}
        </Link>
      ),
    },
    {
      title: 'Customer',
      dataIndex: 'customerUsername',
      key: 'customerUsername',
      render: (name: string | undefined, r) => name || `Customer #${r.customerId}`,
    },
    {
      title: 'Total',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (amt: number) => formatCurrency(amt),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => <OrderStatusBadge status={s} />,
    },
    {
      title: 'Placed',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (d: string) => formatDateTime(d),
    },
  ];

  const lowStockCols: ColumnsType<InventoryItem> = [
    {
      title: 'Product',
      key: 'product',
      render: (_, item) => {
        const prod = productMap[item.productId];
        return prod ? (
          <Link to={ROUTES.adminProductEdit(prod.id)} className="font-medium text-blue-600 hover:underline">
            {prod.name}
          </Link>
        ) : (
          `Product #${item.productId}`
        );
      },
    },
    {
      title: 'Available',
      dataIndex: 'availableQuantity',
      key: 'availableQuantity',
      render: (qty: number, item) => (
        <StockStatusBadge available={productMap[item.productId]?.available ?? true} quantity={qty} />
      ),
    },
    {
      title: 'Action',
      key: 'action',
      align: 'right',
      render: () => (
        <Link to={ROUTES.ADMIN_INVENTORY}>
          <Button size="small">Restock</Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Title level={2} className="!mb-1">
            Admin Dashboard
          </Title>
          <Text type="secondary">
            Live platform overview from Product, Inventory, and Order microservices.
          </Text>
        </div>
        <Space>
          <Link to={ROUTES.ADMIN_PRODUCT_NEW}>
            <Button type="primary">New Product</Button>
          </Link>
          <Link to={ROUTES.ADMIN_INVENTORY}>
            <Button>Manage Inventory</Button>
          </Link>
        </Space>
      </div>

      {error && <Alert type="error" showIcon message="Dashboard Load Error" description={error} />}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <Skeleton active paragraph={{ rows: 1 }} />
            </Card>
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <Statistic
                title="Total Products"
                value={products.length}
                prefix={<AppstoreOutlined className="text-blue-600" />}
                suffix={
                  <Text type="secondary" className="text-xs ml-1">
                    ({products.filter((p) => p.available).length} active)
                  </Text>
                }
              />
            </Card>

            <Card>
              <Statistic
                title="Total Orders"
                value={orders.length}
                prefix={<ShoppingOutlined className="text-emerald-600" />}
              />
            </Card>

            <Card>
              <Statistic
                title="Total Available Stock"
                value={totalStockUnits}
                prefix={<DatabaseOutlined className="text-indigo-600" />}
                suffix="units"
              />
            </Card>

            <Card>
              <Statistic
                title="Low-Stock Alerts (≤ 5)"
                value={lowStockItems.length}
                prefix={<ExclamationCircleOutlined className="text-amber-500" />}
              />
            </Card>
          </div>

          {/* Order Status Summary */}
          <Card title="Order Status Summary">
            {orderStatusSummary.length === 0 ? (
              <Text type="secondary">No orders have been placed yet.</Text>
            ) : (
              <Space wrap size="middle">
                {orderStatusSummary.map(([status, count]) => (
                  <div
                    key={status}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 flex items-center gap-3"
                  >
                    <OrderStatusBadge status={status} />
                    <Tag className="!m-0 font-semibold">{count}</Tag>
                  </div>
                ))}
              </Space>
            )}
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card
              title="Recent Orders"
              extra={
                <Link to={ROUTES.ADMIN_ORDERS} className="text-sm text-blue-600 hover:underline">
                  View all →
                </Link>
              }
            >
              {recentOrders.length === 0 ? (
                <Empty description="No recent orders" />
              ) : (
                <Table
                  rowKey="id"
                  columns={recentOrderCols}
                  dataSource={recentOrders}
                  pagination={false}
                  size="small"
                  scroll={{ x: 480 }}
                />
              )}
            </Card>

            <Card
              title="Low-Stock Products"
              extra={
                <Link to={ROUTES.ADMIN_INVENTORY} className="text-sm text-blue-600 hover:underline">
                  Inventory →
                </Link>
              }
            >
              {lowStockItems.length === 0 ? (
                <Empty description="All tracked inventory items have healthy stock (> 5 units)." />
              ) : (
                <Table
                  rowKey="id"
                  columns={lowStockCols}
                  dataSource={lowStockItems}
                  pagination={{ pageSize: 5, hideOnSinglePage: true }}
                  size="small"
                />
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
