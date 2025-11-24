'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { useGolemClient } from '@/hooks/useGolemClient';

import { 
  getVerificationQueries, 
  createUserVerification,
  getUserVerifications // FIX: Using getUserVerifications (plural) for all entities
} from '@/lib/arkiv-operations';
import { VALID_ROLES, isRoleValid } from '@/lib/roles';
import Link from 'next/link';

// Role labels and colors
const roleLabels = Object.fromEntries(
  Object.values(VALID_ROLES).map(role => [role.id, role.label])
);

const roleColors = {
  politician: "purple",
  organization: "teal", 
  dev: "green",
  citizen: "yellow",
  activist: "gray",
  journalist: "blue",
  ngo: "orange",
  anonymous: "red"
} as const;

interface VerificationQuery {
  entityKey: string;
  content: string;
  metadata?: {
    stringAnnotations?: Record<string, string>;
    numericAnnotations?: Record<string, number>;
  };
}

interface UserVerification {
  entityKey: string;
  content: string;
  metadata?: {
    stringAnnotations?: Record<string, string>;
    numericAnnotations?: Record<string, number>;
  };
}

interface CombinedVerificationData {
  query: VerificationQuery;
  verification?: UserVerification;
  status: 'pending' | 'verified' | 'rejected';
  isLatest: boolean;
  userWalletAddress: string;
  role: string;
  timestamp: number;
}

interface VerificationStats {
  pending: number;
  verified: number;
  rejected: number;
  all: number;
  duplicates: number;
}

// Verification Modal Component
const VerificationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string, customStatus?: string) => void;
  query: VerificationQuery;
  action: 'verify' | 'reject';
  loading?: boolean;
}> = ({ isOpen, onClose, onConfirm, query, action, loading = false }) => {
  const [reason, setReason] = useState('');
  const [customStatus, setCustomStatus] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setCustomStatus('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const role = query.metadata?.stringAnnotations?.role || '';
  const roleLabel = role && isRoleValid(role) ? roleLabels[role] : role;
  const walletAddress = query.metadata?.stringAnnotations?.wallet_address || '';
  const proofContent = query.content;

  const handleSubmit = () => {
    const finalReason = reason || (action === 'verify' 
      ? `Role verification approved for ${roleLabel}` 
      : `Verification rejected for ${roleLabel}`
    );
    onConfirm(finalReason, customStatus || undefined);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'Enter' && !e.shiftKey && reason.trim() && !loading) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div 
      className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verification-modal-title"
    >
      <div 
        className="max-w-md w-full bg-white rounded-2xl shadow-elegant p-6 border-glow-2"
        onKeyDown={handleKeyPress}
      >
        <div className="flex justify-between items-start mb-6">
          <h2 id="verification-modal-title" className="text-2xl font-bold text-black capitalize">
            {action} Verification
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
            disabled={loading}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        <div className="space-y-4">
          {/* User Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-800 mb-2">User Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Wallet:</span>
                <span 
                  className="font-mono text-gray-600 cursor-help"
                  title={walletAddress}
                >
                  {walletAddress.substring(0, 10)}...{walletAddress.substring(walletAddress.length - 8)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Role:</span>
                <Badge color={roleColors[role as keyof typeof roleColors] as any || 'gray'}>
                  {roleLabel}
                </Badge>
              </div>
            </div>
          </div>

          {/* Proof Preview */}
          {proofContent && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Proof Submitted</h3>
              <div className="bg-gray-50 rounded-lg p-3 max-h-32 overflow-y-auto">
                <p className="text-sm text-gray-600 break-words">{proofContent}</p>
              </div>
            </div>
          )}

          {/* Custom Status (for advanced use cases) */}
          {action === 'verify' && (
            <div>
              <label htmlFor="customStatus" className="block text-sm font-medium text-gray-700 mb-2">
                Custom Status (Optional)
              </label>
              <select
                id="customStatus"
                className="w-full text-gray-700 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors duration-200"
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value)}
                disabled={loading}
              >
                <option value="">Standard Verification</option>
                <option value="verified_high_trust">High Trust Verification</option>
                <option value="verified_conditional">Conditional Verification</option>
              </select>
            </div>
          )}

          {/* Reason Input */}
          <div>
            <label htmlFor="reason" className="block text-sm font-medium text-gray-700 mb-2">
              {action === 'verify' ? 'Approval Notes' : 'Rejection Reason'} *
            </label>
            <textarea
              id="reason"
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 text-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-colors duration-200"
              placeholder={
                action === 'verify' 
                  ? 'Add any notes about this verification...' 
                  : 'Explain why this verification is being rejected...'
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              disabled={loading}
              aria-required="true"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={onClose}
              variant="outline"
              className="flex-1"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              variant={action === 'verify' ? 'primary' : 'secondary'}
              className="flex-1"
              disabled={loading || !reason.trim()}
              aria-disabled={loading || !reason.trim()}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
              ) : (
                `Confirm ${action === 'verify' ? 'Verification' : 'Rejection'}`
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const VerifierDashboard: React.FC = () => {
  const [verificationQueries, setVerificationQueries] = useState<VerificationQuery[]>([]);
  const [userVerifications, setUserVerifications] = useState<UserVerification[]>([]);
  const [combinedData, setCombinedData] = useState<CombinedVerificationData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<'pending' | 'verified' | 'rejected' | 'all'>('pending');
  const [selectedQuery, setSelectedQuery] = useState<VerificationQuery | null>(null);
  const [modalAction, setModalAction] = useState<'verify' | 'reject' | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [showDuplicates, setShowDuplicates] = useState(false);
  
  // Destructure both clients
  const { golemClient, arkivWalletClient, loading: clientLoading, error: clientError } = useGolemClient();

  // Retrieve all data function
  const retrieveData = useCallback(async () => {
    // Check for Public Client (golemClient) for read operations
    if (!golemClient) return;
  
    setLoading(true);
    setError('');
  
    try {
      console.log('🔍 DEBUG: Retrieving data for verifier dashboard...');
      
      // Get ALL verification queries (user requests) - Use Public Client
      const allQueryEntities = await getVerificationQueries(golemClient); 
      console.log('📋 DEBUG: Raw verification queries:', allQueryEntities);
      setVerificationQueries(allQueryEntities);
      
      // Get ALL user verifications to determine status - Use Public Client
      console.log('🔄 DEBUG: Fetching user_verification entities...');
      
      let allUserVerifications: UserVerification[] = [];
      
      try {
        // FIX: Use getUserVerifications (plural) which takes an optional status argument (zero provided).
        allUserVerifications = await getUserVerifications(golemClient); 
        console.log('✅ DEBUG: Found user verifications:', allUserVerifications.length);
        
        // Debug: Check what we found
        allUserVerifications.forEach((uv, index) => {
          console.log(`🏷️ DEBUG UserVerification ${index}:`, {
            wallet: uv.metadata?.stringAnnotations?.user_wallet_address,
            status: uv.metadata?.stringAnnotations?.status,
            role: uv.metadata?.stringAnnotations?.role,
            entityKey: uv.entityKey
          });
        });
        
      } catch (err) {
        console.error('❌ DEBUG: Error fetching user verifications:', err);
        allUserVerifications = [];
      }
      
      setUserVerifications(allUserVerifications);
      setLastRefresh(new Date());
      
      console.log('📊 DEBUG: Final counts - Queries:', allQueryEntities.length, 'User Verifications:', allUserVerifications.length);
  
    } catch (err) {
      console.error('❌ Error retrieving data:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(`Failed to load data: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  }, [golemClient]); // Dependency remains on golemClient (Public Client)

  // Combine verification queries with user verifications to determine status
  const processCombinedData = useCallback((): CombinedVerificationData[] => {
    console.log('🔄 DEBUG: processCombinedData START');
    
    const userLatestQueries = new Map<string, VerificationQuery>();
    const userLatestQueriesByWallet = new Map<string, VerificationQuery>(); // NEW: Track latest by wallet only
    const userVerificationMap = new Map<string, UserVerification[]>();
    
    // Group verifications by user wallet address AND role (case-insensitive)
    userVerifications.forEach(verification => {
      const userWallet = verification.metadata?.stringAnnotations?.user_wallet_address;
      const role = verification.metadata?.stringAnnotations?.role;
      
      if (userWallet && role) {
        const normalizedWallet = userWallet.toLowerCase().trim();
        const key = `${normalizedWallet}_${role}`;
        
        if (!userVerificationMap.has(key)) {
          userVerificationMap.set(key, []);
        }
        userVerificationMap.get(key)!.push(verification);
        console.log(`🗺️ DEBUG: Mapped verification for wallet "${normalizedWallet}", role "${role}" with status: ${verification.metadata?.stringAnnotations?.status}`);
      }
    });
    
    console.log(`🗂️ DEBUG: userVerificationMap size: ${userVerificationMap.size}`);
    
    // Sort queries by timestamp and get latest per user+role AND latest per wallet
    const sortedQueries = [...verificationQueries].sort((a, b) => {
      const timeA = a.metadata?.numericAnnotations?.timestamp || 0;
      const timeB = b.metadata?.numericAnnotations?.timestamp || 0;
      return timeB - timeA; // Descending - newest first
    });
    
    // Get latest query per user+role (case-insensitive)
    sortedQueries.forEach(query => {
      const userWallet = query.metadata?.stringAnnotations?.wallet_address;
      const role = query.metadata?.stringAnnotations?.role;
      
      if (userWallet && role) {
        const normalizedWallet = userWallet.toLowerCase().trim();
        const key = `${normalizedWallet}_${role}`;
        const walletOnlyKey = normalizedWallet; // NEW: Key for wallet-only tracking
        
        // Track latest by wallet+role (for role-specific status)
        if (!userLatestQueries.has(key)) {
          userLatestQueries.set(key, query);
          console.log(`⭐ DEBUG: Set latest query for wallet "${normalizedWallet}", role "${role}"`);
        }
        
        // NEW: Track latest by wallet only (for duplicate detection)
        if (!userLatestQueriesByWallet.has(walletOnlyKey)) {
          userLatestQueriesByWallet.set(walletOnlyKey, query);
          console.log(`🆕 DEBUG: Set latest query for wallet "${normalizedWallet}" (any role)`);
        }
      }
    });
    
    console.log(`📈 DEBUG: userLatestQueries size: ${userLatestQueries.size}`);
    console.log(`👤 DEBUG: userLatestQueriesByWallet size: ${userLatestQueriesByWallet.size}`);
    
    // Create combined data with enhanced matching
    const combined: CombinedVerificationData[] = verificationQueries.map(query => {
      const userWallet = query.metadata?.stringAnnotations?.wallet_address || '';
      const normalizedWallet = userWallet.toLowerCase().trim();
      const role = query.metadata?.stringAnnotations?.role || '';
      const queryTimestamp = query.metadata?.numericAnnotations?.timestamp || 0;
      
      const key = `${normalizedWallet}_${role}`;
      const walletOnlyKey = normalizedWallet; // NEW: Key for wallet-only
      const verificationsForRole = userVerificationMap.get(key) || [];
      
      // CHANGED: Use different logic for role-specific latest vs wallet-specific latest
      const isLatestForRole = userLatestQueries.get(key)?.entityKey === query.entityKey;
      const isLatestForWallet = userLatestQueriesByWallet.get(walletOnlyKey)?.entityKey === query.entityKey;
      
      // Find the most recent verification that's NEWER than this query
      const relevantVerification = verificationsForRole
        .filter(verification => {
          const verificationTimestamp = verification.metadata?.numericAnnotations?.timestamp || 0;
          return verificationTimestamp > queryTimestamp; // Only consider verifications newer than the query
        })
        .sort((a, b) => {
          const timeA = a.metadata?.numericAnnotations?.timestamp || 0;
          const timeB = b.metadata?.numericAnnotations?.timestamp || 0;
          return timeB - timeA; // Get the most recent verification
        })[0]; // Take the most recent one
      
      let status: 'pending' | 'verified' | 'rejected' = 'pending';
      if (relevantVerification) {
        const verificationStatus = relevantVerification.metadata?.stringAnnotations?.status;
        status = (verificationStatus === 'verified' || verificationStatus === 'rejected') 
          ? verificationStatus 
          : 'pending';
      }
      
      console.log(`🔗 DEBUG Combined: wallet="${normalizedWallet}", role="${role}", status="${status}", isLatestForRole=${isLatestForRole}, isLatestForWallet=${isLatestForWallet}`);
      
      return {
        query,
        verification: relevantVerification,
        status,
        isLatest: isLatestForWallet, // CHANGED: Use wallet-only for duplicate detection
        userWalletAddress: userWallet,
        role,
        timestamp: queryTimestamp
      };
    });
    
    // Debug: Count statuses
    const statusCounts = combined.reduce((acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    console.log('📊 DEBUG: Status counts:', statusCounts);
    console.log('🔄 DEBUG: processCombinedData END');
    
    return combined;
  }, [verificationQueries, userVerifications]);

  // Update combined data when queries or verifications change
  useEffect(() => {
    const processedData = processCombinedData();
    setCombinedData(processedData);
  }, [processCombinedData]);

  // Filter combined data based on active tab and duplicate setting
  const filteredData = useMemo(() => {
    let data = combinedData;
    
    // Filter by status
    switch (activeTab) {
      case 'pending':
        data = data.filter(item => item.status === 'pending');
        break;
      case 'verified':
        data = data.filter(item => item.status === 'verified');
        break;
      case 'rejected':
        data = data.filter(item => item.status === 'rejected');
        break;
      case 'all':
        // Show all
        break;
    }
    
    // Filter duplicates if not showing them
    if (!showDuplicates) {
      data = data.filter(item => item.isLatest);
    }
    
    // Sort by timestamp (newest first)
    return data.sort((a, b) => b.timestamp - a.timestamp);
  }, [combinedData, activeTab, showDuplicates]);

  // Get stats from combined data
  const stats: VerificationStats = useMemo(() => {
    const pending = combinedData.filter(item => item.status === 'pending' && item.isLatest).length;
    const verified = combinedData.filter(item => item.status === 'verified' && item.isLatest).length;
    const rejected = combinedData.filter(item => item.status === 'rejected' && item.isLatest).length;
    const duplicates = combinedData.filter(item => !item.isLatest).length;
    
    return { 
      pending, 
      verified, 
      rejected, 
      all: pending + verified + rejected,
      duplicates
    };
  }, [combinedData]);

  // Open verification modal
  const openVerificationModal = (query: VerificationQuery, action: 'verify' | 'reject') => {
    setSelectedQuery(query);
    setModalAction(action);
  };

  // Close verification modal
  const closeVerificationModal = () => {
    setSelectedQuery(null);
    setModalAction(null);
  };

  // Handle transaction with RPC error resilience
  const handleTransaction = async (
    transactionFn: () => Promise<any>,
    userWalletAddress: string,
    expectedStatus: string
  ): Promise<boolean> => {
    try {
      console.log(`🔄 DEBUG: Starting transaction for wallet ${userWalletAddress}, expected status: ${expectedStatus}`);
      await transactionFn();
      console.log(`✅ DEBUG: Transaction completed successfully for ${userWalletAddress}`);
      return true;
    } catch (error) {
      console.error('❌ Transaction error:', error);
      
      // If it's an internal RPC error, the transaction might still succeed
      if (error instanceof Error && error.message.includes('Internal JSON-RPC error')) {
        console.log('⚠️ RPC error occurred, but transaction might have gone through. Waiting...');
        
        // Wait a bit and refresh data to see if it actually worked
        await new Promise(resolve => setTimeout(resolve, 3000));
        await retrieveData();
        
        // Check if the verification actually went through (case-insensitive)
        const normalizedWallet = userWalletAddress.toLowerCase().trim();
        const wasSuccessful = userVerifications.some(q => {
          const verificationWallet = q.metadata?.stringAnnotations?.user_wallet_address || '';
          return verificationWallet.toLowerCase().trim() === normalizedWallet && 
                 q.metadata?.stringAnnotations?.status === expectedStatus;
        });
        
        if (wasSuccessful) {
          console.log('✅ Transaction actually succeeded despite RPC error!');
          return true;
        } else {
          console.log('❌ Transaction failed even after RPC error check');
        }
      }
      throw error;
    }
  };

  // Handle verification confirmation - CREATE user verification entity
  const handleVerificationConfirm = async (reason: string, customStatus?: string) => {
    // Check for Wallet Client (arkivWalletClient) for write operation
    if (!arkivWalletClient || !selectedQuery || !modalAction) return; 
  
    try {
      setLoading(true);
      setError('');
      
      const userWalletAddress = selectedQuery.metadata?.stringAnnotations?.wallet_address || '';
      const role = selectedQuery.metadata?.stringAnnotations?.role || '';
      
      console.log(`🔄 DEBUG: Starting verification for wallet ${userWalletAddress}, role ${role}, action ${modalAction}`);
      
      if (!userWalletAddress || !role) {
        throw new Error('Missing user wallet address or role');
      }
  
      const expectedStatus = modalAction === 'verify' ? 'verified' : 'rejected';
      
      const transactionSuccessful = await handleTransaction(
        () => createUserVerification(
          arkivWalletClient, // Use Wallet Client
          userWalletAddress,
          role,
          expectedStatus,
          reason,
          365
        ),
        userWalletAddress,
        expectedStatus
      );
  
      if (transactionSuccessful) {
        console.log('✅ DEBUG: Verification successful, refreshing data...');
        await retrieveData();
        
        setSuccessMessage(
          modalAction === 'verify' 
            ? 'User successfully verified!' 
            : 'Verification request rejected!'
        );
        setShowSuccess(true);
        
        // Auto-hide success message
        setTimeout(() => setShowSuccess(false), 5000);
        
        closeVerificationModal();
      }
      
    } catch (err) {
      console.error(`❌ Error during ${modalAction}:`, err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(`${modalAction === 'verify' ? 'Verification' : 'Rejection'} failed: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  // Quick verify/reject functions with error handling
  const handleQuickAction = async (
    userWalletAddress: string, 
    role: string, 
    action: 'verify' | 'reject'
  ) => {
    // Check for Wallet Client (arkivWalletClient) for write operation
    if (!arkivWalletClient) return;

    try {
      setLoading(true);
      setError('');
      
      const expectedStatus = action === 'verify' ? 'verified' : 'rejected';
      const reason = action === 'verify' 
        ? `Quick verification approved for ${role}`
        : `Quick rejection for ${role} - insufficient proof`;

      const transactionSuccessful = await handleTransaction(
        () => createUserVerification(
          arkivWalletClient, // Use Wallet Client
          userWalletAddress,
          role,
          expectedStatus,
          reason,
          365
        ),
        userWalletAddress,
        expectedStatus
      );

      if (transactionSuccessful) {
        await retrieveData();
        setSuccessMessage(
          action === 'verify' 
            ? 'User quickly verified!' 
            : 'Verification quickly rejected!'
        );
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 5000);
      }
      
    } catch (err) {
      console.error(`Quick ${action} error:`, err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(`Quick ${action} failed: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickVerify = (userWalletAddress: string, role: string) => 
    handleQuickAction(userWalletAddress, role, 'verify');

  const handleQuickReject = (userWalletAddress: string, role: string) => 
    handleQuickAction(userWalletAddress, role, 'reject');

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefreshEnabled || !golemClient) return;

    const refreshInterval = setInterval(() => {
      // Refresh logic depends on the Public Client
      if (!loading) {
        retrieveData();
      }
    }, 30000);

    return () => clearInterval(refreshInterval);
  }, [loading, golemClient, retrieveData, autoRefreshEnabled]);

  // Initial data load
  useEffect(() => {
    // Data load depends on the Public Client
    if (golemClient && !clientLoading) {
      retrieveData();
    }
  }, [golemClient, clientLoading, retrieveData]);

  // Format timestamp
  const formatTimestamp = (timestamp: number): string => {
    try {
      return new Date(timestamp).toLocaleString();
    } catch {
      return 'Invalid Date';
    }
  };

  // Format wallet address
  const formatWalletAddress = (address: string): string => {
    if (!address) return 'N/A';
    if (address.length <= 12) return address;
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  // Clear error
  const clearError = () => setError('');

  // Alert Component
  const Alert = ({ type, title, message, onDismiss }: { 
    type: 'success' | 'error'; 
    title: string; 
    message: string; 
    onDismiss?: () => void;
  }) => {
    const styles = {
      success: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', icon: 'text-green-400' },
      error: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', icon: 'text-red-400' }
    };
    const style = styles[type];

    const icons = {
      success: "M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z",
      error: "M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
    };

    return (
      <div className={`mb-6 ${style.bg} border ${style.border} rounded-2xl p-4 animate-slide-down`}>
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5">
            <svg className={`h-5 w-5 ${style.icon}`} viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d={icons[type]} clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <p className={`text-sm font-medium ${style.text} mb-1`}>{title}</p>
            <p className={`text-sm ${style.text}`}>{message}</p>
          </div>
          {onDismiss && (
            <button
              onClick={onDismiss}
              className={`${style.icon} hover:opacity-70 transition-opacity duration-200 ml-4`}
              aria-label="Dismiss message"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />
      
      <main className="flex-1 relative overflow-hidden py-12">
        {/* Background Animation */}
        <div className="absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-blue-100 opacity-20 animate-pulse-soft"></div>
          <div className="absolute bottom-1/3 right-1/3 w-48 h-48 rounded-full bg-blue-200 opacity-15 animate-pulse-soft" style={{ animationDelay: "1s" }}></div>
          <div className="absolute top-1/3 right-1/4 w-32 h-32 rounded-full bg-blue-300 opacity-10 animate-pulse-soft" style={{ animationDelay: "2s" }}></div>
          
          <div className="absolute inset-0 opacity-[0.2]" style={{
            backgroundImage: `linear-gradient(to right, gray 1px, transparent 1px),
                              linear-gradient(to bottom, gray 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }} />
          
          {[...Array(15)].map((_, i) => (
            <div key={i} className="absolute w-2 h-2 bg-blue-400 rounded-full opacity-30"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animation: `float 20s infinite ease-in-out`,
                animationDelay: `${Math.random() * 5}s`,
              }} />
          ))}
        </div>

        <div className="container mx-auto px-4 relative z-10">
          {/* Success Message */}
          {showSuccess && (
            <Alert 
              type="success" 
              title="Success" 
              message={successMessage}
              onDismiss={() => setShowSuccess(false)}
            />
          )}

          {/* Header */}
          <div className="flex flex-col lg:flex-row justify-between items-center mb-8 gap-4">
            <div className="text-center lg:text-left flex-1">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-2">Verifier Dashboard</h1>
              <p className="text-lg text-gray-600 max-w-3xl">
                Manage role verification requests and review user submissions.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="autoRefresh"
                  checked={autoRefreshEnabled}
                  onChange={(e) => setAutoRefreshEnabled(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="autoRefresh" className="text-sm text-gray-600">
                  Auto-refresh
                </label>
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={retrieveData}
                disabled={loading || clientLoading}
                className="flex items-center gap-2 min-w-[100px]"
              >
                <svg 
                  className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </Button>
              
              <p className="text-xs text-gray-500 text-center sm:text-right">
                Last updated: {lastRefresh.toLocaleTimeString()}
              </p>
            </div>
          </div>

          {/* Client Loading State */}
          {clientLoading && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow mb-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-lg text-gray-600">Connecting to blockchain...</p>
            </div>
          )}

          {/* Client Error State */}
          {clientError && (
            <Alert 
              type="error" 
              title="Blockchain Connection Error" 
              message={clientError}
              onDismiss={clearError}
            />
          )}

          {/* Main Content */}
          {!clientLoading && !clientError && (
            <>
              {/* Loading State */}
              {loading && (
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow mb-8 text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-lg text-gray-600">Loading verification data...</p>
                </div>
              )}

              {/* Error State */}
              {error && (
                <Alert 
                  type="error" 
                  title="Error loading data" 
                  message={error}
                  onDismiss={clearError}
                />
              )}

              {/* Dashboard Content */}
              {!loading && !error && (
                <>
                  {/* Stats Overview */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 text-center">
                      <h3 className="text-2xl font-bold text-blue-600 mb-2">
                        {stats.pending}
                      </h3>
                      <p className="text-gray-600">Pending Verifications</p>
                    </div>
                    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 text-center">
                      <h3 className="text-2xl font-bold text-green-600 mb-2">
                        {stats.verified}
                      </h3>
                      <p className="text-gray-600">Verified Users</p>
                    </div>
                    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 text-center">
                      <h3 className="text-2xl font-bold text-orange-600 mb-2">
                        {stats.duplicates}
                      </h3>
                      <p className="text-gray-600">Duplicate Requests</p>
                    </div>
                    <Link href="/statement-verification" className="block">
                      <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 text-center hover:shadow-elegant-hover transition-shadow duration-200 h-full flex items-center justify-center">
                        <Button size="lg" variant="primary" className="shadow-button-1 w-full">
                          Statement Verification
                        </Button>
                      </div>
                    </Link>                    
                  </div>

                  {/* Controls */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="showDuplicates"
                        checked={showDuplicates}
                        onChange={(e) => setShowDuplicates(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <label htmlFor="showDuplicates" className="text-sm text-gray-600">
                        Show duplicate requests ({stats.duplicates} hidden)
                      </label>
                    </div>
                    <div className="text-sm text-gray-500">
                      Showing {filteredData.length} of {combinedData.length} total requests
                    </div>
                  </div>

                  {/* Verification Queries Section */}
                  <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-elegant border-glow-2 overflow-hidden mb-8">
                    <div className="border-b border-gray-200">
                      <nav className="flex overflow-x-auto p-6 -mb-px">
                        {([
                          { key: 'pending', label: 'Pending', count: stats.pending, color: 'blue' },
                          { key: 'verified', label: 'Verified', count: stats.verified, color: 'green' },
                          { key: 'rejected', label: 'Rejected', count: stats.rejected, color: 'red' },
                          { key: 'all', label: 'All', count: stats.all, color: 'gray' }
                        ] as const).map(({ key, label, count, color }) => (
                          <button
                            key={key}
                            onClick={() => setActiveTab(key)}
                            className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 whitespace-nowrap mx-1 ${
                              activeTab === key
                                ? `bg-${color}-100 text-${color}-700`
                                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                            }`}
                            aria-current={activeTab === key ? 'page' : undefined}
                          >
                            {label} ({count})
                          </button>
                        ))}
                      </nav>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Wallet Address
                            </th>
                            <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Role
                            </th>
                            <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Proof
                            </th>
                            <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Submitted
                            </th>
                            <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Status
                            </th>
                            <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {filteredData.map((item, index) => {
                            const role = item.role;
                            const roleLabel = isRoleValid(role) ? roleLabels[role] : role;
                            const roleColor = isRoleValid(role) ? roleColors[role] : 'gray';
                            const walletAddress = item.userWalletAddress;
                            const proofContent = item.query.content;

                            return (
                              <tr 
                                key={item.query.entityKey} 
                                className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-gray-100 transition-colors duration-150 ${
                                  !item.isLatest ? 'opacity-60' : ''
                                }`}
                              >
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                                  <div className="flex items-center gap-2">
                                    <span title={walletAddress}>
                                      {formatWalletAddress(walletAddress)}
                                    </span>
                                    {!item.isLatest && (
                                      <Badge color="orange" className="text-xs">
                                        Old
                                      </Badge>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <Badge color={roleColor as any}>
                                    {roleLabel}
                                  </Badge>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                                  <div 
                                    className="line-clamp-2 break-words cursor-help" 
                                    title={proofContent}
                                  >
                                    {proofContent}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                  {formatTimestamp(item.timestamp)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <Badge 
                                    color={
                                      item.status === 'verified' ? 'green' :
                                      item.status === 'rejected' ? 'red' : 'yellow'
                                    }
                                  >
                                    {item.status}
                                  </Badge>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                  {item.status === 'pending' && item.isLatest && (
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-2 space-y-2 sm:space-y-0">
                                      <div className="flex space-x-2">
                                        <Button
                                          size="sm"
                                          variant="primary"
                                          onClick={() => openVerificationModal(item.query, 'verify')}
                                          disabled={loading}
                                          className="flex-1"
                                        >
                                          Verify
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => openVerificationModal(item.query, 'reject')}
                                          disabled={loading}
                                          className="flex-1"
                                        >
                                          Reject
                                        </Button>
                                      </div>
                                      <div className="flex space-x-1 justify-center">
                                        <button
                                          onClick={() => handleQuickVerify(walletAddress, role)}
                                          disabled={loading}
                                          className="text-xs text-green-600 hover:text-green-800 px-2 py-1 border border-green-200 rounded hover:bg-green-50 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                          title="Quick verify without notes"
                                          aria-label="Quick verify"
                                        >
                                          Quick ✓
                                        </button>
                                        <button
                                          onClick={() => handleQuickReject(walletAddress, role)}
                                          disabled={loading}
                                          className="text-xs text-red-600 hover:text-red-800 px-2 py-1 border border-red-200 rounded hover:bg-red-50 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                          title="Quick reject without notes"
                                          aria-label="Quick reject"
                                        >
                                          Quick ✗
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                  {item.status !== 'pending' && (
                                    <span className="text-gray-500 text-sm">Completed</span>
                                  )}
                                  {!item.isLatest && (
                                    <span className="text-orange-500 text-sm">Superseded</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Empty State */}
                    {filteredData.length === 0 && (
                      <div className="text-center py-12">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <h3 className="mt-2 text-lg font-medium text-gray-900">No verification queries found</h3>
                        <p className="mt-1 text-gray-500 max-w-md mx-auto">
                          {activeTab === 'pending' 
                            ? 'No pending verification requests. Check back later for new submissions.' 
                            : 'No verification queries match your current filter.'}
                        </p>
                        {!showDuplicates && stats.duplicates > 0 && (
                          <p className="mt-2 text-sm text-orange-600">
                            There are {stats.duplicates} duplicate requests hidden. 
                            <button 
                              onClick={() => setShowDuplicates(true)}
                              className="ml-1 text-orange-700 underline hover:no-underline"
                            >
                              Show them
                            </button>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </main>

      {/* Verification Modal */}
      <VerificationModal
        isOpen={modalAction !== null}
        onClose={closeVerificationModal}
        onConfirm={handleVerificationConfirm}
        query={selectedQuery!}
        action={modalAction || 'verify'}
        loading={loading}
      />

      <Footer />

      <style jsx global>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(5deg); }
        }
        @keyframes pulse-soft {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.3; }
        }
        @keyframes slide-down {
          0% { transform: translateY(-10px); opacity: 0; }
          100% { transform: translateY(0); opacity: 1; }
        }
        .animate-pulse-soft {
          animation: pulse-soft 4s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        .animate-slide-down {
          animation: slide-down 0.3s ease-out;
        }
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
};

export default VerifierDashboard;