import React from 'react';
import { AccountProfileView } from '../../components/common/AccountProfileView';

export const CustomerProfilePage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <AccountProfileView title="My Profile & Security" />
    </div>
  );
};
