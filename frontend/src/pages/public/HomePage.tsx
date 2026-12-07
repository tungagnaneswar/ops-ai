import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightOutlined,
  CheckCircleOutlined,
  SafetyCertificateOutlined,
  ShoppingCartOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { Alert, App, Button, Card, Skeleton, Typography } from 'antd';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { ProductImage } from '../../components/common/ProductImage';
import { StockStatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { inventoryApi, productsApi } from '../../services/api';
import type { InventoryItem, Product } from '../../types/api';
import { formatCurrency } from '../../utils/format';

const { Title, Paragraph, Text } = Typography;

export const HomePage: React.FC = () => {
  const { isAdmin } = useAuth();
  const { addToCart } = useCart();
  const { message } = App.useApp();

  const [products, setProducts] = useState<Product[]>([]);
  const [inventoryMap, setInventoryMap] = useState<Record<number, InventoryItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [prodList, invList] = await Promise.all([
          productsApi.getAll(true),
          inventoryApi.getAll().catch(() => [] as InventoryItem[]),
        ]);
        if (!active) return;
        setProducts(Array.isArray(prodList) ? prodList : []);
        const map: Record<number, InventoryItem> = {};
        for (const item of invList) {
          map[item.productId] = item;
        }
        setInventoryMap(map);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load storefront products');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const featuredProducts = useMemo(() => products.slice(0, 4), [products]);
  const newArrivals = useMemo(
    () =>
      [...products]
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
        .slice(0, 4),
    [products]
  );

  const handleQuickAdd = (product: Product) => {
    const stock = inventoryMap[product.id]?.availableQuantity;
    if (!product.available || (stock !== undefined && stock <= 0)) {
      message.warning('This product is currently out of stock');
      return;
    }
    addToCart(product, 1);
    message.success(`Added "${product.name}" to your cart`);
  };

  const renderProductGrid = (items: Product[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {items.map((product) => {
        const stock = inventoryMap[product.id]?.availableQuantity;
        const canOrder = product.available && (stock === undefined || stock > 0);
        return (
          <Card
            key={product.id}
            hoverable
            className="flex flex-col overflow-hidden"
            styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column', padding: 16 } }}
            cover={
              <Link to={ROUTES.productDetail(product.id)} className="block overflow-hidden">
                <ProductImage
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-52 transition-transform duration-300 hover:scale-105"
                />
              </Link>
            }
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <Text type="secondary" className="text-xs font-mono">
                {product.sku}
              </Text>
              <StockStatusBadge available={product.available} quantity={stock} />
            </div>

            <Link
              to={ROUTES.productDetail(product.id)}
              className="font-semibold text-base text-slate-900 dark:text-white hover:text-blue-600 line-clamp-1 mb-1"
            >
              {product.name}
            </Link>

            <Paragraph type="secondary" className="!text-sm !mb-4 line-clamp-2 flex-1">
              {product.description || 'Quality product verified in our live catalogue.'}
            </Paragraph>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <span className="text-lg font-bold text-slate-900 dark:text-white">
                {formatCurrency(product.price)}
              </span>
              {!isAdmin && (
                <Button
                  type="primary"
                  size="small"
                  icon={<ShoppingCartOutlined />}
                  disabled={!canOrder}
                  onClick={() => handleQuickAdd(product)}
                >
                  Add
                </Button>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-white dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-medium mb-4">
              Live Catalogue & Real-Time Inventory
            </div>
            <Title level={1} className="!text-3xl sm:!text-5xl !font-bold !tracking-tight !mb-4">
              Shop curated essentials with instant stock verification.
            </Title>
            <Paragraph className="!text-base sm:!text-lg text-slate-600 dark:text-zinc-300 !mb-8 max-w-2xl">
              Browse available products cached for fast discovery, check live warehouse stock
              before adding to your cart, and place orders directly with event-driven confirmation.
            </Paragraph>
            <div className="flex flex-wrap gap-3">
              <Link to={ROUTES.PRODUCTS}>
                <Button type="primary" size="large" icon={<ArrowRightOutlined />} iconPosition="end">
                  Browse Catalogue
                </Button>
              </Link>
              {!isAdmin && (
                <Link to={ROUTES.MY_ORDERS}>
                  <Button size="large">Track My Orders</Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
        {error && <Alert type="error" message="Storefront Error" description={error} showIcon />}

        {/* Featured Products */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <Title level={3} className="!mb-1">
                Featured Products
              </Title>
              <Text type="secondary">Available items ready for immediate order placement</Text>
            </div>
            <Link to={ROUTES.PRODUCTS} className="text-sm font-medium text-blue-600 hover:underline">
              View all →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((key) => (
                <Card key={key}>
                  <Skeleton active paragraph={{ rows: 3 }} />
                </Card>
              ))}
            </div>
          ) : featuredProducts.length > 0 ? (
            renderProductGrid(featuredProducts)
          ) : (
            <Card>
              <Text type="secondary">
                No products are currently published in the catalogue. Check back soon or add products
                from the Admin Console.
              </Text>
            </Card>
          )}
        </section>

        {/* New Arrivals */}
        {!loading && newArrivals.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <div>
                <Title level={3} className="!mb-1">
                  New Arrivals
                </Title>
                <Text type="secondary">Most recently added to the platform</Text>
              </div>
              <Link to={`${ROUTES.PRODUCTS}?sort=newest`} className="text-sm font-medium text-blue-600 hover:underline">
                See latest →
              </Link>
            </div>
            {renderProductGrid(newArrivals)}
          </section>
        )}

        {/* Shopping Benefits */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
          <Card className="border-slate-200 dark:border-zinc-800">
            <ThunderboltOutlined className="text-2xl text-blue-600 mb-3" />
            <Title level={5} className="!mb-1">
              Fast Redis-Cached Catalogue
            </Title>
            <Text type="secondary" className="text-sm">
              Product listings and detail views load quickly from the Product microservice cache.
            </Text>
          </Card>

          <Card className="border-slate-200 dark:border-zinc-800">
            <SafetyCertificateOutlined className="text-2xl text-blue-600 mb-3" />
            <Title level={5} className="!mb-1">
              Atomic Stock Reservation
            </Title>
            <Text type="secondary" className="text-sm">
              Every order checks and reserves available inventory before confirmation so you never
              order out-of-stock items.
            </Text>
          </Card>

          <Card className="border-slate-200 dark:border-zinc-800">
            <CheckCircleOutlined className="text-2xl text-blue-600 mb-3" />
            <Title level={5} className="!mb-1">
              Direct Order Confirmation
            </Title>
            <Text type="secondary" className="text-sm">
              Orders are confirmed immediately without external payment redirects and recorded via
              Kafka notifications.
            </Text>
          </Card>
        </section>
      </div>
    </div>
  );
};
