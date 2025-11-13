'use client';

import VerifierDashboard from '@/components/verificationPage';
import { ProtectedRoute } from '@/hooks/ProtectedRoute';

export default function Verifier() {
  return (
    //<ProtectedRoute>
      <VerifierDashboard />
    //</ProtectedRoute>
  );
}