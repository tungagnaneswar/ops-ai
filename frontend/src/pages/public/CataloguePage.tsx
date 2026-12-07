import React, { useEffect, useMemo, useState } from 'react';
import { SearchOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Input,
  Pagination,
  Select,
  Skeleton,
  Switch,
  Typography,
} from 'antd';
import { Link, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { ProductImage } from '../../components/common/ProductImage';
import { StockStatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { inventoryApi, productsApi } from '../../services/api';
import type { InventoryItem, Product } from '../../types/api';
import { formatCurrency } from '../../utils/format';

const { Title, Paragraph, Text } = Typography;
const PAGE_SIZE = 12;

export const CataloguePage: React.FC = () => {
  const { isAdmin } = useAuth();
  const { addToCart } = useCart();
  const { message } = App.useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [inventoryMap, setInventoryMap] = useState<Record<number, InventoryItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<string>(searchParams.get('sort') || 'newest');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const urlQuery = searchParams.get('q') || '';
    setQuery(urlQuery);
    setCurrentPage(1);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [prodList, invList] = await Promise.all([
          productsApi.getAll(false),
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
          setError(err instanceof Error ? err.message : 'Failed to load products');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesText =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      if (!matchesText) return false;

      if (inStockOnly) {
        const stock = inventoryMap[p.id]?.availableQuantity;
        if (!p.available || stock === undefined || stock <= 0) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return Number(a.price) - Number(b.price);
        case 'price-desc':
          return Number(b.price) - Number(a.price);
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'newest':
        default:
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
    });
  }, [products, inventoryMap, query, inStockOnly, sortBy]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, currentPage]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setCurrentPage(1);
    const next = new URLSearchParams(searchParams);
    if (value.trim()) {
      next.set('q', value.trim());
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  };

  const handleAddToCart = (product: Product) => {
    const stock = inventoryMap[product.id]?.availableQuantity;
    if (!product.available || (stock !== undefined && stock <= 0)) {
      message.warning('This product is out of stock');
      return;
    }
    addToCart(product, 1);
    message.success(`Added "${product.name}" to cart`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Title level={2} className="!mb-1">
            Product Catalogue
          </Title>
          <Text type="secondary">
            {loading
              ? 'Loading products...'
              : `${filteredProducts.length} product${filteredProducts.length === 1 ? '' : 's'} found`}
          </Text>
        </div>

        {/* Search, Filter & Sort Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Search by name, SKU, or description..."
            allowClear
            prefix={<SearchOutlined className="text-slate-400" />}
            className="w-full sm:w-64"
          />

          <Select
            value={sortBy}
            onChange={(val) => {
              setSortBy(val);
              setCurrentPage(1);
            }}
            className="w-44"
            options={[
              { value: 'newest', label: 'Sort: Newest' },
              { value: 'price-asc', label: 'Price: Low to High' },
              { value: 'price-desc', label: 'Price: High to Low' },
              { value: 'name-asc', label: 'Name: A to Z' },
            ]}
          />

          <label className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-zinc-300 cursor-pointer">
            <Switch
              size="small"
              checked={inStockOnly}
              onChange={(checked) => {
                setInStockOnly(checked);
                setCurrentPage(1);
              }}
            />
            <span>In stock only</span>
          </label>
        </div>
      </div>

      {error && <Alert type="error" message="Unable to load catalogue" description={error} showIcon />}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <Card key={n}>
              <Skeleton active paragraph={{ rows: 3 }} />
            </Card>
          ))}
        </div>
      ) : paginatedProducts.length === 0 ? (
        <Card className="py-10">
          <Empty
            description={
              query || inStockOnly
                ? 'No products match your search or stock filter.'
                : 'No products available in the catalogue yet.'
            }
          >
            {(query || inStockOnly) && (
              <Button
                onClick={() => {
                  handleQueryChange('');
                  setInStockOnly(false);
                }}
              >
                Clear Filters
              </Button>
            )}
          </Empty>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {paginatedProducts.map((product) => {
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
                    {product.description || 'No description provided.'}
                  </Paragraph>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800">
                    <span className="text-lg font-bold text-slate-900 dark:text-white">
                      {formatCurrency(product.price)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link to={ROUTES.productDetail(product.id)}>
                        <Button size="small">Details</Button>
                      </Link>
                      {!isAdmin && (
                        <Button
                          type="primary"
                          size="small"
                          icon={<ShoppingCartOutlined />}
                          disabled={!canOrder}
                          onClick={() => handleAddToCart(product)}
                        >
                          Add
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {filteredProducts.length > PAGE_SIZE && (
            <div className="flex justify-center pt-4">
              <Pagination
                current={currentPage}
                pageSize={PAGE_SIZE}
                total={filteredProducts.length}
                onChange={setCurrentPage}
                showSizeChanger={false}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
};
