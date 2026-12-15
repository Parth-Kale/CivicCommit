'use client';

import React, { useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useVerificationStatus } from '@/hooks/useVerificationStatus';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { canAccessVerifierDashboard } from '@/lib/permissions';

const AccessDeniedFallback: React.FC<{ reason: string }> = ({ reason }) => {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />
      <main className="flex-1 flex items-center justify-center text-center p-8">
        <div className="max-w-md w-full bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow-2">
          <div className="text-6xl mb-4">🚫</div>
          <h2 className="text-2xl font-bold text-red-700 mb-3">Access Denied</h2>
          <p className="text-gray-600 mb-6">{reason}</p>

          <div className="space-y-3">
            <Link href="/login" className="block">
              <Button variant="primary" className="w-full justify-center">
                Connect / Verify Wallet
              </Button>
            </Link>
            <Link href="/" className="block">
              <Button variant="outline" className="w-full justify-center">
                Go to Homepage
              </Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { address, isConnected } = useAccount();
  const { isVerified, userRole, isLoading: isVerifying } =
    useVerificationStatus();
  const router = useRouter();

  const isWalletConnected = isConnected && !!address;
  const isAccessAllowed = canAccessVerifierDashboard(
    address,
    isVerified,
    userRole
  );

  useEffect(() => {
    if (isVerifying) return;

    if (!isWalletConnected) {
      router.replace('/login');
      return;
    }

    if (!isAccessAllowed) {
      console.log(`Access denied. User role: ${userRole || 'unverified'}`);
    }
  }, [isVerifying, isWalletConnected, isAccessAllowed, userRole, router]);

  if (isVerifying || !isWalletConnected) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mb-4"></div>
        <p className="text-gray-600">Checking access rights...</p>
      </div>
    );
  }

  if (!isAccessAllowed) {
    const reason =
      isVerified && userRole
        ? `Your verified role (${userRole.toUpperCase()}) does not have permission to access the Verifier Dashboard.`
        : 'Your wallet is not verified with a verifier role. Please complete verification to request access.';

    return <AccessDeniedFallback reason={reason} />;
  }

  return <>{children}</>;
};
