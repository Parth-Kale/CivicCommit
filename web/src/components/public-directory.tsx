'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Navigation from '@/components/Navigation';
import { useRetrieveStatements } from '@/hooks/useRetrieveStatements';
import StatementModal from './StatementModal';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import FloatingParticles from '@/components/ui/FloatingParticles';
import Link from 'next/link';
import { VALID_ROLES, getRoleColor, getRoleLabel } from '@/lib/roles';
import { useGolemClient } from '@/hooks/useArkivClient';
import {
  ArkivEntity,
  buildStatementVerificationStatusMap,
  getAllStatementVerifications,
  getAuthorizedStatementVerifiers,
} from '@/lib/arkiv-operations';
import { useAccount, useConnect } from 'wagmi';

function parseLocalDateStart(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}

function parseLocalDateEnd(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}

const DirectoryComponent: React.FC = () => {
  const { isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const metaMaskConnector = connectors[0];

  const { golemClient, loading: clientLoading } = useGolemClient();

  const [selectedStatement, setSelectedStatement] = useState<ArkivEntity | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState<
    'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc'
  >('newest');
  const [roleFilter, setRoleFilter] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState<
    'all' | 'content' | 'author' | 'address'
  >('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [statementsWithStatus, setStatementsWithStatus] = useState<ArkivEntity[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: '',
    end: '',
  });
  const [expiryFilter, setExpiryFilter] = useState<'all' | 'active' | 'expired'>(
    'all'
  );

  const {
    statements,
    loading: statementsLoading,
    error: statementsError,
    retrieveStatements,
  } = useRetrieveStatements();

  const loadingRef = useRef(statementsLoading);
  loadingRef.current = statementsLoading;

  const loading = clientLoading || statementsLoading;
  const error = statementsError;

  const enrichStatements = useCallback(
    async (rawStatements: ArkivEntity[]) => {
      if (!golemClient) {
        setStatementsWithStatus(rawStatements);
        return;
      }

      if (rawStatements.length === 0) {
        setStatementsWithStatus([]);
        setLastRefresh(new Date());
        return;
      }

      try {
        const [allVerifications, allowedVerifiers] = await Promise.all([
          getAllStatementVerifications(golemClient),
          getAuthorizedStatementVerifiers(golemClient),
        ]);

        const statusMap = buildStatementVerificationStatusMap(
          allVerifications,
          allowedVerifiers
        );

        const updatedStatements = rawStatements.map((statement) => ({
          ...statement,
          metadata: {
            ...statement.metadata,
            stringAnnotations: {
              ...statement.metadata.stringAnnotations,
              verification_status:
                statusMap.get(statement.entityKey) || 'pending',
            },
          },
        }));

        setStatementsWithStatus(updatedStatements);
        setLastRefresh(new Date());
      } catch (err) {
        console.error('Failed to enrich statements with verification status:', err);
        setStatementsWithStatus(rawStatements);
        setLastRefresh(new Date());
      }
    },
    [golemClient]
  );

  const clearAllFilters = useCallback(() => {
    setRoleFilter([]);
    setStatusFilter([]);
    setSearchQuery('');
    setSearchField('all');
    setDateRange({ start: '', end: '' });
    setExpiryFilter('all');
    setCurrentPage(1);
  }, []);

  const handleItemsPerPageChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setItemsPerPage(Number(e.target.value));
      setCurrentPage(1);
    },
    []
  );

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  }, []);

  const toggleRoleFilter = useCallback((role: string) => {
    setRoleFilter((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
    setCurrentPage(1);
  }, []);

  const toggleStatusFilter = useCallback((status: string) => {
    setStatusFilter((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
    setCurrentPage(1);
  }, []);

  const refreshData = useCallback(async () => {
    if (loadingRef.current) return;

    try {
      await retrieveStatements();
    } catch (err) {
      if (
        err instanceof Error &&
        err.message === 'Please wait some time before a new request'
      ) {
        return;
      }
      console.error('Manual refresh failed to trigger fetch:', err);
    }
  }, [retrieveStatements]);

  useEffect(() => {
    if (statements.length > 0 || !statementsLoading) {
      enrichStatements(statements);
    }
  }, [statements, statementsLoading, enrichStatements]);

  // Auto-refresh every 30 seconds for all visitors
  useEffect(() => {
    if (!golemClient || clientLoading) return;

    const refreshInterval = setInterval(() => {
      if (!loadingRef.current) {
        refreshData();
      }
    }, 30000);

    return () => clearInterval(refreshInterval);
  }, [golemClient, clientLoading, refreshData]);

  const openModal = (statement: ArkivEntity) => {
    setSelectedStatement(statement);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedStatement(null);
  };

  const filteredStatements = useMemo(() => {
    return statementsWithStatus
      .filter((statement) => {
        let matchesSearch = true;
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          switch (searchField) {
            case 'content':
              matchesSearch = statement.content.toLowerCase().includes(query);
              break;
            case 'author':
              matchesSearch =
                statement.metadata.stringAnnotations.author
                  ?.toLowerCase()
                  .includes(query) || false;
              break;
            case 'address':
              matchesSearch =
                statement.metadata.stringAnnotations.submitter_addr
                  ?.toLowerCase()
                  .includes(query) ||
                statement.entityKey.toLowerCase().includes(query);
              break;
            default:
              matchesSearch =
                statement.content.toLowerCase().includes(query) ||
                statement.metadata.stringAnnotations.submitter_addr
                  ?.toLowerCase()
                  .includes(query) ||
                statement.entityKey.toLowerCase().includes(query) ||
                statement.metadata.stringAnnotations.author
                  ?.toLowerCase()
                  .includes(query);
          }
        }

        const matchesRole =
          roleFilter.length === 0 ||
          roleFilter.includes(statement.metadata.stringAnnotations.role);

        const statementStatus =
          statement.metadata?.stringAnnotations?.verification_status || 'pending';
        const matchesStatus =
          statusFilter.length === 0 || statusFilter.includes(statementStatus);

        let matchesDateRange = true;
        if (dateRange.start || dateRange.end) {
          const timestamp = statement.metadata.numericAnnotations.timestamp || 0;
          if (dateRange.start) {
            matchesDateRange =
              matchesDateRange && timestamp >= parseLocalDateStart(dateRange.start);
          }
          if (dateRange.end) {
            matchesDateRange =
              matchesDateRange && timestamp <= parseLocalDateEnd(dateRange.end);
          }
        }

        let matchesExpiry = true;
        if (expiryFilter !== 'all') {
          const expiry = statement.metadata.numericAnnotations.expiry;
          const now = Date.now();
          if (expiryFilter === 'active') {
            matchesExpiry = !expiry || expiry > now;
          } else if (expiryFilter === 'expired') {
            matchesExpiry = Boolean(expiry && expiry <= now);
          }
        }

        return (
          matchesSearch &&
          matchesRole &&
          matchesStatus &&
          matchesDateRange &&
          matchesExpiry
        );
      })
      .sort((a, b) => {
        switch (sortOrder) {
          case 'newest':
            return (
              (b.metadata.numericAnnotations.timestamp || 0) -
              (a.metadata.numericAnnotations.timestamp || 0)
            );
          case 'oldest':
            return (
              (a.metadata.numericAnnotations.timestamp || 0) -
              (b.metadata.numericAnnotations.timestamp || 0)
            );
          case 'expiry-asc':
            return (
              (a.metadata.numericAnnotations.expiry || Infinity) -
              (b.metadata.numericAnnotations.expiry || Infinity)
            );
          case 'expiry-desc':
            return (
              (b.metadata.numericAnnotations.expiry || 0) -
              (a.metadata.numericAnnotations.expiry || 0)
            );
          default:
            return 0;
        }
      });
  }, [
    statementsWithStatus,
    searchQuery,
    searchField,
    roleFilter,
    statusFilter,
    sortOrder,
    dateRange,
    expiryFilter,
  ]);

  const totalPages = Math.ceil(filteredStatements.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedStatements = filteredStatements.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const statusCounts = useMemo(() => {
    const verified = statementsWithStatus.filter(
      (s) => s.metadata?.stringAnnotations?.verification_status === 'verified'
    ).length;
    const rejected = statementsWithStatus.filter(
      (s) => s.metadata?.stringAnnotations?.verification_status === 'rejected'
    ).length;
    const pending = statementsWithStatus.filter(
      (s) =>
        !s.metadata?.stringAnnotations?.verification_status ||
        s.metadata?.stringAnnotations?.verification_status === 'pending'
    ).length;
    return { verified, rejected, pending, all: statementsWithStatus.length };
  }, [statementsWithStatus]);

  const activeFiltersCount =
    roleFilter.length +
    statusFilter.length +
    (searchQuery ? 1 : 0) +
    (dateRange.start || dateRange.end ? 1 : 0) +
    (expiryFilter !== 'all' ? 1 : 0);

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
          {!isConnected && (
            <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <p className="text-sm text-blue-900">
                You are browsing in read-only mode. Connect your wallet to submit
                or verify statements.
              </p>
              <Button
                size="sm"
                variant="primary"
                onClick={() => metaMaskConnector && connect({ connector: metaMaskConnector })}
                disabled={!metaMaskConnector}
              >
                Connect Wallet
              </Button>
            </div>
          )}

          {/* Header with refresh */}
          <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
            <div className="text-center sm:text-left flex-1">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-2">
                Public Directory
              </h1>
              <p className="text-lg text-gray-600 max-w-3xl">
                Browse all public commitments and statements submitted to the
                decentralized registry for political transparency.
              </p>
            </div>
            <div className="text-black/70 flex flex-col items-end">
              <Button
                size="sm"
                variant="outline"
                onClick={refreshData}
                disabled={loading}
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

          {/* Verification Status Overview */}
          {!loading && !error && statementsWithStatus.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div
                className="bg-white/90 backdrop-blur-sm rounded-2xl p-4 shadow-elegant border-glow-2 text-center hover:scale-105 transition-transform duration-200 cursor-pointer"
                onClick={() => {
                  setStatusFilter(['verified']);
                  setCurrentPage(1);
                }}
              >
                <h3 className="text-lg font-bold text-green-600 mb-1">
                  {statusCounts.verified}
                </h3>
                <p className="text-sm text-gray-600">Verified</p>
              </div>
              <div
                className="bg-white/90 backdrop-blur-sm rounded-2xl p-4 shadow-elegant border-glow-2 text-center hover:scale-105 transition-transform duration-200 cursor-pointer"
                onClick={() => {
                  setStatusFilter(['pending']);
                  setCurrentPage(1);
                }}
              >
                <h3 className="text-lg font-bold text-yellow-600 mb-1">
                  {statusCounts.pending}
                </h3>
                <p className="text-sm text-gray-600">Pending</p>
              </div>
              <div
                className="bg-white/90 backdrop-blur-sm rounded-2xl p-4 shadow-elegant border-glow-2 text-center hover:scale-105 transition-transform duration-200 cursor-pointer"
                onClick={() => {
                  setStatusFilter(['rejected']);
                  setCurrentPage(1);
                }}
              >
                <h3 className="text-lg font-bold text-red-600 mb-1">
                  {statusCounts.rejected}
                </h3>
                <p className="text-sm text-gray-600">Rejected</p>
              </div>
              <div
                className="bg-white/90 backdrop-blur-sm rounded-2xl p-4 shadow-elegant border-glow-2 text-center hover:scale-105 transition-transform duration-200 cursor-pointer"
                onClick={clearAllFilters}
              >
                <h3 className="text-lg font-bold text-gray-600 mb-1">
                  {statusCounts.all}
                </h3>
                <p className="text-sm text-gray-600">Total</p>
              </div>
            </div>
          )}

          {loading && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow mb-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
              <p className="text-lg text-gray-600">
                Loading statements from blockchain...
              </p>
            </div>
          )}

          {error && (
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
                    Error loading statements
                  </h3>
                  <p className="text-gray-700 mt-2">{error}</p>
                  <button
                    onClick={refreshData}
                    className="mt-3 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Enhanced Search and Filters */}
          {!loading && !error && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 mb-8 slide-up">
              <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center mb-4">
                <div className="flex items-center gap-2 flex-1">
                  <svg
                    className="w-5 h-5 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search statements..."
                    className="text-black w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    value={searchQuery}
                    onChange={handleSearch}
                  />
                  <select
                    className="text-black px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-white"
                    value={searchField}
                    onChange={(e) =>
                      setSearchField(
                        e.target.value as 'all' | 'content' | 'author' | 'address'
                      )
                    }
                  >
                    <option value="all">All Fields</option>
                    <option value="content">Content</option>
                    <option value="author">Author</option>
                    <option value="address">Address</option>
                  </select>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="md"
                    variant={showFilters ? 'primary' : 'outline'}
                    onClick={() => setShowFilters(!showFilters)}
                    className="flex items-center gap-2 whitespace-nowrap"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                      />
                    </svg>
                    Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}
                  </Button>

                  <Link href="/submit">
                    <Button
                      size="md"
                      variant="primary"
                      className="shadow-button-1 whitespace-nowrap"
                    >
                      + Submit Statement
                    </Button>
                  </Link>
                </div>
              </div>

              {showFilters && (
                <div className="border-t border-gray-200 pt-4 mt-4 space-y-4 animate-slide-down">
                  <div>
                    <label className="text-sm font-semibold text-gray-700 mb-2 block">
                      Role Filters
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {Object.values(VALID_ROLES).map((role) => (
                        <button
                          key={role.id}
                          onClick={() => toggleRoleFilter(role.id)}
                          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                            roleFilter.includes(role.id)
                              ? 'bg-red-600 text-white shadow-md scale-105'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {role.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-gray-700 mb-2 block">
                      Verification Status
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {['verified', 'pending', 'rejected'].map((status) => (
                        <button
                          key={status}
                          onClick={() => toggleStatusFilter(status)}
                          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 capitalize ${
                            statusFilter.includes(status)
                              ? 'bg-red-600 text-white shadow-md scale-105'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-semibold text-gray-700 mb-2 block">
                        From Date
                      </label>
                      <input
                        type="date"
                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                        value={dateRange.start}
                        onChange={(e) => {
                          setDateRange((prev) => ({
                            ...prev,
                            start: e.target.value,
                          }));
                          setCurrentPage(1);
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-gray-700 mb-2 block">
                        To Date
                      </label>
                      <input
                        type="date"
                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                        value={dateRange.end}
                        onChange={(e) => {
                          setDateRange((prev) => ({
                            ...prev,
                            end: e.target.value,
                          }));
                          setCurrentPage(1);
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-gray-700 mb-2 block">
                        Expiry Status
                      </label>
                      <select
                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-white"
                        value={expiryFilter}
                        onChange={(e) => {
                          setExpiryFilter(
                            e.target.value as 'all' | 'active' | 'expired'
                          );
                          setCurrentPage(1);
                        }}
                      >
                        <option value="all">All Statements</option>
                        <option value="active">Active Only</option>
                        <option value="expired">Expired Only</option>
                      </select>
                    </div>
                  </div>

                  {activeFiltersCount > 0 && (
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={clearAllFilters}
                        className="flex items-center gap-2"
                      >
                        <svg
                          className="w-4 h-4"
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
                        Clear All Filters
                      </Button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3 mt-4 pt-4 border-t border-gray-200">
                <span className="text-sm font-semibold text-gray-700">
                  Sort by:
                </span>
                <div className="flex gap-2 flex-wrap">
                  {[
                    { value: 'newest', label: 'Newest' },
                    { value: 'oldest', label: 'Oldest' },
                    { value: 'expiry-asc', label: 'Expiring Soon' },
                    { value: 'expiry-desc', label: 'Expiring Later' },
                  ].map((sort) => (
                    <button
                      key={sort.value}
                      onClick={() =>
                        setSortOrder(
                          sort.value as
                            | 'newest'
                            | 'oldest'
                            | 'expiry-asc'
                            | 'expiry-desc'
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                        sortOrder === sort.value
                          ? 'bg-red-600 text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {sort.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Directory Table */}
          {!loading && !error && (
            <>
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-elegant border-glow-2 overflow-hidden slide-up">
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-[#CECECE] border-b border-black">
                      <tr>
                        <th className="px-6 py-4 text-left text-base font-semibold text-black/80 uppercase tracking-wider">
                          #
                        </th>
                        <th className="px-6 py-4 text-left text-base font-semibold text-black/80 uppercase tracking-wider">
                          Statement
                        </th>
                        <th className="px-6 py-4 text-left text-base font-semibold text-black/80 uppercase tracking-wider">
                          Role
                        </th>
                        <th className="px-6 py-4 text-left text-base font-semibold text-black/80 uppercase tracking-wider">
                          Expiry
                        </th>
                        <th className="px-6 py-4 text-left text-base font-semibold text-black/80 uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedStatements.map((statement, index) => {
                        const role = statement.metadata.stringAnnotations?.role;
                        const verificationStatus =
                          statement.metadata?.stringAnnotations
                            ?.verification_status || 'pending';
                        const expiry = statement.metadata.numericAnnotations.expiry;
                        const isExpired = Boolean(expiry && expiry <= Date.now());

                        return (
                          <tr
                            key={statement.entityKey}
                            className={`cursor-pointer transition-all duration-150 group ${
                              index % 2 === 0 ? 'bg-white' : 'bg-[#EEEEEE]'
                            } hover:bg-[#BA0C0C] border-b border-black/50`}
                            onClick={() => openModal(statement)}
                          >
                            <td className="px-6 py-8 whitespace-nowrap text-sm font-medium text-gray-900 group-hover:text-white">
                              {startIndex + index + 1}
                            </td>
                            <td className="px-6 py-4 text-base text-black/80 max-w-md">
                              <p className="line-clamp-2 group-hover:text-white transition-colors duration-300">
                                {statement.content}
                              </p>
                              <p className="text-sm text-gray-500 mt-1 group-hover:text-white/80">
                                by{' '}
                                {statement.metadata.stringAnnotations.author ||
                                  'Anonymous'}
                              </p>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <Badge
                                color={getRoleColor(role)}
                                className="transition-all duration-300 group-hover:scale-105"
                              >
                                {getRoleLabel(role)}
                              </Badge>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-black/60 group-hover:text-white">
                              {expiry ? (
                                <div className="flex flex-col">
                                  <span
                                    className={
                                      isExpired
                                        ? 'text-red-600 group-hover:text-red-200 font-semibold'
                                        : ''
                                    }
                                  >
                                    {new Date(expiry).toLocaleDateString()}
                                  </span>
                                  {isExpired && (
                                    <span className="text-xs text-red-500 group-hover:text-red-300">
                                      Expired
                                    </span>
                                  )}
                                </div>
                              ) : (
                                'No expiry'
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <Badge
                                color={
                                  verificationStatus === 'verified'
                                    ? 'green'
                                    : verificationStatus === 'rejected'
                                    ? 'red'
                                    : 'yellow'
                                }
                                className="transition-all duration-300 group-hover:scale-105"
                              >
                                {verificationStatus}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pagination */}
              {totalPages > 0 && (
                <div className="mt-6 flex flex-col sm:flex-row justify-between items-center bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-elegant border-glow-2 gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-700">Show</span>
                    <select
                      className="text-black/70 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                      value={itemsPerPage}
                      onChange={handleItemsPerPageChange}
                    >
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <span className="text-sm text-gray-700">entries</span>
                  </div>

                  <div className="text-sm text-gray-700">
                    Showing <span className="font-semibold">{startIndex + 1}</span>{' '}
                    to{' '}
                    <span className="font-semibold">
                      {Math.min(
                        startIndex + itemsPerPage,
                        filteredStatements.length
                      )}
                    </span>{' '}
                    of{' '}
                    <span className="font-semibold">
                      {filteredStatements.length}
                    </span>{' '}
                    results
                    {activeFiltersCount > 0 && (
                      <span className="ml-2 text-red-600">
                        ({activeFiltersCount} filter
                        {activeFiltersCount > 1 ? 's' : ''} active)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setCurrentPage(1)}
                      disabled={currentPage === 1}
                      className="hidden sm:block"
                    >
                      First
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(prev - 1, 1))
                      }
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>

                    <div className="hidden md:flex items-center space-x-1">
                      {(() => {
                        const pages = [];
                        const showPages = 5;
                        let startPage = Math.max(
                          1,
                          currentPage - Math.floor(showPages / 2)
                        );
                        const endPage = Math.min(
                          totalPages,
                          startPage + showPages - 1
                        );

                        if (endPage - startPage < showPages - 1) {
                          startPage = Math.max(1, endPage - showPages + 1);
                        }

                        for (let i = startPage; i <= endPage; i++) {
                          pages.push(
                            <button
                              key={i}
                              onClick={() => setCurrentPage(i)}
                              className={`px-3 py-1 rounded text-sm font-medium transition-all duration-200 ${
                                currentPage === i
                                  ? 'bg-red-600 text-white shadow-md'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            >
                              {i}
                            </button>
                          );
                        }
                        return pages;
                      })()}
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                      }
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setCurrentPage(totalPages)}
                      disabled={currentPage === totalPages}
                      className="hidden sm:block"
                    >
                      Last
                    </Button>
                  </div>
                </div>
              )}

              {filteredStatements.length === 0 && (
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow text-center mt-6">
                  <svg
                    className="mx-auto h-16 w-16 text-gray-400 mb-4"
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
                  <h3 className="mt-2 text-xl font-semibold text-gray-900">
                    No statements found
                  </h3>
                  <p className="mt-2 text-gray-500 max-w-md mx-auto">
                    {activeFiltersCount > 0
                      ? 'No statements match your current filters. Try adjusting your search criteria or clearing some filters.'
                      : 'No statements have been submitted yet. Be the first to submit one!'}
                  </p>
                  {activeFiltersCount > 0 && (
                    <Button
                      size="md"
                      variant="outline"
                      onClick={clearAllFilters}
                      className="mt-4"
                    >
                      Clear All Filters
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <StatementModal
        statement={selectedStatement}
        isOpen={isModalOpen}
        onClose={closeModal}
      />
    </div>
  );
};

export default DirectoryComponent;
