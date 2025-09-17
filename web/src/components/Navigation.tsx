'use client';

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import Button from "@/components/ui/Button";
import { useRetrieveStatements } from '@/hooks/useRetrieveStatements';

const Navigation: React.FC = () => {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { statements, retrieveStatements } = useRetrieveStatements();
  
  const metaMaskConnector = connectors[0];
  const [currentStatementIndex, setCurrentStatementIndex] = useState(0);
  const [recentStatements, setRecentStatements] = useState<string[]>([]);

  // Get recent statements from the hook
  useEffect(() => {
    if (statements.length > 0) {
      // Get the 5 most recent statements and truncate them
      const recent = statements
        .sort((a, b) => (b.metadata.numericAnnotations.timestamp || 0) - (a.metadata.numericAnnotations.timestamp || 0))
        .slice(0, 5)
        .map(statement => {
          // Truncate long statements
          if (statement.content.length > 60) {
            return statement.content.substring(0, 57) + '...';
          }
          return statement.content;
        });
      
      setRecentStatements(recent);
    } else {
      // If no statements yet, try to retrieve them
      retrieveStatements().catch(console.error);
    }
  }, [statements, retrieveStatements]);

  // Rotate through statements every 8 seconds (slower)
  useEffect(() => {
    if (recentStatements.length === 0) return;
    
    const interval = setInterval(() => {
      setCurrentStatementIndex((prev) => 
        prev === recentStatements.length - 1 ? 0 : prev + 1
      );
    }, 8000); // Increased from 5 to 8 seconds

    return () => clearInterval(interval);
  }, [recentStatements.length]);

  // Show loading or fallback if no statements
  const displayStatements = recentStatements.length > 0 
    ? recentStatements 
    : ["Loading recent commitments..."];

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
            href="/public-directory"
            className="text-gray-300 font-medium hover:text-white hover:gradient-text transition-all duration-300 hover:scale-105 whitespace-nowrap text-sm sm:text-base"
          >
            Public Directory
          </Link>
          
          {isConnected ? (
            <>
              <span className="text-gray-300 whitespace-nowrap hidden sm:block text-sm">
                {address?.substring(0, 6)}...{address?.substring(address.length - 4)}
              </span>
              <Button 
                size="sm" 
                variant="secondary"
                className="shadow-button-1 hover:shadow-hover bg-white text-black border-glow text-sm"
                onClick={() => disconnect()}
              >
                Disconnect
              </Button>
            </>
          ) : (
            <Button 
              size="sm" 
              variant="secondary"
              className="shadow-button-1 hover:shadow-hover bg-white text-black border-glow text-sm"
              onClick={() => connect({ connector: metaMaskConnector })}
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