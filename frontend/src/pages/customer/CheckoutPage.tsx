import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  InfoCircleOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Divider,
  Empty,
  List,
  Result,
  Skeleton,
  Tag,
  Typography,
} from 'antd';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { useCart } from '../../hooks/useCart';
import { inventoryApi, ordersApi } from '../../services/api';
import type { Order } from '../../types/api';
import { formatCurrency } from '../../utils/format';

const { Title, Text } = Typography;

export const CheckoutPage: React.FC = () => {
  const { items, totalItems, totalAmount, clearCart } = useCart();
  const { message } = App.useApp();

  const [stockMap, setStockMap] = useState<Record<number, number | null>>({});
  const [checkingStock, setCheckingStock] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (items.length === 0) {
      setCheckingStock(false);
      return;
    }

    let active = true;
    (async () => {
      setCheckingStock(true);
      const entries = await Promise.all(
        items.map(async ({ product }) => {
          try {
            const inv = await inventoryApi.getByProductId(product.id);
            return [product.id, inv.availableQuantity] as const;
          } catch {
            return [product.id, null] as const;
          }
        })
      );
      if (active) {
        setStockMap(Object.fromEntries(entries));
        setCheckingStock(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [items]);

  if (confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Card>
          <Result
            status="success"
            icon={<CheckCircleOutlined />}
            title={`Order #${confirmedOrder.id} Confirmed`}
            subTitle={`Total amount: ${formatCurrency(confirmedOrder.totalAmount)} · Status: ${confirmedOrder.status}`}
            extra={[
              <Link key="detail" to={ROUTES.myOrderDetail(confirmedOrder.id)}>
                <Button type="primary">View Order Details</Button>
              </Link>,
              <Link key="orders" to={ROUTES.MY_ORDERS}>
                <Button>My Orders</Button>
              </Link>,
              <Link key="shop" to={ROUTES.PRODUCTS}>
                <Button>Continue Shopping</Button>
              </Link>,
            ]}
          />
        </Card>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Card className="py-10">
          <Empty description="Your cart is empty. Add products before checking out.">
            <Link to={ROUTES.PRODUCTS}>
              <Button type="primary" icon={<ShoppingOutlined />}>
                Browse Catalogue
              </Button>
            </Link>
          </Empty>
        </Card>
      </div>
    );
  }

  const hasStockIssue = items.some(({ product, quantity }) => {
    const avail = stockMap[product.id];
    return !product.available || (avail !== undefined && avail !== null && quantity > avail);
  });

  const handlePlaceOrder = async () => {
    if (inFlightRef.current || submitting || hasStockIssue) return;
    inFlightRef.current = true;
    setSubmitting(true);
    setError(null);

    try {
      const payload = items.map(({ product, quantity }) => ({
        productId: product.id,
        quantity,
      }));
      const created = await ordersApi.placeOrder(payload);
      clearCart();
      setConfirmedOrder(created);
      message.success(`Order #${created.id} placed successfully`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order');
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Title level={2} className="!mb-1">
            Checkout
          </Title>
          <Text type="secondary">Review quantities, live stock availability, and place your order.</Text>
        </div>
        <Link to={ROUTES.CART}>
          <Button icon={<ArrowLeftOutlined />}>Back to Cart</Button>
        </Link>
      </div>

      <Alert
        type="info"
        showIcon
        icon={<InfoCircleOutlined />}
        message="Direct Order Placement (No Online Payment)"
        description="Online payment is not enabled on this platform. Submitting checkout reserves inventory and places your order directly."
      />

      {error && <Alert type="error" showIcon message="Order Failed" description={error} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <Card title={`Order Items (${totalItems})`} className="lg:col-span-2">
          {checkingStock ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : (
            <List
              dataSource={items}
              renderItem={({ product, quantity }) => {
                const avail = stockMap[product.id];
                const insufficient =
                  !product.available || (avail !== undefined && avail !== null && quantity > avail);
                return (
                  <List.Item>
                    <div className="w-full flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {product.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          SKU: {product.sku} · Qty: {quantity} × {formatCurrency(product.price)}
                        </div>
                        <div className="mt-1">
                          {insufficient ? (
                            <Tag color="error">
                              Insufficient stock ({avail ?? 0} available)
                            </Tag>
                          ) : avail !== null && avail !== undefined ? (
                            <Tag color="success">{avail} in stock</Tag>
                          ) : (
                            <Tag color="default">Stock verified at order submission</Tag>
                          )}
                        </div>
                      </div>
                      <div className="font-bold text-base">
                        {formatCurrency(Number(product.price) * quantity)}
                      </div>
                    </div>
                  </List.Item>
                );
              }}
            />
          )}
        </Card>

        <Card title="Final Summary">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <Text type="secondary">Subtotal ({totalItems} items)</Text>
              <Text>{formatCurrency(totalAmount)}</Text>
            </div>
            <div className="flex justify-between">
              <Text type="secondary">Payment Method</Text>
              <Text>Direct Order (No Payment Gateway)</Text>
            </div>
            <Divider className="!my-3" />
            <div className="flex justify-between items-baseline">
              <Text strong className="text-base">
                Order Total
              </Text>
              <span className="text-xl font-bold">{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <Button
            type="primary"
            size="large"
            block
            className="mt-6"
            loading={submitting}
            disabled={checkingStock || hasStockIssue}
            onClick={handlePlaceOrder}
          >
            {hasStockIssue ? 'Resolve Stock Issues in Cart' : 'Place Order'}
          </Button>
        </Card>
      </div>
    </div>
  );
};
