'use client';

import React from 'react';
import { useAccount } from 'wagmi';
import { useVerificationStatus } from '@/hooks/useVerificationStatus';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { VALID_ROLES } from '@/lib/roles';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

// Define which roles can access the statement verifier dashboard.
// For a verification dashboard, we should allow roles that are highly trusted/invested.
const ALLOWED_VERIFIER_ROLES = [
  VALID_ROLES.DEV.id,         // Developers / Admins
  VALID_ROLES.ACTIVIST.id,    // Trusted community members
  VALID_ROLES.ORGANIZATION.id, // Trusted entities
] as const;

// Type guard to check if a role is allowed
const isRoleAllowed = (role: string): boolean => {
  return (ALLOWED_VERIFIER_ROLES as readonly string[]).includes(role.toLowerCase());
};

// --- Fallback Component for Access Denied ---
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
            <Link href="/login">
              <Button variant="primary" className="w-full justify-center">
                Connect/Verify Wallet
              </Button>
            </Link>
            <Link href="/">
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
// ---------------------------------------------


export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { address, isConnected } = useAccount();
  const { isVerified, userRole, isLoading: isVerifying } = useVerificationStatus();
  const router = useRouter();

  const isWalletConnected = isConnected && !!address;
  const isAccessAllowed = isVerified && isRoleAllowed(userRole);

  // Effect to handle redirection
  useEffect(() => {
    // 1. If still loading, do nothing
    if (isVerifying) return;

    // 2. If not connected, redirect to login/home
    if (!isWalletConnected) {
      router.replace('/login'); 
      return;
    }

    // 3. If connected but not allowed (and not loading), access is denied
    if (!isAccessAllowed) {
      // Logic will proceed to render the AccessDeniedFallback below
      console.log(`Access denied. User role: ${userRole || 'unverified'}`);
      return;
    }

    // 4. If connected and allowed, render children (no redirect needed)

  }, [isVerifying, isWalletConnected, isAccessAllowed, userRole, router]);


  // --- Render States ---

  // State 1: Loading/Checking Verification
  if (isVerifying || !isWalletConnected) {
    // Show a minimal loading screen while checking verification or waiting for connection info
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mb-4"></div>
        <p className="text-gray-600">Checking access rights...</p>
      </div>
    );
  }

  // State 2: Access Denied (Not verified OR role is insufficient)
  if (!isAccessAllowed) {
    const reason = isConnected
      ? `Your verified role (${userRole.toUpperCase()}) does not have permission to access the Verifier Dashboard.`
      : `Please connect your wallet and complete the role verification process.`;
      
    return <AccessDeniedFallback reason={reason} />;
  }

  // State 3: Access Granted
  return <>{children}</>;
};