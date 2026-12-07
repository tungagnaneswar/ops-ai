import React from 'react';
import { Button, Result } from 'antd';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../app/router/paths';
import { useAuth } from '../../hooks/useAuth';

export const NotFoundPage: React.FC = () => {
  const { isAdmin } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950 px-4">
      <Result
        status="404"
        title="404 — Page Not Found"
        subTitle="The page you are looking for does not exist or has been moved."
        extra={
          <div className="flex justify-center gap-3">
            <Link to={isAdmin ? ROUTES.ADMIN : ROUTES.HOME}>
              <Button type="primary">{isAdmin ? 'Back to Admin Dashboard' : 'Back to Home'}</Button>
            </Link>
            <Link to={ROUTES.PRODUCTS}>
              <Button>Browse Products</Button>
            </Link>
          </div>
        }
      />
    </div>
  );
};
