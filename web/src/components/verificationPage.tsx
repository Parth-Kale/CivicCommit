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
  getUserVerificationStatus
} from '@/lib/golem-operations';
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

  const role = query.metadata?.stringAnnotations?.role;
  const roleLabel = role && isRoleValid(role) ? roleLabels[role] : role;
  const walletAddress = query.metadata?.stringAnnotations?.wallet_address;
  const proofContent = query.content;

  const handleSubmit = () => {
    const finalReason = reason || (action === 'verify' 
      ? `Role verification approved for ${roleLabel}` 
      : `Verification rejected for ${roleLabel}`
    );
    onConfirm(finalReason, customStatus || undefined);
  };

  return (
    <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-elegant p-6 border-glow-2">
        <div className="flex justify-between items-start mb-6">
          <h2 className="text-2xl font-bold text-black capitalize">
            {action} Verification
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl transition-colors duration-200"
            disabled={loading}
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
                <span className="font-mono">{walletAddress?.substring(0, 10)}...{walletAddress?.substring(walletAddress.length - 8)}</span>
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
                <p className="text-sm text-gray-600">{proofContent}</p>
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
                className="w-full text-gray-700 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value)}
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
              className="w-full px-3 py-2 border border-gray-300 text-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder={
                action === 'verify' 
                  ? 'Add any notes about this verification...' 
                  : 'Explain why this verification is being rejected...'
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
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
  const [verificationQueries, setVerificationQueries] = useState<any[]>([]);
  const [userVerifications, setUserVerifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<'pending' | 'verified' | 'rejected' | 'all'>('pending');
  const [selectedQuery, setSelectedQuery] = useState<any>(null);
  const [modalAction, setModalAction] = useState<'verify' | 'reject' | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  
  const { golemClient, loading: clientLoading, error: clientError } = useGolemClient();

  // Retrieve all data function
  const retrieveData = useCallback(async () => {
    if (!golemClient) return;

    setLoading(true);
    setError('');

    try {
      console.log('DEBUG: Retrieving data for verifier dashboard...');
      
      // Get pending verification queries
      const queryEntities = await getVerificationQueries(golemClient, 'pending');
      setVerificationQueries(queryEntities);
      
      // Get all user verifications for stats
      const allUserVerifications = await getVerificationQueries(golemClient);
      setUserVerifications(allUserVerifications);
      
      setLastRefresh(new Date());
      
      console.log('DEBUG: Found', queryEntities.length, 'pending verification queries');

    } catch (err) {
      console.error('Error retrieving data:', err);
      setError(`Failed to load data: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  }, [golemClient]);

  // Filter verification queries by status
  const filteredVerificationQueries = useMemo(() => {
    return verificationQueries.filter(query => {
      const status = query.metadata?.stringAnnotations?.status || 'pending';
      
      switch (activeTab) {
        case 'pending':
          return status === 'pending';
        case 'verified':
          return status === 'verified';
        case 'rejected':
          return status === 'rejected';
        case 'all':
          return true;
        default:
          return status === 'pending';
      }
    });
  }, [verificationQueries, activeTab]);

  // Open verification modal
  const openVerificationModal = (query: any, action: 'verify' | 'reject') => {
    setSelectedQuery(query);
    setModalAction(action);
  };

  // Close verification modal
  const closeVerificationModal = () => {
    setSelectedQuery(null);
    setModalAction(null);
  };

  // Handle verification confirmation - CREATE user verification entity
  const handleVerificationConfirm = async (reason: string, customStatus?: string) => {
    if (!golemClient || !selectedQuery || !modalAction) return;

    try {
      setLoading(true);
      
      const userWalletAddress = selectedQuery.metadata?.stringAnnotations?.wallet_address;
      const role = selectedQuery.metadata?.stringAnnotations?.role;
      
      if (!userWalletAddress || !role) {
        throw new Error('Missing user wallet address or role');
      }

      // Create user verification entity (verifier creates this)
      await createUserVerification(
        golemClient,
        userWalletAddress,
        role,
        modalAction === 'verify' ? 'verified' : 'rejected',
        reason,
        365 // 1 year duration
      );
      
      await retrieveData();
      
      // Show success message
      setSuccessMessage(
        modalAction === 'verify' 
          ? 'User successfully verified!' 
          : 'Verification request rejected!'
      );
      setShowSuccess(true);
      
      // Auto-hide success message
      setTimeout(() => setShowSuccess(false), 3000);
      
      closeVerificationModal();
      
    } catch (err) {
      console.error(`Error during ${modalAction}:`, err);
      setError(`${modalAction === 'verify' ? 'Verification' : 'Rejection'} failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // Quick verify/reject functions for simple cases
  const handleQuickVerify = async (userWalletAddress: string, role: string) => {
    if (!golemClient) return;

    try {
      setLoading(true);
      
      await createUserVerification(
        golemClient,
        userWalletAddress,
        role,
        'verified',
        `Quick verification approved for ${role}`,
        365
      );
      
      await retrieveData();
      setSuccessMessage('User quickly verified!');
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      
    } catch (err) {
      console.error('Quick verify error:', err);
      setError(`Quick verification failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickReject = async (userWalletAddress: string, role: string) => {
    if (!golemClient) return;

    try {
      setLoading(true);
      
      await createUserVerification(
        golemClient,
        userWalletAddress,
        role,
        'rejected',
        `Quick rejection for ${role} - insufficient proof`,
        365
      );
      
      await retrieveData();
      setSuccessMessage('Verification quickly rejected!');
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      
    } catch (err) {
      console.error('Quick reject error:', err);
      setError(`Quick rejection failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const refreshInterval = setInterval(() => {
      if (!loading && golemClient) {
        retrieveData();
      }
    }, 30000);

    return () => clearInterval(refreshInterval);
  }, [loading, golemClient, retrieveData]);

  // Initial data load
  useEffect(() => {
    if (golemClient && !clientLoading) {
      retrieveData();
    }
  }, [golemClient, clientLoading, retrieveData]);

  // Format timestamp
  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  // Format wallet address
  const formatWalletAddress = (address: string) => {
    if (!address) return 'N/A';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  // Get stats
  const stats = useMemo(() => {
    const pending = verificationQueries.filter(q => q.metadata?.stringAnnotations?.status === 'pending').length;
    const verified = userVerifications.filter(q => q.metadata?.stringAnnotations?.status === 'verified').length;
    const rejected = userVerifications.filter(q => q.metadata?.stringAnnotations?.status === 'rejected').length;
    
    return { pending, verified, rejected, all: userVerifications.length };
  }, [verificationQueries, userVerifications]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />
      
      <main className="flex-1 relative overflow-hidden py-12">
        {/* Background Animation */}
        <div className="absolute inset-0 z-0 overflow-hidden">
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
            <div className="mb-6 bg-green-50 border border-green-200 rounded-2xl p-4 animate-slide-down">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-green-800">{successMessage}</p>
                </div>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div className="text-center flex-1">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-2">Verifier Dashboard</h1>
              <p className="text-lg text-gray-600 max-w-3xl mx-auto">
                Manage role verification requests and review user submissions.
              </p>
            </div>
            <div className="text-black/70 flex flex-col items-end">
              <Button
                size="sm"
                variant="primary"
                onClick={retrieveData}
                disabled={loading || clientLoading}
                className="flex items-center gap-2"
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
              
              <p className="py-2 text-xs text-gray-500">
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
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 mb-8">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-lg font-medium text-red-800">Blockchain Connection Error</h3>
                  <p className="text-gray-700 mt-2">{clientError}</p>
                </div>
              </div>
            </div>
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
                <div className="bg-red-50 border border-red-200 rounded-2xl p-6 mb-8">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-lg font-medium text-red-800">Error loading data</h3>
                      <p className="text-gray-700 mt-2">{error}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Dashboard Content */}
              {!loading && !error && (
                <>
                  {/* Stats Overview */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
                    <Link href="/statement-verification" className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 text-center" scroll={true}>
                        <Button size="lg" variant="primary" className="shadow-button-1">
                          Statement Verification
                        </Button>
                    </Link>                    
                  </div>

                  {/* Verification Queries Section */}
                  <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-elegant border-glow-2 overflow-hidden mb-8">
                    <div className="border-b border-gray-200">
                      <div className="flex space-x-4 p-6">
                        <button
                          onClick={() => setActiveTab('pending')}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                            activeTab === 'pending'
                              ? 'bg-blue-100 text-blue-700'
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          Pending ({stats.pending})
                        </button>
                        <button
                          onClick={() => setActiveTab('verified')}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                            activeTab === 'verified'
                              ? 'bg-green-100 text-green-700'
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          Verified ({stats.verified})
                        </button>
                        <button
                          onClick={() => setActiveTab('rejected')}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                            activeTab === 'rejected'
                              ? 'bg-red-100 text-red-700'
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          Rejected ({stats.rejected})
                        </button>
                        <button
                          onClick={() => setActiveTab('all')}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                            activeTab === 'all'
                              ? 'bg-gray-100 text-gray-700'
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          All ({stats.all})
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="min-w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Wallet Address
                            </th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Role
                            </th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Proof
                            </th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Submitted
                            </th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Status
                            </th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredVerificationQueries.map((query, index) => {
                            const role = query.metadata?.stringAnnotations?.role;
                            const roleLabel = isRoleValid(role) ? roleLabels[role] : role;
                            const roleColor = isRoleValid(role) ? roleColors[role] : 'gray';
                            const status = query.metadata?.stringAnnotations?.status || 'pending';
                            const walletAddress = query.metadata?.stringAnnotations?.wallet_address;
                            const proofContent = query.content;

                            return (
                              <tr key={query.entityKey} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                                  {formatWalletAddress(walletAddress)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <Badge color={roleColor as any}>
                                    {roleLabel}
                                  </Badge>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                                  <div className="line-clamp-2">{proofContent}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                  {query.metadata?.numericAnnotations?.timestamp 
                                    ? formatTimestamp(query.metadata.numericAnnotations.timestamp)
                                    : 'N/A'
                                  }
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <Badge 
                                    color={
                                      status === 'verified' ? 'green' :
                                      status === 'rejected' ? 'red' : 'yellow'
                                    }
                                  >
                                    {status}
                                  </Badge>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                  {status === 'pending' && (
                                    <div className="flex space-x-2">
                                      <Button
                                        size="sm"
                                        variant="primary"
                                        onClick={() => openVerificationModal(query, 'verify')}
                                        disabled={loading}
                                      >
                                        Verify
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => openVerificationModal(query, 'reject')}
                                        disabled={loading}
                                      >
                                        Reject
                                      </Button>
                                      <div className="flex flex-col space-y-1">
                                        <button
                                          onClick={() => handleQuickVerify(walletAddress, role)}
                                          disabled={loading}
                                          className="text-xs text-green-600 hover:text-green-800 px-2 py-1 border border-green-200 rounded hover:bg-green-50"
                                          title="Quick verify without notes"
                                        >
                                          Quick ✓
                                        </button>
                                        <button
                                          onClick={() => handleQuickReject(walletAddress, role)}
                                          disabled={loading}
                                          className="text-xs text-red-600 hover:text-red-800 px-2 py-1 border border-red-200 rounded hover:bg-red-50"
                                          title="Quick reject without notes"
                                        >
                                          Quick ✗
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                  {status !== 'pending' && (
                                    <span className="text-gray-500">Completed</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Empty State */}
                    {filteredVerificationQueries.length === 0 && (
                      <div className="text-center py-12">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <h3 className="mt-2 text-lg font-medium text-gray-900">No verification queries found</h3>
                        <p className="mt-1 text-gray-500">
                          {activeTab === 'pending' 
                            ? 'No pending verification requests.' 
                            : 'No verification queries match your current filter.'}
                        </p>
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
        query={selectedQuery}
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