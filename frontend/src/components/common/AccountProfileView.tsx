import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  List,
  Popconfirm,
  Space,
  Tag,
  Typography,
} from 'antd';
import {
  LaptopOutlined,
  LockOutlined,
  LogoutOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ApiError, sessionApi, userApi } from '../../services/api';
import type { Session } from '../../types/api';
import { formatDateTime } from '../../utils/format';
import { ROUTES } from '../../app/router/paths';

const { Title, Text } = Typography;

export const AccountProfileView: React.FC<{ title?: string }> = ({ title = 'Account Settings' }) => {
  const { user, roles, logout, refreshProfile } = useAuth();
  const { message } = App.useApp();
  const navigate = useNavigate();

  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    setSessionError(null);
    try {
      const data = await sessionApi.getActiveSessions();
      setSessions(data);
    } catch (err) {
      setSessionError(err instanceof ApiError ? err.message : 'Unable to load active sessions');
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
      });
    }
  }, [user, profileForm]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleUpdateProfile = async (values: { firstName?: string; lastName?: string }) => {
    setSavingProfile(true);
    try {
      await userApi.updateProfile({
        firstName: values.firstName?.trim() || '',
        lastName: values.lastName?.trim() || '',
      });
      await refreshProfile();
      message.success('Profile updated');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (values: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await userApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.resetFields();
      message.success(res?.message || 'Password updated successfully');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRevokeSession = async (id: number) => {
    try {
      await sessionApi.revokeSession(id);
      message.success('Session revoked');
      loadSessions();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to revoke session');
    }
  };

  const handleRevokeOthers = async () => {
    try {
      await sessionApi.revokeAllOtherSessions();
      message.success('All other sessions revoked');
      loadSessions();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to revoke other sessions');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Title level={3} className="!mb-1">
            {title}
          </Title>
          <Text type="secondary">Manage your personal details, password, and active login sessions.</Text>
        </div>
        <Button danger icon={<LogoutOutlined />} onClick={handleLogout}>
          Sign Out
        </Button>
      </div>

      <Card title={<span><UserOutlined className="mr-2" />Account Overview</span>}>
        <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small">
          <Descriptions.Item label="Username">{user?.username || '—'}</Descriptions.Item>
          <Descriptions.Item label="Email">{user?.email || '—'}</Descriptions.Item>
          <Descriptions.Item label="Account Status">
            <Tag color="green">{user?.status || 'ACTIVE'}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Roles">
            <Space wrap>
              {roles.map((role) => (
                <Tag key={role} color={role === 'ROLE_ADMIN' ? 'geekblue' : 'default'}>
                  {role}
                </Tag>
              ))}
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label="Member Since">{formatDateTime(user?.createdAt)}</Descriptions.Item>
          <Descriptions.Item label="Last Login">{formatDateTime(user?.lastLoginAt)}</Descriptions.Item>
        </Descriptions>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Personal Information">
          <Form form={profileForm} layout="vertical" onFinish={handleUpdateProfile}>
            <Form.Item label="First Name" name="firstName">
              <Input placeholder="First name" maxLength={80} />
            </Form.Item>
            <Form.Item label="Last Name" name="lastName">
              <Input placeholder="Last name" maxLength={80} />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={savingProfile}>
              Save Profile
            </Button>
          </Form>
        </Card>

        <Card title={<span><LockOutlined className="mr-2" />Change Password</span>}>
          <Form form={passwordForm} layout="vertical" onFinish={handleChangePassword}>
            <Form.Item
              label="Current Password"
              name="currentPassword"
              rules={[{ required: true, message: 'Enter your current password' }]}
            >
              <Input.Password placeholder="Current password" autoComplete="current-password" />
            </Form.Item>
            <Form.Item
              label="New Password"
              name="newPassword"
              rules={[
                { required: true, message: 'Enter a new password' },
                { min: 6, message: 'Password must be at least 6 characters' },
              ]}
            >
              <Input.Password placeholder="At least 6 characters" autoComplete="new-password" />
            </Form.Item>
            <Form.Item
              label="Confirm New Password"
              name="confirmPassword"
              rules={[{ required: true, message: 'Confirm your new password' }]}
            >
              <Input.Password placeholder="Confirm new password" autoComplete="new-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={savingPassword}>
              Update Password
            </Button>
          </Form>
        </Card>
      </div>

      <Card
        title={<span><SafetyCertificateOutlined className="mr-2" />Active Sessions</span>}
        extra={
          sessions.length > 1 ? (
            <Popconfirm
              title="Revoke all other sessions?"
              description="You will remain signed in on this browser."
              onConfirm={handleRevokeOthers}
              okText="Revoke Others"
            >
              <Button size="small" danger>
                Revoke Other Sessions
              </Button>
            </Popconfirm>
          ) : null
        }
      >
        {sessionError && <Alert type="warning" message={sessionError} showIcon className="mb-4" />}
        <List
          loading={loadingSessions}
          dataSource={sessions}
          locale={{ emptyText: 'No active sessions found.' }}
          renderItem={(session) => (
            <List.Item
              actions={
                session.current
                  ? [<Tag color="blue" key="current">Current Session</Tag>]
                  : [
                      <Popconfirm
                        key="revoke"
                        title="Revoke this session?"
                        onConfirm={() => handleRevokeSession(session.id)}
                      >
                        <Button size="small" danger type="link">
                          Revoke
                        </Button>
                      </Popconfirm>,
                    ]
              }
            >
              <List.Item.Meta
                avatar={<LaptopOutlined className="text-xl text-slate-500 mt-1" />}
                title={
                  <span>
                    {session.browser || 'Browser'} on {session.os || 'OS'}{' '}
                    {session.device ? `(${session.device})` : ''}
                  </span>
                }
                description={
                  <span className="text-xs">
                    IP: {session.ipAddress || 'Unknown'} · Started: {formatDateTime(session.createdAt)} ·
                    Expires: {formatDateTime(session.expiresAt)}
                  </span>
                }
              />
            </List.Item>
          )}
        />
      </Card>
    </div>
  );
};
