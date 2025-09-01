'use client';

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { ethers } from "ethers";

const LoginPage: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [account, setAccount] = useState<string | null>(null);
  const [balance, setBalance] = useState<string | null>(null);
  const [network, setNetwork] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if MetaMask is installed
  const isMetaMaskInstalled = () => {
    if (typeof window !== "undefined") {
      return typeof (window as any).ethereum !== "undefined";
    }
    return false;
  };

  // Get network name from chain ID
  const getNetworkName = (chainId: string) => {
    switch (chainId) {
      case "0x1": return "Ethereum Mainnet";
      case "0xaa36a7": return "Sepolia Testnet";
      case "0x4268": return "Holesky Testnet"; // Holesky chain ID
      case "0x89": return "Polygon Mainnet";
      case "0x13881": return "Mumbai Testnet";
      case "0x5": return "Goerli Testnet";
      default: return `Unknown Network (${chainId})`;
    }
  };

  // Connect to MetaMask
  const connectMetaMask = async () => {
    if (!isMetaMaskInstalled()) {
      setError("MetaMask is not installed. Please install it to continue.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Request account access
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const accounts = await (window as any).ethereum.request({
        method: "eth_requestAccounts",
      });
      
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      
      // Get current network
      const network = await provider.getNetwork();
      const chainId = `0x${network.chainId.toString(16)}`;
      const networkName = getNetworkName(chainId);
      setNetwork(networkName);
      
      // Get balance
      const balance = await provider.getBalance(address);
      const formattedBalance = ethers.formatEther(balance);
      
      setAccount(address);
      setBalance(formattedBalance);
      setIsConnected(true);
      
    } catch (err: any) {
      console.error("Error connecting to MetaMask:", err);
      setError(err.message || "Failed to connect to MetaMask");
    } finally {
      setIsLoading(false);
    }
  };

  // Listen for account/network changes
  useEffect(() => {
    if (!isMetaMaskInstalled() || !account) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        // User disconnected their wallet
        disconnectMetaMask();
      } else if (accounts[0] !== account) {
        // User switched accounts
        setAccount(accounts[0]);
        // Refresh balance
        connectMetaMask();
      }
    };

    const handleChainChanged = () => {
      // Refresh when network changes
      window.location.reload();
    };

    (window as any).ethereum.on('accountsChanged', handleAccountsChanged);
    (window as any).ethereum.on('chainChanged', handleChainChanged);

    return () => {
      if ((window as any).ethereum.removeListener) {
        (window as any).ethereum.removeListener('accountsChanged', handleAccountsChanged);
        (window as any).ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, [account]);

  // Disconnect from MetaMask
  const disconnectMetaMask = () => {
    setAccount(null);
    setBalance(null);
    setNetwork(null);
    setIsConnected(false);
    setError(null);
  };

  // Format address for display
  const formatAddress = (address: string) => {
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />
      
      <main className="flex-1 flex flex-col lg:flex-row items-center justify-center relative overflow-hidden py-12">
        {/* Background Animation */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-red-100 opacity-20 animate-pulse-soft"></div>
          <div className="absolute bottom-1/3 right-1/3 w-48 h-48 rounded-full bg-red-200 opacity-15 animate-pulse-soft" style={{ animationDelay: "1s" }}></div>
          <div className="absolute top-1/3 right-1/4 w-32 h-32 rounded-full bg-red-300 opacity-10 animate-pulse-soft" style={{ animationDelay: "2s" }}></div>
          
          {/* Grid pattern */}
          <div className="absolute inset-0 opacity-[0.03]"
               style={{
                 backgroundImage: `linear-gradient(to right, gray 1px, transparent 1px),
                                   linear-gradient(to bottom, gray 1px, transparent 1px)`,
                 backgroundSize: '50px 50px'
               }}>
          </div>
          
          {/* Floating particles */}
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 bg-red-400 rounded-full opacity-30"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animation: `float 20s infinite ease-in-out`,
                animationDelay: `${Math.random() * 5}s`,
              }}
            ></div>
          ))}
        </div>

        {/* Left Content - Login */}
        <div className="flex-1 flex items-center justify-center p-8 relative z-10">
          <div className="max-w-md w-full space-y-6 slide-up">
            <div className="text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-4">
                {isConnected ? "Welcome!" : "Welcome Back"}
              </h1>
              <p className="text-lg text-gray-600 mb-8">
                {isConnected 
                  ? "You're successfully connected to CivicCommit." 
                  : "Sign in to access your CivicCommit account and continue building transparent democracy."
                }
              </p>
            </div>

            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow">
              {!isConnected ? (
                <>
                  <Button
                    size="lg"
                    variant="primary"
                    className="w-full justify-center py-6 text-lg shadow-button-1 hover:shadow-hover transform hover:scale-105 transition-all duration-300"
                    onClick={connectMetaMask}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <span className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Connecting...
                      </span>
                    ) : (
                      <>
                        <span className="mr-3">🦊</span>
                        Login with MetaMask
                      </>
                    )}
                  </Button>

                  {error && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                      {error}
                    </div>
                  )}

                  {!isMetaMaskInstalled() && (
                    <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700 text-sm">
                      MetaMask is not installed.{" "}
                      <a 
                        href="https://metamask.io/download.html" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="underline font-medium"
                      >
                        Download it here
                      </a>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl">✅</span>
                  </div>
                  
                  <h3 className="text-xl font-semibold text-black mb-2">Connected Successfully</h3>
                  
                  {network && (
                    <div className="bg-blue-50 rounded-lg p-3 mb-4">
                      <p className="text-sm text-blue-800 font-medium">
                        Network: {network}
                      </p>
                    </div>
                  )}
                  
                  <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <p className="text-sm text-gray-600 mb-1">Wallet Address</p>
                    <p className="font-mono text-sm text-black break-all">
                      {formatAddress(account!)}
                    </p>
                  </div>
                  
                  {balance && (
                    <div className="bg-gray-50 rounded-lg p-4 mb-6">
                      <p className="text-sm text-gray-600 mb-1">Balance</p>
                      <p className="text-lg font-semibold text-black">
                        {parseFloat(balance).toFixed(4)} ETH
                      </p>
                    </div>
                  )}
                  
                  <Button
                    size="md"
                    variant="outline"
                    className="w-full justify-center"
                    onClick={disconnectMetaMask}
                  >
                    Disconnect Wallet
                  </Button>
                </div>
              )}

              <div className="mt-6 text-center">
                <p className="text-sm text-gray-600">
                  New to CivicCommit?{" "}
                  <Link href="/signup" className="text-red-600 hover:text-red-700 font-medium">
                    Create an account
                  </Link>
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-xs text-gray-500 text-center">
                  By connecting your wallet, you agree to our{" "}
                  <Link href="/terms" className="text-red-600 hover:underline">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="text-red-600 hover:underline">
                    Privacy Policy
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Content - Placeholder Image */}
        <div className="flex-1 hidden lg:flex items-center justify-center p-12 relative z-10">
          <div className="max-w-md w-full slide-up" style={{ animationDelay: "0.3s" }}>
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow">
              <div className="aspect-square bg-gradient-to-br from-red-100 to-red-200 rounded-xl flex items-center justify-center">
                <div className="text-center p-6">
                  <div className="text-6xl mb-4">🔐</div>
                  <h3 className="text-2xl font-bold text-black mb-2">Secure Login</h3>
                  <p className="text-gray-600">
                    Connect your MetaMask wallet for secure, decentralized authentication
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      
      <style jsx>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0) translateX(0);
          }
          25% {
            transform: translateY(-20px) translateX(10px);
          }
          50% {
            transform: translateY(-10px) translateX(20px);
          }
          75% {
            transform: translateY(10px) translateX(10px);
          }
        }
      `}</style>
    </div>
  );
};

export default LoginPage;