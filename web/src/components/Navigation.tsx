'use client';

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import Button from "@/components/ui/Button";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import { useGolemClient } from '@/hooks/useGolemClient';
import { getProjectEntities } from '@/lib/arkiv-operations'; // Use the generic fetch

const Navigation: React.FC = () => {
  // FIX 1: Destructure address/isConnected from useAccount
  const { address, isConnected } = useAccount(); 
  // FIX 2: Destructure connect/connectors from useConnect
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  
  // Get client status for safe fetching
  const { golemClient, loading: clientLoading } = useGolemClient();
  
  const metaMaskConnector = connectors[0];
  const [currentStatementIndex, setCurrentStatementIndex] = useState(0);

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
        <div className="flex items-center gap-4 sm:gap-6">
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