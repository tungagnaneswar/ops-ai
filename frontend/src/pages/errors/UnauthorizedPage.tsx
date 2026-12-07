import React from 'react';
import { Button, Result } from 'antd';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { useAuth } from '../../hooks/useAuth';

export const UnauthorizedPage: React.FC = () => {
  const { isAdmin } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950 px-4">
      <Result
        status="403"
        title="403 — Access Denied"
        subTitle="You do not have permission to access this area. Administrator privileges are required for management pages."
        extra={
          <div className="flex justify-center gap-3">
            <Link to={isAdmin ? ROUTES.ADMIN : ROUTES.HOME}>
              <Button type="primary">{isAdmin ? 'Go to Admin Dashboard' : 'Return to Storefront'}</Button>
            </Link>
            <Link to={ROUTES.PRODUCTS}>
              <Button>Browse Catalogue</Button>
            </Link>
          </div>
        }
      />
    </div>
  );
};
