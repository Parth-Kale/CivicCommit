'use client';

import StatementVerificationDashboard from '@/components/statementVerificationPage';
import { ProtectedRoute } from '@/hooks/ProtectedRoute';

export default function StatementVerification() {
  return (
    //<ProtectedRoute>
      <StatementVerificationDashboard />
    //</ProtectedRoute>
  );
}