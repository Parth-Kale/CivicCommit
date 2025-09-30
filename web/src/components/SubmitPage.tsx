'use client';

import {uploadFileToIPFS,getIPFSUrl} from '@/lib/ipfs';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAccount, useSwitchChain, useConnect } from 'wagmi';
import { kaolin } from '@/lib/wagmi';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { useGolemClient } from '@/hooks/useGolemClient';
import { submitStatement, getProjectEntities } from '@/lib/golem-operations';
import { VALID_ROLES, getRoleConfig } from '@/lib/roles';

const roleLabels = {
  politician: "politician",
  organization: "organization",
  dev: "developer",
  citizen: "citizen",
  activist: "activist"
};

const roleColors = {
  politician: "purple",
  organization: "teal",
  dev: "green",
  citizen: "yellow",
  activist: "gray"
};

// Types for verified user data
interface VerifiedUser {
  walletAddress: string;
  role: string;
  verifiedAt: number;
  expiry: number;
  entityKey: string;
}

const SubmitPage: React.FC = () => {
  // Wallet and blockchain state
  const { address, isConnected } = useAccount();
  const { switchChain } = useSwitchChain();
  const { connect, connectors } = useConnect();
  const { golemClient, loading: clientLoading, error: clientError } = useGolemClient();
  
  // Form state
  const [statement, setStatement] = useState('');
  const [userRole, setUserRole] = useState('');
  const [author, setAuthor] = useState('');
  const [expiryDays, setExpiryDays] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isWrongNetwork, setIsWrongNetwork] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [isCheckingVerification, setIsCheckingVerification] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);

  // Generate role options from roles.ts
  const roleOptions = useMemo(() => 
    Object.values(VALID_ROLES).map(role => ({
      value: role.id,
      label: role.label,
      minDays: role.minExpiryDays
    })), []
  );

  // Check user verification status and role
  useEffect(() => {
    const checkUserVerification = async () => {
      if (!golemClient || !address) {
        setIsCheckingVerification(false);
        return;
      }

      try {
        setIsCheckingVerification(true);
        console.log('Checking verification for address:', address);
        
        // Query for verification entities for this wallet address
        const verificationEntities = await getProjectEntities(
          golemClient, 
          "CivicCommit", 
          "verification_query"
        );

        console.log('Found verification entities:', verificationEntities.length);
        
        // Filter for this user's active verifications
        const userVerifications = verificationEntities.filter((entity: any) => {
          const walletAddr = entity.metadata?.stringAnnotations?.wallet_address;
          const status = entity.metadata?.stringAnnotations?.status;
          const expiry = entity.metadata?.numericAnnotations?.expiry;
          
          const isUserEntity = walletAddr?.toLowerCase() === address.toLowerCase();
          const isActive = status === "verified" || status === "approved";
          //const isNotExpired = !expiry || expiry > Date.now();
          
          return isUserEntity && isActive;
        });

        console.log('User verifications:', userVerifications);

        if (userVerifications.length > 0) {
          // Get the most recent verification
          const latestVerification = userVerifications.reduce((latest: any, current: any) => {
            const currentTime = current.metadata?.numericAnnotations?.timestamp || 0;
            const latestTime = latest.metadata?.numericAnnotations?.timestamp || 0;
            return currentTime > latestTime ? current : latest;
          });

          const verifiedRole = latestVerification.metadata?.stringAnnotations?.role;
          if (verifiedRole && VALID_ROLES[verifiedRole.toUpperCase() as keyof typeof VALID_ROLES]) {
            setUserRole(verifiedRole);
            setIsVerified(true);
            console.log('User verified with role:', verifiedRole);
          } else {
            setIsVerified(false);
            console.log('Invalid role found:', verifiedRole);
          }
        } else {
          setIsVerified(false);
          console.log('No active verifications found for user');
        }
      } catch (error) {
        console.error('Error checking user verification:', error);
        setIsVerified(false);
      } finally {
        setIsCheckingVerification(false);
      }
    };

    checkUserVerification();
  }, [golemClient, address]);

  // Get minimum expiry days for user's role
  const minExpiryDays = useMemo(() => {
    if (!userRole) return 1;
    try {
      return getRoleConfig(userRole).minExpiryDays;
    } catch {
      return 1;
    }
  }, [userRole]);

  // Adjust expiry days when role is determined
  useEffect(() => {
    if (userRole && expiryDays < minExpiryDays) {
      setExpiryDays(minExpiryDays);
    }
  }, [userRole, minExpiryDays, expiryDays]);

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

  // Form validation
  const validationError = useMemo(() => {
    if (!isConnected || !address) return 'Please connect your wallet first';
    if (isWrongNetwork) return 'Please switch to Golem Base network first';
    if (!golemClient) return 'Please wait for blockchain connection';
    if (isCheckingVerification) return 'Checking verification status...';
    if (!isVerified) return 'You need to be verified to submit statements. Please complete verification first.';
    if (!author.trim()) return 'Please enter author name';
    if (!statement.trim()) return 'Please enter a statement';
    if (!userRole) return 'Unable to determine your verified role';
    if (expiryDays < minExpiryDays) return `Minimum ${minExpiryDays} days required for ${userRole} role`;
    return null;
  }, [isConnected, address, isWrongNetwork, golemClient, isVerified, isCheckingVerification, author, statement, userRole, expiryDays, minExpiryDays]);

  // Show confirmation
  const handlePreview = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    
    if (!validationError) {
      setShowConfirmation(true);
    } else {
      setSubmitError(validationError);
    }
  };

  // Form submission
  const handleSubmit = async () => {
    setSubmitError('');
    setIsSubmitting(true);

    let ipfsHash: string | undefined = undefined;
    try {
      if (selectedFile) {
        console.log('Uploading file to IPFS...');
        ipfsHash = await uploadFileToIPFS(selectedFile);
        console.log('File uploaded to IPFS successfully!');
      }
    } catch (error) {
      console.error('Error uploading file to IPFS:', error);
      setSubmitError('Error uploading file to IPFS');
      return;
    }

    setShowConfirmation(false);

    try {
      await submitStatement(
        golemClient!,
        statement.trim(),
        userRole, // Use the fixed user role
        expiryDays,
        author,
        ipfsHash
      );
      
      if (ipfsHash) {
        const ipfsUrl = getIPFSUrl(ipfsHash, selectedFile?.name);
        console.log('File available at:', ipfsUrl);
      }
      
      setShowSuccess(true);

      // Clear form after successful submission
      setTimeout(() => {
        setStatement('');
        setAuthor('');
        setExpiryDays(minExpiryDays);
        setSelectedFile(null);
        setShowSuccess(false);
      }, 3000);
      
    } catch (error) {
      console.error('Submit error:', error);
      const errorMsg = error instanceof Error ? error.message : 'Failed to submit statement';
      setSubmitError(errorMsg);
      setShowError(true);
      
      setTimeout(() => setShowError(false), 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (clientLoading || isCheckingVerification) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
            <p className="text-gray-600">
              {isCheckingVerification ? 'Checking verification status...' : 'Connecting to blockchain...'}
            </p>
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
          <div className="text-center text-red-600 max-w-md mx-auto p-6">
            <h2 className="text-xl font-semibold mb-2">Connection Error</h2>
            <p className="mb-4">Error connecting to blockchain: {clientError}</p>
            <p className="text-sm">Please refresh the page and ensure MetaMask is connected</p>
          </div>
        </main>
      </div>
    );
  }

  // Alert Components
  const Alert = ({ type, title, message, action }: { 
    type: 'warning' | 'info' | 'success' | 'error'; 
    title: string; 
    message: string; 
    action?: { label: string; onClick: () => void } 
  }) => {
    const styles = {
      warning: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-800', icon: 'text-orange-400' },
      info: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', icon: 'text-blue-400' },
      success: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', icon: 'text-green-400' },
      error: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', icon: 'text-red-400' }
    };
    const style = styles[type];

    const icons = {
      warning: "M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z",
      info: "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z",
      success: "M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z",
      error: "M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
    };

    return (
      <div className={`mt-4 p-4 ${style.bg} border ${style.border} rounded-lg`}>
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className={`h-5 w-5 ${style.icon}`} viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d={icons[type]} clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <p className={`text-sm font-medium ${style.text} mb-2`}>{title}</p>
            <p className={`text-sm ${style.text}`}>{message}</p>
            {action && (
              <div className="mt-3">
                <Button onClick={action.onClick} variant="secondary" size="sm">
                  {action.label}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Confirmation Modal
  const ConfirmationModal = () => {
    if (!showConfirmation) return null;

    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + expiryDays);
    const userRoleConfig = roleOptions.find(opt => opt.value === userRole);

    return (
      <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
        <div className="max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-elegant p-6 border-glow-2">
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-2xl md:text-3xl font-bold text-black">Confirm Statement Submission</h2>
            <button
              onClick={() => setShowConfirmation(false)}
              className="text-gray-500 hover:text-gray-700 text-2xl transition-colors duration-200"
            >
              &times;
            </button>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-2">Statement</h3>
              <p className="text-gray-800 text-lg bg-gray-50 p-4 rounded-lg">{statement}</p>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-2">Author</h3>
              <p className="text-gray-800 text-lg bg-gray-50 p-4 rounded-lg">{author}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Your Verified Role</h3>
                <div className="flex items-center gap-2">
                  <Badge 
                    color={roleColors[userRole as keyof typeof roleColors] as any || 'gray'} 
                    className="text-xs"
                  >
                    {userRoleConfig?.label || userRole}
                  </Badge>
                  <span className="text-green-600 text-sm">✓ Verified</span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Expiry Date</h3>
                <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">
                  {expiryDate.toLocaleDateString()} ({expiryDays} days)
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Submitter Address</h3>
                <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg">
                  {address}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Network</h3>
                <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">Golem Base</p>
              </div>
            </div>

            <div className="pt-6 border-t border-gray-200 flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => setShowConfirmation(false)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting}
                variant="primary"
                className="flex-1"
              >
                {isSubmitting ? 'Processing...' : 'Confirm & Submit'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Result Overlay
  const ResultOverlay = () => {
    if (!showSuccess && !showError) return null;

    return (
      <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-elegant p-8 text-center border-glow-2">
          {showSuccess ? (
            <>
              <div className="text-6xl mb-6">✅</div>
              <h2 className="text-2xl md:text-3xl font-bold text-black mb-4">Submission Successful!</h2>
              <p className="text-gray-600 mb-6">Your statement has been successfully submitted to the blockchain.</p>
              <div className="animate-pulse text-sm text-gray-500">
                Redirecting in a few seconds...
              </div>
            </>
          ) : (
            <>
              <div className="text-6xl mb-6">❌</div>
              <h2 className="text-2xl md:text-3xl font-bold text-black mb-4">Submission Failed</h2>
              <p className="text-gray-600 mb-4">{submitError}</p>
              <Button onClick={() => setShowError(false)} variant="primary">
                Try Again
              </Button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />
      
      <main className="flex-1 flex items-center justify-center relative overflow-hidden py-12">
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

        {/* Main Form */}
        <div className="flex items-center justify-center p-8 relative z-10 w-full max-w-2xl">
          <div className="w-full">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow-2">
              <div className="backdrop-blur-sm rounded-2xl p-3 shadow-elegant">
                {isWrongNetwork && (
                  <Alert 
                    type="warning" 
                    title="Wrong Network" 
                    message="Please switch to Golem Base network." 
                    action={{ label: "Switch Network", onClick: switchToKaolinNetwork }} 
                  />
                )}
                {!isConnected && (
                  <Alert 
                    type="info" 
                    title="Wallet Disconnected" 
                    message="Connect your wallet to submit statements." 
                  />
                )}
                {isConnected && !isVerified && !isCheckingVerification && (
                  <Alert 
                    type="warning" 
                    title="Verification Required" 
                    message="You need to be verified before submitting statements. Please complete the verification process first."
                    action={{ label: "Get Verified", onClick: () => window.location.href = '/login' }}
                  />
                )}
                {isVerified && userRole && (
                  <Alert 
                    type="success" 
                    title="Verified User" 
                    message={`You are verified as: ${roleLabels[userRole as keyof typeof roleLabels] || userRole}`} 
                  />
                )}
              </div>

              <div className="text-center mb-8">
                <h1 className="text-3xl md:text-4xl font-bold text-black mb-2">Submit a Statement</h1>
                <p className="text-gray-600">Add your commitment to the decentralized registry for political transparency.</p>
              </div>

              <form onSubmit={handlePreview} className="space-y-6">
                <div>
                  <label htmlFor="statement" className="block text-sm font-medium text-gray-700 mb-2">Your Statement</label>
                  <textarea
                    id="statement"
                    rows={4}
                    className="text-gray-600 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 resize-none"
                    placeholder="Enter your political commitment or statement here..."
                    value={statement}
                    onChange={(e) => setStatement(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-6">
                  <label htmlFor="document" className="block text-sm font-medium text-gray-700 mb-2">
                    Supporting Document (Optional)
                  </label>
                  <input
                    type="file"
                    id="document"
                    accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                    className="w-full text-gray-600 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                  {selectedFile && (
                    <p className="text-sm text-gray-600 mt-2">
                      Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </div>

                <div className="mb-8">
                  <div className='text-gray-600'>
                    <label htmlFor="author" className="block text-sm font-medium text-gray-700 mb-2">Author Name</label>
                    <input
                      id="author"
                      type="text"
                      className="text-gray-600 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                      placeholder="Enter the author's name"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Display user's verified role instead of selection */}
                {userRole && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Your Verified Role</label>
                    <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <Badge 
                        color={roleColors[userRole as keyof typeof roleColors] as any || 'gray'} 
                        className="text-sm"
                      >
                        {roleLabels[userRole as keyof typeof roleLabels] || userRole}
                      </Badge>
                      <span className="text-green-600 text-sm font-medium">✓ Verified</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Your role is fixed based on your verification status and cannot be changed.
                    </p>
                  </div>
                )}

                <div>
                  <label htmlFor="expiry" className="block text-sm font-medium text-gray-700 mb-2">
                    Expiry Period (Days) {minExpiryDays > 1 && <span className="text-red-600">- Min: {minExpiryDays}</span>}
                  </label>
                  <div className="flex items-center">
                    <input
                      type="range"
                      id="expiry"
                      min={minExpiryDays}
                      max="365"
                      value={expiryDays}
                      onChange={(e) => setExpiryDays(parseInt(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-red-600"
                    />
                    <span className="ml-4 text-lg font-semibold text-gray-800 min-w-[3rem]">{expiryDays}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>{minExpiryDays} day{minExpiryDays !== 1 ? 's' : ''}</span>
                    <span>1 year</span>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  variant="primary"
                  className="w-full justify-center py-4 text-lg"
                  disabled={isSubmitting || !!validationError}
                >
                  {!isConnected ? 'Connect Wallet First' :
                  isCheckingVerification ? 'Checking Verification...' :
                  !isVerified ? 'Verification Required' :
                  clientLoading ? 'Initializing...' :
                  isSubmitting ? 'Processing...' : 'Preview & Submit'}
                </Button>

                {submitError && <Alert type="error" title="Submission Error" message={submitError} />}
                

                <div className="pt-6 border-t border-gray-200">
                  <p className="text-xs text-gray-500 text-center">
                    By submitting a statement, you agree to our{" "}
                    <Link href="/terms" className="text-red-600 hover:underline">Terms of Service</Link>{" "}
                    and confirm that your statement is truthful and verifiable.
                  </p>
                </div>
                
              </form>
            </div>
          </div>
        </div>
        
      </main>

      <Footer />
      
      {/* Modals */}
      <ConfirmationModal />
      <ResultOverlay />

      <style jsx global>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(5deg); }
        }
        @keyframes pulse-soft {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.3; }
        }
        .animate-pulse-soft {
          animation: pulse-soft 4s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        .shadow-elegant {
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(0, 0, 0, 0.03);
        }
        .border-glow {
          position: relative;
        }
        .border-glow::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(45deg, #f3f4f6, #e5e7eb, #f3f4f6);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
      `}</style>
    </div>
  );
};

export default SubmitPage;