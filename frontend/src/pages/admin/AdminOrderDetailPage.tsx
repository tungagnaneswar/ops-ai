import React, { useEffect, useState } from 'react';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Descriptions, Skeleton, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link, useParams } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import { ordersApi } from '../../services/api';
import type { Order, OrderItemResponse } from '../../types/api';
import { formatCurrency, formatDateTime } from '../../utils/format';

const { Title } = Typography;

export const AdminOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const orderId = Number(id);
    if (!orderId || Number.isNaN(orderId)) {
      setError('Invalid order ID.');
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      setLoading(true);
      try {
        const data = await ordersApi.getById(orderId);
        if (active) setOrder(data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load order');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  const itemCols: ColumnsType<OrderItemResponse> = [
    { title: 'Product', dataIndex: 'productName', key: 'productName' },
    {
      title: 'SKU',
      dataIndex: 'sku',
      key: 'sku',
      render: (sku: string) => <span className="font-mono text-xs">{sku}</span>,
    },
    {
      title: 'Unit Price',
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      render: (p: number) => formatCurrency(p),
    },
    { title: 'Quantity', dataIndex: 'quantity', key: 'quantity' },
    {
      title: 'Line Total',
      dataIndex: 'lineTotal',
      key: 'lineTotal',
      align: 'right',
      render: (t: number) => <span className="font-semibold">{formatCurrency(t)}</span>,
    },
  ];

  if (loading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 5 }} />
      </Card>
    );
  }

  if (error || !order) {
    return (
      <div className="space-y-4">
        <Alert type="error" showIcon message={error || 'Order not found'} />
        <Link to={ROUTES.ADMIN_ORDERS}>
          <Button icon={<ArrowLeftOutlined />}>Back to Orders</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Title level={2} className="!mb-0">
          Order #{order.id}
        </Title>
        <Link to={ROUTES.ADMIN_ORDERS}>
          <Button icon={<ArrowLeftOutlined />}>Back to Orders</Button>
        </Link>
      </div>

      <Card>
        <Descriptions bordered column={{ xs: 1, sm: 2, lg: 4 }} size="small">
          <Descriptions.Item label="Status">
            <OrderStatusBadge status={order.status} />
          </Descriptions.Item>
          <Descriptions.Item label="Customer">
            {order.customerUsername || `Customer #${order.customerId}`}
          </Descriptions.Item>
          <Descriptions.Item label="Placed On">{formatDateTime(order.createdAt)}</Descriptions.Item>
          <Descriptions.Item label="Order Total">
            <span className="font-bold">{formatCurrency(order.totalAmount)}</span>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="Line Items">
        <Table
          rowKey={(item) => `${item.productId}-${item.sku}`}
          columns={itemCols}
          dataSource={order.items || []}
          pagination={false}
          scroll={{ x: 540 }}
        />
      </Card>
    </div>
  );
};
