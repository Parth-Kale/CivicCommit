'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import Button from '@/components/ui/Button';
import { useVerificationStatus } from '@/hooks/useVerificationStatus';
import { useGolemClient } from '@/hooks/useArkivClient';
import { getProjectEntities } from '@/lib/arkiv-operations';
import { canAccessVerifierDashboard } from '@/lib/permissions';
import { rabdi, isSupportedChainId } from '@/lib/wagmi';

const Navigation: React.FC = () => {
  const { address, isConnected, chain } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  const { golemClient, loading: clientLoading } = useGolemClient();
  const { isVerified, userRole } = useVerificationStatus();

  const metaMaskConnector = connectors[0];
  const [currentStatementIndex, setCurrentStatementIndex] = useState(0);
  const [showNetworkMenu, setShowNetworkMenu] = useState(false);
  const [showVerifierMenu, setShowVerifierMenu] = useState(false);
  const [tickerStatements, setTickerStatements] = useState<string[]>([
    'Loading latest commitments...',
  ]);
  const [isMounted, setIsMounted] = useState(false);

  const canVerify = canAccessVerifierDashboard(address, isVerified, userRole);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Fetch recent statements for ALL visitors using read-only publicClient
  const fetchTickerData = useCallback(async () => {
    if (!golemClient) return;

    try {
      const entities = await getProjectEntities(
        golemClient,
        'CivicCommit',
        'statement'
      );

      const recent = entities
        .sort(
          (a, b) =>
            (b.metadata.numericAnnotations.timestamp || 0) -
            (a.metadata.numericAnnotations.timestamp || 0)
        )
        .slice(0, 5)
        .map((statement) => {
          const content = statement.content;
          return content.length > 60
            ? content.substring(0, 57) + '...'
            : content;
        });

      if (recent.length > 0) {
        setTickerStatements(recent);
      } else {
        setTickerStatements([
          'No recent commitments yet. Be the first to submit one!',
        ]);
      }
      setCurrentStatementIndex(0);
    } catch (error) {
      console.error('Failed to retrieve ticker statements:', error);
      setTickerStatements(['Commitments live on Arkiv Network']);
      setCurrentStatementIndex(0);
    }
  }, [golemClient]);

  useEffect(() => {
    if (golemClient && !clientLoading) {
      fetchTickerData();
    }
  }, [golemClient, clientLoading, fetchTickerData]);

  useEffect(() => {
    if (tickerStatements.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentStatementIndex((prev) =>
        prev >= tickerStatements.length - 1 ? 0 : prev + 1
      );
    }, 8000);

    return () => clearInterval(interval);
  }, [tickerStatements.length]);

  const handleConnect = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!metaMaskConnector) return;
      connect({ connector: metaMaskConnector });
    },
    [connect, metaMaskConnector]
  );

  const handleDisconnect = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      disconnect();
    },
    [disconnect]
  );

  const handleSwitchNetwork = useCallback(
    (chainId: number) => {
      switchChain({ chainId });
      setShowNetworkMenu(false);
    },
    [switchChain]
  );

  const toggleNetworkMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowVerifierMenu(false);
    setShowNetworkMenu((prev) => !prev);
  }, []);

  const toggleVerifierMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowNetworkMenu(false);
    setShowVerifierMenu((prev) => !prev);
  }, []);

  useEffect(() => {
    const handleClickOutside = () => {
      setShowNetworkMenu(false);
      setShowVerifierMenu(false);
    };

    if (showNetworkMenu || showVerifierMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showNetworkMenu, showVerifierMenu]);

  const getNetworkInfo = () => {
    if (!chain) return { icon: '🔗', color: 'text-gray-400', name: 'Unknown', supported: true };
    if (chain.id === rabdi.id)
      return { icon: '🟢', color: 'text-green-400', name: 'Rabdi', supported: true };

    return {
      icon: '⚠️',
      color: 'text-amber-400',
      name: `Unsupported (${chain.name})`,
      supported: false,
    };
  };

  const networkInfo = getNetworkInfo();

  return (
    <nav className="w-full bg-gradient-to-b from-black/95 to-gray-900/95 backdrop-blur-sm border-b border-gray-700/50 sticky top-0 z-50 shadow-elegant fade-in">
      <div className="max-w-7xl mx-auto flex justify-between items-center h-20 px-4 sm:px-6">
        <Link
          href="/"
          className="gradient-text text-2xl font-extrabold hover:opacity-80 transition-all duration-300 hover:scale-105 whitespace-nowrap"
        >
          CivicCommit
        </Link>

        {/* Recent Statements Ticker */}
        {isMounted && (
          <div className="flex-1 mx-4 hidden md:flex items-center justify-center">
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg px-4 py-2 border border-gray-700/50 max-w-md w-full">
              <div className="flex items-center space-x-2">
                <span className="text-red-400 font-semibold text-sm whitespace-nowrap">
                  Latest:
                </span>
                <div className="overflow-hidden h-6 flex-1">
                  <div
                    className="text-gray-200 text-sm transition-all duration-1000 ease-in-out"
                    style={{
                      transform: `translateY(-${currentStatementIndex * 24}px)`,
                    }}
                  >
                    {tickerStatements.map((statement, index) => (
                      <div
                        key={index}
                        className="h-6 flex items-center truncate"
                        title={statement}
                      >
                        {statement}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/submit"
            className="text-gray-300 font-semibold hover:text-white hover:gradient-text transition-all duration-300 hover:scale-105 whitespace-nowrap text-sm sm:text-base"
          >
            Submit Statement
          </Link>

          <Link
            href="/public-directory"
            className="text-gray-300 font-semibold hover:text-white hover:gradient-text transition-all duration-300 hover:scale-105 whitespace-nowrap text-sm sm:text-base"
          >
            Public Directory
          </Link>

          {isMounted && canVerify && (
            <div className="relative">
              <button
                type="button"
                onClick={toggleVerifierMenu}
                className="text-gray-300 font-semibold hover:text-white transition-all duration-300 whitespace-nowrap text-sm sm:text-base flex items-center gap-1"
                aria-expanded={showVerifierMenu}
              >
                <span>Verifier</span>
                <span className="text-xs">▾</span>
              </button>

              {showVerifierMenu && (
                <div className="absolute right-0 top-10 bg-gray-800 border border-gray-600 rounded-lg shadow-lg py-2 min-w-52 z-50">
                  <div className="px-3 py-1 text-xs text-gray-400 border-b border-gray-700 mb-1">
                    Verifier Dashboards
                  </div>
                  <Link
                    href="/verification"
                    onClick={() => setShowVerifierMenu(false)}
                    className="block px-3 py-2 text-sm text-gray-200 hover:bg-gray-700 transition-colors"
                  >
                    Role Verifications
                  </Link>
                  <Link
                    href="/statement-verification"
                    onClick={() => setShowVerifierMenu(false)}
                    className="block px-3 py-2 text-sm text-gray-200 hover:bg-gray-700 transition-colors"
                  >
                    Statement Verifications
                  </Link>
                  <Link
                    href="/user-page"
                    onClick={() => setShowVerifierMenu(false)}
                    className="block px-3 py-2 text-sm text-gray-200 hover:bg-gray-700 transition-colors"
                  >
                    User Management
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Network Switcher */}
          {isMounted && isConnected && (
            <div className="relative">
              <button
                type="button"
                onClick={toggleNetworkMenu}
                className={`w-8 h-8 rounded-full border-2 ${
                  networkInfo.supported
                    ? 'border-gray-600'
                    : 'border-amber-400 animate-pulse'
                } bg-gray-800 flex items-center justify-center hover:border-gray-400 transition-all duration-200 hover:scale-110 ${networkInfo.color}`}
                title={`Current: ${networkInfo.name}`}
                aria-label="Network switcher"
              >
                <span className="text-sm">{networkInfo.icon}</span>
              </button>

              {showNetworkMenu && (
                <div className="absolute right-0 top-12 bg-gray-800 border border-gray-600 rounded-lg shadow-lg py-2 min-w-48 z-50">
                  {!isSupportedChainId(chain?.id) && (
                    <div className="px-3 py-1.5 text-xs text-amber-300 bg-amber-950/60 border-b border-gray-700 mb-1">
                      Unsupported Network — switch to Rabdi
                    </div>
                  )}
                  <div className="px-3 py-1 text-xs text-gray-400 border-b border-gray-700 mb-1">
                    Arkiv Network
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSwitchNetwork(rabdi.id)}
                    className={`w-full px-3 py-2 text-left hover:bg-gray-700 transition-colors flex items-center gap-2 text-sm ${
                      chain?.id === rabdi.id ? 'text-green-400' : 'text-gray-300'
                    }`}
                  >
                    <span>🟢</span>
                    <span>Rabdi (Chain {rabdi.id})</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {isMounted ? (
            isConnected ? (
              <>
                <span className="text-gray-300 font-semibold hover:text-white hover:gradient-text transition-all duration-300 hover:scale-105 whitespace-nowrap text-sm sm:text-base">
                  <Link href="/profile">
                    {address?.substring(0, 6)}...{address?.substring(address.length - 4)}
                  </Link>
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  className="shadow-button-1 hover:shadow-hover bg-white text-black border-glow text-sm relative z-10"
                  onClick={handleDisconnect}
                >
                  Disconnect
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                className="shadow-button-1 hover:shadow-hover bg-white text-black border-glow text-sm relative z-10"
                onClick={handleConnect}
                disabled={!metaMaskConnector}
              >
                Connect Wallet
              </Button>
            )
          ) : (
            <Button
              size="sm"
              variant="secondary"
              className="shadow-button-1 bg-white text-black border-glow text-sm relative z-10 opacity-0"
              disabled
            >
              Connect Wallet
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
