'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import FloatingParticles from '@/components/ui/FloatingParticles';
import { useGolemClient } from '@/hooks/useArkivClient';
import {
  ArkivEntity,
  buildStatementVerificationStatusMap,
  computeVerificationDurationDays,
  getAllStatementVerifications,
  getAuthorizedStatementVerifiers,
  getProjectEntities,
  filterPendingStatements,
  filterVerifiedStatements,
  filterRejectedStatements,
  createStatementVerification,
} from '@/lib/arkiv-operations';
import { getRoleColor, getRoleLabel } from '@/lib/roles';
import { getIPFSUrl } from '@/lib/ipfs';
import { rabdi } from '@/lib/wagmi';
import { useSwitchChain } from 'wagmi';

const StatementVerificationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  statement: ArkivEntity | null;
  action: 'verify' | 'reject';
  loading?: boolean;
}> = ({ isOpen, onClose, onConfirm, statement, action, loading = false }) => {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReason('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen || !statement) return null;

  const author = statement.metadata?.stringAnnotations?.author;
  const role = statement.metadata?.stringAnnotations?.role;
  const submitterAddr = statement.metadata?.stringAnnotations?.submitter_addr;
  const ipfsHash = statement.metadata?.stringAnnotations?.ipfs_hash;
  const content = statement.content;
  const timestamp = statement.metadata?.numericAnnotations?.timestamp;

  const handleSubmit = () => {
    const finalReason =
      reason ||
      (action === 'verify'
        ? 'Statement validated and approved'
        : 'Statement rejected - see reason above');
    onConfirm(finalReason);
  };

  return (
    <div
      className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Statement Verification"
    >
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-elegant p-6 border-glow-2 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-6">
          <h2 className="text-2xl font-bold text-black capitalize">
            {action} Statement
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl transition-colors duration-200"
            disabled={loading}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-800 mb-3">
              Statement Details
            </h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-600 font-medium">Author:</span>
                <p className="text-gray-900">{author}</p>
              </div>
              <div>
                <span className="text-gray-600 font-medium">Role:</span>
                <div className="mt-1">
                  <Badge color={getRoleColor(role)}>{getRoleLabel(role)}</Badge>
                </div>
              </div>
              <div>
                <span className="text-gray-600 font-medium">
                  Submitter Address:
                </span>
                <p className="font-mono text-xs text-gray-900 break-all">
                  {submitterAddr}
                </p>
              </div>
              <div>
                <span className="text-gray-600 font-medium">Submitted:</span>
                <p className="text-gray-900">
                  {timestamp ? new Date(timestamp).toLocaleString() : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {content && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                Statement Content
              </h3>
              <div className="bg-gray-50 rounded-lg p-4 max-h-48 overflow-y-auto border border-gray-200">
                <p className="text-gray-800 whitespace-pre-wrap break-words">
                  {content}
                </p>
              </div>
            </div>
          )}

          {ipfsHash && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                Supporting Document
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
                  View Document ↗
                </a>
              </div>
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
              className="w-full px-3 py-2 border text-gray-600 border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
              placeholder={
                action === 'verify'
                  ? 'Add any notes about this validation...'
                  : 'Explain why this statement is being rejected...'
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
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
                `Confirm ${action === 'verify' ? 'Validation' : 'Rejection'}`
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatementVerifierDashboard: React.FC = () => {
  const [statements, setStatements] = useState<ArkivEntity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<
    'pending' | 'verified' | 'rejected' | 'all'
  >('pending');
  const [selectedStatement, setSelectedStatement] = useState<ArkivEntity | null>(
    null
  );
  const [modalAction, setModalAction] = useState<'verify' | 'reject' | null>(
    null
  );
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [searchAuthor, setSearchAuthor] = useState('');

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

  const retrieveData = useCallback(async () => {
    if (!golemClient) return;

    setLoading(true);
    setError('');

    try {
      const [allStatements, allVerifications, allowedVerifiers] =
        await Promise.all([
          getProjectEntities(golemClient),
          getAllStatementVerifications(golemClient),
          getAuthorizedStatementVerifiers(golemClient),
        ]);

      const statusMap = buildStatementVerificationStatusMap(
        allVerifications,
        allowedVerifiers
      );

      const statementsWithStatus = allStatements.map((statement) => ({
        ...statement,
        metadata: {
          ...statement.metadata,
          stringAnnotations: {
            ...statement.metadata.stringAnnotations,
            verification_status: statusMap.get(statement.entityKey) || 'pending',
          },
        },
      }));

      setStatements(statementsWithStatus);
      setLastRefresh(new Date());
    } catch (err) {
      console.error('Error retrieving statements:', err);
      setError(
        `Failed to load statements: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    } finally {
      setLoading(false);
    }
  }, [golemClient]);

  const filteredStatements = useMemo(() => {
    let filtered = statements;

    switch (activeTab) {
      case 'pending':
        filtered = filterPendingStatements(filtered);
        break;
      case 'verified':
        filtered = filterVerifiedStatements(filtered);
        break;
      case 'rejected':
        filtered = filterRejectedStatements(filtered);
        break;
      case 'all':
        break;
      default:
        filtered = filterPendingStatements(filtered);
    }

    if (searchAuthor.trim()) {
      filtered = filtered.filter((stmt) => {
        const author = stmt.metadata?.stringAnnotations?.author || '';
        return author.toLowerCase().includes(searchAuthor.toLowerCase());
      });
    }

    return filtered;
  }, [statements, activeTab, searchAuthor]);

  const statusCounts = useMemo(
    () => ({
      pending: filterPendingStatements(statements).length,
      verified: filterVerifiedStatements(statements).length,
      rejected: filterRejectedStatements(statements).length,
      all: statements.length,
    }),
    [statements]
  );

  const openVerificationModal = (
    statement: ArkivEntity,
    action: 'verify' | 'reject'
  ) => {
    setSelectedStatement(statement);
    setModalAction(action);
  };

  const closeVerificationModal = () => {
    setSelectedStatement(null);
    setModalAction(null);
  };

  const triggerSuccess = (message: string) => {
    setSuccessMessage(message);
    setShowSuccess(true);
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
    }
    successTimerRef.current = setTimeout(() => setShowSuccess(false), 3000);
  };

  const handleVerificationConfirm = async (reason: string) => {
    if (
      !arkivWalletClient ||
      !selectedStatement ||
      !modalAction ||
      isWrongNetwork
    )
      return;

    try {
      setLoading(true);
      setError('');

      const durationDays = computeVerificationDurationDays(
        selectedStatement.metadata?.numericAnnotations?.expiry
      );

      await createStatementVerification(
        arkivWalletClient,
        selectedStatement.entityKey,
        modalAction === 'verify' ? 'verified' : 'rejected',
        reason,
        durationDays
      );

      await retrieveData();
      triggerSuccess(
        modalAction === 'verify'
          ? 'Statement successfully verified!'
          : 'Statement rejected!'
      );
      closeVerificationModal();
    } catch (err) {
      console.error(`Error during ${modalAction}:`, err);
      setError(
        `${modalAction === 'verify' ? 'Verification' : 'Rejection'} failed: ${
          err instanceof Error ? err.message : 'Unknown error'
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAction = async (
    statement: ArkivEntity,
    action: 'verify' | 'reject'
  ) => {
    if (!arkivWalletClient || isWrongNetwork) return;

    try {
      setLoading(true);
      setError('');

      const durationDays = computeVerificationDurationDays(
        statement.metadata?.numericAnnotations?.expiry
      );

      await createStatementVerification(
        arkivWalletClient,
        statement.entityKey,
        action === 'verify' ? 'verified' : 'rejected',
        action === 'verify'
          ? 'Statement approved via quick verification'
          : 'Statement rejected via quick rejection',
        durationDays
      );

      await retrieveData();
      triggerSuccess(
        action === 'verify'
          ? 'Statement quickly verified!'
          : 'Statement quickly rejected!'
      );
    } catch (err) {
      console.error(`Quick ${action} error:`, err);
      setError(
        `Quick ${action} failed: ${
          err instanceof Error ? err.message : 'Unknown error'
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const refreshInterval = setInterval(() => {
      if (!loading && golemClient) {
        retrieveData();
      }
    }, 30000);

    return () => clearInterval(refreshInterval);
  }, [loading, golemClient, retrieveData]);

  useEffect(() => {
    if (golemClient && !clientLoading) {
      retrieveData();
    }
  }, [golemClient, clientLoading, retrieveData]);

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const truncateText = (text: string, length: number) => {
    return text.length > length ? text.substring(0, length) + '...' : text;
  };

  const writeDisabled = loading || isWrongNetwork || !arkivWalletClient;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />

      <main className="flex-1 relative overflow-hidden py-12">
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-red-100 opacity-20 animate-pulse-soft"></div>
          <div
            className="absolute bottom-1/3 right-1/3 w-48 h-48 rounded-full bg-red-200 opacity-15 animate-pulse-soft"
            style={{ animationDelay: '1s' }}
          ></div>
          <div
            className="absolute top-1/3 right-1/4 w-32 h-32 rounded-full bg-red-300 opacity-10 animate-pulse-soft"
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

          <FloatingParticles count={15} colorClass="bg-red-400" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          {showSuccess && (
            <div className="mb-6 bg-green-50 border border-green-200 rounded-2xl p-4 animate-slide-down">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg
                      className="h-5 w-5 text-green-400"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-green-800">
                      {successMessage}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSuccess(false)}
                  className="text-green-600 hover:text-green-800 text-sm"
                  aria-label="Dismiss success"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {isWrongNetwork && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <p className="text-sm font-medium text-red-800">
                Unsupported Network: Switch your wallet to Arkiv Rabdi Testnet
                to validate or reject statements.
              </p>
              <Button
                size="sm"
                variant="primary"
                onClick={() => switchChain({ chainId: rabdi.id })}
              >
                Switch to Rabdi
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <Link href="/verification">
              <Button size="sm" variant="outline">
                ← Role Verifications
              </Button>
            </Link>
            <Link href="/user-page">
              <Button size="sm" variant="outline">
                User Management
              </Button>
            </Link>
          </div>

          <div className="flex justify-between items-start mb-8 gap-4">
            <div className="flex-1">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-2">
                Statement Verifier
              </h1>
              <p className="text-lg text-gray-600">
                Review and validate political statements submitted to the
                registry.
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
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Refresh
              </Button>
              <p className="py-2 text-xs text-gray-500">
                Last updated: {lastRefresh ? lastRefresh.toLocaleTimeString() : '—'}
              </p>
            </div>
          </div>

          {clientLoading && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow mb-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
              <p className="text-lg text-gray-600">Connecting to blockchain...</p>
            </div>
          )}

          {clientError && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 mb-8">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg
                    className="h-5 w-5 text-red-400"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-lg font-medium text-red-800">
                    Blockchain Connection Error
                  </h3>
                  <p className="text-gray-700 mt-2">{clientError}</p>
                </div>
              </div>
            </div>
          )}

          {!clientLoading && !clientError && (
            <>
              {loading && (
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow mb-8 text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
                  <p className="text-lg text-gray-600">Loading statements...</p>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-6 mb-8 flex items-start justify-between gap-4">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <svg
                        className="h-5 w-5 text-red-400"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-lg font-medium text-red-800">
                        Error loading statements
                      </h3>
                      <p className="text-gray-700 mt-2">{error}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setError('')}
                    className="text-red-500 hover:text-red-700 text-sm"
                    aria-label="Dismiss error"
                  >
                    ✕
                  </button>
                </div>
              )}

              {!loading && !error && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 text-center">
                      <h3 className="text-2xl font-bold text-yellow-600 mb-2">
                        {statusCounts.pending}
                      </h3>
                      <p className="text-gray-600">Pending Validation</p>
                    </div>
                    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 text-center">
                      <h3 className="text-2xl font-bold text-green-600 mb-2">
                        {statusCounts.verified}
                      </h3>
                      <p className="text-gray-600">Validated Statements</p>
                    </div>
                    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 text-center">
                      <h3 className="text-2xl font-bold text-red-600 mb-2">
                        {statusCounts.rejected}
                      </h3>
                      <p className="text-gray-600">Rejected Statements</p>
                    </div>
                    <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 text-center">
                      <h3 className="text-2xl font-bold text-gray-600 mb-2">
                        {statusCounts.all}
                      </h3>
                      <p className="text-gray-600">Total Statements</p>
                    </div>
                  </div>

                  <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-elegant border-glow-2 overflow-hidden">
                    <div className="border-b border-gray-200">
                      <div className="p-6">
                        <div className="flex flex-col gap-4">
                          <div className="flex space-x-4 overflow-x-auto">
                            <button
                              onClick={() => setActiveTab('pending')}
                              className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                                activeTab === 'pending'
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              Pending ({statusCounts.pending})
                            </button>
                            <button
                              onClick={() => setActiveTab('verified')}
                              className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                                activeTab === 'verified'
                                  ? 'bg-green-100 text-green-700'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              Validated ({statusCounts.verified})
                            </button>
                            <button
                              onClick={() => setActiveTab('rejected')}
                              className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                                activeTab === 'rejected'
                                  ? 'bg-red-100 text-red-700'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              Rejected ({statusCounts.rejected})
                            </button>
                            <button
                              onClick={() => setActiveTab('all')}
                              className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                                activeTab === 'all'
                                  ? 'bg-gray-100 text-gray-700'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              All ({statusCounts.all})
                            </button>
                          </div>

                          <div>
                            <input
                              type="text"
                              placeholder="Search by author name..."
                              value={searchAuthor}
                              onChange={(e) => setSearchAuthor(e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="min-w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Author
                            </th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Role
                            </th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 uppercase tracking-wider">
                              Statement & Document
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
                          {filteredStatements.map((statement, index) => {
                            const author =
                              statement.metadata?.stringAnnotations?.author;
                            const role =
                              statement.metadata?.stringAnnotations?.role;
                            const ipfsHash =
                              statement.metadata?.stringAnnotations?.ipfs_hash;
                            const status =
                              statement.metadata?.stringAnnotations
                                ?.verification_status || 'pending';
                            const content = statement.content;
                            const timestamp =
                              statement.metadata?.numericAnnotations?.timestamp;

                            return (
                              <tr
                                key={statement.entityKey}
                                className={
                                  index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                                }
                              >
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                  {author}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <Badge color={getRoleColor(role)}>
                                    {getRoleLabel(role)}
                                  </Badge>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                                  <div className="line-clamp-2">
                                    {truncateText(content, 80)}
                                  </div>
                                  {ipfsHash && (
                                    <a
                                      href={getIPFSUrl(ipfsHash)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-block mt-1 text-xs font-medium text-blue-600 hover:underline"
                                    >
                                      View Document ↗
                                    </a>
                                  )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                  {timestamp ? formatTimestamp(timestamp) : 'N/A'}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <Badge
                                    color={
                                      status === 'verified'
                                        ? 'green'
                                        : status === 'rejected'
                                        ? 'red'
                                        : 'yellow'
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
                                        onClick={() =>
                                          openVerificationModal(
                                            statement,
                                            'verify'
                                          )
                                        }
                                        disabled={writeDisabled}
                                      >
                                        Validate
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                          openVerificationModal(
                                            statement,
                                            'reject'
                                          )
                                        }
                                        disabled={writeDisabled}
                                      >
                                        Reject
                                      </Button>
                                      <div className="flex flex-col space-y-1">
                                        <button
                                          onClick={() =>
                                            handleQuickAction(statement, 'verify')
                                          }
                                          disabled={writeDisabled}
                                          className="text-xs text-green-600 hover:text-green-800 px-2 py-1 border border-green-200 rounded hover:bg-green-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                          title="Quick validate without notes"
                                        >
                                          Quick ✓
                                        </button>
                                        <button
                                          onClick={() =>
                                            handleQuickAction(statement, 'reject')
                                          }
                                          disabled={writeDisabled}
                                          className="text-xs text-red-600 hover:text-red-800 px-2 py-1 border border-red-200 rounded hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                          title="Quick reject without notes"
                                        >
                                          Quick ✗
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                  {status !== 'pending' && (
                                    <span className="text-gray-500">
                                      Completed
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {filteredStatements.length === 0 && (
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
                          No statements found
                        </h3>
                        <p className="mt-1 text-gray-500">
                          {activeTab === 'pending'
                            ? 'No pending statements awaiting validation.'
                            : 'No statements match your current filter.'}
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

      <StatementVerificationModal
        isOpen={modalAction !== null}
        onClose={closeVerificationModal}
        onConfirm={handleVerificationConfirm}
        statement={selectedStatement}
        action={modalAction || 'verify'}
        loading={loading}
      />

      <Footer />
    </div>
  );
};

export default StatementVerifierDashboard;
