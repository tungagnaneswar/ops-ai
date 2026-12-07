import React, { useEffect, useState } from 'react';
import { ArrowLeftOutlined } from '@ant-design/icons';
import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  Descriptions,
  Skeleton,
  Table,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link, useParams } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import { ordersApi } from '../../services/api';
import type { Order, OrderItemResponse } from '../../types/api';
import { formatCurrency, formatDateTime } from '../../utils/format';

const { Title } = Typography;

export const CustomerOrderDetailPage: React.FC = () => {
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
      setError(null);
      try {
        const data = await ordersApi.getById(orderId);
        if (active) setOrder(data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load order details');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  const itemColumns: ColumnsType<OrderItemResponse> = [
    {
      title: 'Product',
      dataIndex: 'productName',
      key: 'productName',
      render: (name: string, item) => (
        <Link to={ROUTES.productDetail(item.productId)} className="font-medium text-blue-600 hover:underline">
          {name}
        </Link>
      ),
    },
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
    {
      title: 'Quantity',
      dataIndex: 'quantity',
      key: 'quantity',
    },
    {
      title: 'Line Total',
      dataIndex: 'lineTotal',
      key: 'lineTotal',
      align: 'right',
      render: (total: number) => <span className="font-semibold">{formatCurrency(total)}</span>,
    },
  ];

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Card>
          <Skeleton active paragraph={{ rows: 5 }} />
        </Card>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
        <Alert
          type="error"
          showIcon
          message="Order Unavailable"
          description={error || 'Order could not be found.'}
        />
        <Link to={ROUTES.MY_ORDERS}>
          <Button icon={<ArrowLeftOutlined />}>Back to My Orders</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Breadcrumb
        items={[
          { title: <Link to={ROUTES.HOME}>Home</Link> },
          { title: <Link to={ROUTES.MY_ORDERS}>My Orders</Link> },
          { title: <span>Order #{order.id}</span> },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Title level={2} className="!mb-0">
          Order #{order.id}
        </Title>
        <Link to={ROUTES.MY_ORDERS}>
          <Button icon={<ArrowLeftOutlined />}>All Orders</Button>
        </Link>
      </div>

      <Card>
        <Descriptions bordered column={{ xs: 1, sm: 3 }} size="small">
          <Descriptions.Item label="Status">
            <OrderStatusBadge status={order.status} />
          </Descriptions.Item>
          <Descriptions.Item label="Placed On">{formatDateTime(order.createdAt)}</Descriptions.Item>
          <Descriptions.Item label="Order Total">
            <span className="font-bold text-base">{formatCurrency(order.totalAmount)}</span>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="Order Items">
        <Table
          rowKey={(item) => `${item.productId}-${item.sku}`}
          columns={itemColumns}
          dataSource={order.items || []}
          pagination={false}
          scroll={{ x: 540 }}
        />
      </Card>
    </div>
  );
};
