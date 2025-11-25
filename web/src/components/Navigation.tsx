'use client';

import React, { useState, useEffect, useCallback} from "react";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import Button from "@/components/ui/Button";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import { useGolemClient, useNetworkSwitcher } from '@/hooks/useArkivClient';
import { getProjectEntities } from '@/lib/arkiv-operations'; // Use the generic fetch
import { mendoza, kaolin } from '@/lib/wagmi';

const Navigation: React.FC = () => {
  // FIX 1: Destructure address/isConnected from useAccount
  const { address, isConnected, chain } = useAccount(); 
  // FIX 2: Destructure connect/connectors from useConnect
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  
  // Get client status for safe fetching
  const { golemClient, loading: clientLoading } = useGolemClient();
  const { currentNetwork, isSupportedNetwork } = useNetworkSwitcher();
  
  const metaMaskConnector = connectors[0];
  const [currentStatementIndex, setCurrentStatementIndex] = useState(0);
  const [showNetworkMenu, setShowNetworkMenu] = useState(false);

  const { isVerified, userRole } = useVerificationStatus();

  const isAdmin = isVerified && ['politician', 'organization', 'dev'].includes((userRole || '').toLowerCase());
  
  // State for the ticker statements
  const [tickerStatements, setTickerStatements] = useState<string[]>(["Connect wallet to see commitments"]);
  
  // FIX: Hydration safety for ticker index
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Ticker Data Fetch Logic: Light fetch of the 5 latest statements
  const fetchTickerData = useCallback(async () => {
    // Only fetch if client is ready and connected
    if (!golemClient || !isConnected) return; 

    try {
        const entities = await getProjectEntities(golemClient as any, "CivicCommit", "statement");
        
        const recent = entities
            .sort((a, b) => (b.metadata.numericAnnotations.timestamp || 0) - (a.metadata.numericAnnotations.timestamp || 0))
            .slice(0, 5)
            .map(statement => {
                const content = statement.content;
                return content.length > 60 ? content.substring(0, 57) + '...' : content;
            });

        if (recent.length > 0) {
            setTickerStatements(recent);
        } else {
            setTickerStatements(["No recent commitments yet. Be the first to submit one!"]);
        }
    } catch (error) {
        console.error('Failed to retrieve ticker statements:', error);
        setTickerStatements(["Failed to load commitments. Try refreshing."]);
    }
  }, [golemClient, isConnected]);

  // Effect to trigger fetch when client is ready/connected
  useEffect(() => {
    if (golemClient && isConnected && !clientLoading) {
      fetchTickerData();
    }
  }, [golemClient, isConnected, clientLoading, fetchTickerData]);

  // Rotate through statements every 8 seconds
  useEffect(() => {
    if (tickerStatements.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentStatementIndex((prev) => 
        prev === tickerStatements.length - 1 ? 0 : prev + 1
      );
    }, 8000);

    return () => clearInterval(interval);
  }, [tickerStatements.length]);

  // Connection handlers with proper event handling
  const handleConnect = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    connect({ connector: metaMaskConnector });
  }, [connect, metaMaskConnector]);

  const handleDisconnect = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    disconnect();
  }, [disconnect]);

  // Network switching handlers
  const handleSwitchNetwork = useCallback((chainId: number) => {
    switchChain({ chainId });
    setShowNetworkMenu(false);
  }, [switchChain]);

  const toggleNetworkMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowNetworkMenu(prev => !prev);
  }, []);

  // Close network menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowNetworkMenu(false);
    };

    if (showNetworkMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showNetworkMenu]);

  // Get network icon and color
  const getNetworkInfo = () => {
    if (!chain) return { icon: '🔗', color: 'text-gray-400', name: 'Unknown' };
    
    if (chain.id === mendoza.id) return { icon: '🟢', color: 'text-green-400', name: 'Mendoza' };
    if (chain.id === kaolin.id) return { icon: '🔵', color: 'text-blue-400', name: 'Kaolin' };
    
    return { icon: '⚪', color: 'text-gray-400', name: chain.name };
  };

  const networkInfo = getNetworkInfo();

  return (
    <nav className="w-full bg-gradient-to-b from-black/95 to-gray-900/95 backdrop-blur-sm border-b border-gray-700/50 sticky top-0 z-50 shadow-elegant fade-in">
      <div className="max-w-7xl mx-auto flex justify-between items-center h-20 px-4 sm:px-6">
        {/* Logo */}
        <Link
          href="/"
          className="gradient-text text-2xl font-extrabold hover:opacity-80 transition-all duration-300 hover:scale-105 whitespace-nowrap"
        >
          CivicCommit
        </Link>

        {/* Recent Statements - Ticker */}
        {isMounted && ( // Only render ticker logic once mounted
          <div className="flex-1 mx-4 hidden md:flex items-center justify-center">
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg px-4 py-2 border border-gray-700/50 max-w-md">
              <div className="flex items-center space-x-2">
                <span className="text-red-400 font-semibold text-sm whitespace-nowrap">
                  Latest:
                </span>
                <div className="overflow-hidden h-6">
                  <div 
                    className="text-gray-200 text-sm transition-all duration-1000 ease-in-out"
                    style={{ transform: `translateY(-${currentStatementIndex * 24}px)` }}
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

        {/* Wallet Connection */}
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

          {isAdmin && (
            <Link
              href="/verification"
              className="text-gray-300 font-semibold hover:text-white hover:gradient-text transition-all duration-300 hover:scale-105 whitespace-nowrap text-sm sm:text-base"
            >
              Verification
            </Link>
          )}
          
          {/* Network Switcher - Only show when connected */}
          {isMounted && isConnected && (
            <div className="relative">
              <button
                onClick={toggleNetworkMenu}
                className={`w-8 h-8 rounded-full border-2 border-gray-600 bg-gray-800 flex items-center justify-center hover:border-gray-400 transition-all duration-200 hover:scale-110 ${networkInfo.color}`}
                title={`Current: ${networkInfo.name}`}
              >
                <span className="text-sm">{networkInfo.icon}</span>
              </button>
              
              {/* Network Dropdown Menu */}
              {showNetworkMenu && (
                <div className="absolute right-0 top-12 bg-gray-800 border border-gray-600 rounded-lg shadow-lg py-2 min-w-32 z-50">
                  <div className="px-3 py-1 text-xs text-gray-400 border-b border-gray-700 mb-1">
                    Switch Network
                  </div>
                  
                  <button
                    onClick={() => handleSwitchNetwork(mendoza.id)}
                    className={`w-full px-3 py-2 text-left hover:bg-gray-700 transition-colors flex items-center gap-2 ${
                      chain?.id === mendoza.id ? 'text-green-400' : 'text-gray-300'
                    }`}
                  >
                    <span>🟢</span>
                    <span>Mendoza</span>
                  </button>
                  
                  <button
                    onClick={() => handleSwitchNetwork(kaolin.id)}
                    className={`w-full px-3 py-2 text-left hover:bg-gray-700 transition-colors flex items-center gap-2 ${
                      chain?.id === kaolin.id ? 'text-blue-400' : 'text-gray-300'
                    }`}
                  >
                    <span>🔵</span>
                    <span>Kaolin</span>
                  </button>
                </div>
              )}
            </div>
          )}
          
          {/* HYDRATION FIX: Only render the wallet-dependent UI after mounting */}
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
              >
                Connect Wallet
              </Button>
            )
          ) : (
            // Placeholder button to satisfy server-client HTML matching during hydration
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