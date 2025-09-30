'use client';

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import Button from "@/components/ui/Button";
import { useRetrieveStatements } from '@/hooks/useRetrieveStatements';
import { useVerificationStatus } from "@/hooks/useVerificationStatus";

const Navigation: React.FC = () => {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { statements, retrieveStatements } = useRetrieveStatements();
  
  const metaMaskConnector = connectors[0];
  const [currentStatementIndex, setCurrentStatementIndex] = useState(0);
  const [hasAttemptedRetrieve, setHasAttemptedRetrieve] = useState(false);

  const { isVerified, userRole } = useVerificationStatus();

  const isAdmin = isVerified && ['politician', 'organization', 'dev'].includes((userRole || '').toLowerCase());

  // Use useMemo to prevent unnecessary recalculations and re-renders
  const recentStatements = useMemo(() => {
    if (statements.length === 0) return [];
    
    return statements
      .sort((a, b) => (b.metadata.numericAnnotations.timestamp || 0) - (a.metadata.numericAnnotations.timestamp || 0))
      .slice(0, 5)
      .map(statement => {
        if (statement.content.length > 60) {
          return statement.content.substring(0, 57) + '...';
        }
        return statement.content;
      });
  }, [statements]); // Only recalculate when statements change

  // Only retrieve statements if wallet is connected and we haven't attempted yet
  useEffect(() => {
    if (isConnected && statements.length === 0 && !hasAttemptedRetrieve) {
      setHasAttemptedRetrieve(true);
      retrieveStatements().catch(error => {
        if (!error.message.includes('Golem client not initialized')) {
          console.error('Failed to retrieve statements:', error);
        }
      });
    }
  }, [isConnected, statements.length, retrieveStatements, hasAttemptedRetrieve]);

  // Rotate through statements every 8 seconds (slower)
  useEffect(() => {
    if (recentStatements.length === 0) return;
    
    const interval = setInterval(() => {
      setCurrentStatementIndex((prev) => 
        prev === recentStatements.length - 1 ? 0 : prev + 1
      );
    }, 8000);

    return () => clearInterval(interval);
  }, [recentStatements.length]);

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

  // Show loading or fallback if no statements
  const displayStatements = recentStatements.length > 0 
    ? recentStatements 
    : ["Connect wallet to see commitments"];

  // FIX for hydration error: Only render wallet address after component mounts on client
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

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

        {/* Recent Statements - Compact version */}
        {displayStatements.length > 0 && (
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
                    {displayStatements.map((statement, index) => (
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
          
          {isConnected ? (
            <>
              {isMounted && (
                <span className="text-gray-300 font-semibold hover:text-white hover:gradient-text transition-all duration-300 hover:scale-105 whitespace-nowrap text-sm sm:text-base">
                  <Link href="/verification">
                  {address?.substring(0, 6)}...{address?.substring(address.length - 4)}
                  </Link>
                </span>
              )}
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
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navigation;