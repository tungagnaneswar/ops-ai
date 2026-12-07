import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Input,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { ProductImage } from '../../components/common/ProductImage';
import { StockStatusBadge } from '../../components/common/StatusBadge';
import { inventoryApi, productsApi } from '../../services/api';
import type { InventoryItem, Product } from '../../types/api';
import { formatCurrency, formatDate } from '../../utils/format';

const { Title, Text } = Typography;

export const AdminProductsPage: React.FC = () => {
  const { message } = App.useApp();

  const [products, setProducts] = useState<Product[]>([]);
  const [inventoryMap, setInventoryMap] = useState<Record<number, InventoryItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodList, invList] = await Promise.all([
        productsApi.getAll(false),
        inventoryApi.getAll().catch(() => [] as InventoryItem[]),
      ]);
      setProducts(Array.isArray(prodList) ? prodList : []);
      const map: Record<number, InventoryItem> = {};
      for (const item of invList) map[item.productId] = item;
      setInventoryMap(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (product: Product) => {
    try {
      await productsApi.delete(product.id);
      message.success(`Deleted "${product.name}"`);
      loadData();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to delete product');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesText =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      if (!matchesText) return false;
      if (availabilityFilter === 'active') return p.available;
      if (availabilityFilter === 'inactive') return !p.available;
      return true;
    });
  }, [products, search, availabilityFilter]);

  const columns: ColumnsType<Product> = [
    {
      title: 'Product',
      key: 'name',
      render: (_, p) => (
        <div className="flex items-center gap-3">
          <ProductImage
            src={p.imageUrl}
            alt={p.name}
            className="w-11 h-11 rounded border border-slate-200 dark:border-zinc-800 shrink-0"
          />
          <div className="min-w-0">
            <div className="font-semibold text-slate-900 dark:text-white truncate">{p.name}</div>
            <div className="text-xs font-mono text-slate-500">{p.sku}</div>
          </div>
        </div>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      sorter: (a, b) => Number(a.price) - Number(b.price),
      render: (price: number) => <span className="font-medium">{formatCurrency(price)}</span>,
    },
    {
      title: 'Catalogue Status',
      dataIndex: 'available',
      key: 'available',
      render: (available: boolean) =>
        available ? <Tag color="green">Active</Tag> : <Tag color="default">Disabled</Tag>,
    },
    {
      title: 'Stock',
      key: 'stock',
      render: (_, p) => (
        <StockStatusBadge
          available={p.available}
          quantity={inventoryMap[p.id]?.availableQuantity}
        />
      ),
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (d: string) => formatDate(d),
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, p) => (
        <Space>
          <Link to={ROUTES.adminProductEdit(p.id)}>
            <Button size="small" icon={<EditOutlined />}>
              Edit
            </Button>
          </Link>
          <Popconfirm
            title={`Delete "${p.name}"?`}
            description="This permanently removes the product from the catalogue."
            onConfirm={() => handleDelete(p)}
            okText="Delete"
            okButtonProps={{ danger: true }}
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Title level={2} className="!mb-1">
            Product Management
          </Title>
          <Text type="secondary">Create, update, enable/disable, or remove catalogue products.</Text>
        </div>
        <Link to={ROUTES.ADMIN_PRODUCT_NEW}>
          <Button type="primary" icon={<PlusOutlined />}>
            Add Product
          </Button>
        </Link>
      </div>

      {error && <Alert type="error" showIcon message={error} />}

      <Card>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or SKU..."
            prefix={<SearchOutlined className="text-slate-400" />}
            allowClear
            className="w-full sm:w-72"
          />
          <Select
            value={availabilityFilter}
            onChange={setAvailabilityFilter}
            className="w-40"
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'active', label: 'Active Only' },
              { value: 'inactive', label: 'Disabled Only' },
            ]}
          />
        </div>

        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={filtered}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 760 }}
        />
      </Card>
    </div>
  );
};
