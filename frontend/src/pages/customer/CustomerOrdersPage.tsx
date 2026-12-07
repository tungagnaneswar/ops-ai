import React, { useEffect, useState } from 'react';
import { BellOutlined, EyeOutlined, ShoppingOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Empty, List, Skeleton, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import { notificationsApi, ordersApi } from '../../services/api';
import type { NotificationRecord, Order } from '../../types/api';
import { formatCurrency, formatDateTime } from '../../utils/format';

const { Title, Text } = Typography;

export const CustomerOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [orderList, notifList] = await Promise.all([
          ordersApi.getAll(),
          notificationsApi.getAll().catch(() => [] as NotificationRecord[]),
        ]);
        if (!active) return;
        const sorted = [...(Array.isArray(orderList) ? orderList : [])].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setOrders(sorted);
        setNotifications(Array.isArray(notifList) ? notifList : []);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load your orders');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const columns: ColumnsType<Order> = [
    {
      title: 'Order #',
      dataIndex: 'id',
      key: 'id',
      render: (id: number) => (
        <Link to={ROUTES.myOrderDetail(id)} className="font-semibold text-blue-600 hover:underline">
          #{id}
        </Link>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val: string) => formatDateTime(val),
    },
    {
      title: 'Items',
      key: 'items',
      render: (_, record) => {
        const count = record.items?.reduce((sum, i) => sum + i.quantity, 0) || 0;
        return `${count} item${count === 1 ? '' : 's'}`;
      },
    },
    {
      title: 'Total',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (amount: number) => <span className="font-semibold">{formatCurrency(amount)}</span>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <OrderStatusBadge status={status} />,
    },
    {
      title: 'Action',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        <Link to={ROUTES.myOrderDetail(record.id)}>
          <Button size="small" icon={<EyeOutlined />}>
            Details
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Title level={2} className="!mb-1">
            My Orders
          </Title>
          <Text type="secondary">View your order history, item breakdown, and confirmation status.</Text>
        </div>
        <Link to={ROUTES.PRODUCTS}>
          <Button type="primary" icon={<ShoppingOutlined />}>
            Shop Products
          </Button>
        </Link>
      </div>

      {error && <Alert type="error" message="Unable to load orders" description={error} showIcon />}

      <Card>
        {loading ? (
          <Skeleton active paragraph={{ rows: 5 }} />
        ) : orders.length === 0 ? (
          <Empty description="You haven't placed any orders yet.">
            <Link to={ROUTES.PRODUCTS}>
              <Button type="primary">Start Shopping</Button>
            </Link>
          </Empty>
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={orders}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            scroll={{ x: 640 }}
          />
        )}
      </Card>

      {notifications.length > 0 && (
        <Card
          title={
            <span>
              <BellOutlined className="mr-2" />
              Order Notifications
            </span>
          }
        >
          <List
            size="small"
            dataSource={notifications.slice(0, 6)}
            renderItem={(notif) => (
              <List.Item>
                <List.Item.Meta
                  title={
                    <div className="flex items-center gap-2">
                      <span>Order #{notif.orderId}</span>
                      <Tag color="green">{notif.status}</Tag>
                    </div>
                  }
                  description={`${notif.message} · ${formatDateTime(notif.createdAt)}`}
                />
              </List.Item>
            )}
          />
        </Card>
      )}
    </div>
  );
};
