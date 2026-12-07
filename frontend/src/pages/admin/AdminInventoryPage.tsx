import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Table,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { StockStatusBadge } from '../../components/common/StatusBadge';
import { inventoryApi, productsApi } from '../../services/api';
import type { InventoryItem, Product } from '../../types/api';
import { formatDateTime } from '../../utils/format';

const { Title, Text } = Typography;

interface CombinedInventoryRow {
  product: Product;
  inventory?: InventoryItem;
}

export const AdminInventoryPage: React.FC = () => {
  const { message } = App.useApp();

  const [products, setProducts] = useState<Product[]>([]);
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<{ productId: number; quantity: number }>();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prods, inv] = await Promise.all([productsApi.getAll(false), inventoryApi.getAll()]);
      setProducts(Array.isArray(prods) ? prods : []);
      setInventoryList(Array.isArray(inv) ? inv : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inventory data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const rows = useMemo<CombinedInventoryRow[]>(() => {
    const invMap: Record<number, InventoryItem> = {};
    for (const item of inventoryList) invMap[item.productId] = item;

    const q = search.trim().toLowerCase();
    return products
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      .map((product) => ({
        product,
        inventory: invMap[product.id],
      }));
  }, [products, inventoryList, search]);

  const openSetStockModal = (product?: Product, currentQty?: number) => {
    form.setFieldsValue({
      productId: product?.id,
      quantity: currentQty ?? 10,
    });
    setModalOpen(true);
  };

  const handleSetStock = async (values: { productId: number; quantity: number }) => {
    setSaving(true);
    try {
      await inventoryApi.setStock(values.productId, values.quantity);
      message.success('Stock level saved');
      setModalOpen(false);
      loadData();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to update stock');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjust = async (productId: number, delta: number) => {
    try {
      await inventoryApi.adjustStock(productId, delta);
      message.success(`Adjusted stock by ${delta > 0 ? `+${delta}` : delta}`);
      loadData();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Unable to adjust stock');
    }
  };

  const columns: ColumnsType<CombinedInventoryRow> = [
    {
      title: 'Product',
      key: 'product',
      render: (_, row) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{row.product.name}</div>
          <div className="text-xs font-mono text-slate-500">{row.product.sku}</div>
        </div>
      ),
    },
    {
      title: 'Available Qty',
      key: 'availableQuantity',
      render: (_, row) =>
        row.inventory ? (
          <span className="font-semibold">{row.inventory.availableQuantity}</span>
        ) : (
          <Text type="secondary">Not initialized</Text>
        ),
    },
    {
      title: 'Reserved Qty',
      key: 'reservedQuantity',
      render: (_, row) => row.inventory?.reservedQuantity ?? 0,
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, row) => (
        <StockStatusBadge
          available={row.product.available}
          quantity={row.inventory?.availableQuantity}
        />
      ),
    },
    {
      title: 'Last Updated',
      key: 'updatedAt',
      render: (_, row) => formatDateTime(row.inventory?.updatedAt),
    },
    {
      title: 'Stock Actions',
      key: 'actions',
      align: 'right',
      render: (_, row) => (
        <Space wrap>
          {row.inventory && (
            <>
              <Button
                size="small"
                disabled={row.inventory.availableQuantity <= 0}
                onClick={() => handleAdjust(row.product.id, -1)}
              >
                -1
              </Button>
              <Button size="small" onClick={() => handleAdjust(row.product.id, 1)}>
                +1
              </Button>
              <Button size="small" onClick={() => handleAdjust(row.product.id, 10)}>
                +10
              </Button>
            </>
          )}
          <Button
            size="small"
            type={row.inventory ? 'default' : 'primary'}
            onClick={() => openSetStockModal(row.product, row.inventory?.availableQuantity)}
          >
            {row.inventory ? 'Set Stock' : 'Initialize Stock'}
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Title level={2} className="!mb-1">
            Inventory Management
          </Title>
          <Text type="secondary">Monitor available/reserved stock and adjust product quantities.</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openSetStockModal()}>
          Set Stock Level
        </Button>
      </div>

      {error && <Alert type="error" showIcon message={error} />}

      <Card>
        <div className="mb-4">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by product name or SKU..."
            prefix={<SearchOutlined className="text-slate-400" />}
            allowClear
            className="w-full sm:w-72"
          />
        </div>

        <Table
          rowKey={(row) => row.product.id}
          loading={loading}
          columns={columns}
          dataSource={rows}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 760 }}
        />
      </Card>

      <Modal
        title="Set Product Stock Level"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSetStock}>
          <Form.Item
            label="Product"
            name="productId"
            rules={[{ required: true, message: 'Select a product' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Choose product"
              options={products.map((p) => ({
                value: p.id,
                label: `${p.name} (${p.sku})`,
              }))}
            />
          </Form.Item>

          <Form.Item
            label="Available Quantity"
            name="quantity"
            rules={[
              { required: true, message: 'Enter quantity' },
              { type: 'number', min: 0, message: 'Quantity cannot be negative' },
            ]}
          >
            <InputNumber className="!w-full" min={0} />
          </Form.Item>

          <div className="flex justify-end gap-2">
            <Button onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={saving}>
              Save Stock
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
