'use client';

import UserManagementPage from '@/components/userPage';
import { ProtectedRoute } from '@/hooks/ProtectedRoute';

export default function Users() {
  return (
    <ProtectedRoute>
      <UserManagementPage />
    </ProtectedRoute>
  );
}
