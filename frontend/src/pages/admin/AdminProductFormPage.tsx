import React, { useEffect, useState } from 'react';
import { ArrowLeftOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Skeleton,
  Space,
  Switch,
  Typography,
} from 'antd';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { ProductImage } from '../../components/common/ProductImage';
import { productsApi } from '../../services/api';
import type { ProductRequest } from '../../types/api';

const { Title, Text } = Typography;

export const AdminProductFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [form] = Form.useForm<ProductRequest>();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const imageUrlValue = Form.useWatch('imageUrl', form);

  useEffect(() => {
    if (!isEdit || !id) return;
    const productId = Number(id);
    if (!productId || Number.isNaN(productId)) {
      setError('Invalid product ID.');
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      setLoading(true);
      try {
        const prod = await productsApi.getById(productId);
        if (!active) return;
        form.setFieldsValue({
          name: prod.name,
          description: prod.description || '',
          price: Number(prod.price),
          sku: prod.sku,
          available: prod.available,
          imageUrl: prod.imageUrl || '',
        });
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load product');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, isEdit, form]);

  const handleSubmit = async (values: ProductRequest) => {
    setSaving(true);
    setError(null);
    const payload: ProductRequest = {
      name: values.name.trim(),
      description: values.description?.trim() || undefined,
      price: Number(values.price),
      sku: values.sku.trim(),
      available: Boolean(values.available),
      imageUrl: values.imageUrl?.trim() || undefined,
    };

    try {
      if (isEdit && id) {
        await productsApi.update(Number(id), payload);
        message.success('Product updated');
      } else {
        await productsApi.create(payload);
        message.success('Product created');
      }
      navigate(ROUTES.ADMIN_PRODUCTS);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Title level={2} className="!mb-1">
            {isEdit ? 'Edit Product' : 'Create Product'}
          </Title>
          <Text type="secondary">
            {isEdit
              ? 'Update catalogue details, pricing, and availability.'
              : 'Add a new product to the catalogue.'}
          </Text>
        </div>
        <Link to={ROUTES.ADMIN_PRODUCTS}>
          <Button icon={<ArrowLeftOutlined />}>Back to Products</Button>
        </Link>
      </div>

      {error && <Alert type="error" showIcon message={error} />}

      <Card>
        {loading ? (
          <Skeleton active paragraph={{ rows: 6 }} />
        ) : (
          <Form
            form={form}
            layout="vertical"
            initialValues={{ available: true }}
            onFinish={handleSubmit}
          >
            <Form.Item
              label="Product Name"
              name="name"
              rules={[
                { required: true, message: 'Product name is required' },
                { max: 150, message: 'Must be at most 150 characters' },
              ]}
            >
              <Input placeholder="e.g., Wireless Ergonomic Mouse" />
            </Form.Item>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Form.Item
                label="SKU"
                name="sku"
                rules={[
                  { required: true, message: 'SKU is required' },
                  { max: 64, message: 'Must be at most 64 characters' },
                ]}
              >
                <Input placeholder="e.g., ELEC-MOUSE-01" />
              </Form.Item>

              <Form.Item
                label="Price (USD)"
                name="price"
                rules={[
                  { required: true, message: 'Price is required' },
                  { type: 'number', min: 0.01, message: 'Price must be greater than $0.00' },
                ]}
              >
                <InputNumber className="!w-full" min={0.01} step={0.01} precision={2} prefix="$" />
              </Form.Item>
            </div>

            <Form.Item label="Description" name="description">
              <Input.TextArea rows={4} placeholder="Describe features, specifications, and materials..." />
            </Form.Item>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
              <Form.Item
                label="Image URL"
                name="imageUrl"
                className="sm:col-span-2"
                rules={[{ max: 500, message: 'URL must be at most 500 characters' }]}
              >
                <Input placeholder="https://example.com/product.jpg" />
              </Form.Item>
              <div>
                <Text type="secondary" className="text-xs block mb-2">
                  Preview
                </Text>
                <ProductImage
                  src={imageUrlValue}
                  alt="Preview"
                  className="w-full h-24 rounded border border-slate-200 dark:border-zinc-800"
                />
              </div>
            </div>

            <Form.Item label="Available in Storefront" name="available" valuePropName="checked">
              <Switch />
            </Form.Item>

            <Space>
              <Button type="primary" htmlType="submit" loading={saving}>
                {isEdit ? 'Save Changes' : 'Create Product'}
              </Button>
              <Link to={ROUTES.ADMIN_PRODUCTS}>
                <Button>Cancel</Button>
              </Link>
            </Space>
          </Form>
        )}
      </Card>
    </div>
  );
};
