import React, { useState } from 'react';
import { LockOutlined, ShoppingOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { useAuth } from '../../hooks/useAuth';

const { Title, Text } = Typography;

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const justRegistered = searchParams.get('registered') === '1';
  const fromState = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;

  const handleSubmit = async (values: { username: string; password: string }) => {
    setLoading(true);
    setError(null);
    try {
      const result = await login({
        username: values.username.trim(),
        password: values.password,
      });

      const intended = fromState?.pathname
        ? `${fromState.pathname}${fromState.search ?? ''}`
        : null;

      if (result.isAdmin) {
        const adminTarget = intended && intended.startsWith('/admin') ? intended : ROUTES.ADMIN;
        navigate(adminTarget, { replace: true });
      } else {
        const customerTarget =
          intended && !intended.startsWith('/admin') ? intended : ROUTES.HOME;
        navigate(customerTarget, { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md shadow-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center mx-auto mb-3">
            <ShoppingOutlined className="text-2xl" />
          </div>
          <Title level={3} className="!mb-1">
            Sign in to your account
          </Title>
          <Text type="secondary">Access your orders, cart, or administration workspace</Text>
        </div>

        {justRegistered && (
          <Alert
            type="success"
            showIcon
            message="Account created"
            description="Your account is ready. Please sign in with your credentials."
            className="mb-4"
          />
        )}

        {error && <Alert type="error" showIcon message={error} className="mb-4" />}

        <Form layout="vertical" onFinish={handleSubmit} requiredMark={false}>
          <Form.Item
            label="Username"
            name="username"
            rules={[{ required: true, message: 'Enter your username' }]}
          >
            <Input
              size="large"
              prefix={<UserOutlined className="text-slate-400" />}
              placeholder="Enter username"
              autoComplete="username"
            />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[{ required: true, message: 'Enter your password' }]}
          >
            <Input.Password
              size="large"
              prefix={<LockOutlined className="text-slate-400" />}
              placeholder="Enter password"
              autoComplete="current-password"
            />
          </Form.Item>

          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            Sign In
          </Button>
        </Form>

        <div className="text-center mt-6 text-sm text-slate-600 dark:text-zinc-400">
          New to the platform?{' '}
          <Link to={ROUTES.REGISTER} className="text-blue-600 font-medium hover:underline">
            Create an account
          </Link>
        </div>
      </Card>
    </div>
  );
};
