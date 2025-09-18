'use client';
import {uploadFileToIPFS,getIPFSUrl} from '@/lib/ipfs';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAccount, useSwitchChain, useConnect } from 'wagmi';
import { kaolin } from '@/lib/wagmi';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Button from '@/components/ui/Button';
import { useGolemClient } from '@/hooks/useGolemClient';
import { submitStatement } from '@/lib/golem-operations';

const roleOptions = [
  { value: 'politician', label: 'Politician' },
  { value: 'organization', label: 'Organization' },
  { value: 'dev', label: 'Developer' },
  { value: 'citizen', label: 'Citizen' },
  { value: 'activist', label: 'Activist' }
];

const SubmitPage: React.FC = () => {
  // Wallet and blockchain state
  const { address, isConnected } = useAccount();
  const { switchChain } = useSwitchChain();
  const { connect, connectors } = useConnect();
  const { golemClient, loading: clientLoading, error: clientError } = useGolemClient();
  
  // Form state
  const [statement, setStatement] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [expiryDays, setExpiryDays] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isWrongNetwork, setIsWrongNetwork] = useState(false);
  //IPFS state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Network handling
  const switchToKaolinNetwork = async () => {
    try {
      await switchChain({ chainId: kaolin.id });
    } catch (error) {
      console.error('Failed to switch network:', error);
    }
  };

  const handleReconnect = () => {
    const metaMaskConnector = connectors.find((c) => c.id === 'metaMask');
    if (metaMaskConnector) {
      connect({ connector: metaMaskConnector });
    }
  };

  // Network check effect
  useEffect(() => {
    const checkNetwork = async () => {
      if (isConnected && (window as any).ethereum) {
        try {
          const currentChainId = await (window as any).ethereum.request({
            method: 'eth_chainId'
          });
          const currentChainIdDecimal = parseInt(currentChainId, 16);
          setIsWrongNetwork(currentChainIdDecimal !== kaolin.id);
        } catch (error) {
          console.error('Failed to check network:', error);
        }
      }
    };
    
    checkNetwork();
  }, [isConnected]);

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setSubmitMessage('');
    setSubmitError('');
    
    // Check if wallet is connected
    if (!isConnected || !address) {
      setSubmitError('Please connect your wallet first');
      return;
    }
  
    if (isWrongNetwork) {
      setSubmitError('Please switch to Golem Base network first');
      return;
    }
  
    if (!golemClient) {
      setSubmitError('Please wait for blockchain connection');
      return;
    }
  
    if (!statement.trim()) {
      setSubmitError('Please enter a statement');
      return;
    }
    
    if (!selectedRole) {
      setSubmitError('Please select your role');
      return;
    }
    
    setIsSubmitting(true);

    let ipfsHash: string | undefined = undefined;
    try{
      if(selectedFile){
        console.log('Uploading file to IPFS...');
        ipfsHash = await uploadFileToIPFS(selectedFile);
        console.log('File uploaded to IPFS successfully!');
      }
    } catch(error){
      console.error('Error uploading file to IPFS:', error);
      setSubmitError('Error uploading file to IPFS');
      return;
    }
    
    try {
      // Use the correct function signature from golem-operations
      const receipts = await submitStatement(
        golemClient,
        statement.trim(),
        selectedRole,
        expiryDays,
        ipfsHash
        // ipfsHash is optional, so we can omit it
      );
      
      if(ipfsHash){
        const ipfsUrl = getIPFSUrl(ipfsHash,selectedFile?.name);
        setSubmitMessage('Statement submitted successfully to the blockchain! and file uploaded to IPFS successfully! File:'+ipfsUrl);
      }else{
        setSubmitMessage('Statement submitted successfully to the blockchain!');
      }
      console.log('Transaction receipts:', receipts);
      
      // Clear form
      setStatement('');
      setSelectedRole('');
      setExpiryDays(30);
      
    } catch (error) {
      console.error('Submit error:', error);
      setSubmitError(error instanceof Error ? error.message : 'Failed to submit statement');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (clientLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Connecting to blockchain...</p>
          </div>
        </main>
      </div>
    );
  }

  // Error state
  if (clientError) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center text-red-600">
            <p>Error connecting to blockchain: {clientError}</p>
            <p className="text-sm mt-2">Please refresh the page and ensure MetaMask is connected</p>
          </div>
        </main>
      </div>
    );
  }

  // Helper components
  const NetworkSwitchAlert = () => (
    <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-orange-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <p className="text-sm font-medium text-orange-800 mb-2">
            Wrong network! Please switch to Golem Base network.
          </p>
          <Button onClick={switchToKaolinNetwork} variant="secondary" size="sm">
            Switch Network
          </Button>
        </div>
      </div>
    </div>
  );

  const ReconnectAlert = () => (
    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <p className="text-sm font-medium text-blue-800 mb-2">
        Wallet appears disconnected. Try reconnecting:
      </p>
      <Button onClick={handleReconnect} variant="secondary" size="sm">
        Reconnect Wallet
      </Button>
    </div>
  );

  const StatusMessage = ({ type, message }: { type: 'success' | 'error'; message: string }) => {
    const styles = {
      success: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', icon: 'text-green-400' },
      error: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', icon: 'text-red-400' }
    };
    const style = styles[type];

    return (
      <div className={`mt-4 p-4 ${style.bg} border ${style.border} rounded-lg`}>
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className={`h-5 w-5 ${style.icon}`} viewBox="0 0 20 20" fill="currentColor">
              {type === 'success' ? (
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              ) : (
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              )}
            </svg>
          </div>
          <div className="ml-3">
            <p className={`text-sm font-medium ${style.text}`}>{message}</p>
          </div>
        </div>
      </div>
    );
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
          
          <div className="absolute inset-0 opacity-[0.2]" style={{
            backgroundImage: `linear-gradient(to right, gray 1px, transparent 1px),
                              linear-gradient(to bottom, gray 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }} />
          
          {[...Array(15)].map((_, i) => (
            <div key={i} className="absolute w-2 h-2 bg-red-400 rounded-full opacity-30"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animation: `float 20s infinite ease-in-out`,
                animationDelay: `${Math.random() * 5}s`,
              }} />
          ))}
        </div>

        {/* Left Content - Form */}
        <div className="flex-1 flex items-center justify-center p-8 relative z-10">
          <div className="max-w-md w-full space-y-6 slide-up">
            <div className="text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-4">Submit a Statement</h1>
              <p className="text-lg text-gray-600 mb-8">Add your commitment to the decentralized registry for political transparency.</p>
            </div>

            <form onSubmit={handleSubmit} className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow">
              <div className="mb-6">
                <label htmlFor="statement" className="block text-sm font-medium text-gray-700 mb-2">Your Statement</label>
                <textarea
                  id="statement"
                  rows={5}
                  className="text-gray-600 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 resize-none"
                  placeholder="Enter your political commitment or statement here..."
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  required
                />
              </div>

              <div className="mb-6">
                <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">Your Role</label>
                <select
                  id="role"
                  className="text-gray-600 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-white"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  required
                >
                  <option value="">Select your role</option>
                  {roleOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <div className="mb-6">
                <label htmlFor="document" className="block text-sm font-medium text-gray-700 mb-2">
                  Supporting Document (Optional)
                </label>
                <input
                  type="file"
                  id="document"
                  accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
                {selectedFile && (
                  <p className="text-sm text-gray-600 mt-2">
                    Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </p>
                )}
              </div>

              <div className="mb-8">
                <label htmlFor="expiry" className="block text-sm font-medium text-gray-700 mb-2">Expiry Period (Days)</label>
                <div className="flex items-center">
                  <input
                    type="range"
                    id="expiry"
                    min="1"
                    max="365"
                    value={expiryDays}
                    onChange={(e) => setExpiryDays(parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-red-600"
                  />
                  <span className="ml-4 text-lg font-semibold text-gray-800 min-w-[3rem]">{expiryDays}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>1 day</span>
                  <span>1 year</span>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                variant="primary"
                className="w-full justify-center py-6 text-lg shadow-button-1 hover:shadow-hover transform hover:scale-105 transition-all duration-300"
                disabled={isSubmitting || !isConnected || clientLoading || !golemClient || isWrongNetwork}
              >
                {!isConnected ? 'Connect Wallet First' :
                 clientLoading ? 'Initializing Blockchain Connection...' :
                 isSubmitting ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Submitting...
                  </span>
                ) : (
                  <>
                    <span className="mr-3">📝</span>
                    Submit Statement
                  </>
                )}
              </Button>

              {submitMessage && <StatusMessage type="success" message={submitMessage} />}
              {submitError && <StatusMessage type="error" message={submitError} />}

              {isWrongNetwork && <NetworkSwitchAlert />}
              {!isConnected && <ReconnectAlert />}

              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-xs text-gray-500 text-center">
                  By submitting a statement, you agree to our{" "}
                  <Link href="/terms" className="text-red-600 hover:underline">Terms of Service</Link>{" "}
                  and confirm that your statement is truthful and verifiable.
                </p>
              </div>
            </form>
          </div>
        </div>

        {/* Right Content - Info Panel */}
        <div className="flex-1 hidden lg:flex items-center justify-center p-12 relative z-10">
          <div className="max-w-md w-full slide-up" style={{ animationDelay: "0.3s" }}>
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow">
              <div className="aspect-square bg-gradient-to-br from-red-100 to-red-200 rounded-xl flex items-center justify-center">
                <div className="text-center p-6">
                  <div className="text-6xl mb-4">📋</div>
                  <h3 className="text-2xl font-bold text-black mb-2">Direct Blockchain Submission</h3>
                  <p className="text-gray-600 mb-4">Your statements are submitted directly to Golem Base blockchain via MetaMask - no intermediaries!</p>
                  <ul className="text-left text-gray-600 text-sm space-y-2">
                    <li className="flex items-start"><span className="text-red-600 mr-2">✓</span>Direct to blockchain (no API)</li>
                    <li className="flex items-start"><span className="text-red-600 mr-2">✓</span>MetaMask signing & payment</li>
                    <li className="flex items-start"><span className="text-red-600 mr-2">✓</span>Instant transaction confirmation</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default SubmitPage;