import React, { useState } from 'react';
import { LockOutlined, MailOutlined, ShoppingOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { useAuth } from '../../hooks/useAuth';

const { Title, Text } = Typography;

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (values: {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
    firstName?: string;
    lastName?: string;
  }) => {
    if (values.password !== values.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await register({
        username: values.username.trim(),
        email: values.email.trim(),
        password: values.password,
        firstName: values.firstName?.trim() || undefined,
        lastName: values.lastName?.trim() || undefined,
      });
      navigate(`${ROUTES.LOGIN}?registered=1`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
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
            Create customer account
          </Title>
          <Text type="secondary">Register to shop, place orders, and track order history</Text>
        </div>

        {error && <Alert type="error" showIcon message={error} className="mb-4" />}

        <Form layout="vertical" onFinish={handleSubmit} requiredMark={false}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Form.Item label="First Name" name="firstName">
              <Input placeholder="Optional" maxLength={60} />
            </Form.Item>
            <Form.Item label="Last Name" name="lastName">
              <Input placeholder="Optional" maxLength={60} />
            </Form.Item>
          </div>

          <Form.Item
            label="Username"
            name="username"
            rules={[
              { required: true, message: 'Username is required' },
              { min: 3, message: 'Must be at least 3 characters' },
              { max: 30, message: 'Must be at most 30 characters' },
            ]}
          >
            <Input
              prefix={<UserOutlined className="text-slate-400" />}
              placeholder="Choose a username"
              autoComplete="username"
            />
          </Form.Item>

          <Form.Item
            label="Email Address"
            name="email"
            rules={[
              { required: true, message: 'Email is required' },
              { type: 'email', message: 'Enter a valid email address' },
            ]}
          >
            <Input
              prefix={<MailOutlined className="text-slate-400" />}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[
              { required: true, message: 'Password is required' },
              { min: 6, message: 'Must be at least 6 characters' },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined className="text-slate-400" />}
              placeholder="At least 6 characters"
              autoComplete="new-password"
            />
          </Form.Item>

          <Form.Item
            label="Confirm Password"
            name="confirmPassword"
            rules={[{ required: true, message: 'Confirm your password' }]}
          >
            <Input.Password
              prefix={<LockOutlined className="text-slate-400" />}
              placeholder="Re-enter password"
              autoComplete="new-password"
            />
          </Form.Item>

          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            Create Account
          </Button>
        </Form>

        <div className="text-center mt-6 text-sm text-slate-600 dark:text-zinc-400">
          Already have an account?{' '}
          <Link to={ROUTES.LOGIN} className="text-blue-600 font-medium hover:underline">
            Sign in
          </Link>
        </div>
      </Card>
    </div>
  );
};
