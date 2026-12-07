import React, { useEffect, useMemo, useState } from 'react';
import { EyeOutlined, SearchOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Input, Select, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import { ordersApi } from '../../services/api';
import type { Order } from '../../types/api';
import { formatCurrency, formatDateTime } from '../../utils/format';

const { Title, Text } = Typography;

export const AdminOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const list = await ordersApi.getAll();
        if (!active) return;
        const sorted = [...(Array.isArray(list) ? list : [])].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setOrders(sorted);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load orders');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const statuses = useMemo(
    () => Array.from(new Set(orders.map((o) => (o.status || '').toUpperCase()).filter(Boolean))),
    [orders]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'ALL' && (o.status || '').toUpperCase() !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(o.id).includes(q) ||
        (o.customerUsername || '').toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const columns: ColumnsType<Order> = [
    {
      title: 'Order #',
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
      key: 'customer',
      render: (_, o) => o.customerUsername || `Customer #${o.customerId}`,
    },
    {
      title: 'Items',
      key: 'items',
      render: (_, o) => o.items?.reduce((sum, i) => sum + i.quantity, 0) || 0,
    },
    {
      title: 'Total',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (amt: number) => <span className="font-semibold">{formatCurrency(amt)}</span>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => <OrderStatusBadge status={s} />,
    },
    {
      title: 'Placed On',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (d: string) => formatDateTime(d),
    },
    {
      title: 'Action',
      key: 'action',
      align: 'right',
      render: (_, o) => (
        <Link to={ROUTES.adminOrderDetail(o.id)}>
          <Button size="small" icon={<EyeOutlined />}>
            View
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Title level={2} className="!mb-1">
          Order Management
        </Title>
        <Text type="secondary">Inspect customer orders and itemized order details across the platform.</Text>
      </div>

      {error && <Alert type="error" showIcon message={error} />}

      <Card>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order # or customer username..."
            prefix={<SearchOutlined className="text-slate-400" />}
            allowClear
            className="w-full sm:w-72"
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            className="w-44"
            options={[
              { value: 'ALL', label: 'All Statuses' },
              ...statuses.map((s) => ({ value: s, label: s })),
            ]}
          />
        </div>

        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={filtered}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 720 }}
        />
      </Card>
    </div>
  );
};
