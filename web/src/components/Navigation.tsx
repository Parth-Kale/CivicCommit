'use client';

import React from "react";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import Button from "@/components/ui/Button";

const Navigation: React.FC = () => {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  
  const metaMaskConnector = connectors[0];

  return (
    <nav className="w-full bg-gradient-to-b from-black/95 to-gray-900/95 backdrop-blur-sm border-b border-gray-700/50 sticky top-0 z-50 shadow-elegant fade-in">
      <div className="max-w-7xl mx-auto flex justify-between items-center h-20 px-6">
        {/* Logo */}
        <Link
          href="/"
          className="gradient-text text-2xl font-extrabold hover:opacity-80 transition-all duration-300 hover:scale-105"
        >
          CivicCommit
        </Link>

        {/* Links */}
        <div className="flex items-center gap-6">
          <Link
            href="/directory"
            className="text-gray-300 font-medium hover:text-white hover:gradient-text transition-all duration-300 hover:scale-105"
          >
            Public Directory
          </Link>
          
          {isConnected ? (
            <>
              <span className="text-gray-300">
                {address?.substring(0, 6)}...{address?.substring(address.length - 4)}
              </span>
              <Button 
                size="sm" 
                variant="secondary"
                className="shadow-button-1 hover:shadow-hover bg-white text-black border-glow"
                onClick={() => disconnect()}
              >
                Disconnect
              </Button>
            </>
          ) : (
            <Button 
              size="sm" 
              variant="secondary"
              className="shadow-button-1 hover:shadow-hover bg-white text-black border-glow"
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