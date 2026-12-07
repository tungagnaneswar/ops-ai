import React from 'react';
import {
  ArrowRightOutlined,
  DeleteOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Divider,
  Empty,
  InputNumber,
  Popconfirm,
  Typography,
} from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { ProductImage } from '../../components/common/ProductImage';
import { useCart } from '../../hooks/useCart';
import { formatCurrency } from '../../utils/format';

const { Title, Text } = Typography;

export const CartPage: React.FC = () => {
  const { items, totalItems, totalAmount, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Title level={2} className="!mb-1">
            Shopping Cart
          </Title>
          <Text type="secondary">
            {totalItems === 0
              ? 'Your cart is empty'
              : `${totalItems} item${totalItems === 1 ? '' : 's'} ready for checkout`}
          </Text>
        </div>

        {items.length > 0 && (
          <Popconfirm
            title="Clear your entire cart?"
            onConfirm={clearCart}
            okText="Clear Cart"
            okButtonProps={{ danger: true }}
          >
            <Button danger>Clear Cart</Button>
          </Popconfirm>
        )}
      </div>

      {items.length === 0 ? (
        <Card className="py-12">
          <Empty
            image={<ShoppingCartOutlined className="text-5xl text-slate-300" />}
            description="You have no items in your shopping cart yet."
          >
            <Link to={ROUTES.PRODUCTS}>
              <Button type="primary" icon={<ShoppingOutlined />}>
                Browse Products
              </Button>
            </Link>
          </Empty>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-4">
            <Alert
              type="info"
              showIcon
              message="Session Cart"
              description="Cart items are kept in your active browser session until you place your order."
            />

            {items.map(({ product, quantity }) => (
              <Card key={product.id} className="overflow-hidden">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    <Link to={ROUTES.productDetail(product.id)} className="shrink-0">
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-20 h-20 rounded-lg border border-slate-200 dark:border-zinc-800"
                      />
                    </Link>
                    <div className="min-w-0">
                      <Link
                        to={ROUTES.productDetail(product.id)}
                        className="font-semibold text-base text-slate-900 dark:text-white hover:text-blue-600 block truncate"
                      >
                        {product.name}
                      </Link>
                      <Text type="secondary" className="text-xs font-mono block">
                        SKU: {product.sku}
                      </Text>
                      <Text className="text-sm font-medium mt-1 block">
                        {formatCurrency(product.price)} each
                      </Text>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                    <InputNumber
                      min={1}
                      max={99}
                      value={quantity}
                      onChange={(val) => updateQuantity(product.id, val || 1)}
                      aria-label={`Quantity for ${product.name}`}
                    />
                    <div className="text-right min-w-[90px]">
                      <div className="font-bold text-base">
                        {formatCurrency(Number(product.price) * quantity)}
                      </div>
                    </div>
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`Remove ${product.name}`}
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card title="Order Summary" className="sticky top-24">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <Text type="secondary">Items ({totalItems})</Text>
                <Text>{formatCurrency(totalAmount)}</Text>
              </div>
              <div className="flex justify-between">
                <Text type="secondary">Online Payment</Text>
                <Text type="secondary">Not required</Text>
              </div>
              <Divider className="!my-3" />
              <div className="flex justify-between items-baseline">
                <Text strong className="text-base">
                  Total
                </Text>
                <span className="text-xl font-bold text-slate-900 dark:text-white">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-2">
              <Button
                type="primary"
                size="large"
                block
                icon={<ArrowRightOutlined />}
                iconPosition="end"
                onClick={() => navigate(ROUTES.CHECKOUT)}
              >
                Proceed to Checkout
              </Button>
              <Link to={ROUTES.PRODUCTS} className="block">
                <Button block>Continue Shopping</Button>
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
