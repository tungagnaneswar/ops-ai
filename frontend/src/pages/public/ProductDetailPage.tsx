import React, { useEffect, useState } from 'react';
import { ArrowLeftOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Breadcrumb,
  Button,
  Card,
  Descriptions,
  InputNumber,
  Skeleton,
  Space,
  Typography,
} from 'antd';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { ProductImage } from '../../components/common/ProductImage';
import { StockStatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { inventoryApi, productsApi } from '../../services/api';
import type { InventoryItem, Product } from '../../types/api';
import { formatCurrency, formatDate } from '../../utils/format';

const { Title, Paragraph, Text } = Typography;

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdmin, isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { message } = App.useApp();

  const [product, setProduct] = useState<Product | null>(null);
  const [inventory, setInventory] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const productId = Number(id);
    if (!productId || Number.isNaN(productId)) {
      setError('Invalid product identifier.');
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [prod, inv] = await Promise.all([
          productsApi.getById(productId),
          inventoryApi.getByProductId(productId).catch(() => null),
        ]);
        if (!active) return;
        setProduct(prod);
        setInventory(inv);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Product not found');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Card>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
        <Alert
          type="error"
          message="Product Unavailable"
          description={error || 'The requested product could not be loaded.'}
          showIcon
        />
        <Link to={ROUTES.PRODUCTS}>
          <Button icon={<ArrowLeftOutlined />}>Back to Catalogue</Button>
        </Link>
      </div>
    );
  }

  const availableQty = inventory?.availableQuantity;
  const maxOrderable = availableQty !== undefined ? availableQty : 99;
  const isOutOfStock = !product.available || (availableQty !== undefined && availableQty <= 0);

  const handleAddToCart = (redirectToCart = false) => {
    if (isOutOfStock) {
      message.warning('This product is currently unavailable for purchase');
      return;
    }
    const safeQty = Math.max(1, Math.min(quantity, maxOrderable));
    addToCart(product, safeQty);
    message.success(`Added ${safeQty} × "${product.name}" to your cart`);
    if (redirectToCart) {
      navigate(isAuthenticated ? ROUTES.CART : ROUTES.LOGIN, {
        state: isAuthenticated ? undefined : { from: { pathname: ROUTES.CART } },
      });
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Breadcrumb
        items={[
          { title: <Link to={ROUTES.HOME}>Home</Link> },
          { title: <Link to={ROUTES.PRODUCTS}>Catalogue</Link> },
          { title: <span>{product.name}</span> },
        ]}
      />

      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
            <ProductImage src={product.imageUrl} alt={product.name} className="w-full h-80 sm:h-96" />
          </div>

          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Text type="secondary" className="font-mono text-xs uppercase tracking-wider">
                  SKU: {product.sku}
                </Text>
                <StockStatusBadge available={product.available} quantity={availableQty} />
              </div>

              <Title level={2} className="!mb-1">
                {product.name}
              </Title>

              <div className="text-3xl font-bold text-slate-900 dark:text-white">
                {formatCurrency(product.price)}
              </div>

              <Paragraph className="text-slate-600 dark:text-zinc-300 text-base leading-relaxed">
                {product.description || 'No detailed product description has been provided yet.'}
              </Paragraph>

              <Descriptions column={1} size="small" bordered className="pt-2">
                <Descriptions.Item label="Catalogue Status">
                  {product.available ? 'Active' : 'Disabled'}
                </Descriptions.Item>
                <Descriptions.Item label="Available Stock">
                  {availableQty !== undefined ? `${availableQty} units` : 'Not tracked yet'}
                </Descriptions.Item>
                <Descriptions.Item label="Listed On">{formatDate(product.createdAt)}</Descriptions.Item>
              </Descriptions>
            </div>

            {isAdmin ? (
              <Alert
                type="info"
                showIcon
                message="Administrator Account"
                description={
                  <Space direction="vertical" size="small">
                    <span>Admins manage catalogue items from the Admin Console.</span>
                    <Link to={ROUTES.adminProductEdit(product.id)}>
                      <Button size="small" type="primary">
                        Edit Product in Admin
                      </Button>
                    </Link>
                  </Space>
                }
              />
            ) : isOutOfStock ? (
              <Alert
                type="warning"
                showIcon
                message="Currently Out of Stock"
                description="This product cannot be added to your cart until inventory is restocked."
              />
            ) : (
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-zinc-800">
                <div className="flex items-center gap-4">
                  <Text strong>Quantity:</Text>
                  <InputNumber
                    min={1}
                    max={Math.max(1, maxOrderable)}
                    value={quantity}
                    onChange={(val) => setQuantity(val || 1)}
                  />
                  {availableQty !== undefined && (
                    <Text type="secondary" className="text-xs">
                      {availableQty} available
                    </Text>
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    type="primary"
                    size="large"
                    icon={<ShoppingCartOutlined />}
                    onClick={() => handleAddToCart(false)}
                  >
                    Add to Cart
                  </Button>
                  <Button size="large" onClick={() => handleAddToCart(true)}>
                    Buy Now
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};
