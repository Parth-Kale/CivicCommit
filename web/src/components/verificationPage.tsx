'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import FloatingParticles from '@/components/ui/FloatingParticles';
import { useGolemClient } from '@/hooks/useArkivClient';
import {
  ArkivEntity,
  getVerificationQueries,
  createUserVerification,
  getUserVerifications,
} from '@/lib/arkiv-operations';
import { getRoleColor, getRoleLabel, MAX_EXPIRY_DAYS } from '@/lib/roles';
import { getIPFSUrl } from '@/lib/ipfs';
import { rabdi } from '@/lib/wagmi';
import { useSwitchChain } from 'wagmi';
import Link from 'next/link';

type VerificationQuery = ArkivEntity;
type UserVerification = ArkivEntity;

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

const TAB_ACTIVE_CLASSES = {
  pending: 'bg-blue-100 text-blue-700',
  verified: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  all: 'bg-gray-100 text-gray-700',
} as const;

function extractSafeProofLink(content: string): string | null {
  const prefix = 'Verification link: ';
  if (!content.startsWith(prefix)) return null;
  const raw = content.slice(prefix.length).trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function getTierBadgeLabel(tier?: string): string | null {
  if (tier === 'verified_high_trust') return 'High Trust';
  if (tier === 'verified_conditional') return 'Conditional';
  return null;
}

const Alert: React.FC<{
  type: 'success' | 'error';
  title: string;
  message: string;
  onDismiss?: () => void;
}> = ({ type, title, message, onDismiss }) => {
  const styles = {
    success: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      text: 'text-green-800',
      icon: 'text-green-400',
    },
    error: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-800',
      icon: 'text-red-400',
    },
  };
  const style = styles[type];

  const icons = {
    success:
      'M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z',
    error:
      'M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z',
  };

  return (
    <div
      className={`mb-6 ${style.bg} border ${style.border} rounded-2xl p-4 animate-slide-down`}
    >
      <div className="flex items-start">
        <div className="flex-shrink-0 pt-0.5">
          <svg
            className={`h-5 w-5 ${style.icon}`}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path fillRule="evenodd" d={icons[type]} clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3 flex-1">
          <p className={`text-sm font-medium ${style.text} mb-1`}>{title}</p>
          <p className={`text-sm ${style.text}`}>{message}</p>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className={`${style.icon} hover:opacity-70 transition-opacity duration-200 ml-4`}
            aria-label="Dismiss message"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

const VerificationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string, customStatus?: string) => void;
  query: VerificationQuery | null;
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

  if (!isOpen || !query) return null;

  const role = query.metadata?.stringAnnotations?.role || '';
  const roleLabel = getRoleLabel(role);
  const walletAddress = query.metadata?.stringAnnotations?.wallet_address || '';
  const proofContent = query.content;
  const ipfsHash = query.metadata?.stringAnnotations?.ipfs_hash;
  const requestedDays =
    query.metadata?.numericAnnotations?.duration_days || MAX_EXPIRY_DAYS;
  const safeProofLink = extractSafeProofLink(proofContent);

  const handleSubmit = () => {
    const finalReason =
      reason ||
      (action === 'verify'
        ? `Role verification approved for ${roleLabel}`
        : `Verification rejected for ${roleLabel}`);
    onConfirm(finalReason, customStatus || undefined);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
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
        className="max-w-md w-full max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-elegant p-6 border-glow-2"
        onKeyDown={handleKeyDown}
      >
        <div className="flex justify-between items-start mb-6">
          <h2
            id="verification-modal-title"
            className="text-2xl font-bold text-black capitalize"
          >
            {action} Verification
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
            disabled={loading}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-800 mb-2">User Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Wallet:</span>
                <span
                  className="font-mono text-gray-600 cursor-help"
                  title={walletAddress}
                >
                  {walletAddress.substring(0, 10)}...
                  {walletAddress.substring(walletAddress.length - 8)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Role:</span>
                <Badge color={getRoleColor(role)}>{roleLabel}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Requested Duration:</span>
                <span className="text-gray-800 font-medium">
                  {requestedDays} days
                </span>
              </div>
            </div>
          </div>

          {proofContent && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                Proof Submitted
              </h3>
              <div className="bg-gray-50 rounded-lg p-3 max-h-32 overflow-y-auto">
                {safeProofLink ? (
                  <a
                    href={safeProofLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline break-all"
                  >
                    {safeProofLink} ↗
                  </a>
                ) : (
                  <p className="text-sm text-gray-600 break-words">
                    {proofContent}
                  </p>
                )}
              </div>
            </div>
          )}

          {ipfsHash && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                Uploaded Document
              </h3>
              <div className="flex items-center justify-between gap-2 bg-blue-50 border border-blue-200 rounded-lg p-3">
                <span className="text-xs font-mono text-blue-900 truncate">
                  {ipfsHash}
                </span>
                <a
                  href={getIPFSUrl(ipfsHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap underline"
                >
                  View Proof Document ↗
                </a>
              </div>
            </div>
          )}

          {action === 'verify' && (
            <div>
              <label
                htmlFor="customStatus"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Verification Tier (Optional)
              </label>
              <select
                id="customStatus"
                className="w-full text-gray-700 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors duration-200"
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value)}
                disabled={loading}
              >
                <option value="">Standard Verification</option>
                <option value="verified_high_trust">
                  High Trust Verification
                </option>
                <option value="verified_conditional">
                  Conditional Verification
                </option>
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="reason"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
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
                  <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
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
  const [verificationQueries, setVerificationQueries] = useState<
    VerificationQuery[]
  >([]);
  const [userVerifications, setUserVerifications] = useState<
    UserVerification[]
  >([]);
  const [combinedData, setCombinedData] = useState<CombinedVerificationData[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<
    'pending' | 'verified' | 'rejected' | 'all'
  >('pending');
  const [selectedQuery, setSelectedQuery] = useState<VerificationQuery | null>(
    null
  );
  const [modalAction, setModalAction] = useState<'verify' | 'reject' | null>(
    null
  );
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [showDuplicates, setShowDuplicates] = useState(false);

  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  const { switchChain } = useSwitchChain();
  const {
    golemClient,
    arkivWalletClient,
    loading: clientLoading,
    error: clientError,
    isWrongNetwork,
  } = useGolemClient();

  const retrieveData = useCallback(async (): Promise<{
    queries: VerificationQuery[];
    verifications: UserVerification[];
  }> => {
    if (!golemClient) return { queries: [], verifications: [] };

    setLoading(true);
    setError('');

    try {
      const [allQueryEntities, allUserVerifications] = await Promise.all([
        getVerificationQueries(golemClient),
        getUserVerifications(golemClient, undefined, true),
      ]);

      setVerificationQueries(allQueryEntities);
      setUserVerifications(allUserVerifications);
      setLastRefresh(new Date());

      return {
        queries: allQueryEntities,
        verifications: allUserVerifications,
      };
    } catch (err) {
      console.error('Error retrieving data:', err);
      const errorMessage =
        err instanceof Error ? err.message : 'Unknown error';
      setError(`Failed to load data: ${errorMessage}`);
      return { queries: [], verifications: [] };
    } finally {
      setLoading(false);
    }
  }, [golemClient]);

  const processCombinedData = useCallback((): CombinedVerificationData[] => {
    const userLatestQueries = new Map<string, VerificationQuery>();
    const userLatestQueriesByWallet = new Map<string, VerificationQuery>();
    const userVerificationMap = new Map<string, UserVerification[]>();

    userVerifications.forEach((verification) => {
      const userWallet =
        verification.metadata?.stringAnnotations?.user_wallet_address;
      const role = verification.metadata?.stringAnnotations?.role;

      if (userWallet && role) {
        const normalizedWallet = userWallet.toLowerCase().trim();
        const key = `${normalizedWallet}_${role}`;

        if (!userVerificationMap.has(key)) {
          userVerificationMap.set(key, []);
        }
        userVerificationMap.get(key)!.push(verification);
      }
    });

    const sortedQueries = [...verificationQueries].sort((a, b) => {
      const timeA = a.metadata?.numericAnnotations?.timestamp || 0;
      const timeB = b.metadata?.numericAnnotations?.timestamp || 0;
      return timeB - timeA;
    });

    sortedQueries.forEach((query) => {
      const userWallet = query.metadata?.stringAnnotations?.wallet_address;
      const role = query.metadata?.stringAnnotations?.role;

      if (userWallet && role) {
        const normalizedWallet = userWallet.toLowerCase().trim();
        const key = `${normalizedWallet}_${role}`;

        if (!userLatestQueries.has(key)) {
          userLatestQueries.set(key, query);
        }
        if (!userLatestQueriesByWallet.has(normalizedWallet)) {
          userLatestQueriesByWallet.set(normalizedWallet, query);
        }
      }
    });

    return verificationQueries.map((query) => {
      const userWallet =
        query.metadata?.stringAnnotations?.wallet_address || '';
      const normalizedWallet = userWallet.toLowerCase().trim();
      const role = query.metadata?.stringAnnotations?.role || '';
      const queryTimestamp = query.metadata?.numericAnnotations?.timestamp || 0;

      const key = `${normalizedWallet}_${role}`;
      const verificationsForRole = userVerificationMap.get(key) || [];

      const isLatestForWallet =
        userLatestQueriesByWallet.get(normalizedWallet)?.entityKey ===
        query.entityKey;

      const relevantVerification = verificationsForRole
        .filter((verification) => {
          const verificationTimestamp =
            verification.metadata?.numericAnnotations?.timestamp || 0;
          return verificationTimestamp > queryTimestamp;
        })
        .sort((a, b) => {
          const timeA = a.metadata?.numericAnnotations?.timestamp || 0;
          const timeB = b.metadata?.numericAnnotations?.timestamp || 0;
          return timeB - timeA;
        })[0];

      let status: 'pending' | 'verified' | 'rejected' = 'pending';
      if (relevantVerification) {
        const verificationStatus =
          relevantVerification.metadata?.stringAnnotations?.status;
        status =
          verificationStatus === 'verified' ||
          Boolean(verificationStatus?.startsWith('verified_'))
            ? 'verified'
            : verificationStatus === 'rejected'
            ? 'rejected'
            : 'pending';
      }

      return {
        query,
        verification: relevantVerification,
        status,
        isLatest: isLatestForWallet,
        userWalletAddress: userWallet,
        role,
        timestamp: queryTimestamp,
      };
    });
  }, [verificationQueries, userVerifications]);

  useEffect(() => {
    setCombinedData(processCombinedData());
  }, [processCombinedData]);

  const filteredData = useMemo(() => {
    let data = combinedData;

    switch (activeTab) {
      case 'pending':
        data = data.filter((item) => item.status === 'pending');
        break;
      case 'verified':
        data = data.filter((item) => item.status === 'verified');
        break;
      case 'rejected':
        data = data.filter((item) => item.status === 'rejected');
        break;
      case 'all':
        break;
    }

    if (!showDuplicates) {
      data = data.filter((item) => item.isLatest);
    }

    return [...data].sort((a, b) => b.timestamp - a.timestamp);
  }, [combinedData, activeTab, showDuplicates]);

  const stats: VerificationStats = useMemo(() => {
    const pending = combinedData.filter(
      (item) => item.status === 'pending' && item.isLatest
    ).length;
    const verified = combinedData.filter(
      (item) => item.status === 'verified' && item.isLatest
    ).length;
    const rejected = combinedData.filter(
      (item) => item.status === 'rejected' && item.isLatest
    ).length;
    const duplicates = combinedData.filter((item) => !item.isLatest).length;

    return {
      pending,
      verified,
      rejected,
      all: pending + verified + rejected,
      duplicates,
    };
  }, [combinedData]);

  const openVerificationModal = (
    query: VerificationQuery,
    action: 'verify' | 'reject'
  ) => {
    setSelectedQuery(query);
    setModalAction(action);
  };

  const closeVerificationModal = () => {
    setSelectedQuery(null);
    setModalAction(null);
  };

  const triggerSuccess = (message: string) => {
    setSuccessMessage(message);
    setShowSuccess(true);
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
    }
    successTimerRef.current = setTimeout(() => setShowSuccess(false), 5000);
  };

  const handleTransaction = async (
    transactionFn: () => Promise<unknown>,
    userWalletAddress: string,
    expectedStatus: string
  ): Promise<boolean> => {
    try {
      await transactionFn();
      return true;
    } catch (error) {
      console.error('Transaction error:', error);

      if (
        error instanceof Error &&
        error.message.includes('Internal JSON-RPC error')
      ) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        const { verifications: freshVerifications } = await retrieveData();

        const normalizedWallet = userWalletAddress.toLowerCase().trim();
        const wasSuccessful = freshVerifications.some((q) => {
          const verificationWallet =
            q.metadata?.stringAnnotations?.user_wallet_address || '';
          return (
            verificationWallet.toLowerCase().trim() === normalizedWallet &&
            q.metadata?.stringAnnotations?.status === expectedStatus
          );
        });

        if (wasSuccessful) {
          return true;
        }
      }
      throw error;
    }
  };

  const handleVerificationConfirm = async (
    reason: string,
    customStatus?: string
  ) => {
    if (!arkivWalletClient || !selectedQuery || !modalAction || isWrongNetwork)
      return;

    try {
      setLoading(true);
      setError('');

      const userWalletAddress =
        selectedQuery.metadata?.stringAnnotations?.wallet_address || '';
      const role = selectedQuery.metadata?.stringAnnotations?.role || '';
      const requestedDays =
        selectedQuery.metadata?.numericAnnotations?.duration_days ||
        MAX_EXPIRY_DAYS;
      const clampedDays = Math.min(
        MAX_EXPIRY_DAYS,
        Math.max(30, requestedDays)
      );

      if (!userWalletAddress || !role) {
        throw new Error('Missing user wallet address or role');
      }

      const expectedStatus = modalAction === 'verify' ? 'verified' : 'rejected';

      const transactionSuccessful = await handleTransaction(
        () =>
          createUserVerification(
            arkivWalletClient,
            userWalletAddress,
            role,
            expectedStatus,
            reason,
            clampedDays,
            customStatus
          ),
        userWalletAddress,
        expectedStatus
      );

      if (transactionSuccessful) {
        await retrieveData();
        triggerSuccess(
          modalAction === 'verify'
            ? 'User successfully verified!'
            : 'Verification request rejected!'
        );
        closeVerificationModal();
      }
    } catch (err) {
      console.error(`Error during ${modalAction}:`, err);
      const errorMessage =
        err instanceof Error ? err.message : 'Unknown error';
      setError(
        `${modalAction === 'verify' ? 'Verification' : 'Rejection'} failed: ${errorMessage}`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAction = async (
    userWalletAddress: string,
    role: string,
    action: 'verify' | 'reject',
    requestedDays: number = MAX_EXPIRY_DAYS
  ) => {
    if (!arkivWalletClient || isWrongNetwork) return;

    try {
      setLoading(true);
      setError('');

      const expectedStatus = action === 'verify' ? 'verified' : 'rejected';
      const clampedDays = Math.min(
        MAX_EXPIRY_DAYS,
        Math.max(30, requestedDays)
      );
      const reason =
        action === 'verify'
          ? `Quick verification approved for ${role}`
          : `Quick rejection for ${role} - insufficient proof`;

      const transactionSuccessful = await handleTransaction(
        () =>
          createUserVerification(
            arkivWalletClient,
            userWalletAddress,
            role,
            expectedStatus,
            reason,
            clampedDays
          ),
        userWalletAddress,
        expectedStatus
      );

      if (transactionSuccessful) {
        await retrieveData();
        triggerSuccess(
          action === 'verify'
            ? 'User quickly verified!'
            : 'Verification quickly rejected!'
        );
      }
    } catch (err) {
      console.error(`Quick ${action} error:`, err);
      const errorMessage =
        err instanceof Error ? err.message : 'Unknown error';
      setError(`Quick ${action} failed: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!autoRefreshEnabled || !golemClient) return;

    const refreshInterval = setInterval(() => {
      if (!loading) {
        retrieveData();
      }
    }, 30000);

    return () => clearInterval(refreshInterval);
  }, [loading, golemClient, retrieveData, autoRefreshEnabled]);

  useEffect(() => {
    if (golemClient && !clientLoading) {
      retrieveData();
    }
  }, [golemClient, clientLoading, retrieveData]);

  const formatTimestamp = (timestamp: number): string => {
    try {
      return new Date(timestamp).toLocaleString();
    } catch {
      return 'Invalid Date';
    }
  };

  const formatWalletAddress = (address: string): string => {
    if (!address) return 'N/A';
    if (address.length <= 12) return address;
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  const writeDisabled = loading || isWrongNetwork || !arkivWalletClient;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />

      <main className="flex-1 relative overflow-hidden py-12">
        <div
          className="absolute inset-0 z-0 overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-blue-100 opacity-20 animate-pulse-soft"></div>
          <div
            className="absolute bottom-1/3 right-1/3 w-48 h-48 rounded-full bg-blue-200 opacity-15 animate-pulse-soft"
            style={{ animationDelay: '1s' }}
          ></div>
          <div
            className="absolute top-1/3 right-1/4 w-32 h-32 rounded-full bg-blue-300 opacity-10 animate-pulse-soft"
            style={{ animationDelay: '2s' }}
          ></div>

          <div
            className="absolute inset-0 opacity-[0.2]"
            style={{
              backgroundImage: `linear-gradient(to right, gray 1px, transparent 1px),
                                linear-gradient(to bottom, gray 1px, transparent 1px)`,
              backgroundSize: '50px 50px',
            }}
          />

          <FloatingParticles count={15} colorClass="bg-blue-400" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          {showSuccess && (
            <Alert
              type="success"
              title="Success"
              message={successMessage}
              onDismiss={() => setShowSuccess(false)}
            />
          )}

          {isWrongNetwork && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-red-800">
                  Unsupported Network
                </p>
                <p className="text-sm text-red-700">
                  Switch your wallet to Arkiv Rabdi Testnet to approve or reject
                  verifications.
                </p>
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={() => switchChain({ chainId: rabdi.id })}
              >
                Switch to Rabdi
              </Button>
            </div>
          )}

          <div className="flex flex-col lg:flex-row justify-between items-center mb-8 gap-4">
            <div className="text-center lg:text-left flex-1">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-2">
                Verifier Dashboard
              </h1>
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
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Refresh
              </Button>

              <p className="text-xs text-gray-500 text-center sm:text-right">
                Last updated: {lastRefresh ? lastRefresh.toLocaleTimeString() : '—'}
              </p>
            </div>
          </div>

          {clientLoading && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow mb-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-lg text-gray-600">Connecting to blockchain...</p>
            </div>
          )}

          {clientError && (
            <Alert
              type="error"
              title="Blockchain Connection Error"
              message={clientError}
            />
          )}

          {!clientLoading && !clientError && (
            <>
              {loading && (
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow mb-8 text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-lg text-gray-600">
                    Loading verification data...
                  </p>
                </div>
              )}

              {error && (
                <Alert
                  type="error"
                  title="Error loading data"
                  message={error}
                  onDismiss={() => setError('')}
                />
              )}

              {!loading && !error && (
                <>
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
                    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 flex flex-col gap-2 justify-center">
                      <Link href="/statement-verification" className="block">
                        <Button
                          size="sm"
                          variant="primary"
                          className="shadow-button-1 w-full"
                        >
                          Statement Verification
                        </Button>
                      </Link>
                      <Link href="/user-page" className="block">
                        <Button size="sm" variant="outline" className="w-full">
                          User Management
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="showDuplicates"
                        checked={showDuplicates}
                        onChange={(e) => setShowDuplicates(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <label
                        htmlFor="showDuplicates"
                        className="text-sm text-gray-600"
                      >
                        Show duplicate requests ({stats.duplicates} hidden)
                      </label>
                    </div>
                    <div className="text-sm text-gray-500">
                      Showing {filteredData.length} of {combinedData.length}{' '}
                      total requests
                    </div>
                  </div>

                  <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-elegant border-glow-2 overflow-hidden mb-8">
                    <div className="border-b border-gray-200">
                      <nav className="flex overflow-x-auto p-6 -mb-px">
                        {(
                          [
                            {
                              key: 'pending',
                              label: 'Pending',
                              count: stats.pending,
                            },
                            {
                              key: 'verified',
                              label: 'Verified',
                              count: stats.verified,
                            },
                            {
                              key: 'rejected',
                              label: 'Rejected',
                              count: stats.rejected,
                            },
                            { key: 'all', label: 'All', count: stats.all },
                          ] as const
                        ).map(({ key, label, count }) => (
                          <button
                            key={key}
                            onClick={() => setActiveTab(key)}
                            className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 whitespace-nowrap mx-1 ${
                              activeTab === key
                                ? TAB_ACTIVE_CLASSES[key]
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
                            <th
                              scope="col"
                              className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider"
                            >
                              Wallet Address
                            </th>
                            <th
                              scope="col"
                              className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider"
                            >
                              Role
                            </th>
                            <th
                              scope="col"
                              className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider"
                            >
                              Proof
                            </th>
                            <th
                              scope="col"
                              className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider"
                            >
                              Submitted
                            </th>
                            <th
                              scope="col"
                              className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider"
                            >
                              Status
                            </th>
                            <th
                              scope="col"
                              className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider"
                            >
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {filteredData.map((item, index) => {
                            const role = item.role;
                            const walletAddress = item.userWalletAddress;
                            const proofContent = item.query.content;
                            const ipfsHash =
                              item.query.metadata?.stringAnnotations?.ipfs_hash;
                            const requestedDays =
                              item.query.metadata?.numericAnnotations
                                ?.duration_days || MAX_EXPIRY_DAYS;
                            const safeLink = extractSafeProofLink(proofContent);
                            const tierLabel = getTierBadgeLabel(
                              item.verification?.metadata?.stringAnnotations
                                ?.verification_tier
                            );

                            return (
                              <tr
                                key={item.query.entityKey}
                                className={`${
                                  index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                                } hover:bg-gray-100 transition-colors duration-150 ${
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
                                  <div className="flex flex-col gap-1">
                                    <Badge color={getRoleColor(role)}>
                                      {getRoleLabel(role)}
                                    </Badge>
                                    <span className="text-xs text-gray-500">
                                      {requestedDays} days
                                    </span>
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                                  <div
                                    className="line-clamp-2 break-words"
                                    title={proofContent}
                                  >
                                    {safeLink ? (
                                      <a
                                        href={safeLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-blue-600 hover:underline"
                                      >
                                        {safeLink} ↗
                                      </a>
                                    ) : (
                                      proofContent
                                    )}
                                  </div>
                                  {ipfsHash && (
                                    <a
                                      href={getIPFSUrl(ipfsHash)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-block mt-1 text-xs font-medium text-blue-600 hover:underline"
                                    >
                                      View Proof Document ↗
                                    </a>
                                  )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                  {formatTimestamp(item.timestamp)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="flex flex-col gap-1">
                                    <Badge
                                      color={
                                        item.status === 'verified'
                                          ? 'green'
                                          : item.status === 'rejected'
                                          ? 'red'
                                          : 'yellow'
                                      }
                                    >
                                      {item.status}
                                    </Badge>
                                    {tierLabel && (
                                      <span className="text-xs text-blue-700 font-medium">
                                        {tierLabel}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                  {item.status === 'pending' && item.isLatest && (
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-2 space-y-2 sm:space-y-0">
                                      <div className="flex space-x-2">
                                        <Button
                                          size="sm"
                                          variant="primary"
                                          onClick={() =>
                                            openVerificationModal(
                                              item.query,
                                              'verify'
                                            )
                                          }
                                          disabled={writeDisabled}
                                          className="flex-1"
                                        >
                                          Verify
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() =>
                                            openVerificationModal(
                                              item.query,
                                              'reject'
                                            )
                                          }
                                          disabled={writeDisabled}
                                          className="flex-1"
                                        >
                                          Reject
                                        </Button>
                                      </div>
                                      <div className="flex space-x-1 justify-center">
                                        <button
                                          onClick={() =>
                                            handleQuickAction(
                                              walletAddress,
                                              role,
                                              'verify',
                                              requestedDays
                                            )
                                          }
                                          disabled={writeDisabled}
                                          className="text-xs text-green-600 hover:text-green-800 px-2 py-1 border border-green-200 rounded hover:bg-green-50 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                          title="Quick verify without notes"
                                          aria-label="Quick verify"
                                        >
                                          Quick ✓
                                        </button>
                                        <button
                                          onClick={() =>
                                            handleQuickAction(
                                              walletAddress,
                                              role,
                                              'reject',
                                              requestedDays
                                            )
                                          }
                                          disabled={writeDisabled}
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
                                    <span className="text-gray-500 text-sm">
                                      Completed
                                    </span>
                                  )}
                                  {!item.isLatest && item.status === 'pending' && (
                                    <span className="text-orange-500 text-sm">
                                      Superseded
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {filteredData.length === 0 && (
                      <div className="text-center py-12">
                        <svg
                          className="mx-auto h-12 w-12 text-gray-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <h3 className="mt-2 text-lg font-medium text-gray-900">
                          No verification queries found
                        </h3>
                        <p className="mt-1 text-gray-500 max-w-md mx-auto">
                          {activeTab === 'pending'
                            ? 'No pending verification requests. Check back later for new submissions.'
                            : 'No verification queries match your current filter.'}
                        </p>
                        {!showDuplicates && stats.duplicates > 0 && (
                          <p className="mt-2 text-sm text-orange-600">
                            There are {stats.duplicates} duplicate requests
                            hidden.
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

      <VerificationModal
        isOpen={modalAction !== null}
        onClose={closeVerificationModal}
        onConfirm={handleVerificationConfirm}
        query={selectedQuery}
        action={modalAction || 'verify'}
        loading={loading}
      />

      <Footer />
    </div>
  );
};

export default VerifierDashboard;
